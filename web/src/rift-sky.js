import * as T from 'three'

// A tileable light field shared by sky, rock and vapour. The first channel
// stores cloud density, the next two its gradient for weathered surfaces.
export function noiseMap(random) {
  const size = 512
  const height = new Float32Array(size * size)
  for (let n = 4; n <= size; n *= 2) {
    const patch = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const strength = 0.56 * (4 / n) ** 0.48
    for (let i = 0; i < height.length; i++) {
      const x = ((i % size) * n) / size,
        y = (Math.floor(i / size) * n) / size
      const u = Math.floor(x),
        v = Math.floor(y),
        nx = (u + 1) % n,
        ny = (v + 1) % n
      const sx = (x - u) ** 2 * (3 - 2 * (x - u)),
        sy = (y - v) ** 2 * (3 - 2 * (y - v))
      const a = patch[u + v * n] * (1 - sx) + patch[nx + v * n] * sx
      const b = patch[u + ny * n] * (1 - sx) + patch[nx + ny * n] * sx
      height[i] += (a * (1 - sy) + b * sy) * strength
    }
  }
  const bytes = new Uint8ClampedArray(height.length * 4)
  for (let i = 0; i < height.length; i++) {
    const v = height[i]
    bytes[4 * i] = 128 + v * 310
    bytes[4 * i + 1] = 128 + 1700 * (height[i % size === size - 1 ? i - size + 1 : i + 1] - v)
    bytes[4 * i + 2] = 128 + 1700 * (height[(i + size) % height.length] - v)
    bytes[4 * i + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(bytes.buffer), size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// The skybox is anchored to the viewer. This keeps the eclipse and stars at
// infinity while the ruined islands move in parallax.
export function addSky(scene, uniforms, random) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*viewMatrix*vec4(position,0.);
        gl_Position=p.xyww;
      }
    `,
      fragmentShader: `
      varying vec3 ray;
      uniform float time;
      uniform sampler2D clouds;
      uniform vec3 zenith, horizon, glow, sun;
      uniform int realm;

      // Bent filaments and turbulent low clouds over the abyss.
      vec3 firmament(vec3 d){
        float altitude=max(0.,d.y);
        vec2 uv=vec2(d.x+.23*d.z,d.y-.37*d.x+.41*d.z);
        vec2 flow=vec2(time*.0012,0.);
        float large=texture2D(clouds,uv*.43+flow).r;
        vec2 bend=uv+vec2(.12,.27)*(large-.5);
        float medium=texture2D(clouds,bend*.97-flow).r;
        float small=texture2D(clouds,bend*2.9+flow).r;
        float vapor=.58*large+.29*medium+.13*small;
        float band=exp(-abs(uv.y+.31+medium*.28)*4.);
        float horizonLine=exp(-abs(d.y+.044)*5.8);
        vec3 col=mix(zenith,horizon,horizonLine);
        col+=glow*band*pow(max(0.,vapor-.23),2.)*1.1;
        col*=.32+vapor*1.42;
        col+=horizon*(smoothstep(.42,.82,vapor)*.48+.075)*(1.-altitude);
        col*=.67;
        if(realm==2 && d.y>0.){
          // Curtains ripple along the aurora's lower edge.
          float phase=d.x+.53*d.z;
          float edge=sin(phase*4.+time*.13)*.11+.42+medium*.12;
          float curtain=texture2D(clouds,vec2(phase*1.45+large*.25,altitude*.04)).r;
          float ribbon=exp(-abs(edge-altitude)*8.)*(.25+.75*curtain);
          col+=mix(vec3(.08,.98,.59),vec3(.09,.47,.86),smoothstep(.28,.65,altitude))
              *ribbon*ribbon*.32;
        }
        if(d.y < -.02){
          vec2 floorUV=d.xz/(-d.y)*.035+flow;
          float current=texture2D(clouds,floorUV).r;
          float eddy=texture2D(clouds,floorUV*2.3-current*.31).r;
          float billow=.65*current+.35*eddy;
          vec3 sea=mix(zenith*.3,horizon,billow*billow*1.34);
          if(realm==1) sea+=glow*(.17+.59*smoothstep(.35,.68,billow)+1.4*exp(-abs(billow-.57)*46.));
          else sea+=glow*pow(max(0.,billow-.32),2.)*.65;
          col=mix(col,sea,smoothstep(.04,.44,-d.y));
        }
        return col;
      }

      vec3 planet(vec3 col,vec3 d){
        if(d.z>-.28) return col;
        vec2 p=d.xy/(-d.z)-vec2(0.,.281);
        float radius=realm==1?.132:.158;
        float r=length(p)/radius;
        float edge=abs(r-1.);
        float halo=exp(-edge*3.);
        vec2 noiseUV=p*1.5+vec2(.62,.44);
        float grain=texture2D(clouds,noiseUV).r;
        float thread=texture2D(clouds,noiseUV*3.4).r;
        col+=sun*halo*(.17+.37*grain);
        col+=glow*exp(-edge*.7)*.23;
        if(realm==1){
          // Total eclipse. The opaque core cuts through the corona.
          float corona=(grain+.6*thread)*exp(-edge*8.);
          col+=sun*(corona*.96+exp(-edge*67.)*4.3);
          col=mix(vec3(.011,.001,.005),col,smoothstep(.984,1.005,r));
          return col;
        }
        if(realm==2){
          // Glacial crescent.
          float frost=texture2D(clouds,noiseUV*2.44).r;
          vec3 opaque=zenith*.32+horizon*.091;
          float crescent=1.-smoothstep(.82,.87,length(p/radius+vec2(-.37,.19)));
          vec3 ice=sun*(.35+.47*grain+.5*frost)+glow*.52*pow(min(1.,r),12.);
          vec3 disk=mix(opaque,ice,1.-crescent);
          return mix(disk,col,smoothstep(.991,1.01,r))+sun*exp(-edge*39.)*.34;
        }
        vec2 q=mat2(.954,-.30,.30,.954)*p/radius;
        float band=q.y/.185;
        float orbit=length(vec2(q.x,band));
        if(r<1.){
          vec3 normal=vec3(p/radius,sqrt(max(0.,1.-r*r)));
          float key=clamp(dot(normal,normalize(vec3(-.72,.56,-.44))),0.,1.);
          float rim=pow(r,12.);
          float stripes=.45+.55*texture2D(clouds,vec2(q.x*.032,q.y*.76+.05*grain)).r;
          vec3 rock=mix(zenith*.4,horizon,.13)+sun*pow(key,1.36)*stripes*(.45+.7*grain);
          rock+=glow*rim*(.167+1.15*key);
          col=mix(rock,col,smoothstep(.98,1.,r));
        }
        // Tilted dusty rings pass in front of the near hemisphere only.
        if((r>=1.||band<0.) && orbit>1.3 && orbit<2.86){
          float dust=texture2D(clouds,vec2(orbit*.93,.6)).r;
          float belts=smoothstep(1.34,1.75,orbit)*(1.-smoothstep(2.07,2.77,orbit));
          belts*=1.-.86*exp(-abs(orbit-2.19)*46.);
          float fine=.6+.24*sin(orbit*226.)+.16*cos(orbit*57.);
          float glowRing=exp(-abs(orbit-2.48)*36.)+.53*exp(-abs(orbit-1.42)*46.);
          col+=sun*(belts*fine*dust*.61+glowRing*.3);
        }
        return col+sun*.4*exp(-edge*72.);
      }

      void main(){
        vec3 d=normalize(ray);
        #ifdef ABYSS_WEATHER
          gl_FragColor=vec4(planet(airColumn(firmament(d),d,.38),d),1.);
        #else
          gl_FragColor=vec4(planet(firmament(d),d),1.);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 2
  scene.add(sky)

  const stars = []
  for (let i = 0; i < 3200; i++) {
    const a = 2 * Math.PI * random(),
      y = 0.012 + random()
    const d = Math.sqrt(Math.max(0, 1 - y * y))
    const x = d * Math.sin(a),
      z = d * Math.cos(a)
    if (z < 0 && Math.hypot(x / -z, y / -z - 0.281) < 0.16) continue
    stars.push(x, y, z)
  }
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
  const dust = new T.Points(
    starGeo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      uniform float time;
      uniform int realm;
      varying float light;
      void main(){
        vec4 p=projectionMatrix*viewMatrix*vec4(position,0.);
        gl_Position=p.xyww;
        float seed=fract(position.x*437.82);
        light=(.43+.32*sin(time*1.6+seed*83.))*smoothstep(.01,.27,position.y);
        light*=realm==1?.2:1.;
        gl_PointSize=1.18+pow(seed,8.)*3.;
      }
    `,
      fragmentShader: `
      varying float light;
      void main(){
        float fade=1.-smoothstep(.0,.52,distance(gl_PointCoord,vec2(.5)));
        gl_FragColor=vec4(.91,.89,1.,fade*light);
      }
    `,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
}
