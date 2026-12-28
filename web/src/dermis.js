import * as T from 'three'

// A tile of recessed follicles and wrinkles. XY store a tangent-space
// normal, B the pore cavity, A the film that survives between the pits.
// Wrap all neighbours before differencing: no normal seam at a UV wrap.
export function dermalField(n = 256) {
  let s = 2957
  const noise = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
  const wrap = (x, y) => ((x + n) % n) + n * ((y + n) % n)
  const height = new Float32Array(n * n)
  const out = new Uint8Array(4 * n * n)
  const byte = (v) => Math.round(255 * T.MathUtils.clamp(v, 0, 1))
  const tau = 2 * Math.PI
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = y * n + x,
        u = (tau * x) / n,
        v = (tau * y) / n
      const warp = Math.cos(v * 5 + Math.sin(7 * u)) + 0.48 * Math.sin(u * 11 + v)
      const flow = Math.sin(9 * v + 2 * warp + 0.43 * Math.cos(u * 6))
      height[k] = 0.1 * flow + 0.05 * Math.sin(23 * u + 1.4 * warp) + 0.075 * noise()
    }
  for (let i = 0; i < 0.035 * n * n; i++) {
    const x = Math.floor(noise() * n),
      y = Math.floor(noise() * n)
    const r = 0.78 + 1.71 * noise(),
      depth = 0.32 + 0.63 * noise()
    for (let j = -4; j <= 4; j++)
      for (let k = -4; k <= 4; k++) {
        const d2 = (k * k + j * j) / (r * r)
        if (d2 > 2.6) continue
        height[wrap(x + k, y + j)] += depth * (0.12 * Math.exp(-4 * (d2 - 1) ** 2) - Math.exp(-2.77 * d2))
      }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      const dx = height[wrap(x - 1, y)] - height[wrap(x + 1, y)]
      const dy = height[wrap(x, y - 1)] - height[wrap(x, y + 1)]
      const norm = 1 / Math.hypot(dx, dy, 1)
      const cavity = Math.max(
        0,
        0.25 *
          (height[wrap(x - 2, y)] +
            height[wrap(x + 2, y)] +
            height[wrap(x, y - 2)] +
            height[wrap(x, y + 2)]) -
          height[k],
      )
      out[k * 4] = byte(0.5 + 0.5 * norm * dx)
      out[k * 4 + 1] = byte(0.5 + 0.5 * norm * dy)
      out[k * 4 + 2] = byte(1 - 0.84 * cavity)
      out[k * 4 + 3] = byte(0.61 + height[k] * 1.18)
    }
  return out
}

let texture,
  references = 0
export function microSurface(material) {
  if (!texture) {
    texture = new T.DataTexture(dermalField(), 256, 256, T.RGBAFormat)
    texture.name = 'Épiderme · normale, cavités, film'
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.magFilter = T.LinearFilter
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
  }
  references++
  material.normalMap = texture
  function release() {
    material.removeEventListener('dispose', release)
    references--
    if (!references) texture.dispose()
  }
  material.addEventListener('dispose', release)
}

export function paintDermis(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <roughnessmap_fragment>',
      `
   #include <roughnessmap_fragment>
   vec2 weave=mix(vec2(1.71,1.),vec2(.65,3.),fur);
   if(lane==2.)weave=vec2(2.2,.3);
   if(lane==4.)weave=vec2(.91,2.4);
   vec4 follicle=texture2D(normalMap,st*weave);
   float hollow=follicle.b;
   diffuseColor.rgb*=mix(.32+.68*hollow,.94+.06*hollow,step(.5,lane));
   roughnessFactor=clamp(roughnessFactor+.23*(.58-follicle.a),.11,.96);
 `,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `
   vec2 fibre=(2.*follicle.xy-1.)*normalScale;
   fibre*=lane==2.?vec2(.46,.13):lane==4.?vec2(.43,.39):vec2(.68);
   if(fur>.5){
     float f=11.*st.x+.17*sin(5.5*st.y+4.*grain);
     float show=1.-smoothstep(.1,.42,fwidth(f));
     fibre.x+=.56*cos(6.283*f)*show;
     fibre.y*=.36;
   }
   #if defined(ABYSS_SURFACE) && defined(REPTILE)
     // Overlapping shields. Taper each course before it undersamples. The
     // recessed lip is also less glossy than its polished central ridge.
     vec2 grid=st*vec2(32.,17.);
     grid+=.129*vec2(sin(grid.y*.98),cos(grid.x*.763))+.114*(grain-.5);
     float show=(1.-smoothstep(.13,.74,max(fwidth(grid.x),fwidth(grid.y))))*(1.-step(.5,lane));
     grid.x+=.5*mod(floor(grid.y),2.);
     vec2 cell=fract(grid)-.5;
     float rim=length(cell*vec2(1.,.884));
     float marginal=smoothstep(.336,.479,rim);
     float seam=sin(3.14159*smoothstep(.269,.5,rim));
     float polish=1.-marginal;
     fibre=fibre*.8+cell*(.27+.79*seam)*show;
     roughnessFactor=clamp(roughnessFactor+show*(.16*marginal-.13*polish),.16,.74);
     diffuseColor.rgb*=1.+show*(.186*polish-.565*marginal);
   #endif
   normal=normalize(tbn*vec3(fibre,sqrt(max(.05,1.-dot(fibre,fibre)))));
 `,
    )
}
