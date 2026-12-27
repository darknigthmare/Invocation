"""Compile the production particle code and measure a Vulkan compute dispatch.

Requires the optional vulkan Python bindings, a Vulkan ICD, glslangValidator,
Node and the Web client dependencies. No Unreal Editor is invoked here.
"""

import argparse
from contextlib import ExitStack
import json
import math
from pathlib import Path
import struct
import subprocess
import tempfile

import sys

HERE = Path(__file__).resolve().parent
LIMITS = (0.001, 0.001, 0.001, 0.00003, 0.00003, 0.00003, 0.00003)


def compile_shader():
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp) / "shards.spv"
        source = HERE.parent / "Tests/ShardProbe.comp.hlsl"
        subprocess.run(
            ["glslangValidator", "-V", "-D", "-S", "comp", "-e", "main", source, "-o", path],
            check=True,
            stdout=sys.stderr,
        )
        return path.read_bytes()


def storage(vk, lifetime, gpu, device, contents):
    """Use coherent memory. Release each buffer before freeing its allocation."""
    n = len(contents)
    buffer = vk.vkCreateBuffer(
        device,
        vk.VkBufferCreateInfo(
            size=n,
            usage=vk.VK_BUFFER_USAGE_STORAGE_BUFFER_BIT,
            sharingMode=vk.VK_SHARING_MODE_EXCLUSIVE,
        ),
        None,
    )
    memory = None

    def release():
        vk.vkDestroyBuffer(device, buffer, None)
        if memory is not None:
            vk.vkFreeMemory(device, memory, None)

    lifetime.callback(release)
    requirements = vk.vkGetBufferMemoryRequirements(device, buffer)
    flags = vk.VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT | vk.VK_MEMORY_PROPERTY_HOST_COHERENT_BIT
    info = vk.vkGetPhysicalDeviceMemoryProperties(gpu)
    index = next(
        (
            i
            for i in range(info.memoryTypeCount)
            if requirements.memoryTypeBits & (1 << i)
            and info.memoryTypes[i].propertyFlags & flags == flags
        ),
        None,
    )
    if index is None:
        raise RuntimeError("No compatible, host-coherent memory on this device")
    memory = vk.vkAllocateMemory(
        device,
        vk.VkMemoryAllocateInfo(allocationSize=requirements.size, memoryTypeIndex=index),
        None,
    )
    vk.vkBindBufferMemory(device, buffer, memory, 0)
    view = vk.vkMapMemory(device, memory, 0, n, 0)
    lifetime.callback(vk.vkUnmapMemory, device, memory)
    view[:] = contents
    return vk.VkDescriptorBufferInfo(buffer=buffer, offset=0, range=n), view


