// One thread group per frame. Keep the two Vulkan bindings distinct.
// Inputs come from the actual JS clock, not a local approximation.
RWStructuredBuffer<float4> Samples : register(u0);
StructuredBuffer<float2> Clock : register(t1);
[numthreads(42,1,1)]
void main(uint3 Id : SV_DispatchThreadID)
{
    int ChipIndex = int(Id.x);
    float RitualAge = Clock[Id.y].x;
    float Cue = Clock[Id.y].y;
    float OutX, OutY, OutZ, Tumble, Roll, Crumble, Impact;
#include "../Niagara/WatchShards.ush"
    uint Base = 2 * (Id.y * 42 + Id.x);
    Samples[Base] = float4(OutX, OutY, OutZ, Tumble);
    Samples[Base + 1] = float4(Roll, Crumble, Impact, 1.0f);
}
