import * as T from 'three'
import { rayCount, shoal } from './confluence-rules.js'

// The pectoral fins meet a raised keel. Every point, including the end
// of the tail and the two feelers, stays inside the tested 38 cm radius.
export function rayGeometry() {
  const pos = [],
    uv = [],
    indices = []
  const w = 30,
    h = 12
  for (let i = 0; i <= h; i++) {
    const v = i / h
    for (let j = 0; j <= w; j++) {
      const u = (2 * j) / w - 1,
        k = i * (w + 1) + j
      const x = Math.abs(u),
        width = 1 - x
      const ridge = 0.042 * Math.exp(-42 * u * u) * Math.sin(v * Math.PI)
      const nose = 0.18 - 0.215 * Math.pow(x, 1.67) + 0.016 * Math.sin(x * 5)
      const z = nose - (0.06 + 0.23 * width * width + 0.045 * Math.sin(x * Math.PI * 2)) * (1 - 0.59 * x) * v
      pos.push(u * 0.332, ridge - 0.023 * x + 0.028 * Math.sin(Math.PI * v), z)
      uv.push(u, v)
      if (i < h && j < w) indices.push(k, k + 1, k + w + 1, k + 1, k + w + 2, k + w + 1)
    }
  }
  for (const s of [-1, 0, 1]) {
    for (let i = 0; i <= 9; i++) {
      const u = i / 9,
        k = pos.length / 3,
        r = (1 - 0.92 * u) * (s ? 0.017 : 0.013)
      const z = s ? 0.155 + 0.104 * u : -0.093 - 0.246 * u
      const x = s * (0.038 - 0.012 * u + 0.017 * Math.sin(u * 4.7))
      const y = s ? 0.013 + 0.051 * u * u : 0.017 + 0.032 * Math.sin(u * 5)
      pos.push(x - r, y, z, x + r, y, z)
      uv.push(1, u, 1, u)
      if (i < 9) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function shoalPass(scene, time) {
  const material = new T.ShaderMaterial({
    uniforms: { time },
    side: T.DoubleSide,
    vertexShader: `
      uniform float time;
      varying vec2 st;
      varying float mood;
      void main(){
        st=uv;
        float id=float(gl_InstanceID);
        mood=fract(.618034*id);
        float phase=3.18*time+2.013*id+3.46*uv.y;
        vec3 p=position;
        p.y+=.106*sin(phase-3.1*abs(p.x))*pow(abs(p.x)*3.,1.67);
        p.x+=.048*sin(phase)*smoothstep(.15,.34,-p.z);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec2 st;
      varying float mood;
      void main(){
        float x=abs(st.x);
        vec3 metal=mix(vec3(.067,.37,.49),vec3(.039,.121,.258),st.y);
        vec3 glow=mix(vec3(.316,1.5,1.36),vec3(2.6,.75,.19),step(.72,mood));
        float lace=abs(fract(st.y*2.7+.61*sin(x*5.7))-.5);
        float lip=smoothstep(.86,1.,x)+1.-smoothstep(.01,.08,min(st.y,1.-st.y));
        float spot=length(vec2(x-.309,st.y-.32));
        float eyering=1.-smoothstep(.017,.041,abs(spot-.13));
        vec3 c=metal+glow*(.06+.56*eyering+.68*lip+.18*(1.-smoothstep(.014,.064,lace)));
        c+=vec3(.61,.45,.32)*exp(-x*16.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const school = new T.InstancedMesh(rayGeometry(), material, rayCount)
  school.name = 'Raies de lune'
  school.frustumCulled = false
  scene.add(school)
  const dummy = new T.Object3D()
  return (poses, u, reverse) => {
    for (let i = 0; i < rayCount; i++) {
      const p = shoal(i, u, poses, time.value, reverse)
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(-0.56 + 0.16 * Math.sin(time.value * 1.35 + i), p.yaw, p.roll, 'YXZ')
      dummy.scale.setScalar(0.68 + (0.32 * (i % 4)) / 3)
      dummy.updateMatrix()
      school.setMatrixAt(i, dummy.matrix)
    }
    school.instanceMatrix.needsUpdate = true
  }
}
