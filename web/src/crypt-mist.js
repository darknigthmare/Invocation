import * as T from 'three'

// Light columns and low fog share the wet masonry's periodic noise. A strip
// fades out when seen edge-on or when the player walks through it.
export function addMist(root, stone, time, power) {
  const points = [],
    uv = [],
    mode = [],
    indices = []
  function veil(top, bottom, r, h, kind) {
    const i = points.length / 3
    for (const dir of [-1, 1]) {
      points.push(top[0] + r * dir, top[1], top[2], bottom[0] + h * dir, bottom[1], bottom[2])
      uv.push(dir, 1, dir, 0)
      mode.push(kind, kind)
    }
    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  }
  for (const s of [-1, 1]) {
    for (const z of [-4.54, -2.14, 0.36, 2.77, 5.08]) {
      veil([s * 3.47, 1.26, z], [s * 3.47, -0.15, z], 3.24, 3.54, 0)
    }
    for (const z of [-2.66, 2.25, 5.88]) {
      for (const [d, w] of [
        [-0.49, 0.22],
        [-0.21, 0.134],
        [0.03, 0.47],
        [0.289, 0.09],
        [0.43, 0.2],
      ]) {
        veil([s * (3.52 + d), 6.37, z - 0.92], [s * (1.71 + d), -0.28, z + 0.69], w, w * 1.72, 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('mode', new T.Float32BufferAttribute(mode, 1))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mat = new T.ShaderMaterial({
    uniforms: { mist: { value: stone }, time, power },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute float mode;
      varying vec3 st,p,n;
      void main(){
        st=vec3(uv,mode); p=position; n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D mist;
      uniform float time,power;
      varying vec3 st,p,n;
      void main(){
        vec3 eye=cameraPosition-p;
        float coverage=smoothstep(.35,2.3,length(eye))*abs(dot(n,normalize(eye)));
        float spread=1.-smoothstep(.0,1.,abs(st.x));
        float haze=texture2D(mist,p.xy*vec2(.17,.33)+p.z*.13+vec2(time*.013,0.)).b;
        float fringe=(1.-smoothstep(.03,.81,st.y))*smoothstep(.0,.13,st.y);
        float beam=smoothstep(.0,.32,st.y)*(1.-smoothstep(.63,1.,st.y));
        float density=mix(fringe*.28,beam*.114,st.z);
        vec3 color=mix(vec3(.24,.74,.87),vec3(.39,.89,.98),st.z);
        gl_FragColor=vec4(color,coverage*spread*density*haze*(1.+power*.19));
      }`,
  })
  mat.forceSinglePass = true
  root.add(new T.Mesh(geo, mat))
}
