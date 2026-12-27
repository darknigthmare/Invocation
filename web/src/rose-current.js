import * as T from 'three'
import { chord, lastStone } from './rose-rules.js'

// One indexed strip per pen stroke in a shared buffer. UV.x measures the
// physical distance along the trace so the current never slows at a corner.
export function current(root) {
  const count = 6 * 34
  const lines = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(count * 6), 3).setUsage(T.DynamicDrawUsage)
  const trail = new T.BufferAttribute(new Float32Array(count * 4), 2).setUsage(T.DynamicDrawUsage)
  const indices = new T.BufferAttribute(new Uint16Array(count * 6), 1).setUsage(T.DynamicDrawUsage)
  lines.setAttribute('position', position)
  lines.setAttribute('uv', trail)
  lines.setIndex(indices)
  const now = { value: 0 },
    charge = { value: 0 },
    spark = { value: new T.Color(0xffc764) }
  const shader = new T.ShaderMaterial({
    uniforms: { now, charge, spark },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 v;
      uniform float now,charge;
      uniform vec3 spark;
      void main(){
        float wave=v.x*2.7-now*2.8;
        float core=abs(v.y+sin(wave*5.)*0.022);
        float halo=exp(-core*4.8);
        float line=exp(-core*21.);
        float stream=pow(.5+.5*cos(wave*2.4),16.);
        float tails=exp(-abs(core-.35+sin(wave*2.)*.026)*55.);
        vec3 col=mix(vec3(.24,.90,.86),spark,clamp(charge+.2*stream,0.,1.));
        vec3 emission=(2.1*line+.79*halo+.58*tails)*(1.+stream)*col;
        gl_FragColor=vec4(emission, 1.-smoothstep(.76,1.,core));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  shader.forceSinglePass = true
  const mesh = new T.Mesh(lines, shader)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  root.add(mesh)
  function write(p, stroke, beats) {
    let vertex = 0,
      index = 0,
      length = 0
    function add(track) {
      for (let j = 0; j < track.length; j++) {
        const a = track[j],
          u = track[j - 1] ?? a,
          v = track[j + 1] ?? a
        const norm = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
        const dx = (v[0] - u[0]) / norm,
          dz = (v[1] - u[1]) / norm
        length += Math.hypot(a[0] - u[0], a[1] - u[1]) * 0.0042
        if (j > 0) {
          indices.array.set([vertex - 2, vertex - 1, vertex, vertex, vertex - 1, vertex + 1], index)
          index += 6
        }
        for (const side of [-1, 1]) {
          position.setXYZ(
            vertex,
            (a[0] - 500) * 0.0042 - 0.069 * dz * side,
            0.141,
            (a[1] - 500) * 0.0042 + 0.069 * dx * side,
          )
          trail.setXY(vertex++, length, side)
        }
      }
    }
    for (let i = 0; i < p.edges.length; i++) add(chord(p, i))
    if (stroke.length && p.edges.length < 6) add([p.nodes[lastStone(p)], ...stroke])
    indices.needsUpdate = position.needsUpdate = trail.needsUpdate = true
    lines.setDrawRange(0, index)
    charge.value = beats ? 1 : p.edges.length === 6 ? 0.54 : 0.06
    spark.value.set(beats?.at(-1) === 0 ? 0x77c8ff : beats?.at(-1) === 1 ? 0xff7c35 : 0xffc764)
  }
  return { write, now, spark, charge }
}

export function plume(root, flow) {
  const geo = new T.BufferGeometry()
  const points = new Float32Array(512 * 3)
  for (let i = 0; i < 512; i++) {
    points.set([i * 2.399963, ((i * 41) % 521) / 521, 0.57 + 0.43 * Math.sin(1.293 * i)], 3 * i)
  }
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  const glow = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { now: flow.now, charge: flow.charge, spark: flow.spark },
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float now,charge;
      uniform vec3 spark;
      varying vec3 ink;
      void main(){
        float age=fract(position.y+now*(.16+.09*position.z));
        float angle=position.x+age*7.;
        float radius=.17+.379*age+.063*sin(5.*angle+now*1.6)+.129*position.z;
        float height=.2+age*(.018+charge*.776)+.035*position.z;
        vec4 eye=modelViewMatrix*vec4(radius*cos(angle),height,radius*sin(angle),1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(25.*position.z/-eye.z,1.,9.);
        ink=mix(vec3(.19,.89,1.),spark,position.z)*sin(3.14159*age)*charge*1.98;
      }
    `,
      fragmentShader: `
      varying vec3 ink;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(ink,max(0.,1.-dot(p,p)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  glow.frustumCulled = false
  glow.renderOrder = 4
  root.add(glow)
  return glow
}
