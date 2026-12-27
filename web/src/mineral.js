import * as T from 'three'

// Companion to hall-art's seamless height field. Red is cavity occlusion,
// green perceptual roughness, blue the fraction of clean metal on an alloy,
// alpha the relief height. The normal and pigment use the same coordinates.
export function weathering(field) {
  const { data, width: n, height } = field.image
  if (height !== n || (n & (n - 1)) !== 0 || !n) throw new RangeError('Square power-of-two surface required')
  const mask = n - 1
  const at = (x, y) => data[((y & mask) * n + (x & mask)) * 4 + 3] / 255
  const orm = new Uint8ClampedArray(data.length)
  for (let i = 0; i < n * n; i++) {
    const x = i & mask,
      y = Math.floor(i / n)
    const h = at(x, y)
    let cavity = 0
    // Compare opposing horizons at three scales. Broad slopes stay open.
    for (let d = 1; d <= 16; d *= 4) {
      const u = at(x + d, y) + at(x - d, y) - 2 * h,
        v = at(x, y + d) + at(x, y - d) - 2 * h
      cavity += Math.max(0, u, v) / Math.sqrt(d)
    }
    const pits = Math.min(0.57, cavity * 0.91)
    const oxidation = Math.min(1, Math.max(0, (0.39 - h) * 4.7 + pits))
    orm[4 * i] = 255 * (1 - pits)
    orm[4 * i + 1] = 255 * (0.72 - h * 0.49 + 0.58 * pits)
    orm[4 * i + 2] = 255 * (1 - 0.83 * oxidation)
    orm[4 * i + 3] = 255 * h
  }
  const map = new T.DataTexture(new Uint8Array(orm.buffer), n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return { value: map }
}

export const mineralSurface = `
  uniform sampler2D finishMap;
  // Reconstruct tangent and bitangent from the actual projected coordinates.
  // Local mappings rotate with doors, cargo and furniture.
  vec3 stoneNormal(vec3 p,vec3 N,vec2 uv,vec2 slope,float depth){
    vec3 n=normalize(N);
    vec3 dy=cross(dFdy(p),n), dx=cross(n,dFdx(p));
    vec2 s=dFdx(uv),t=dFdy(uv);
    vec3 tangent=dy*s.x+dx*t.x;
    vec3 bitangent=dy*s.y+dx*t.y;
    float inv=inversesqrt(max(1.e-16,max(dot(tangent,tangent),dot(bitangent,bitangent))));
    return normalize(n+(tangent*slope.x+bitangent*slope.y)*inv*depth);
  }
  // Direct reflection from the broad key light. Schlick Fresnel, GGX
  // distribution and correlated visibility, all in linear light.
  vec3 finishLobe(vec3 N,vec3 V,vec3 L,vec3 albedo,vec4 orm,bool metal){
    vec3 H=normalize(V+L);
    float nl=max(0.,dot(N,L)),nv=max(.04,dot(N,V));
    float nh=clamp(dot(N,H),0.,1.),vh=clamp(dot(V,H),0.,1.);
    float a=clamp(orm.g+(metal?-.065:.086),.22,.93);
    float a2=a*a*a*a,den=1.+nh*nh*(a2-1.);
    float D=a2/(3.14159265*den*den);
    float g=.5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
    vec3 f0=mix(vec3(.037),min(albedo,vec3(.94)),metal?orm.b:0.);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
    return min(vec3(1.6),D*g*F*nl)*orm.r;
  }
`
