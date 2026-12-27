// Executed in a blank WebGL2 page. Read back the live vertex outputs
// before clipping or rasterization. The fragment program is never drawn.
;({ scatter, cameras, frames, fps, position, launch, bevel }) => {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) throw Error('WebGL2 required')
  const program = gl.createProgram()
  function shader(type, text) {
    const s = gl.createShader(type)
    gl.shaderSource(s, text)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
    precision highp float;
    #define attribute in
    #define varying out
    in vec3 position;
    uniform vec3 cameraPosition;
    uniform float time, cue;
    const float tau=6.28318530718;
    const mat4 projectionMatrix=mat4(1.);
    const mat4 modelViewMatrix=mat4(1.);
    ${scatter}`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
    precision highp float;
    out vec4 result;
    void main() { result=vec4(0.); }`,
  )
  gl.transformFeedbackVaryings(program, ['gl_Position', 'chip'], gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  function stream(name, n, data) {
    const attr = gl.getAttribLocation(program, name)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(attr)
    gl.vertexAttribPointer(attr, n, gl.FLOAT, false, 0, 0)
  }
  stream('position', 3, position)
  stream('launch', 4, launch)
  stream('bevel', 2, bevel)
  const count = position.length / 3,
    buffer = gl.createBuffer()
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, buffer)
  const raw = new Float32Array(frames.length * count * 8)
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, raw.byteLength, gl.STREAM_READ)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffer)
  gl.enable(gl.RASTERIZER_DISCARD)
  const time = gl.getUniformLocation(program, 'time')
  const cue = gl.getUniformLocation(program, 'cue')
  const eye = gl.getUniformLocation(program, 'cameraPosition')
  gl.beginTransformFeedback(gl.POINTS)
  for (const [tick, [age, phase]] of frames.entries()) {
    gl.uniform1f(time, tick / fps)
    gl.uniform1f(cue, phase)
    const [x, z] = cameras[tick % cameras.length]
    gl.uniform3f(eye, x, 1.9, z)
    gl.drawArrays(gl.POINTS, 0, count)
  }
  gl.endTransformFeedback()
  gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, raw)
  const error = gl.getError()
  if (error !== gl.NO_ERROR) throw Error('GL error ' + error)
  const out = new Float32Array(frames.length * count * 6)
  const smooth = (t) => {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }
  let offset = 0
  for (let i = 0; i < raw.length; i += 8) {
    if (raw[i + 3] !== 1 || raw[i + 7] !== 1) throw Error('Missing vertex output')
    const tick = Math.floor(i / (count * 8))
    const phase = frames[tick][1]
    out[offset++] = 100 * raw[i + 2]
    out[offset++] = -100 * raw[i]
    out[offset++] = 100 * raw[i + 1]
    out[offset++] = raw[i + 4]
    out[offset++] = raw[i + 5]
    out[offset++] =
      raw[i + 6] * smooth(phase / 0.42) * (1 - smooth((phase - 2.85) / 1.15)) * (tick % 5 === 0 ? 0.26 : 1)
  }
  const bytes = new Uint8Array(out.buffer)
  let encoded = ''
  for (let i = 0; i < bytes.length; i += 24576)
    encoded += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))
  return encoded
}
