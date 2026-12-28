import * as T from 'three'

// The night dome follows the observer. The distant citadels and the four
// mountain ranges below it have real depth and move in parallax.
export function night(root, uniforms, billboard, rand) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 28, 14),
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
      uniform sampler2D clouds;
      uniform float time;
      float dust(vec2 uv){return texture2D(clouds,uv).r;}
      void main(){
        vec3 dir=normalize(ray);
        vec2 p=dir.xy/max(-dir.z,.27);
        vec2 drift=vec2(time*.00097,time*.00031);
        vec2 q=vec2(p.x,p.y-.12*sin(p.x*4.2));
        float a=dust(q*.771+drift);
        float b=dust(q*2.117+a*.147);
        float c=dust(q*4.317+b*.066-drift);
        float d=dust(q*10.47);
        float gas=a*.47+b*.273+c*.157+d*.1;
        float belt=exp(-abs(q.y+.072+.31*(gas-.54))*7.3);
        float density=pow(clamp(.51+.76*(gas-.5),0.,1.),2.)*belt;
        float filament=exp(-abs(gas-.647)*24.);
        vec3 plasma=mix(vec3(.59,.051,.365),vec3(.089,.117,.764),smoothstep(-.5,-.05,p.x+.14*a));
        plasma=mix(plasma,vec3(.019,.514,.911),smoothstep(-.17,.23,p.x-.06+b*.144));
        vec3 color=vec3(.002,.003,.017)+plasma*density*(.826+.317*filament);
        color+=vec3(.397,.165,.374)*pow(belt,2.)*smoothstep(.59,.847,gas);
        color*=.67+.33*smoothstep(.04,.44,gas);
        float horizon=exp(-abs(p.y+.212)*10.);
        color+=horizon*mix(vec3(.24,.065,.132),vec3(.063,.282,.47),smoothstep(-.37,.17,p.x));
        // Disc, mineral veins and a narrow penumbra on the dark limb.
        vec2 lunar=(p-vec2(.209,-.018))/.103;
        float r=length(lunar);
        vec3 moonlight=vec3(.393,.717,1.);
        color+=moonlight*(.43*exp(-abs(r-1.)*7.)+.213*exp(-abs(r-1.)*1.72));
        if(r<1.014){
          vec3 n=vec3(lunar,sqrt(max(0.,1.-r*r)));
          vec2 uv=n.xy/(1.+n.z*.683);
          float sea=.56*dust(uv*.57+.336)+.274*dust(uv*1.076)+.166*dust(uv*2.616);
          float vein=exp(-abs(.594-sea)*47.);
          float sun=smoothstep(-.23,.32,dot(n,normalize(vec3(-.77,.25,.647))));
          float rim=exp(-abs(r-.987)*76.);
          vec3 land=mix(vec3(.231,.418,.619),vec3(.911,1.,1.),smoothstep(.27,.681,sea));
          vec3 moon=land*(.046+sun*(1.281+.261*vein))+.024+moonlight*rim*2.;
          color=mix(color,moon,1.-smoothstep(.993,1.008,r));
        }
        // A faint double lunar arc divided into the houses of the sky.
        float angle=atan(lunar.y,lunar.x);
        float arc=exp(-abs(r-1.153)*215.)+.67*exp(-abs(r-1.194)*249.);
        float marks=smoothstep(.053,.06,abs(fract(angle*15.2789)-.5));
        arc+=(1.-marks)*(1.-smoothstep(.023,.037,abs(r-1.174)));
        color+=arc*vec3(.41,.451,.401);
        #ifdef ABYSS_WEATHER
        color=airColumn(color,dir,.53);
      #endif
      gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -2
  root.add(sky)
  for (let i = 0; i < 3300; i++) {
    const x = (rand() - 0.5) * 43,
      y = rand() * 32 - 11
    if (Math.hypot(x - 6.27, y - 1.49) < 3.269) continue
    const r = 0.037 + 0.15 * rand() ** 6
    const color = i % 5 ? 0x9edbff : 0xffe6bb
    billboard(x, y, -24, r, r, color, 0.39 + 1.51 * rand())
    if (i % 79 === 0) {
      billboard(x, y, -24, 0.114, 0.882, color, 0.61)
      billboard(x, y, -24, 0.757, 0.089, color, 0.61)
      billboard(x, y, -24, 1.21, 1.21, color, 0.143)
    }
  }

  const ranges = []
  for (let row = 0; row < 4; row++) {
    const depth = 21.3 - 4.315 * row
    const cols = 433
    const g = new T.PlaneGeometry(2, 2, cols, 10)
    const p = g.attributes.position
    let jag = 0
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - 0.5
      const x = u * (depth + 6) * 1.71
      jag = jag * 0.61 + (rand() - 0.5) * 0.727
      const first = 0.87 * Math.sin(52 * u + row * 2.842) + 0.395 * Math.sin(93 * u - 2.37 * row)
      const peak = 1 - Math.abs(Math.sin(34 * u + 1.93 * row))
      const top =
        0.17 - 0.791 * row + first + peak * 1.43 + jag + 0.98 * Math.abs(u) + 0.184 * Math.cos(241 * u + row)
      for (let j = 0; j <= 10; j++) {
        const w = j / 10
        p.setXYZ(
          i + j * (cols + 1),
          x + (rand() - 0.5) * w * 1.13,
          top - w * 9.518,
          -depth + w * 3.48 + (0.44 + jag) * Math.cos(76 * u) + rand() * 0.16,
        )
      }
    }
    g.computeVertexNormals()
    const fog = new T.Color([0x687ea6, 0x40547f, 0x2c355c, 0x15192e][row])
    const material = new T.ShaderMaterial({
      uniforms: { ...uniforms, haze: { value: fog } },
      vertexShader: `
        varying vec3 p,n;
        varying vec2 st;
        void main(){
          p=position;n=normal;st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        uniform sampler2D clouds;
        uniform vec3 haze;
        varying vec3 p,n;
        varying vec2 st;
        void main(){
          vec2 uv=vec2(p.x*.174,p.y*.073)+p.z*.128;
          float cloud=texture2D(clouds,uv).r;
          float ridge=texture2D(clouds,uv*2.83+cloud*.17).r;
          float facet=texture2D(clouds,uv*6.37+ridge*.06).r;
          float weather=cloud*.48+ridge*.34+facet*.18;
          vec3 N=normalize(n);
          float rim=pow(st.y,11.);
          float snow=smoothstep(.75,1.31,N.y+weather*.976)*rim;
          float cliff=.121+.457*weather+(.133+ridge*.5)*max(0.,N.x);
          vec3 twilight=mix(vec3(1.,.51,.91),vec3(.641,1.,1.),smoothstep(-7.,6.,p.x));
          vec3 color=haze*twilight*cliff+snow*haze*1.38;
          float valley=1.-smoothstep(-6.3,1.21,p.y+1.17*(weather-.61));
          vec3 violet=mix(vec3(.081,.031,.17),vec3(.041,.114,.213),smoothstep(-5.,7.,p.x));
          color+=violet*valley*valley;
          float outline=pow(st.y,77.);
          color+=haze*outline*.29;
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
    ranges.push(new T.Mesh(g, material))
  }
  root.add(...ranges)
}
