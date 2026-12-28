import { reflectedRoom, reflectedSkin } from './radiosity.js'
import { atmosphere } from './cumulus.js'
import { emulsion } from './direction.js'

// Store micro-height separately, so a change of exposure cannot flatten a carving.
const scans = `
  ${reflectedRoom}
  uniform highp sampler2DArray pigmentBank,reliefBank;
  uniform vec4 squall,season;
  uniform sampler2D oldVault;
  struct Quarry { vec3 base; vec2 slope; float occlusion; float height; float rough; };
  Quarry specimen(vec2 coords,float layer){
    vec4 c=texture(pigmentBank,vec3(coords,layer));
    vec4 m=texture(reliefBank,vec3(coords,layer));
    return Quarry(c.rgb,(m.rg-.5)*2.,m.a,c.a,m.b);
  }
  vec3 toolMark(vec3 n,vec3 p,vec2 coord,vec2 slope){
    vec3 dp1=dFdx(p),dp2=dFdy(p);
    vec3 r=cross(dp2,n),s=cross(n,dp1);
    vec2 a=dFdx(coord),b=dFdy(coord);
    vec3 t=r*a.x+s*b.x,u=r*a.y+s*b.y;
    float inv=inversesqrt(max(1.e-13,max(dot(t,t),dot(u,u))));
    return (t*slope.x+u*slope.y)*inv;
  }
  vec3 tarnish(vec3 col,float weight){
    float grey=dot(col,vec3(.2126,.7152,.0722));
    return mix(col,vec3(grey)*vec3(1.034,.973,.927),weight);
  }
  vec3 vaultReflection(vec3 direction){
    vec2 screen=vec2(atan(direction.z,direction.x)*.15915494+.5,
                     asin(clamp(direction.y,-1.,1.))*.31830989+.5);
    return min(texture2D(oldVault,screen).rgb,vec3(5.));
  }
`

const strata = `
  varying vec3 oldMapPosition,oldMapNormal;
  uniform vec3 oldStock;
  void absorbLayer(vec3 localPoint,vec2 uv,float weight,vec3 normal,float layer,
                 inout vec3 detail,inout vec3 reflectance,inout vec3 pores) {
    Quarry q=specimen(uv,layer);
    detail+=toolMark(normal,localPoint,uv,q.slope)*weight;
    reflectance+=q.base*weight;
    pores+=vec3(q.height,q.rough,q.occlusion)*weight;
  }
`
const stain = `
  {
    vec3 lumber=oldMapPosition*oldStock.y;
    vec3 facets=abs(oldMapNormal);
    facets*=facets;
    facets*=facets;
    facets/=max(.00001,facets.x+facets.y+facets.z);
    vec3 reliefVector=vec3(0.),pigment=vec3(0.),channels=vec3(0.);
    absorbLayer(-vViewPosition,lumber.zy,facets.x,normal,oldStock.x,reliefVector,pigment,channels);
    absorbLayer(-vViewPosition,lumber.xz,facets.y,normal,oldStock.x,reliefVector,pigment,channels);
    absorbLayer(-vViewPosition,lumber.xy,facets.z,normal,oldStock.x,reliefVector,pigment,channels);
    float patina=clamp(.24+(channels.y-.51)*.65+(.88-channels.z)*2.1-.33*channels.x,0.,1.);
    float wet=squall.x;
    float grainMask=clamp(dot(pigment,vec3(3.2,5.6,2.1)),.16,1.52);
    vec3 aged=tarnish(diffuseColor.rgb,.37);
    float coating=oldStock.z;
    if(oldStock.x==2.){
      // Iron oxide and verdigris break the conducting surface.
      vec3 oxide=mix(vec3(.026,.062,.047),pigment*.76,smoothstep(.04,.27,pigment.r));
      float crust=smoothstep(.22,.58,patina);
      aged=aged*vec3(.79,.76,.73)*(.69+grainMask*.31);
      aged=mix(aged,oxide,.74*crust);
      metalnessFactor*=1.-.84*crust;
      roughnessFactor=mix(roughnessFactor,channels.y,.14+.61*crust);
    }else if(oldStock.x==4.){
      // The sampling coordinates belong to the bind surface. Nods and
      // breathing carry the same pore and vein pattern along the skin.
      float pits=1.-smoothstep(.51,.89,channels.z);
      float marbling=sin(lumber.y*7.+sin(lumber.z*11.)*1.3+1.6*channels.x);
      float thread=1.-smoothstep(.02,.07+fwidth(marbling),abs(marbling));
      aged*=vec3(1.17,1.08,1.02)*(.93+.54*grainMask);
      aged=mix(aged,vec3(.041,.011,.014),.47*pits+.19*thread);
      roughnessFactor=clamp(.41*roughnessFactor+.52*channels.y-.096*wet+.16*pits,.16,.82);
    } else {
      aged*=.54+.34*grainMask;
      aged=mix(aged,pigment,.138);
      roughnessFactor=mix(roughnessFactor,channels.y,.33);
    }
    roughnessFactor=clamp(roughnessFactor-.083*wet*channels.x,.075,.94);
    normal=normalize(normal+reliefVector*(.352+wet*.208)*coating);
    float occlusion=clamp(1.35*channels.z-.353,.13,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,aged*mix(occlusion,1.,oldStock.x==4.?.36:0.),coating);
  }
`

