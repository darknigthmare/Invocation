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
        diffuseColor.rgb=mix(diffuseColor.rgb,pigment,.81*coverage);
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
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      eyeUV=uv;
      eyeCurve=normalMatrix*normal;
      eyeView=-(modelViewMatrix*vec4(position,1.)).xyz;
    `,
    )
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + varyings + ' uniform vec4 irisState, expression;')
    .replace(
      '#include <opaque_fragment>',
      `
      if (eyeUV.x > 1.5) {
        vec2 st = (eyeUV - vec2(2.5, .5)) * 2.;
        vec2 p = vec2(st.x, st.y * .48) - irisState.xy;
        float radius = length(p);
        float fibres = sin(27. * atan(p.y, p.x) + 2. * sin(radius*13.));
        float aperture = 1. - smoothstep(.40, .49, radius);
        float pupil = length(p * vec2(irisState.w, 1.));
        float line = 1. - smoothstep(.0, .057, abs(radius - .383));
        vec3 glow = outgoingLight * (.45 + aperture * (.73 + fibres * .16) + line);
        glow += vec3(.56, .41, .18) * line;
        glow *= smoothstep(.266, .341, pupil);
        float arch=1.-st.x*st.x;
        float upper=st.y+.31*expression.y*arch-.087*expression.x;
        float lower=-st.y+.43*expression.x*arch;
        float lid=1.-smoothstep(.8,1.,max(upper,lower)+1.2*irisState.z);
        glow*=1.+.27*expression.x-.32*expression.z;
        vec3 view=normalize(eyeView);
        vec3 n=normalize(eyeCurve+vec3(0.,0.,1.e-6));
        vec3 reflected=reflect(-view,n);
        float fresnel=pow(1.-saturate(abs(dot(n,view))),4.);
        float key=pow(saturate(dot(reflected,normalize(vec3(-.32,.52,1.)))),93.);
        float fill=pow(saturate(dot(reflected,normalize(vec3(.47,.27,1.)))),44.);
        float water=exp(-19.*abs(lower-.729))*arch;
        vec3 wet=vec3(.69,.85,1.)*(.23*fresnel+.33*water+.57*fill);
        outgoingLight = lid * (glow + wet + 2.37 * key);
      }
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
  const geo = new T.BufferGeometry()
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
