import * as T from 'three'
import { signs } from './gift-seals.js'

// Keep the print in the book and its luminous impression on the same copperplate.
// Lay out only the three powers of the current visitor. The GPU picks the
// impressions for this beat, even if several powers fire together.
const codes = Object.keys(signs)
export function impressions(powers, cues) {
  return cues
    .map(({ code, fire, ward, breath }) => ({
      index: powers.indexOf(code),
      code,
      lit: Boolean(breath || fire.some(Boolean) || ward.some(Boolean)),
    }))
    .filter((item) => item.index >= 0 && signs[item.code])
}
export const winding = (code) => (codes.indexOf(code) + 1) * 0.324
export function seals(scene) {
  const size = 160
  let canvas,
    printed,
    pending = []
  const ink = {
    sheet: { value: null },
    hue: { value: new T.Color() },
    marks: { value: new T.Vector3() },
    age: { value: 0 },
  }
  function print(powers) {
    const stamp = powers.join('|')
    if (stamp === printed) return
    printed = stamp
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.width = size * 3
      canvas.height = size
      ink.sheet.value = new T.CanvasTexture(canvas)
    }
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, size * 3, size)
    ctx.save()
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.lineWidth = 1.38
    ctx.strokeStyle = '#fff'
    ctx.scale(size / 24, size / 24)
    for (const id of powers) {
      if (signs[id]) ctx.stroke(new Path2D(signs[id]))
      ctx.translate(24, 0)
    }
    ctx.restore()
    ink.sheet.value.needsUpdate = true
  }
  const stamps = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: ink,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform vec3 marks;
        uniform float age;
        varying vec2 mark;
        varying float seal, dim, strength;
        void main(){
          mark=uv*2.-1.;
          seal=float(gl_InstanceID);
          float code=marks[gl_InstanceID];
          dim=abs(code);
          float side=seal==0.?0.:seal==1.?-1.:1.;
          float t=age-seal*.104;
          float arrival=smoothstep(.04,.31,t);
          strength=arrival*(1.-smoothstep(.72,1.14,t))*step(.01,dim);
          float span=(.43+.64*arrival)*(1.-.225*abs(side));
          vec3 center=vec3(side*(.76+.174*arrival), 2.64-.34*abs(side)+.19*min(t,1.), .495+.13*arrival);
          vec3 here=center+vec3(position.xy*span,.0);
          gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);
        }`,
      fragmentShader: `
        uniform sampler2D sheet;
        uniform vec3 hue;
        uniform float age;
        varying vec2 mark;
        varying float seal, dim, strength;
        void main(){
          float r=length(mark);
          if(r>1.||strength<.005) discard;
          vec2 uv=clamp(.5+.731*mark,.0,1.);
          float leaf=texture2D(sheet,vec2((seal+uv.x)/3.,uv.y)).a;
          float a=atan(mark.y,mark.x)+age*(seal==1.?-.52:.54);
          float beam=pow(.5+.5*cos(a*8.),7.);
          float w=clamp(fwidth(r),.001,.082);
          float border=1.-smoothstep(.009,.015+w,abs(r-.692));
          float fringe=1.-smoothstep(.005,.012+w,abs(r-.809));
          float studs=smoothstep(.51,.91,cos(a*36.));
          float rays=exp(-19.*abs(r-.767))*beam;
          float gilt=border*.72+fringe*(.29+studs*.67)+rays;
          float glow=exp(-6.*abs(r-.687));
          float wash=1.-smoothstep(.64,.73,r);
          vec3 metal=mix(hue,vec3(1.,.693,.287),.64);
          vec3 color=vec3(.006,.011,.029)+metal*(gilt+.19*glow)*1.76*dim;
          color+=mix(hue,vec3(1.,.93,.74),.74)*leaf*(1.63+beam*.82)*dim;
          float coverage=clamp(.89*wash+gilt+glow*.52+leaf,0.,1.);
          gl_FragColor=vec4(color,coverage*strength);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
    3,
  )
  stamps.visible = false
  stamps.frustumCulled = false
  stamps.renderOrder = 4
  stamps.name = 'Sceaux des dons'
  scene.add(stamps)
  return {
    strike(run, color) {
      ink.marks.value.setScalar(0)
      ink.hue.value.set(color)
      const hits = impressions(run.powers, run.result.cues)
      for (const { index, lit } of hits) ink.marks.value.setComponent(index, lit ? 1 : 0.372)
      pending = hits.length ? run.powers : []
    },
    update(age) {
      stamps.visible = pending.length > 0 && age < 1.36
      if (!stamps.visible) return
      print(pending)
      ink.age.value = age
    },
    dispose() {
      ink.sheet.value?.dispose()
    },
  }
}
