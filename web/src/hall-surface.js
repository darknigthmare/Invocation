import { mineralSurface, weathering } from './mineral.js'
import { mirrorSurface, registerPlane } from './planar.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { marble } from './hall-art.js'

// The fourth tint component carries a constant finish for each object.
// The shader shares one batch for all paints and needs no texture atlas.
const finishes = {
  PAVING: 1,
  MASONRY: 2,
  GILT: 3,
  TIMBER: 4,
  WAX: 5,
  LEATHER: 6,
  VIAL: 7,
  CRYSTAL: 8,
  LABEL: 9,
  COLLAR: 10,
}

// Small lights are baked per vertex. A single shader adds moving light and
// view-dependent reflections, including the image cast by the rose window.
export function surfaces(scene, rand, time, magic, daylight, slope) {
  const sources = [],
    solid = new Map()
  scene.userData.diffusion = {
    lower: [-9.17, 0, -6.37],
    upper: [9.17, 8.85, 6.37],
    blocks: [
      [-9.17, 0, -0.12, -4.82, 5.97, 0.12],
      [4.82, 0, -0.12, 9.17, 5.97, 0.12],
    ],
    wall: [0.47, 0.38, 0.31],
    fixtures: sources,
  }
  function light(x, y, z, color, intensity, reach) {
    sources.push({ x, y, z, tint: new T.Color(color).multiplyScalar(intensity), reach2: reach * reach })
  }
  function put(g, coating, x, y, z, rotation = null, strength = 1) {
    const tint = new T.Color(coating.color ?? coating).multiplyScalar(strength)
    const kind = finishes[coating.finish] ?? 0
    // Preserve local coordinates and physical face dimensions in the batch.
    const { position, normal, uv } = g.attributes
    const { width, height, depth } = g.parameters
    const dimensions = new T.BufferAttribute(new Float32Array(uv.count * 2), 2)
    const colors = new T.BufferAttribute(new Float32Array(uv.count * 4), 4)
    for (let i = 0; i < uv.count; i++) {
      colors.setXYZW(i, tint.r, tint.g, tint.b, kind)
      if (g.type === 'BoxGeometry') {
        dimensions.setXY(
          i,
          Math.abs(normal.getX(i)) > 0.65 ? depth : width,
          Math.abs(normal.getY(i)) > 0.65 ? depth : height,
        )
      } else if (g.type === 'PlaneGeometry') dimensions.setXY(i, width, height)
      else if (kind === finishes.WAX) {
        uv.setXY(i, 0.5, Math.min(0.95, position.getY(i) / height + 0.5))
        dimensions.setXY(i, 1, height)
      } else {
        if (kind !== finishes.LABEL) uv.setXY(i, 0.5, 0.5)
        dimensions.setXY(i, 1, 1)
      }
    }
    g.setAttribute('dimensions', dimensions)
    g.setAttribute('tint', colors)
    if (rotation) g.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2])
    g.translate(x, y, z)
    // Batch nearby objects together, preserving visibility culling when
    // facing a wall or a shelf instead of drawing the whole building.
    const cell = [x, y, z].map((v) => Math.floor(v / 3.5)).join(',')
    if (!solid.has(cell)) solid.set(cell, [])
    solid.get(cell).push(g)
    return g
  }
  function finish(glass) {
    function litGeometry(list) {
      for (const g of list) {
        if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      }
      const geo = mergeGeometries(list)
      list.length = 0
      const { position, normal } = geo.attributes
      const lighting = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
      const n = new T.Vector3(),
        p = new T.Vector3(),
        irradiance = new T.Color()
      for (let i = 0; i < position.count; i++) {
        n.fromBufferAttribute(normal, i)
        p.fromBufferAttribute(position, i)
        const { x, y, z } = p
        const sky = (0.42 + 0.28 * n.y + 0.18 * n.z) * (0.8 + 0.2 * Math.min(y, 1))
        irradiance.setRGB(sky * 0.32, sky * 0.48, sky * 0.7)
        for (const s of sources) {
          const dx = s.x - x,
            dy = s.y - y,
            dz = s.z - z
          const d2 = dx * dx + dy * dy + dz * dz
          if (d2 >= s.reach2) continue
          const lambert = Math.max(0, (dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(d2 + 0.0001))
          const f = ((0.12 + lambert) * (1 - d2 / s.reach2) ** 2) / (d2 + 0.24)
          irradiance.r += s.tint.r * f
          irradiance.g += s.tint.g * f
          irradiance.b += s.tint.b * f
        }
        lighting.setXYZ(i, irradiance.r, irradiance.g, irradiance.b)
      }
      geo.setAttribute('irradiance', lighting)
      return geo
    }
    const field = marble(rand)
    const m = new T.ShaderMaterial({
      defines: finishes,
      uniforms: {
        ...registerPlane(scene, 0),
        stone: { value: field },
        finishMap: weathering(field),
        glass: { value: glass },
        time,
        magic,
        daylight,
        slope,
      },
      vertexShader: `
        attribute vec3 irradiance;
        attribute vec4 tint;
        attribute vec2 dimensions;
        varying vec3 pos, norm, light;
        varying vec4 base, panel;
        void main(){
          pos=position; norm=normal;
          panel=vec4(uv,dimensions);
          light=irradiance; base=tint;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 pos, norm, light;
        varying vec4 base, panel;
        uniform sampler2D stone, glass;
        ${mirrorSurface}
        ${mineralSurface}
        uniform float time, magic, daylight;
        uniform vec2 slope;

        // A broad reflection from stone, a smaller, hotter highlight on gilt.
        float gloss(vec3 spot, vec3 n, vec3 eye, float metal) {
          vec3 ray=spot-pos;
          vec3 h=normalize(normalize(ray)+eye);
          float spec=pow(max(0.,dot(n,h)),32.);
          return spec*(1.+metal*spec*spec*8.)/(1.+.13*dot(ray,ray));
        }

        // Height derivatives in the tangent plane, including the bevel cut
        // into each individual block. Works on vertical faces and paving.
        vec3 relief(vec3 n, float height) {
          vec3 dx=dFdx(pos), dy=dFdy(pos);
          vec3 x=cross(dy,n), y=cross(n,dx);
          float area=dot(dx,x);
          vec3 gradient=dFdx(height)*x+dFdy(height)*y;
          return normalize(max(abs(area),.0000001)*n-sign(area)*gradient);
        }

        vec3 throughRose(vec2 xy, float blur) {
          vec2 uv=xy/3.58+.5;
          vec4 pane=textureLod(glass,uv,blur);
          return pane.rgb*pane.a*(1.-smoothstep(1.6,1.79,length(xy)));
        }

        void main(){
          vec3 eye=normalize(cameraPosition-pos);
          float dist=length(cameraPosition-pos);
          vec3 n=normalize(norm);
          int kind=int(base.a+.5);
          #ifdef ABYSS_SURFACE
            // The dark stage supplies fitted replacement sleeves and pools.
            if(kind==WAX||kind==COLLAR)discard;
          #endif
          if(kind==COLLAR)kind=0;
          bool floorTile=kind==PAVING, block=kind==MASONRY;
          bool metal=kind==GILT, timber=kind==TIMBER, leather=kind==LEATHER, vial=kind==VIAL;
          float polish=metal ? 1. : (vial ? .86 : (timber || leather ? .12 : 0.));
          vec2 uv=abs(n.y)>.62 ? pos.xz : (abs(n.x)>.65 ? pos.zy : pos.xy);
          vec4 stonework=texture2D(stone,uv*.43);
          vec4 detail=texture2D(stone,uv*1.77+stonework.b*.025);
          float grain=stonework.b+.65*(detail.b-.58);
          vec2 edge=(.5-abs(panel.xy-.5))*panel.zw;
          float seam=min(edge.x,edge.y);
          float chipped=clamp(.65+grain*1.45,.65,1.8);
          float radius=(floorTile ? .009 : (block ? .018 : .004))*chipped;
          float bevel=1.-smoothstep(0.,radius,seam);
          float height=mix(.003,.00054,polish)*grain-.45*radius*bevel;
          vec3 normal=relief(n,height);
          vec4 orm=texture2D(finishMap,uv*.43);
          vec2 slopeXY=stonework.rg-.5+.39*(detail.rg-.5);
          normal=stoneNormal(pos,normal,uv,slopeXY,floorTile?.16:block?.48:metal?.08:.23);
          float cavity=orm.r*(.81+.19*smoothstep(.0,.32,orm.a));
          vec3 moonlight=mix(vec3(.16,.53,1.),vec3(.76,.97,1.),daylight);
          vec3 firelight=vec3(1.,.43,.13);
          #ifdef ABYSS_SURFACE
            vec2 cut=uv*(metal?1.63:timber?.87:leather?2.16:.51);
            vec2 drift=normalize(eye).xy*.007;
            float layer=metal?2.:timber?3.:leather?4.:floorTile?0.:1.;
            vec4 brim=texture(pigmentBank,vec3(cut,layer));
            Quarry scan=specimen(cut+(brim.a-.5)*drift,layer);
            Quarry scale=specimen(uv*.33+stonework.rg*.11,5.);
            float pool=smoothstep(.33,.66,.42*scan.height+.58*stonework.b);
            float wetness=clamp(.19+pool*.34+squall.x*(floorTile?.51:.16),0.,1.);
            float mould=smoothstep(.23,.66,scale.height*.49+detail.g*.36+(.8-scale.occlusion)*.76);
            mould*=.77*exp(-abs(pos.y-.24)*.67)+.21*bevel;
            normal=normalize(normal+toolMark(normal,pos,cut,scan.slope)*(metal?.54:floorTile?.61:.85));
            orm.g=clamp(scan.rough*(metal?.38:timber?.73:1.)-wetness*.32+.081,.12,.98);
            cavity*=clamp(1.43*scan.occlusion-.44,.17,1.);
            moonlight=mix(vec3(.23,.48,.56),vec3(.73,.88,.87),daylight);
            firelight=vec3(1.,.495,.19);
          #endif
          vec3 magiclight=vec3(1.,.055,.009);
          float flicker=.96+.025*sin(4.5*time)+.015*cos(13.*time);
          vec3 radiant=light*vec3(.58*flicker,.59+.08*flicker,.81);
          radiant+=daylight*vec3(.16,.18,.19)*(.6+.4*n.y);
          vec3 center=pos-vec3(0.,1.15,0.);
          radiant+=magiclight*magic*7.0/(.48+dot(center,center));

          // Direct transmission and its moving footprint share the same ray
          // as the dust shafts, projected back onto the real stained glass.
          vec2 footprint=pos.xy-vec2(0.,4.04)-(pos.z+6.02)*slope;
          float sun=max(0.,dot(normal,normalize(-vec3(slope,1.))));
          float opening=1.-smoothstep(1.6,2.4,length(footprint));
          if(opening>0. && sun>0.) {
            vec3 caustic=throughRose(footprint,3.8);
            radiant+=(moonlight*.44+caustic*vec3(1.4,1.1,.78)*3.2)
                *sun*opening*(1.05+daylight*2.6);
          }

          vec3 albedo=base.rgb*max(.16,grain*1.43-.12);
          #ifdef ABYSS_SURFACE
            // Darker away from openings, with warm falloff around actual votives.
            radiant*=vec3(.51,.56,.58)*(.81+.24*season.x);
            if(kind==0||block||floorTile){
              float tonal=clamp(dot(scan.base,vec3(.96,2.4,.36)),.18,1.3);
              vec3 fleck=tarnish(scan.base,.74)*vec3(.83,.94,.88);
              albedo=mix(tarnish(albedo,.81)*(.31+tonal),fleck,block?.33:floorTile?.48:.12);
              if(floorTile)albedo*=1.33-pool*.53;
              albedo=mix(albedo,tarnish(scale.base,.3)*vec3(.33,.53,.27),mould*.77);
            }
            if(timber||leather)albedo=albedo*.23+tarnish(scan.base,.38)*.44;
            if(metal){
              float green=smoothstep(.32,.68,.44*(1.-scan.height)+.83*(1.-scan.occlusion)+.17*detail.b);
              vec3 oxide=mix(vec3(.059,.124,.091),scan.base,.28);
              albedo=mix(vec3(.27,.161,.077)*(.58+scan.height),oxide,green*.79);
              orm.b=clamp(.82-green,.11,.99);
              orm.g+=green*.28;
            }
          #endif
          if(kind==LABEL) {
            vec2 stamp=vec2(fract(4.*panel.x+.5),panel.y)-.5;
            float seal=1.-smoothstep(.035,.075,abs(length(stamp)-.235));
            float line=1.-smoothstep(.025,.055,abs(abs(stamp.y)-.38));
            albedo*=1.-.72*max(seal,line);
          }
          if(timber) {
            float rings=sin(uv.y*490.+sin(uv.x*2.+stonework.b)*9.+detail.b*13.);
            albedo*=vec3(1.6,1.83,1.74)*(.92+.19*rings);
          }
          if(leather && abs(n.x)>.95) {
            // Impressed spine border and gilded headbands.
            float band=abs(abs(panel.y-.5)-.38);
            float foil=1.-smoothstep(.004,.012,band);
            foil=max(foil,1.-smoothstep(.0012,.0038,abs(seam-.009)));
            vec2 mark=abs(panel.xy-.5);
            foil=max(foil,1.-smoothstep(.009,.027,abs(mark.x+.5*mark.y*panel.w/panel.z-.17)));
            albedo=mix(albedo,vec3(.50,.29,.135)*grain,foil);
            albedo*=.6+.4*smoothstep(.0,.015,seam);
          }

          if(metal)albedo=mix(vec3(.041,.122,.115),albedo,.5+.5*orm.b);
          vec3 left=vec3(sign(pos.x),1.,1.);
          vec3 spec=moonlight*gloss(vec3(0.,4.1,-6.),normal,eye,polish)*(1.6+daylight*1.9);
          spec+=firelight*(gloss(left*vec3(2.46,1.25,sign(pos.z)*2.02),normal,eye,polish)
                         +gloss(left*vec3(3.35,2.1,sign(pos.z)*5.1),normal,eye,polish)
                         +gloss(left*vec3(7.7,1.4,sign(pos.z)*3.),normal,eye,polish));
          spec+=magiclight*gloss(vec3(0.,.9,0.),normal,eye,polish)*(.25+magic);

          vec3 reflected=reflect(-eye,normal);
          float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
          vec3 shine=mix(vec3(.27),albedo,polish);
          vec3 finalColor=radiant*albedo*(1.-.56*polish);
          finalColor+=spec*shine*(.4+grain*grain)*(1.+fresnel)*(1.36-.61*orm.g);
          if(block||floorTile||metal||timber||leather){
            finalColor*=cavity;
            finalColor+=moonlight*finishLobe(normal,eye,normalize(vec3(0.,4.1,-6.)-pos),albedo,orm,metal)*.59;
            finalColor+=firelight*finishLobe(normal,eye,normalize(left*vec3(2.46,1.31,sign(pos.z)*2.02)-pos),albedo,orm,metal)*.57;
          }
          #ifdef ABYSS_SURFACE
            vec3 env=vaultReflection(reflected);
            float glimmer=metal?.22:(floorTile?.084*(.27+wetness):.012);
            finalColor+=(.18+.82*fresnel)*env*glimmer*scan.occlusion;
            if(metal)finalColor*=.69;
          #endif
          if(metal || vial) {
            // Dark ribs against the cool vault, warm bands at candle level.
            float y=reflected.y;
            float vault=smoothstep(.07,.22,y)*(1.-smoothstep(.62,.90,y));
            float ribs=.25+.75*smoothstep(.57,.98,cos(reflected.x*15.));
            vec3 hall=moonlight*vault*ribs*(.92+daylight*1.15)
                    +firelight*(.14+1.6*exp(-abs(y+.12)*14.));
            vec3 coat=metal ? albedo+.027 : vec3(.12);
            #ifdef ABYSS_SURFACE
              hall*=.36+.5*scan.height;
            #endif
            finalColor+=hall*(coat+fresnel*.21);
            finalColor+=bevel*.12*firelight;
            if(vial) finalColor+=albedo*(.62+fresnel*1.1);
          }
          if(floorTile || (pos.y<.10 && n.y>.95)) {
            // Reflect the rose in the polished flagstones, fragmented by
            // the normal map. Suppress it under the ritual's inscription.
            vec2 hit=pos.xy-vec2(0.,4.04)+(6.02+pos.z)*reflected.xy/max(.12,-reflected.z);
            vec3 reflection=throughRose(hit,4.7);
            float wet=clamp(grain*grain+.13,.08,.92);
            #ifdef ABYSS_SURFACE
              wet=wetness*(.38+.61*pool);
            #endif
            finalColor+=reflection*(mirrorActive?.23:1.)*wet*(floorTile ? .44 : .095)*(.45+daylight+fresnel);
            if(floorTile){
              float glossiness=smoothstep(.18,.75,wet)*(1.23-.63*orm.g);
              float f=.072+.58*pow(1.-clamp(dot(n,eye),0.,1.),3.);
              finalColor=specularPlane(finalColor,pos,normal.xz*.029,2.4-1.6*glossiness,
                                      (.57+.57*glossiness)*(f+.058)*(1.-bevel));
            }
            finalColor+=moonlight*(.025+daylight*.036)*wet*(fresnel+.13);
          }
          if(kind==CRYSTAL){
            // Luminous inlaid glass in the containment staves.
            float axis=1.-smoothstep(.0,.32,abs(dot(eye,n)-1.));
            float etch=.5+.5*cos(pos.y*36.);
            finalColor=albedo*(.48+axis*.84+etch*.15)+vec3(.07,.24,.31)*fresnel;
          }
          if(kind==WAX) {
            float distanceToWick=(.95-panel.y)*panel.w;
            float hot=exp(-19.*distanceToWick);
            finalColor=finalColor*.56+vec3(.17,.089,.043)*panel.y
                      +vec3(1.38,.46,.09)*hot*flicker;
            float transmission=exp(-distanceToWick*10.4)*(.28+.72*fresnel);
            finalColor+=vec3(.97,.341,.085)*transmission;
            finalColor*=.38+.62*smoothstep(0.,.24,panel.y);
          }
          float joint=block ? .061 : (floorTile ? .033 : .006);
          finalColor*=.45+.55*smoothstep(.001,joint,seam);
          float mist=1.-exp(-.00175*dist*dist);
          #ifdef ABYSS_SURFACE
            mist*=.58+.21*squall.z;
            vec4 bounced=bounceAt(pos,normal);
            if(kind!=CRYSTAL&&kind!=WAX) {
              finalColor*=bounced.a;
              finalColor+=bounced.rgb*(.033+.86*albedo)*(metal?.43:1.);
            }
            if(kind==WAX)finalColor*=vec3(.76,.67,.59);
            if(kind==CRYSTAL)finalColor*=.46;
          #endif
          gl_FragColor=vec4(mix(finalColor,moonlight*(.046+.043*daylight),mist),1.);
          #ifndef TONE_MAPPING
            // The pavement already has a true mirrored camera. Reserve
            // screen-space rays for metal, glass and the crystal inlays.
            if(metal)gl_FragColor.a=1.-.84*(1.-smoothstep(.24,.74,orm.g));
            else if(vial||kind==CRYSTAL)gl_FragColor.a=.47;
          #endif
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    for (const list of solid.values())
      scene.add(Object.assign(new T.Mesh(litGeometry(list), m), { castShadow: true }))
  }
  return { light, put, finish }
}

// Camera-facing candle haloes, flame cores, soft light shafts and air motes.
// One draw for the whole additive pass, including animation.
export function atmospherics(scene, map, rand, time, magic) {
  const p = [],
    sizes = [],
    colors = [],
    modes = [],
    indices = [],
    uv = []
  function billboard(x, y, z, width, height, color, brightness, mode = 0) {
    const c = new T.Color(color).multiplyScalar(brightness)
    const start = p.length / 3,
      phase = rand() * 6.28
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      p.push(x, y, z)
      sizes.push(width, height)
      colors.push(c.r, c.g, c.b)
      modes.push(mode, phase)
      uv.push(u, v)
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [name, arr, k] of [
      ['position', p, 3],
      ['size', sizes, 2],
      ['tint', colors, 3],
      ['mode', modes, 2],
      ['uv', uv, 2],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(arr, k))
    }
    geo.setIndex(indices)
    const material = new T.ShaderMaterial({
      uniforms: { mask: { value: map }, time, magic },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        uniform float time, magic;
        attribute vec2 size, mode;
        attribute vec3 tint;
        varying vec2 tex;
        varying vec3 shade;
        varying float flame;
        void main() {
          float phase=mode.y;
          vec3 p=position;
          float power=1.;
          vec2 s=size;
          flame=step(3.5,mode.x);
          if(mode.x==1. || mode.x==4.){
            float flicker=sin(time*7.+phase)+.6*sin(time*13.-phase);
            s.y*=1.+.11*flicker;
            power+=.12*flicker;
            p.x+=.009*flame*flicker*uv.y*uv.y;
            // The pressure wave bends each flame away from the seal. Keep
            // its wick fixed and carry the two soft haloes with the tip.
            if(magic>0.){
              float dist=length(position.xz);
              float gust=magic*(1.-smoothstep(2.4,4.55,dist));
              float lever=mix(.41,uv.y*uv.y,flame);
              p.xz+=position.xz/max(.01,dist)*gust*.125*lever;
              p.y-=.036*gust*lever;
              power*=1.-.33*gust;
            }
          }
          if(mode.x==2.){
            p.y=mod(p.y+time*(.05+.025*phase),5.);
            p.x+=.17*sin(time*.45+phase*6.)+sin(.7*p.y);
            p.z+=.19*cos(time*.67-phase);
            power=(.60+.40*sin(phase*3.+time))*(1.-smoothstep(3.,5.,p.y));
          }
          if(mode.x==3.){
            float age=fract(position.y+time*(.45+.075*phase));
            p.y=age*(1.9+magic*1.8);
            float a=age*.8+time*.4;
            p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
            p.xz*=1.-age*.5;
            power=(.32+magic)*sin(3.14159*age);
          }
          vec4 view=modelViewMatrix*vec4(p,1.);
          view.xy+=(uv-.5)*s;
          gl_Position=projectionMatrix*view;
          tex=uv; shade=tint*power;
        }`,
      fragmentShader: `
        uniform sampler2D mask;
        varying vec2 tex;
        varying vec3 shade;
        varying float flame;
        void main(){
          float alpha=texture2D(mask,tex).a;
          if(flame>.5){
            vec2 p=vec2((tex.x-.5)*(1.36+tex.y*2.8),tex.y*2.-.93);
            alpha=1.-smoothstep(.20,1.,length(p));
          }
          #ifdef ABYSS_SURFACE
            vec3 dim=vec3(.41,.44,.38);
            if(flame>.5){
              vec2 q=vec2((tex.x-.5)*(2.18+tex.y*2.71),tex.y*2.-.91);
              float body=length(q);
              float tip=1.-smoothstep(.436,1.14,body);
              vec3 core=vec3(2.954,1.984,1.04);
              vec3 orange=vec3(1.51,.364,.089);
              dim=mix(orange,core,tip*tip);
              float oxygen=exp(-78.*(tex.y-.164)*(tex.y-.164));
              dim=mix(dim,vec3(.29,.489,1.14),oxygen*.86);
              alpha=1.-smoothstep(.5,.998,body);
            }
            gl_FragColor=vec4(shade*dim,alpha);
          #else
            gl_FragColor=vec4(shade,alpha);
          #endif
        }`,
    })
    const sprites = new T.Mesh(geo, material)
    sprites.frustumCulled = false
    sprites.renderOrder = 5
    scene.add(sprites)
    return geo
  }
  return { billboard, finish }
}

