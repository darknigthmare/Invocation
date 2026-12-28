import * as T from 'three'
import { markMembrane } from './subsurface.js'

const { PI, sin, cos, abs } = Math
export const bark = 22,
  lamina = 24,
  skin = 26,
  gills = 28,
  lichen = 30

// UV y always runs into the tip. Use physical cuts along the silhouette
// and filtered vein pairs in the interior, even on a low resolution leaf.
export function leaf(c, parent, color, start, tip, width, roll = 0, serrated = false, arch = 0.05) {
  const base = new T.Vector3(...start)
  const delta = new T.Vector3(...tip).sub(base)
  const axis = delta.clone().normalize()
  const side = new T.Vector3(-axis.y, axis.x, 0)
  if (side.lengthSq() < 1e-8) side.set(1, 0, 0)
  side.normalize().applyAxisAngle(axis, roll)
  const curve = new T.Vector3().crossVectors(side, axis)
  const p = new T.Vector3()
  const geo = c.panel(6, serrated ? 16 : 9, (u, v) => {
    const blade = sin(PI * v ** 0.839) ** 0.872
    const x = (u - 0.5) * 2
    const widthAt = width * blade * (serrated ? 0.938 + 0.138 * cos(PI * v * 16) : 1)
    const z = blade * (arch + width * (0.187 * abs(x) + 0.123 * x * sin(v * 9.728)))
    return p
      .copy(base)
      .addScaledVector(delta, v)
      .addScaledVector(side, widthAt * x)
      .addScaledVector(curve, z)
      .toArray()
  })
  markMembrane(geo)
  c.bake(parent, geo, color, false, lamina)
}

// The underside and cap share their rim curve so bright light cannot
// shine through a crack. Set before the parent's merge and flexion.
export function fungus(c, g, base, r, h, tint, lean = 0, spots = 0, small = false) {
  const n = small ? 12 : 32
  const ripple = (a) => 1 + 0.051 * cos(5 * a + 0.11) + 0.017 * sin(11 * a + 0.732)
  const mould = (a, k, y) => {
    const x = r * k * sin(a) * ripple(a),
      z = r * k * cos(a) * ripple(a)
    y += r * k * k * (0.084 * cos(a * 3) + 0.036 * sin(a * 7))
    return [base[0] + x * cos(lean) - y * sin(lean), base[1] + x * sin(lean) + y * cos(lean), base[2] + z]
  }
  const cap = (u, v) => {
    const a = PI * u * 2
    const theta = PI * 0.5 * v
    return mould(a, sin(theta), h * cos(theta) ** 1.39)
  }
  c.bake(g, c.panel(n, small ? 5 : 12, cap), tint, false, skin)
  const underside = c.panel(n, small ? 3 : 6, (u, v) => mould(2 * PI * u, 1 - v, -sin(v * PI) * h * 0.211))
  markMembrane(underside)
  c.bake(g, underside, 0xd4b989, false, gills)
  if (!small) {
    for (let j = 0; j < 36; j++) {
      const a = (j * PI) / 18
      const blade = c.panel(2, 7, (u, v) => {
        const k = 0.12 + v * 0.853
        return mould(a + (u - 0.5) * 0.11, k, -sin(k * PI) * (h * 0.211 + r * 0.076 * sin(PI * u)))
      })
      markMembrane(blade)
      c.bake(g, blade, j % 3 ? 0xd4b988 : 0xab865e, false, gills)
    }
  }
  for (let j = 0; j < spots; j++) {
    const u = j * 0.61803,
      v = 0.11 + 0.768 * Math.sqrt((j + 0.5) / spots)
    const p = cap(u, v)
    const size = r * (0.019 + c.random() * 0.062)
    const scab = new T.SphereGeometry(1, 7, 5)
    scab
      .scale(size, size * 0.577, size * 0.844)
      .rotateX(1.38 * v)
      .rotateY(PI * 2 * u)
      .rotateZ(lean)
      .translate(...p)
    c.bake(g, scab, 0xe5d6b9)
  }
}

export function botany(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      'diffuseColor.rgb = saturate(diffuseColor.rgb);',
      `
 if(lane==11.){
   float knots=st.x*27.+.318*sin(st.y*13.+st.x*38.)+.437*grain;
   float gap=1.-smoothstep(.032,.16+fwidth(knots),abs(fract(knots)-.5));
   float aa=1.-smoothstep(.096,.526,fwidth(knots));
   float bark=.119*cos(6.283*knots)-gap*.735;
   diffuseColor.rgb*=1.+aa*bark;
 }else if(lane==12.){
   float centre=abs(2.*st.x-1.);
   float rib=1.-smoothstep(.013,.031+fwidth(centre),centre);
   float course=10.*st.y-centre*(1.72-.88*st.y)+.08*grain;
   float detail=1.-smoothstep(.047,.479,fwidth(course));
   float v=abs(fract(course)-.5);
   float vein=1.-smoothstep(.015,.052+fwidth(course),v);
   diffuseColor.rgb*=1.+rib*.48+detail*(vein*.32+.073*cos(6.283*course))-.397*centre*centre;
 }else if(lane==13.||lane==14.){
   float ridge=st.x*(lane==14.?68.:39.)+.164*grain+.082*sin(st.y*8.);
   float show=1.-smoothstep(.083,.471,fwidth(ridge));
   diffuseColor.rgb*=1.+(lane==14.?.37:.157)*show*sin(6.283*ridge)*st.y;
 }else if(lane==15.){
   diffuseColor.rgb*=.79+.438*grain;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.331,.369,.126),smoothstep(.579,.746,grain)*.538);
 }
 diffuseColor.rgb = saturate(diffuseColor.rgb);
 `,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `
 if(lane>=11.&&lane<=15.){
    roughnessFactor=lane==13.?.284:lane==12.?.426:lane==15.?.879:.725;
    roughnessFactor+=.201*(grain-.5);
    metalnessFactor=.016;
 }
 #include <lights_physical_fragment>
 `,
    )
}
