import * as T from 'three'
import { casting } from './metalwork.js'
import { attach, die } from './retort-cabinet.js'

const { PI, cos, sin } = Math
const shade = `
  uniform float seconds;
  varying vec2 mark;
  float hash(vec2 p){
    vec3 n=fract(vec3(p.xyx)*vec3(.1231,.1378,.0973));
    n+=dot(n,n.yzx+31.71);
    return fract((n.x+n.y)*n.z);
  }
  float frost(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
  }
  void main(){
    vec2 q=mark*vec2(22.,13.);
    float r=length(q);
    float a=atan(q.y,q.x);
    vec2 sector=vec2(atan(sin(a*16.),cos(a*16.))/16., r);
    float arch=abs(length(q-vec2(round(q.x/2.5)*2.5,0.))-1.61);
    float petals=abs(length(sector*vec2(4.,1.)-vec2(0.,3.913))-.881);
    float rail=abs(length(sector*vec2(5.,1.)-vec2(0.,4.36))-.893);
    float radial=abs(sin(a*8.))*r/8.;
    float lead=min(radial,min(rail,petals));
    float bands=abs(sin((r-.266)*5.17));
    lead=min(lead,bands*.213);
    if(r>5.3) lead=min(arch,abs(cos(q.x*1.257)));
    float rough=frost(q*29.);
    float gleam=frost(q*5.7+rough*.13)+.52*frost(q*16.88)+.34*rough;
    float moving=frost(q*1.33-vec2(.049,.082)*seconds);
    float grain=hash(floor(sector*vec2(32.,2.81))+round(a*2.546));
    float iron=smoothstep(.011,.026+fwidth(r)*.33,lead+.005*rough);
    vec3 color=mix(vec3(.006,.018,.063),vec3(.025,.16,.422),.53*gleam*(.48+.38*moving));
    color+=vec3(.25,.57,.684)*pow(1.-min(1.,abs(r-4.284)*.88),3.)*grain;
    if((rail<.225&&petals>.24)|| (abs(r-4.672)<.15 && radial<.527))
      color=mix(color,vec3(1.862,.413,.116),.58*grain+.13*gleam);
    float haze=exp(-abs(q.y+1.82)*.618)*.74;
    float bloom=exp(-abs(r-4.38)*1.78)*.412;
    color*=iron*(.47+gleam*.38);
    color+=haze*vec3(.021,.072,.191)+bloom*vec3(.079,.111,.24);
    float vignette=1.-.86*smoothstep(3.,7.,r);
    gl_FragColor=vec4((color+.006)*vignette,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
export function oriel(root, m, time, rand, glow) {
  const { brass, blue, steel, gold, oak, wire, stone } = m
  const screen = new T.ShaderMaterial({
    uniforms: { seconds: time },
    vertexShader: `
      varying vec2 mark;
      void main(){
        mark=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: shade,
  })
  attach(root, screen, new T.PlaneGeometry(22, 13), 0, 3.719, -4.933)
  const { put, finish } = casting(root, die)
  const lampMat = new T.SpriteMaterial({
    map: glow,
    transparent: true,
    opacity: 0.43,
    color: 0xff8e36,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const [d, mat] of [
    [3.432, steel],
    [3.336, brass],
    [4.817, blue],
    [5.225, brass],
    [2.603, steel],
    [2.524, gold],
  ]) {
    put('circ', mat, 0, 3.719, -4.496, d, d, d)
  }
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16
    const u = sin(a),
      v = cos(a)
    put('box', steel, 3.762 * u, 3.762 * v + 3.719, -4.546, 0.074, 2.4, 0.136, 0, 0, -a)
    put('box', brass, 3.762 * u, 3.762 * v + 3.719, -4.44, 0.016, 2.27, 0.023, 0, 0, -a)
    put('pin', gold, 3.33 * u, 3.33 * v + 3.719, -4.421, 0.298, 0.352, 0.141, 0, 0, -a)
  }
  for (const side of [-1, 1]) {
    for (const x of [3.51, 4.676, 5.977]) {
      const z = x < 4 ? -2.12 : -1.84
      put('rib', stone, x * side, 2.27, z, 0.49, 9.12, 0.62)
      for (const h of [1.035, 1.173, 3.426, 3.676, 5.049, 5.153]) {
        put('rib', h % 1 > 0.5 ? steel : brass, x * side, h, z, 0.617, 0.085, 0.679)
      }
      put('rib', gold, (x - 0.11) * side, 2.31, z + 0.211, 0.032, 8.29, 0.033)
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.125 + i * 1.461
      put('box', oak, 6.324 * side, y, -2.433, 5.244, 0.14, 1.187)
      const glint = rand() > 0.42
      for (let j = 0; j < 20; j++) {
        const x = side * (3.897 + 0.261 * j)
        const height = 0.569 + 0.731 * rand()
        const cover = [blue, oak, steel][Math.floor(rand() * 3)]
        const z = -2.137 - 0.129 * rand()
        put('box', cover, x, y + height / 2, z, 0.217, height, 0.631)
        for (const h of [0.121, 0.176, height * 0.832]) {
          put('box', brass, x, y + h, z + 0.314, 0.217, 0.024, 0.016)
        }
      }
      if (glint || i % 2 === 1) {
        const x = 3.993 * side
        put('rib', steel, x, y + 0.151, -1.641, 0.33, 0.31, 0.327)
        put('cup', brass, x, y + 0.29, -1.641, 0.221, 0.238, 0.221, PI)
        put('rivet', wire, x, y + 0.551, -1.641, 0.21, 0.418, 0.19)
        const light = new T.Sprite(lampMat)
        light.scale.setScalar(1.82)
        light.position.set(x, y + 0.583, -1.433)
        root.add(light)
      }
    }
  }
  finish()
}

export function desktop(root, time) {
  const u = { seconds: time, hue: { value: new T.Color() }, surge: { value: 0 } }
  // Transmitted highlights from the round flasks across the polished bench.
  const sheen = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: u,
    vertexShader: `varying vec3 point;
    void main(){
      point=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,
    fragmentShader: `
      varying vec3 point;
      uniform float seconds,surge;
      uniform vec3 hue;
      void main(){
        vec2 p=point.xz;
        p.y-=.151;
        float t=seconds*.73;
        float r=length(p);
        float a=atan(p.y,p.x);
        float f=sin(r*9.39+cos(a*4.+t)*1.973+sin(a*16.-t));
        float n=pow(1.-abs(f),5.);
        float d=distance(vec2(abs(p.x),p.y),vec2(2.211,-.151));
        float ray=pow(max(0.,sin(d*18.7+cos(a*9.+t)+f*.65)),11.);
        float pool=exp(-abs(r-1.446)*2.18);
        float side=exp(-abs(d-.871)*3.47);
        vec3 rgb=mix(hue,vec3(.27,.34,.58),.147)*(.095+n*.37)*pool;
        rgb+=mix(hue,vec3(.716,.54,.11),.49)*(.04+.29*ray)*side;
        gl_FragColor=vec4(rgb,.42+.45*surge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  attach(root, sheen, new T.PlaneGeometry(11, 6.05), 0, 0.009, 0.29, -PI / 2)
  return (hue, pulse) => {
    u.hue.value.copy(hue)
    u.surge.value = pulse
  }
}