def dispatch(index, samples, code):
    import vulkan as vk

    with ExitStack() as lifetime:
        instance = vk.vkCreateInstance(vk.VkInstanceCreateInfo(), None)
        lifetime.callback(vk.vkDestroyInstance, instance, None)
        devices = vk.vkEnumeratePhysicalDevices(instance)
        if not 0 <= index < len(devices):
            raise ValueError(f"No Vulkan device at index {index}")
        gpu = devices[index]
        properties = vk.vkGetPhysicalDeviceProperties(gpu)
        families = vk.vkGetPhysicalDeviceQueueFamilyProperties(gpu)
        family = next(i for i, q in enumerate(families) if q.queueFlags & vk.VK_QUEUE_COMPUTE_BIT)
        queue_info = vk.VkDeviceQueueCreateInfo(
            queueFamilyIndex=family, queueCount=1, pQueuePriorities=[1.0]
        )
        device = vk.vkCreateDevice(gpu, vk.VkDeviceCreateInfo(pQueueCreateInfos=[queue_info]), None)
        lifetime.callback(vk.vkDestroyDevice, device, None)
        queue = vk.vkGetDeviceQueue(device, family, 0)

        def create(name, definition):
            resource = getattr(vk, "vkCreate" + name)(device, definition, None)
            lifetime.callback(getattr(vk, "vkDestroy" + name), device, resource, None)
            return resource

        # The spare output component is a sentinel for unwritten invocations.
        report, data = storage(vk, lifetime, gpu, device, bytes(len(samples) * 42 * 32))
        clock, _ = storage(
            vk, lifetime, gpu, device, b"".join(struct.pack("<2f", *row) for row in samples)
        )
        kind = vk.VK_DESCRIPTOR_TYPE_STORAGE_BUFFER
        bindings = [
            vk.VkDescriptorSetLayoutBinding(
                binding=i,
                descriptorType=kind,
                descriptorCount=1,
                stageFlags=vk.VK_SHADER_STAGE_COMPUTE_BIT,
            )
            for i in range(2)
        ]
        layout = create(
            "DescriptorSetLayout", vk.VkDescriptorSetLayoutCreateInfo(pBindings=bindings)
        )
        pool = create(
            "DescriptorPool",
            vk.VkDescriptorPoolCreateInfo(
                maxSets=1, pPoolSizes=[vk.VkDescriptorPoolSize(type=kind, descriptorCount=2)]
            ),
        )
        descriptor = vk.vkAllocateDescriptorSets(
            device, vk.VkDescriptorSetAllocateInfo(descriptorPool=pool, pSetLayouts=[layout])
        )[0]
        writes = [
            vk.VkWriteDescriptorSet(
                dstSet=descriptor,
                dstBinding=i,
                descriptorType=kind,
                descriptorCount=1,
                pBufferInfo=[resource],
            )
            for i, resource in enumerate([report, clock])
        ]
        vk.vkUpdateDescriptorSets(device, len(writes), writes, 0, None)
        pipeline_layout = create(
            "PipelineLayout", vk.VkPipelineLayoutCreateInfo(pSetLayouts=[layout])
        )
        shader = create("ShaderModule", vk.VkShaderModuleCreateInfo(codeSize=len(code), pCode=code))
        stage = vk.VkPipelineShaderStageCreateInfo(
            stage=vk.VK_SHADER_STAGE_COMPUTE_BIT, module=shader, pName="main"
        )
        setup = vk.VkComputePipelineCreateInfo(stage=stage, layout=pipeline_layout)
        pipeline = vk.vkCreateComputePipelines(device, vk.VK_NULL_HANDLE, 1, [setup], None)[0]
        lifetime.callback(vk.vkDestroyPipeline, device, pipeline, None)
        command_pool = create("CommandPool", vk.VkCommandPoolCreateInfo(queueFamilyIndex=family))
        cmd = vk.vkAllocateCommandBuffers(
            device,
            vk.VkCommandBufferAllocateInfo(
                commandPool=command_pool,
                level=vk.VK_COMMAND_BUFFER_LEVEL_PRIMARY,
                commandBufferCount=1,
            ),
        )[0]
        vk.vkBeginCommandBuffer(
            cmd, vk.VkCommandBufferBeginInfo(flags=vk.VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT)
        )
        vk.vkCmdBindPipeline(cmd, vk.VK_PIPELINE_BIND_POINT_COMPUTE, pipeline)
        vk.vkCmdBindDescriptorSets(
            cmd, vk.VK_PIPELINE_BIND_POINT_COMPUTE, pipeline_layout, 0, 1, [descriptor], 0, None
        )
        vk.vkCmdDispatch(cmd, 1, len(samples), 1)
        barrier = vk.VkMemoryBarrier(
            srcAccessMask=vk.VK_ACCESS_SHADER_WRITE_BIT, dstAccessMask=vk.VK_ACCESS_HOST_READ_BIT
        )
        vk.vkCmdPipelineBarrier(
            cmd,
            vk.VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,
            vk.VK_PIPELINE_STAGE_HOST_BIT,
            0,
            1,
            [barrier],
            0,
            None,
            0,
            None,
        )
        vk.vkEndCommandBuffer(cmd)
        submit = vk.VkSubmitInfo(pCommandBuffers=[cmd])
        vk.vkQueueSubmit(queue, 1, [submit], vk.VK_NULL_HANDLE)
        vk.vkQueueWaitIdle(queue)
        return {
            "device": properties.deviceName,
            "cpu": properties.deviceType == vk.VK_PHYSICAL_DEVICE_TYPE_CPU,
        }, bytes(data)


def compare(values, raw):
    if len(raw) != 32 * len(values) or not values:
        raise ValueError("Invalid dispatch size")
    maximum = [0.0] * 7
    for i, (wanted, row) in enumerate(zip(values, struct.iter_unpack("<8f", raw))):
        if len(wanted) != 7 or row[7] != 1.0:
            raise ValueError(f"Unwritten sample {i}")
        for j, limit in enumerate(LIMITS):
            error = abs(row[j] - wanted[j])
            if not math.isfinite(error) or error > limit:
                raise ValueError(
                    f"Frame {i // 42}, particle {i % 42}, channel {j}: {row[j]} vs {wanted[j]}"
                )
            maximum[j] = max(maximum[j], error)
    return maximum


def measure(device, hz):
    reference = json.loads(subprocess.check_output(["node", HERE / "watch_shards.mjs", str(hz)]))
    samples = reference["frames"]
    info, raw = dispatch(device, samples, compile_shader())
    errors = compare(reference["values"], raw)
    return dict(
        **info,
        hz=hz,
        frames=len(samples),
        particles=len(raw) // 32,
        max_cm=max(errors[:3]),
        max_radians=max(errors[3:5]),
        max_intensity=max(errors[5:]),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", type=int, default=0)
    parser.add_argument("--hz", type=int, default=60, choices=range(1, 241), metavar="1..240")
    args = parser.parse_args()
    print(json.dumps(measure(args.device, args.hz), indent=2))
