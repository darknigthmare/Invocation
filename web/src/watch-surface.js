import * as T from 'three'

// Shared material atlas for the watch. The grain already repeats every tile,
// so two units between lanes keep mip derivatives continuous within a face.
export const plateLane = 2,
  goldLane = 4,
  ivoryLane = 6,
  silkLane = 8

export const watchAlbedo = `
      float wrinkle = .5+.5*sin(st.y*89.+st.x*13.+grain*3.);
      float thread = 0.;
      if(fur>.5) {
        float shaft=abs(2.*st.x-1.);
        float w=5.1*st.x+.23*st.y+.17*grain;
        float comb=.5+.5*cos(6.283*w);
        comb=mix(comb,.5,smoothstep(.12,.58,fwidth(w)));
        float ridge=exp(-3.7*shaft);
        float tip=smoothstep(.17,.95,st.y);
        diffuseColor.rgb*=.49+.46*tip+.42*comb+.51*ridge;
        diffuseColor.rgb+=vec3(.13,.051,.056)*tip*(.58+comb);
      } else if(webbing>.5) {
        float rib = min(st.x,1.-st.x);
        float stem = st.x + .042*sin(st.y*7.+st.x*6.);
        float fork = abs(fract(4.*stem+st.y*.85+.18*sin(12.*st.y))-.5);
        float branch = 1.-smoothstep(.0,.046+fwidth(fork),fork);
        float ridge = exp(-rib*21.)+.51*branch*st.y;
        diffuseColor.rgb *= (.56+.62*grain+.21*wrinkle)*(1.-.41*ridge);
        diffuseColor.rgb += vec3(.12,.011,.016)*smoothstep(.28,.92,st.y);
        veins += .69*ridge;
      } else if(lane==4.) {
        // A woven border and a continuous diamond lattice on the mantle.
        float fold = .5+.5*cos(st.x*87.9646);
        float u = fract(st.x*28.)-.5;
        float v = st.y-.19;
        float filigree = abs(abs(u)*.235+abs(v)-.099);
        float aa = max(.004,fwidth(filigree));
        float wire = 1.-smoothstep(.002,.004+aa,filigree);
        float border = exp(-126.*abs(st.y-.083))+exp(-182.*abs(st.y-.106));
        thread = (.54*wire+.36*border)*(1.-smoothstep(.02,.16,aa));
        diffuseColor.rgb *= .59+.77*fold+.32*grain;
        diffuseColor.rgb += vec3(.028,.073,.102)*(.54+fold)*(.33+.67*st.y)
          + vec3(.32,.147,.044)*thread;
      } else if(lane==2.) {
        diffuseColor.rgb *= .68+.39*grain+.17*wrinkle;
      } else if(lane==3.) {
        diffuseColor.rgb *= .68+.25*grain+.17*wrinkle;
      } else {
        float pores=1.-smoothstep(.275,.45,grain);
        float capillary=pores*pores*(.45+.55*wrinkle);
        diffuseColor.rgb *= .66 + grain*.53 - veins*.56;
        diffuseColor.rgb += vec3(.053,.009,.006)*capillary;

      }
`

export const watchRim = `
      float polish = lane==2. ? .47 : .28;
      outgoingLight += diffuseColor.rgb*polish + rimTint * edge * (lane==2. ? .35 : .93);
      if(lane==4.) outgoingLight+=vec3(.028,.22,.21)*thread;
`

export function paintSurface(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      if(fur>.5) roughnessFactor=.64+.18*grain;
      else if(webbing>.5) roughnessFactor=.48+.15*grain;
      else if(lane==1.) roughnessFactor=.32+.145*grain;
      else if(lane==2.) roughnessFactor=.22+.21*grain;
      else if(lane==3.) roughnessFactor=.38+.25*grain;
      #ifdef WATCH
        else if(lane==4.) roughnessFactor=.61-.31*thread;
      #endif
      else roughnessFactor=clamp(roughnessFactor+.21*(grain-.5),.09,1.);
    `,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `
      #include <metalnessmap_fragment>
      if(lane==2.) metalnessFactor=.74;
      else if(lane==3. || lane==4.) metalnessFactor=.035;
    `,
    )
}

// One extra position/normal target, bound to the existing wing draw. The
// shoulder stays fixed. All fingers, hooks and membrane panels bend together.
export function foldWing(geometry) {
  const flex = geometry.attributes.position.clone()
  for (let i = 0; i < flex.count; i++) {
    const x = flex.getX(i),
      y = flex.getY(i),
      z = flex.getZ(i)
    const span = T.MathUtils.smoothstep(x, 0.2, 1.64)
    const weight = T.MathUtils.smoothstep(0.66 - y, 0.03, 1.54)
    const bend = 0.67 * span + 0.33 * weight
    const a = weight * (0.11 + 0.45 * span)
    flex.setXYZ(
      i,
      x - 0.27 * span * weight,
      0.66 + (y - 0.66) * Math.cos(a) - z * Math.sin(a) - 0.11 * span,
      z * Math.cos(a) + (y - 0.66) * Math.sin(a) - 0.077 * bend,
    )
  }
  const posed = new T.BufferGeometry()
  posed.setAttribute('position', flex)
  posed.setIndex(geometry.index)
  posed.computeVertexNormals()
  geometry.morphAttributes.position = [flex]
  geometry.morphAttributes.normal = [posed.attributes.normal]
}

// Keep the existing single transparent footprint draw. Each paw casts a
// narrow contact and a wider penumbra in body space. The spectral silhouette
// has a round diffuse shadow that softens as the hem rises.
export function contactMaterial(contacts) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    defines: { PAWS: contacts.length },
    uniforms: { paws: { value: contacts }, clearance: { value: 0 } },
    vertexShader: `
      varying vec2 floorPos;
      void main(){
        floorPos=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 floorPos;
      uniform float clearance;
      #if PAWS > 0
        uniform vec3 paws[PAWS];
      #endif
      void main(){
        vec2 p=floorPos;
        #if PAWS > 0
          vec2 under=p*vec2(1.63, PAWS==4 ? 1.29 : 2.26);
          float occlusion=.42*exp(-dot(under,under)*1.34);
          for(int i=0; i<PAWS; i++){
            vec2 d=(p-paws[i].xy)*vec2(6.88,4.52);
            float falloff=dot(d,d);
            float gap=paws[i].z+clearance;
            float penumbra=.39*exp(-.51*falloff);
            float contact=.71*exp(-falloff*1.52-13.*gap);
            occlusion=max(occlusion,penumbra+contact);
          }
        #else
          float occlusion=.56*exp(-5.*dot(p,p));
        #endif
        gl_FragColor=vec4(.008,.003,.012,min(.94,occlusion)*exp(-3.*clearance));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}