// Crossed ribbons in the dust. The vertex shader extrudes each strip from
// the rose to the floor, along the very same slope used by the projection.
export function lightShafts(scene, daylight, slope) {
  const geo = new T.BufferGeometry(),
    p = [],
    uv = [],
    indices = []
  for (const [x, w, h] of [
    [0, 1.65, 0],
    [-1.23, 0.105, -0.08],
    [-0.94, 0.32, 0.15],
    [-0.68, 0.067, 0.28],
    [-0.51, 0.09, -0.12],
    [-0.17, 0.245, 0.075],
    [0.07, 0.049, 0.18],
    [0.41, 0.15, 0.41],
    [0.77, 0.39, -0.36],
    [1.15, 0.058, 0.17],
    [1.28, 0.12, 0.02],
  ]) {
    for (const angle of [0, 1.36]) {
      const i = p.length / 3,
        a = w * Math.cos(angle),
        b = w * Math.sin(angle)
      for (const s of [-1, 1]) {
        for (const y of [0, 1]) {
          p.push(x + s * a, 4.04 + h + s * b, -5.95)
          uv.push(s, y)
        }
      }
      indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  // Include all positions swept out by the shader over the day.
  geo.boundingSphere = new T.Sphere(new T.Vector3(2, 2, -1), 7.8)
  const material = new T.ShaderMaterial({
    uniforms: { daylight, slope },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform vec2 slope;
      varying vec2 tex;
      varying vec3 eye;
      void main(){
        vec3 p=position-vec3(slope,1.)*position.y*uv.y/slope.y;
        tex=uv; eye=cameraPosition-p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float daylight;
      varying vec2 tex;
      varying vec3 eye;
      void main(){
        vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
        float alpha=abs(dot(n,normalize(eye)))*smoothstep(.42,2.,length(eye));
        alpha*=smoothstep(0.,.09,tex.y)*(1.-smoothstep(.01,.96,tex.y));
        alpha*=1.-smoothstep(.0,1.,abs(tex.x));
        vec3 color=mix(vec3(.29,.69,1.),vec3(.86,.95,1.),daylight);
        gl_FragColor=vec4(color,alpha*(.16+.20*daylight));
      }`,
  })
  material.forceSinglePass = true
  const ribbons = new T.Mesh(geo, material)
  scene.add(ribbons)
  return ribbons
}