export function stock(material) {
  const kind = material.userData.rock
  if (kind === 'skin') return [4, 2.73, 0.98]
  if (kind === 'wax') return [1, 3.54, 0.18]
  if (kind === 'bone') return [1, 1.43, 0.74]
  if (kind === 'stone') return [0, 0.83, 0.94]
  if (kind === 'frame' || material.metalness > 0.54) return [2, 1.48, 0.93]
  if (kind === 'wood') return [3, 0.78, 0.9]
  if (kind === 'shell') return [1, 0.62, 0.48]
  if (material.transmission > 0 || material.opacity < 0.51) return [0, 1.1, 0.08]
  return [1, 0.96, material.map ? 0.29 : 0.67]
}

// Run after the specialised hook. Expression, thin-film scattering and
// local animation are all computed from the original shader.
export function engrave(shader, uniforms, material, dark = true) {
  const tone = '#include <tonemapping_fragment>'
  Object.assign(shader.uniforms, uniforms)
  if (shader.fragmentShader.includes('ABYSS_WEATHER'))
    shader.fragmentShader = atmosphere + shader.fragmentShader
  if (!dark) return
  let source = shader.fragmentShader
  if (material.userData.rock === 'halo') {
    // Sprites bypass tone mapping. Keep a little breathing light on the
    // lash and let the environment light the eye itself.
    shader.fragmentShader = source.replace(
      '#include <opaque_fragment>',
      'diffuseColor.a*=.093;\n#include <opaque_fragment>',
    )
    return
  }
  const pbr =
    material.isMeshStandardMaterial &&
    source.includes('#include <lights_physical_fragment>') &&
    shader.vertexShader.includes('#include <project_vertex>')
  if (pbr) {
    const type = stock(material)
    shader.uniforms.oldStock = { value: type }
    shader.vertexShader = `varying vec3 oldMapPosition,oldMapNormal;
      ${shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        oldMapNormal=normal;
        oldMapPosition=position;
        #ifdef USE_INSTANCING
          oldMapPosition=(instanceMatrix*vec4(position,1.)).xyz;
          mat3 oldBasis=mat3(instanceMatrix);
          oldMapNormal=oldBasis*(normal/max(vec3(1.e-9),vec3(dot(oldBasis[0],oldBasis[0]),
            dot(oldBasis[1],oldBasis[1]),dot(oldBasis[2],oldBasis[2]))));
        #endif
        #include <project_vertex>`,
      )}`
    source = source.replace('#include <lights_fragment_end>', reflectedSkin)
    source =
      strata +
      source.replace('#include <lights_physical_fragment>', stain + '\n#include <lights_physical_fragment>')
  }
  const panel = material.userData.rock
  if (material.isMeshBasicMaterial && material.map && ['seal', 'cloth', 'rose'].includes(panel)) {
    const veil =
      panel === 'seal'
        ? `
      diffuseColor.rgb*=vec3(.39,.27,.15)*(.23+.91*dirt.height);
      diffuseColor.a*=.37+.61*dirt.occlusion;`
        : panel === 'rose'
          ? `
      vec3 glass=diffuseColor.rgb;
      float lead=dot(glass,vec3(.26,.64,.10));
      vec3 frosted=mix(vec3(.081,.16,.154),vec3(.96,.88,.74),min(1.,lead*1.19));
      frosted*=mix(.43,1.0,dirt.occlusion)*(.49+.85*dirt.height);
      diffuseColor.rgb=mix(glass,frosted*lead,.64)*vec3(.62,.67,.59);
      diffuseColor.rgb*=.72+.57*season.x-.24*squall.y;`
          : `
      diffuseColor.rgb=tarnish(diffuseColor.rgb,.71)*(.157+.54*dirt.height);
      diffuseColor.a*=.72+.27*dirt.occlusion;`
    source = source.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      #ifdef ABYSS_SURFACE
        Quarry dirt=specimen(vMapUv*vec2(1.64,1.33),5.);
        ${veil}
      #endif`,
    )
  }
  if (pbr || source.includes('ABYSS_SURFACE') || source.includes('ABYSS_WEATHER'))
    source = '#define ABYSS_SURFACE 1\n' + scans + source
  if (source.includes(tone)) {
    source =
      emulsion +
      source.replaceAll(
        tone,
        `
      #ifdef TONE_MAPPING
        gl_FragColor.rgb=abyssPrint(gl_FragColor.rgb);
      #endif
      ${tone}`,
      )
  }
  shader.fragmentShader = source
}
