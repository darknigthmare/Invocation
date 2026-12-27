import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  tau = 2 * pi,
  sides = [-1, 1]
export const gold = 0xffc15e,
  brass = 0xb36a27,
  iron = 0x46506c,
  jade = 0x21ae85
export const ink = 0x101324,
  slate = 0x45495e,
  flame = 0xff8a36,
  ice = 0x6ee5ff

// Shared surfaces for the descending vessel and the fixed observatory.
// Keep the veins in object space and the light sources in world space.
export function stonework(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 p,n,local;
      varying vec4 coat;
      attribute vec4 finish;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        local=position;
        coat=finish;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec3 p,n,local;
      varying vec4 coat;
      uniform sampler2D clouds;
      uniform float time;
      const vec3 moon=vec3(.236,.511,1.),fire=vec3(1.,.317,.059),pool=vec3(.036,.924,.637),iris=vec3(.47,.13,.8);
      vec3 lamp(vec3 tint,vec3 source,vec3 N,vec3 R,float polish){
        vec3 delta=source-p;
        vec3 L=normalize(delta);
        float diffuse=.093+max(0.,dot(N,L));
        float highlight=pow(max(0.,dot(R,L)),42.)*polish;
        return tint*(diffuse+highlight)/(.26+dot(delta,delta));
      }
      void main(){
        int k=int(coat.a+.5);
        vec2 st=abs(n.y)>.68?local.xz:(abs(n.x)>.7?local.zy:local.xy);
        vec3 a=texture2D(clouds,st*.514).rgb;
        vec3 b=texture2D(clouds,st*2.36).rgb;
        vec3 V=normalize(cameraPosition-p);
        bool metal=k==1, stone=k==0||k==4;
        vec3 N=normalize(n+(vec3(a.g,a.b,b.g)-.5)*(metal?.073:stone?.251:.083));
        vec3 R=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float cloud=a.r+.47*b.r-.226;
        float seam=exp(-abs(.51-cloud)*42.);
        vec3 base=coat.rgb*(.34+.85*cloud);
        float gloss=metal?11.:k==2?4.:.51;
        float waveform=.972+.019*sin(time*6.)+.015*sin(time*9.1);
        float s=p.x<0.?-1.:1.;
        vec3 lit=vec3(.124,.163,.325)*(.77+.47*N.y);
        lit+=lamp(fire*waveform,vec3(s*2.27,1.311,.41),N,R,gloss)*2.46;
        lit+=lamp(moon,vec3(s*3.1,2.184,-2.61),N,R,gloss)*1.51;
        lit+=lamp(moon,vec3(2.24,5.23,-4.83),N,R,gloss)*28.;
        lit+=lamp(iris,vec3(-2.87,3.54,.18),N,R,gloss)*5.;
        lit+=lamp(pool,vec3(.0,1.041,.27),N,R,gloss)*.42;
        vec3 color=base*lit;
        if(metal||k==2){
          vec3 sky=mix(iris,moon,.5+.5*R.x)*(.75+.46*cos(R.x*23.))*smoothstep(-.4,.74,R.y);
          vec3 env=sky+fire*(.079+1.6*exp(-abs(R.y+.17)*14.))+.062;
          float stripe=exp(-abs(R.x+.51)*45.);
          if(metal){
            color=color*.411+(base+.019)*(.74*env+stripe*1.32+.817*fresnel);
            color=mix(color,vec3(.04,.22,.21)*lit,smoothstep(.86,1.17,cloud)*.68);
          }else{
            float vein=exp(-abs(.41-cloud)*21.);
            vec3 jade=mix(vec3(.002,.021,.029),coat.rgb,smoothstep(.21,.89,cloud));
            color=jade*(.13+.56*lit)+pool*(.051*seam+.083*vein+.241*fresnel);
            color+=env*.067+vec3(.32,.68,.44)*stripe*.43;
            color*=.67+.33*smoothstep(.14,.81,local.y);
          }
        }
        if(k==3)color=coat.rgb*(1.71+cloud+1.18*fresnel);
        if(k==4){
          float r=length(p.xz);
          float angle=atan(p.x,p.z);
          float ray=cos(angle*28.);
          float stripe=smoothstep(.987,1.,ray);
          color*=(.73+.16*cos(angle*14.))*(1.-stripe*.82);
          color+=vec3(.031,.041,.067)*seam;
          color+=lamp(fire,vec3(s*2.27,1.31,.41),N,R,9.)*fresnel*.213;
          vec3 reflection=mix(iris,moon,.5+.5*R.x);
          color+=reflection*(.034+.21*fresnel)*(.3+cloud);
          color*=.31+.69*smoothstep(.41,.961,r);
          float foot=length(vec2(abs(p.x)-2.27,p.z-.41));
          float base=length(vec2(abs(p.x)-2.834,p.z+1.311));
          color*=.17+.83*smoothstep(.01,.38,min(foot-.21,base-.455));
        }
        if(k==0||k==1)color*=.51+.49*smoothstep(.0,.32,p.y);
        if(k==5)color=coat.rgb*(.196+.213*cloud+.23*max(0.,N.y));
        if(k==6)color=coat.rgb*(.634+cloud);
        float d=distance(p,cameraPosition);
        color=mix(color,vec3(.017,.041,.086),1.-exp(-.00167*d*d));
        if(k==5||k==6){
          vec3 mist=mix(vec3(.081,.031,.17),vec3(.041,.114,.213),smoothstep(-5.,7.,p.x));
          float veil=1.-smoothstep(-5.4,.58,p.y+.432*(cloud-.5));
          color+=mist*.793*veil*veil;
        }
        gl_FragColor=vec4(color,1.);
        #ifndef TONE_MAPPING
          if(metal)gl_FragColor.a=.38+.21*cloud;else if(k==2)gl_FragColor.a=.65;
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  let pieces = []
  function put(g, x, y, z, c, kind = c === brass || c === gold || c === iron ? 1 : c === jade ? 2 : 0) {
    const count = g.attributes.position.count
    if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i))
    const rgb = new T.Color(c)
    const coat = new T.BufferAttribute(new Float32Array(count * 4), 4)
    for (let i = 0; i < count; i++) coat.setXYZW(i, rgb.r, rgb.g, rgb.b, kind)
    g.deleteAttribute('uv')
    g.setAttribute('finish', coat)
    pieces.push(g.translate(x, y, z))
  }
  function finish(dest) {
    dest.add(Object.assign(new T.Mesh(mergeGeometries(pieces), material), { castShadow: true }))
    pieces = []
  }
  function box(x, y, z, w, h, d, c, a = 0, k) {
    put(new T.BoxGeometry(w, h, d).rotateY(a), x, y, z, c, k)
  }
  function column(x, y, z, r, h, c, top = r, k, sides = 12) {
    put(new T.CylinderGeometry(top, r, h, sides), x, y, z, c, k)
  }
  function gem(x, y, z, r, h, c, k) {
    put(new T.OctahedronGeometry(1).scale(r, h, r), x, y, z, c, k)
  }
  function ring(x, y, z, r, w, c, flat = false, k, n = 40) {
    put(new T.TorusGeometry(r, w, 5, n).rotateX(flat ? pi / 2 : 0), x, y, z, c, k)
  }
  function curve(path, width, c, k, n = 16) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))), n, width, 5),
      0,
      0,
      0,
      c,
      k,
    )
  }
  function rod(a, b, r, top, c, k, n = 8) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b)
    const axis = v.clone().sub(u)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize())
    const g = new T.CylinderGeometry(top, r, axis.length(), n).applyQuaternion(q)
    const p = u.lerp(v, 0.5)
    put(g, p.x, p.y, p.z, c, k)
  }
  return { put, finish, box, column, gem, ring, curve, rod }
}
