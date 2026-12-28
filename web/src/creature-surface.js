import * as T from 'three'

// One linear pigment and one vector per species. All patterned residents
// share the compiled program, including the inhabitants of the extra packs.
export function paintMark(shader, mark) {
  shader.uniforms.lineageInk = { value: new T.Color(mark.color) }
  shader.uniforms.lineageShape = { value: new T.Vector4(mark.motif, mark.count, mark.length, mark.phase) }
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `
      #include <common>
      uniform vec3 lineageInk;
      uniform vec4 lineageShape;
    `,
    )
    .replace(
      'diffuseColor.rgb = saturate(diffuseColor.rgb);',
      `
      if(lane==6.) {
        float spine=pow(abs(sin(6.283*st.x)),6.);
        float vane=.5+.5*cos(62.83*st.y+4.*sin(6.283*st.x));
        float tip=smoothstep(.21,.98,st.y);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.61+.28*vane),lineageInk,tip*(.58+.39*spine));
        diffuseColor.rgb+=vec3(.103,.058,.021)*spine;
      }
      if ((lane==0. || lane==4.) && webbing<.5 && fur<.5) {
        float shape=lineageShape.x;
        vec2 cell=st*lineageShape.y*vec2(1.,.67/lineageShape.z);
        cell.x+=.125*sin(5.1*st.y+lineageShape.w);
        cell.y+=.16*cos(6.283*st.x+lineageShape.w);
        vec2 q=fract(cell)-.5;
        float d;
        if(shape<.5) d=abs(q.x)-.123-.049*cos(18.*st.y+lineageShape.w);
        else if(shape<1.5) d=length(q)-.268;
        else if(shape<2.5) d=abs(abs(q.x)+abs(q.y)-.281)-.083;
        else if(shape<3.5) {
          float arc=length(vec2(q.x,.81*(q.y+.22)));
          d=min(abs(arc-.401),abs(arc-.195))-.048;
          d=max(d,-q.y-.217);
        }
        else if(shape<4.5) d=abs(q.y-.176+.74*abs(q.x))-.123;
        else d=length(q)-.221-.114*cos(5.*atan(q.x,q.y));
        // The narrowest marks dissolve with distance rather than sparkle.
        float aa=clamp(fwidth(d),.004,.26);
        float coverage=(1.-smoothstep(-aa,aa,d))*(1.-smoothstep(.2,.8,max(fwidth(cell.x),fwidth(cell.y))));
        vec3 pigment=diffuseColor.rgb*.38+lineageInk*(.57+.27*grain);
        #ifdef ABYSS_SURFACE
          // The same lineage influences the pigmentation. Carry it across
          // seams in bind space, without a repeated printed motif per UV tile.
          vec3 terrain=oldMapPosition*vec3(16.,21.,17.);
          float patchNoise=(.53+.47*sin(terrain.x+1.11*sin(terrain.z)+lineageShape.w))
                        *(.56+.44*cos(terrain.z+sin(terrain.y)));
          float mottling=smoothstep(.35,.68,patchNoise+.24*grain);
          vec3 mutedInk=lineageInk*(.092+.048*grain);
          diffuseColor.rgb*=.79+.18*mottling+.11*coverage;
          diffuseColor.rgb=mix(diffuseColor.rgb,mutedInk,.092*coverage+.269*mottling);
        #else
          diffuseColor.rgb=mix(diffuseColor.rgb,pigment,.81*coverage);
        #endif
      }
      diffuseColor.rgb = saturate(diffuseColor.rgb);
    `,
    )
}

