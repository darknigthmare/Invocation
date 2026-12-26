import * as T from 'three'

const step = Math.PI / 3
const tau = 2 * Math.PI

// Moon, sun, star, eye, flame, wave. Local +Y is the reading mark.
function sign(c, i) {
  function circle(x, y, r) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.stroke()
  }
  c.save()
  c.strokeStyle = '#fff'
  c.lineWidth = 0.151
  c.lineJoin = c.lineCap = 'round'
  c.beginPath()
  if (i === 0) {
    c.moveTo(0.35, -0.84)
    c.bezierCurveTo(-1.3, -0.74, -0.88, 1.35, 0.61, 0.63)
    c.bezierCurveTo(-0.11, 0.54, -0.27, -0.33, 0.35, -0.84)
  } else if (i === 1) {
    circle(0, 0, 0.42)
    c.beginPath()
    for (let k = 0; k < 8; k++) {
      c.moveTo(0, 0.61)
      c.lineTo(0, 0.91)
      c.rotate(Math.PI / 4)
    }
  } else if (i === 2) {
    for (let k = 0; k <= 10; k++) {
      const r = k % 2 ? 0.37 : 0.89
      c.lineTo(0, -r)
      c.rotate(Math.PI / 5)
    }
  } else if (i === 3) {
    circle(0, 0, 0.25)
    c.beginPath()
    c.moveTo(-0.93, 0)
    c.quadraticCurveTo(0, -1.04, 0.93, 0)
    c.quadraticCurveTo(0, 1.04, -0.93, 0)
  } else if (i === 4) {
    c.moveTo(0.04, -0.93)
    c.bezierCurveTo(0.12, -0.33, -0.74, -0.28, -0.48, 0.46)
    c.bezierCurveTo(-0.26, 1.08, 0.64, 0.87, 0.52, 0.06)
    c.lineTo(0.22, 0.23)
    c.quadraticCurveTo(0.48, -0.41, 0.04, -0.93)
  } else {
    for (const y of [-0.39, 0, 0.39]) {
      c.moveTo(-0.88, y)
      c.bezierCurveTo(-0.22, y - 0.68, 0.18, y + 0.59, 0.88, y)
    }
  }
  c.stroke()
  c.restore()
}

function engraving(inner, outer) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.translate(512, 512)
  const r = (512 * (1 + inner / outer)) / 2,
    w = 512 - r
  c.strokeStyle = '#b9e8ff'
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate(0, -r)
    c.scale(w * 0.78, w * 0.78)
    sign(c, i)
    c.restore()
    c.lineWidth = 2.1
    for (const d of [-1, 1]) {
      c.beginPath()
      c.arc(0, 0, r + w * 0.78 * d, -Math.PI / 2, -Math.PI / 2 + step)
      c.stroke()
    }
    for (let j = 1; j < 24; j++) {
      c.save()
      c.rotate((step * j) / 24)
      if ((Math.min(j, 24 - j) * step * r) / 24 > w * 1.03) {
        c.beginPath()
        c.moveTo(0, -r + w * 0.18)
        c.lineTo(0, -r - (j % 3 === 0 ? w * 0.45 : 0))
        c.stroke()
        if (j === 12) {
          c.translate(0, -r)
          c.rotate(Math.PI / 4)
          c.strokeRect(-w * 0.26, -w * 0.26, w * 0.52, w * 0.52)
        }
      }
      c.restore()
    }
    c.rotate(step)
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  return map
}

export function createDial(root, time, power) {
  const housing = new T.Group()
  housing.position.set(0, 2.78, -4.62)
  root.add(housing)
  const rings = []
  for (let i = 0; i < 3; i++) {
    const r = 1.24 + i * 0.51
    const material = new T.ShaderMaterial({
      uniforms: {
        ink: { value: engraving(r - 0.214, r + 0.214) },
        match: { value: 0 },
        engaged: { value: 0 },
        power,
      },
      vertexShader: `
        varying vec2 st;
        varying vec3 local;
        void main(){
          st=uv; local=(modelMatrix*vec4(position,1.)).xyz-vec3(0.,2.78,-4.62);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 st;
        varying vec3 local;
        uniform sampler2D ink;
        uniform float match,engaged,power;
        void main(){
          float letter=texture2D(ink,st).a;
          float top=(1.-smoothstep(.15,.43,abs(local.x)))*step(.0,local.y);
          vec3 jade=vec3(.11,.96,.96);
          vec3 light=mix(vec3(.29,.64,.75),jade,min(1.,match+power*.18));
          light=mix(light,vec3(1.,.51,.12),top*engaged*(1.-match));
          vec3 color=vec3(.008,.025,.039)+light*(.036*top+.05*match);
          color+=light*letter*(.67+.27*engaged+1.32*top+match+.4*power);
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const ring = new T.Mesh(new T.RingGeometry(r - 0.214, r + 0.214, 96), material)
    ring.userData.cryptRing = i
    housing.add(ring)
    rings.push(ring)
  }
  const core = new T.Mesh(
    new T.CircleGeometry(0.97, 80),
    new T.ShaderMaterial({
      uniforms: { time, power },
      vertexShader: `
      varying vec2 st;
      void main(){
        st=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 st;
      uniform float time,power;
      void main(){
        float r=length(st),a=atan(st.y,st.x);
        float fog=.5+.5*cos(31.*r+2.*a-time*.66+sin(7.*a+time*.33)*1.2);
        float corona=.5+.5*cos(a*72.+sin(13.*a+time*.55)*1.3);
        float eclipse=exp(-abs(r-.492)*68.)+.32*exp(-abs(r-.58)*7.)*corona;
        float glint=exp(-abs(st.x)*62.)*exp(-abs(st.y-.49)*4.);
        float halo=exp(-abs(r-.51)*5.)*(.28+fog);
        float shine=(halo*.68+1.8*eclipse+glint*3.)*smoothstep(.41,.5,r);
        vec3 tint=mix(vec3(.059,.76,.83),vec3(.4,1.,.94),power);
        gl_FragColor=vec4(vec3(.005,.017,.024)+tint*(shine*(.68+power)+power*exp(-r*4.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  housing.add(core)
  let previous = null
  return (dt, seal, motion) => {
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i],
        value = seal?.rings[i] ?? 0
      const angle = step * value
      const delta = angle - ring.rotation.z
      const difference = Math.atan2(Math.sin(delta), Math.cos(delta))
      ring.rotation.z =
        motion && seal && previous ? ring.rotation.z + difference * (1 - Math.exp(-14 * dt)) : angle
      ring.material.uniforms.engaged.value = Number(!!seal)
      ring.material.uniforms.match.value = Number(
        !!seal && value === seal.target[i] && Math.cos(angle - ring.rotation.z) > 0.987,
      )
    }
    previous = seal
  }
}
