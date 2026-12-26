import * as T from 'three'

const phases = {
  warning: [0xff8024, 0xff3514, 0.18],
  open: [0xff182b, 0x8910ae, 0.94],
  isolated: [0x1af1ec, 0x1759ee, 0.78],
}

// One instanced draw per particle family. Seed, speed and drift are
// independent of frame rate. A reduced-motion frame always has the same sky.
function particles(shape, count) {
  const geo = new T.InstancedBufferGeometry().copy(shape)
  const seeds = []
  for (let i = 0; i < count; ++i) {
    seeds.push((i * 0.618034) % 1, (i * 0.461859) % 1, (i * 0.754878) % 1, i % 2 ? 1 : -1)
  }
  geo.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4))
  geo.instanceCount = seeds.length / 4
  return geo
}

export function createBreach() {
  const group = new T.Group()
  group.visible = false

  const uniforms = {
    time: { value: 0 },
    tint: { value: new T.Color() },
    shadowTint: { value: new T.Color() },
    gap: { value: 0 },
    repairs: { value: 0 },
  }
  const header = `
    uniform vec3 tint, shadowTint;
    uniform float time, gap, repairs;
    varying vec2 p;
  `

  function pass(geo, vertex, fragment, additive = false) {
    const material = new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: header + vertex,
      fragmentShader: header + fragment + `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
    material.forceSinglePass = true
    const mesh = new T.Mesh(geo, material)
    // The shaders displace the geometry into a single bounded cell.
    geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1.82, -0.93), 2.86)
    // Finish the transparent layers before shading the glass at the front.
    mesh.renderOrder = group.children.length - 5
    group.add(mesh)
    return mesh
  }

  // A concave tear. Broad strokes move like a tide, but the small fractures
  // are locked to the edges so the silhouette never shimmers like static.
  pass(
    new T.PlaneGeometry(3.64, 3.64, 20, 6),
    `
    void main() {
      p = position.xy;
      vec3 q = vec3(p.x, p.y+1.82, -1.32+.155*p.x*p.x);
      gl_Position = projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    `
    float hash(vec2 v) {
      vec3 a = fract(v.xyx * vec3(.1031,.1030,.0973));
      a += dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 v) {
      vec2 i = floor(v), f = fract(v);
      f = f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float haze(vec2 v) {
      mat2 m = mat2(1.7,-1.23,1.23,1.7);
      float n = noise(v);
      n += .53*noise(m*v);
      n += .27*noise(m*m*v);
      n += .14*noise(m*m*m*v);
      return n-.97;
    }
    void main() {
      float t = time*.42;
      float y = p.y;
      float span = max(0.,1.-y*y*.32);
      float wave = .074*sin(3.8*y+t)+.038*sin(7.*y-t);
      float spine = wave+.19*y+.125*haze(vec2(y*4.,1.+.17*t));
      float side = p.x-spine;
      float u = abs(side);
      float width = gap*span*(.88+.09*cos(y*5.+t));
      float crack = haze(vec2(p.x*4.,y*8.));
      float edge = u-width-.17*crack*span;
      vec2 curl = vec2(edge*4.,y*2.-t);
      float flow = haze(curl+vec2(crack*.39,.41*sin(curl.x+.25*t)));
      float d = abs(edge-.083*flow*span);
      float aa = max(.009, fwidth(edge));
      float lip = 1.-smoothstep(.0,aa+.011,d);
      float veil = exp(-d*4.4);
      float stream = abs(flow+.54*crack+.25*cos(6.*edge-1.6*y+t));
      float flame = exp(-stream*7.)*exp(-abs(edge)*2.65);
      float filament = exp(-stream*31.)*veil;
      float rim = .55*veil+1.28*flame+2.6*filament;
      float inside = 1.-smoothstep(-aa,aa,edge);

      // Nested lines in the throat draw the gaze inwards. Bright fibres
      // split off on the outside and fade before the boundary of the cell.
      float throat = min(1.,u/max(.05,width+.05));
      float fold = sin(18.*sqrt(throat)+5.*flow-3.*t);
      float spiral = inside*(.22+.22*fold)*smoothstep(.05,.81,throat);
      float slash = abs(edge-.28-.36*flow-.19*sin(y*13.+crack*3.));
      float spark = exp(-36.*slash)*smoothstep(0.,.04,edge)*(.55+.4*crack);
      vec3 light = tint*(rim+3.6*lip+1.7*spark)
                 + shadowTint*(.58*veil+spiral+flame+.35*inside*throat)
                 + vec3(1.,.79,.67)*lip*.92;
      float mask = 1.-smoothstep(1.55,1.805,abs(y));
      float fade = 1.-smoothstep(.85,1.71,length(vec2(p.x*.89,y*.93)));
      float alpha = max(.962*inside, min(1.,(rim*1.4+spark)*fade+lip));
      gl_FragColor = vec4(light,alpha*mask);
    `,
  )

  // Three ward stones above the resident's shoulders. Every clasp spans a
  // third of the arch. The empty diamonds fill and the broken lines join.
  const wards = pass(
    new T.PlaneGeometry(3, 0.68, 54, 1),
    `
    void main() {
      p = position.xy;
      float a = p.x*.84;
      float r = 1.49+p.y;
      vec3 q = vec3(r*sin(a),1.79+r*cos(a),-.8+.34*sin(a)*sin(a));
      gl_Position = projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    `
    float line(float d,float w) {
      return 1.-smoothstep(w,w+max(.004,.8*fwidth(d)),abs(d));
    }
    void main() {
      float index = floor(p.x+1.5);
      float done = step(index+.5,repairs);
      vec2 v = vec2((p.x+1.-index)*1.25,p.y);
      float x = abs(v.x), y = abs(v.y), r = length(v);
      float diamond = x+abs(v.y)*.69;
      float end = 1.-smoothstep(.565,.62,x);
      float thread = line(y,.006)+.53*line(y-.038,.003);
      float link = abs(fract(8.*p.x)-.5);
      float teeth = line(y-.074*link,.004)+.58*line(y-.051-.012*sin(x*39.),.003);
      teeth *= mix(smoothstep(.04,.18,link),1.,done);
      float chain = (thread+.68*teeth)*smoothstep(.146,.2,r)*end;
      float band = line(r-.167,.005)+line(r-.142,.002);
      float crown = line(diamond-.171,.004)*smoothstep(.14,.164,r);
      float rune = line(diamond-.083,.007);
      float orb = done*(1.-smoothstep(.062,.076,diamond));
      float gapLight = mix(.23,1.,done);
      vec3 gold = vec3(1.,.51,.115);
      vec3 color = mix(vec3(.39,.60,.79),gold,done);
      float radiance = exp(-r*7.)+end*exp(-y*26.)*.35;
      vec3 light = color*((band+rune+crown)*(.66+1.5*done)
                   +chain*gapLight*2.+radiance*gapLight)
                 + orb*vec3(6.,3.4,.78);
      float mask = max(1.-smoothstep(.157,.17,r),min(1.,chain+band+crown+2.*radiance));
      gl_FragColor = vec4(light,mask*end*(1.-smoothstep(.246,.33,y)));
    `,
  )

  // Black glass lifted out of the breach. The eight facets catch the
  // coloured light in different directions as each fragment slowly turns.
  const shards = pass(
    particles(new T.OctahedronGeometry(), 32),
    `
    attribute vec4 seed;
    varying vec3 glint;
    mat2 turn(float a) {
      return mat2(cos(a),sin(a),-sin(a),cos(a));
    }
    void main() {
      float t = time*.42+seed.x*21.;
      float y = (seed.y-.5)*2.52+.12*cos(t);
      float r = gap*(.96-.19*y*y)+.18+seed.z*.46+.08*sin(t);
      vec3 center = vec3(seed.w*r,1.7+y,-.8+.49*seed.x);
      mat2 spin = turn(t*1.2);
      mat2 tilt = turn(seed.w*(.14-.35*y+.71*sin(t*.71)));
      vec3 v = position*vec3(.033,.11,.031)*(.43+seed.z);
      v.xz = spin*v.xz;
      v.xy = tilt*v.xy;
      vec3 n = normalize(normal*vec3(1.,.28,1.));
      n.xz = spin*n.xz;
      n.xy = tilt*n.xy;
      float bright = max(0.,dot(n,normalize(vec3(-seed.w,.3,-.24))));
      float edge = pow(1.-abs(n.z),2.);
      glint = tint*(1.4*bright*bright+.26*edge)+shadowTint*.12;
      glint += vec3(.83,.88,1.)*pow(max(0.,dot(n,vec3(.36,.79,.49))),9.);
      p = position.xy;
      gl_Position = projectionMatrix*modelViewMatrix*vec4(center+v,1.);
    }`,
    `
    varying vec3 glint;
    void main() {
      gl_FragColor = vec4(glint,.96);
    `,
  )

  shards.material.side = T.FrontSide

  pass(
    particles(new T.PlaneGeometry(2, 2), 145),
    `
    attribute vec4 seed;
    varying float power, ash;
    void main() {
      p = position.xy;
      float age = fract(seed.x+time*(.052+.072*seed.z));
      float a = age*3.141593;
      float r = .09+.63*seed.y+gap*.89*sin(a);
      float x = seed.w*r+.12*sin(2.*a+time*.76+seed.z*32.);
      vec3 q = vec3(x,.074+3.43*age,-1.09+seed.z*.85);
      vec4 view = modelViewMatrix*vec4(q,1.);
      float size = (.013+.033*seed.z)*sin(a);
      view.xy += vec2(p.x*.62+seed.w*.28*p.y*cos(a),p.y)*size;
      gl_Position = projectionMatrix*view;
      power = sin(a)*(.65+.35*seed.y);
      ash = seed.z;
    }`,
    `
    varying float power, ash;
    void main() {
      float d = abs(p.x)+abs(p.y);
      float ember = exp(-5.*d)+.66*(1.-smoothstep(.15,.55,d));
      vec3 hue = mix(tint,vec3(1.,.74,.34),ash*ash);
      gl_FragColor = vec4(hue*4.,power*ember);
    `,
    true,
  )

  return {
    group,
    update(t, motion, phase, progress = 0) {
      group.visible = Object.hasOwn(phases, phase)
      if (!group.visible) return
      const [color, accent, width] = phases[phase]
      wards.visible = phase === 'isolated'
      progress = wards.visible ? T.MathUtils.clamp(progress, 0, 3) : 0
      // Offset simultaneous incidents along the gallery.
      uniforms.time.value = motion ? t + group.position.x * 1.37 : 0
      uniforms.repairs.value = progress
      uniforms.tint.value.setHex(color)
      uniforms.shadowTint.value.setHex(accent)
      uniforms.gap.value = width - progress * 0.215
    },
    dispose() {
      group.removeFromParent()
      for (const mesh of group.children) {
        mesh.geometry?.dispose()
        mesh.material?.dispose()
      }
      group.clear()
    },
  }
}