// Use the cornea's actual normal, deformed by the head and gaze transforms.
// The light remains above the camera, so the reflection slides on the iris.
export function cornea(shader) {
  const varyings = 'varying vec2 eyeUV; varying vec3 eyeCurve, eyeView;'
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + varyings)
    .replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      #if !defined(USE_ENVMAP) && !defined(USE_SKINNING)
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <defaultnormal_vertex>
      #endif
      eyeUV=uv;
      eyeCurve=transformedNormal;
      eyeView=-mvPosition.xyz;
    `,
    )
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\n' +
        varyings +
        ' uniform vec4 irisState, expression; uniform vec3 eyeLamp,eyeTint,eyelids;',
    )
    .replace(
      '#include <opaque_fragment>',
      `
      if (eyeUV.x < -.5) {
        vec3 n=normalize(eyeCurve+vec3(0.,0.,1.e-6));
        vec3 view=normalize(eyeView);
        vec3 ray=reflect(-view,n);
        float key=pow(saturate(dot(ray,eyeLamp)),24.);
        float gleam=pow(saturate(1.-abs(n.y-.61)),12.);
        float facet=abs(dot(ray,normalize(vec3(.4,.8,.25))));
        outgoingLight=outgoingLight*(.49+.78*facet+.44*gleam)
          +eyeTint*(.21*gleam+2.7*key)+.21*pow(facet,7.);
      } else if (eyeUV.x > 1.5) {
        float tile=2.*floor(.5*eyeUV.x+.12);
        bool bead=tile>=8.;
        float side=bead?tile-6.:tile;
        float blink=side==2.?eyelids.x:side==4.?eyelids.y:eyelids.z;
        vec2 st = (eyeUV - vec2(tile+.5, .5)) * 2.;
        // The small familiars use a convex, round eye with no sclera.
        // Its physical eyelid compresses the entire cornea at the joint.
        vec2 spot=bead?vec2(st.x,-st.y*sqrt(max(.0,1.-st.x*st.x))):st;
        vec2 p = bead?spot*.51-irisState.xy*.45:vec2(st.x, st.y * .48) - irisState.xy;
        float radius = length(p);
        float shaft=atan(p.y,p.x+.00001);
        float grove=27.*shaft+1.6*sin(radius*13.);
        float fibres = sin(grove) + .47*sin(44.*shaft+2.7*sin(grove));
        fibres*=1.-smoothstep(.13,2.4,fwidth(grove));
        float lace=sin(21.*radius+.7*sin(13.*shaft));

        float aperture = 1. - smoothstep(.40, .49, radius);
        float pupil = length(p * vec2(irisState.w, 1.));
        float line = 1. - smoothstep(.0, .057, abs(radius - .383));
        float limbus=1.-smoothstep(.35,.52,radius);
        vec3 glow=outgoingLight*(.18+.31*limbus+aperture*(.48+.38*fibres+.09*lace)+.72*line);
        glow += vec3(.56, .41, .18) * line;
        glow *= smoothstep(.266, .341, pupil);
        float arch=1.-st.x*st.x;
        float upper=st.y+.31*expression.y*arch-.087*expression.x;
        float lower=-st.y+.43*expression.x*arch;
        float lid=1.-smoothstep(.8,1.,max(upper,lower)+1.2*max(blink,irisState.z));
        glow*=1.+.27*expression.x-.32*expression.z;
        vec3 view=normalize(eyeView);
        vec3 n=normalize(eyeCurve+vec3(0.,0.,1.e-6));
        vec3 reflected=reflect(-view,n);
        float fresnel=pow(1.-saturate(abs(dot(n,view))),4.);
        float key=pow(saturate(dot(reflected,eyeLamp)),102.);
        float apertureLight=exp(-19.*abs(reflected.x-.12))*smoothstep(.21,.57,reflected.y);
        vec2 join=vec2(reflected.x+.32,reflected.y-.52);
        float window=1.-smoothstep(.049,.073,abs(join.x));
        window*=1.-smoothstep(.083,.137,abs(join.y));
        float fill=pow(saturate(dot(reflected,normalize(vec3(.47,.27,1.)))),44.);
        float water=exp(-19.*abs(lower-.729))*arch;
        vec3 wet=vec3(.69,.85,1.)*(.23*fresnel+.33*water+.57*fill);
        float edgeLight=exp(-26.*abs(upper-.72))*arch;
        vec3 liquid=wet+eyeTint*(3.25*key+.56*window+.33*edgeLight)+vec3(.3,.4,.52)*apertureLight;
        #ifdef ABYSS_SURFACE
          // Pigment behind a wet cornea. Preserve the gaze and the blink,
          // including old familiars using the round-eye atlas.
          float radial=smoothstep(.238,.457,radius);
          vec3 pigment=mix(vec3(.103,.061,.029),outgoingLight*.269,.43);
          vec3 crypts=pigment*(.47+.41*lace+.38*fibres+.064*cos(32.*grove));
          vec3 limbal=mix(pigment+.62*crypts,pigment*.173,radial);
          vec3 inner=mix(vec3(.002,.003,.004),limbal,smoothstep(.21,.252,pupil));
          vec3 bed=mix(inner,vec3(.039,.032,.029),smoothstep(.415,.523,radius));
          vec3 flash=vaultReflection(reflected)*(.012+.054*fresnel);
          outgoingLight=lid*(bed+wet*.59+flash+eyeTint*(.81*key+.46*window+.37*edgeLight)+vec3(.31)*apertureLight);
        #else
        if (bead) {
          float glint=1.-smoothstep(.133,.161,length(spot-vec2(-.26,.33)));
          glint+=1.-smoothstep(.054,.077,length(spot-vec2(.07,.53)));
          float eyelash=1.-smoothstep(.86,.99,length(spot));
          float shine=pow(max(0.,-spot.y),2.5);
          vec3 enamel=.38*glow+.26*outgoingLight*shine+.62*liquid+1.52*eyeTint*glint;
          float closeEye=max(blink,irisState.z);
          outgoingLight=vec3(.006,.004,.012)+eyelash*enamel*(1.-smoothstep(.59,.87,closeEye));
        } else outgoingLight = lid*(glow+liquid);
        #endif
      }
      #ifdef ABYSS_SURFACE
      else {
        // The small lights under a cuticle have a dark rim and a reflected
        // sky. Their colour remains usable as an identifier in the dark.
        vec3 n=normalize(eyeCurve+vec3(0.,0.,1.e-6));
        vec3 view=normalize(eyeView);
        vec3 ray=reflect(-view,n);
        float centre=pow(abs(dot(n,view)),2.);
        float flash=pow(saturate(dot(ray,eyeLamp)),64.);
        float focus=.173+.467*centre+.21*max(0.,n.y);
        outgoingLight=outgoingLight*focus+vec3(1.,.876,.63)*flash+.113*vaultReflection(ray);
      }
      #endif
      #include <opaque_fragment>
    `,
    )
}

// Layered locks with a raised ridge, a bent tip and longitudinal coordinates.
// These are indexed triangles in the existing opaque cheek and chest batches.
export function ruff(chest) {
  const vertices = [],
    uv = [],
    index = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < (chest ? 15 : 9); i++) {
      const row = i % 3,
        layer = Math.floor(i / 3)
      const wave = Math.sin(i * 21.85)
      const x = chest ? 0.076 + layer * 0.071 + row * 0.012 : 0.117 + 0.011 * layer + 0.006 * row
      const y = chest ? 0.129 + 0.027 * layer - 0.112 * row : 0.081 - 0.035 * row - 0.044 * layer
      const z = chest ? 0.83 - layer * 0.037 : 0.128 - layer * 0.034
      const width = chest ? 0.052 : 0.026
      const length = (chest ? 0.249 : 0.15) * (1 + 0.127 * wave)
      const base = vertices.length / 3
      for (let j = 0; j < 3; j++) {
        const v = j * 0.5
        for (let k = -1; k <= 1; k++) {
          const taper = 1 - 0.93 * v * v
          const reach = chest ? 0.07 + 0.012 * layer : 0.133 - 0.009 * row
          const keel = (1 - Math.abs(k)) * width * 0.63 * taper
          vertices.push(
            side * (x + k * width * taper + reach * v + 0.008 * wave * v),
            y - length * v + 0.006 * wave,
            z + keel + 0.028 * Math.sin(Math.PI * v) - (chest ? 0.064 : 0.103) * v * v + 0.003 * wave,
          )
          uv.push(0.5 + 0.5 * k, 4 + v)
          const a = base + j * 3 + k + 1
          if (j < 2 && k < 1) index.push(a, a + 3, a + 1, a + 3, a + 4, a + 1)
        }
      }
    }
  }
  // A fringe of separate tapered strands breaks the silhouette of the
  // guide locks. All roots and tips share their brush's blend weight.
  const coarseCount = index.length
  const locks = vertices.length / 27
  for (let i = 0; i < locks; i++) {
    const side = Math.sign(vertices[i * 27])
    const offset = i * 27
    const strands = chest ? 15 : 11
    for (let n = 0; n < strands; n++) {
      const origin = vertices.length / 3
      const k = ((n + 0.5) / strands) * 2 - 1
      const wave = Math.sin(n * 17.84 + i * 137.5)
      const width = (chest ? 0.0027 : 0.00135) * (0.85 + 0.26 * wave)
      for (let j = 0; j <= 4; j++) {
        const v = j / 4
        const flare = (0.003 + 0.011 * v) * wave
        const radius = width * (1 - 0.98 * v * v)
        for (let l = 0; l < 2; l++) {
          const base = offset + 3
          function point(axis) {
            const row = (q) =>
              vertices[base + q * 9 + axis] * (1 - Math.abs(k)) +
              vertices[base + q * 9 + (k < 0 ? -3 : 3) + axis] * Math.abs(k)
            return row(0) * (1 - v) ** 2 + v * v * row(2) + 2 * v * (1 - v) * row(1)
          }
          vertices.push(
            point(0) + side * (flare + radius * (l * 2 - 1) + v * (chest ? 0.024 : 0.035) * k),
            point(1) - v * (chest ? 0.034 : 0.02) * (1 + 0.46 * wave),
            point(2) + v * (0.042 + 0.025 * Math.cos(n * 23 + i)) + 0.0015 * l,
          )
          uv.push(n / strands + l * 0.015, 4 + v)
          if (j < 4 && l === 0) {
            const a = origin + 2 * j
            index.push(a, a + 2, a + 1, a + 2, a + 3, a + 1)
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.userData.coarseCount = coarseCount
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// The base pigment, dermal blush and clear film stay on the same shaded
// surface. Three evaluates the dielectric lobe per light, including its
// Fresnel attenuation of the layers beneath. Silk and hair use cloth sheen.
export function stratify(shader, expression) {
  shader.uniforms.expression = expression
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec4 expression;')
    .replace(
      'diffuseColor.rgb = saturate(diffuseColor.rgb);',
      `
      float skinMask=(1.-fur)*(1.-webbing)*(1.-step(.5,lane));
      float oil=smoothstep(.27,.69,grain);
      if(skinMask>.5 && expression.w>.5) {
        float veinNoise=texture2D(bumpMap,st*vec2(.082,.043)).r;
        vec2 tissue=st*vec2(16.,8.);
        float d=abs(sin(tissue.x+.51*sin(tissue.y*2.7)+veinNoise*.68));
        float strands=(1.-smoothstep(.0,.11+fwidth(d),d))*(1.-smoothstep(.13,.5,fwidth(d)));
        float warmth=.19+.42*expression.x+.52*expression.y;
        vec3 dermis=vec3(.118,.027,.014)*(.24+.44*veinNoise+.32*strands);
        diffuseColor.rgb=diffuseColor.rgb*(.82+.31*veinNoise)+dermis*warmth;
      }
      diffuseColor.rgb = saturate(diffuseColor.rgb);
    `,
    )
    .replace(
      '#include <lights_fragment_begin>',
      `
      #ifdef USE_CLEARCOAT
        float glaze=skinMask*(.11+.42*oil+.17*expression.y);
        if(lane==1. || lane==6.) glaze=.41+.28*oil;
        if(webbing>.5)glaze=.12;
        material.clearcoat*=glaze;
        material.clearcoatRoughness=clamp(material.clearcoatRoughness+.12*(1.-oil)-.043*expression.y,.13,1.);
        clearcoatNormal=normalize(mix(clearcoatNormal,normal,.64));
      #endif
      #ifdef USE_SHEEN
        material.sheenColor*=fur*(.37+.63*st.y)+(lane==4.?.36:0.);
      #endif
      #include <lights_fragment_begin>
    `,
    )
}
