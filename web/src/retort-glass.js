import * as T from 'three'

// All volumes of the hollow glasses are local. Bound the refracted sight
// line by the back wall and both caps, then shade only its submerged segment.
const wall = `
  varying vec3 localPos, localNormal, sight;
  void main(){
    localPos=position;
    localNormal=normal;
    vec4 p=modelViewMatrix*vec4(position,1.);
    sight=p.xyz*mat3(modelViewMatrix);
    gl_Position=projectionMatrix*p;
  }
`
const liquid = `
  varying vec3 localPos, localNormal, sight;
  uniform vec3 deep, light;
  uniform float level, mixDepth, turn, time, pulse, width, halfSpan, tremor, receiver;
  const float tau=6.28318530718;
  float hash(vec2 p){
    vec3 n=fract(vec3(p.xyx)*vec3(.1231,.1378,.0973));
    n+=dot(n,n.yzx+31.71);
    return fract((n.x+n.y)*n.z);
  }
  float crest(vec3 p){
    vec2 k=p.xz/width;
    float r=dot(k,k);
    float curl=turn*(r-.5)*.167;
    float ripple=tremor*(.47*k.x*sin(time*6.)+.49*k.y+.27*sin(5.2*k.x+time*8.)*cos(k.y*4.));
    float edge=.016*exp(-abs(r-1.)*18.);
    return clamp((2.*level-1.)*(halfSpan-.057)+curl+ripple+edge,-halfSpan+.004,halfSpan);
  }
  float pearls(vec2 p){
    vec2 index=floor(p);
    float id=hash(index);
    vec2 offset=vec2(.29+.45*id,.29+.39*hash(index+4.));
    vec2 q=fract(p)-offset;
    float r=length(q)*8.;
    float size=.27+.59*fract(id*73.4);
    float w=clamp(fwidth(r),.025,.65);
    float rim=1.-smoothstep(.078,.09+w,abs(r-size));
    return step(.24,id)*rim*(.17+.77*smoothstep(-.075,.07,q.y-q.x));
  }
  void main(){
    vec3 n=normalize(localNormal);
    vec3 ray=normalize(sight);
    vec3 d=refract(ray,n,.762);
    float g=dot(d.xz,d.xz);
    float h=dot(localPos.xz,d.xz);
    float l=dot(localPos.xz,localPos.xz)-width*width;
    float cylinder=(sqrt(max(.0,h*h-l*g))-h)/max(.000001,g);
    float endCap=(halfSpan-sign(d.y)*localPos.y)/max(.0001,abs(d.y));
    float span=max(.00001,min(cylinder,endCap));
    vec3 tail=localPos+span*d;
    float a=localPos.y-crest(localPos), b=tail.y-crest(tail);
    float crossing=clamp(abs(a)/max(.00001,abs(a)+abs(b)),0.,1.);
    float start=a<0.?0.:crossing;
    float finish=b<0.?1.:crossing;
    float wet=level<.0005 ? 0. : max(0.,finish-start);
    float optical=span*wet;
    float face=1.-exp(-optical*7.7);
    vec3 middle=localPos+span*d*((start+finish)*.5);
    float y=(middle.y+halfSpan)/(2.*halfSpan);
    // Use the wall azimuth. The midpoint approaches the cylinder axis,
    // where its angle folds the bubbles into a bright vertical seam.
    float k=atan(localPos.x,localPos.z);
    float phase=k*3.+4.8*middle.y+time*.452+3.44*turn;
    float e=sin(phase)+sin(k*5.-3.84*middle.y+time*.44);
    float streak=sin(e*1.877+phase-19.*y+turn*(y-.66)*4.);
    float cell=pow(max(0.,.49+.255*e),4.)*.52+.48*pow(.5+.5*streak,6.);
    float wash=mixDepth+turn*.25;
    float boundary=y/ max(.006,level) + .075*e+.04*streak;
    vec3 dye=mix(deep,light,mix(smoothstep(.35,.76,boundary),.5+streak*.32,clamp(wash,.0,1.)));
    vec3 pigment=pow(dye,vec3(1.47));
    float caustic=.45+.21*e+.17*streak;
    vec3 color=mix(dye,pigment,.78)*max(.028,.127+.27*exp(-optical*1.48)+.083*e+.338*cell);
    color+=pigment*.21*caustic*caustic;
    float cap=(1.-smoothstep(-.02,.024,b))*smoothstep(-.009,.022,a);
    color+=cap*(dye*.91+vec3(.07,.101,.091))*(.48+.38*cell);
    float foam=exp(-abs(a)*91.);
    color+=mix(dye,vec3(1.,.98,.823),.49)*foam*1.67;
    float grains=pearls(vec2(k*width*6.,localPos.y*5.8-time*.542));
    grains+=pearls(vec2(k*width*13.+.1*sin(time*3.+y*4.),localPos.y*11.-time*2.7))*.58;
    color+=grains*mix(vec3(.63),dye*1.49,.46);
    float edge=pow(1.-clamp(-dot(n,ray),0.,1.),2.62);
    float lightwell=pow(max(0.,cos(k*3.-.78+e*.21)),6.);
    color+=dye*(.31*lightwell+.135*pulse)*(.5+1.-y);
    float foot=pow(1.-clamp(y,.0,1.),12.);
    color+=foot*(.24+dye*1.38)*(.52+.3*e+.17*streak);
    color*=face;

    // Reflections of the two slits and the honey-coloured skylight are
    // independent of fill. The opposite lip catches a much colder rim.
    vec3 r=reflect(ray,n);
    float azimuth=atan(r.x,r.z);
    float slit=exp(-abs(azimuth+.78)*26.)+.61*exp(-abs(azimuth+.584)*46.);
    float arc=exp(-abs(azimuth-1.17-.12*sin(r.y*8.))*22.);
    float rim=pow(1.-abs(n.z),2.18);
    float overhead=pow(max(0.,dot(r,normalize(vec3(.19,.62,.75)))),34.);
    float gloss=(slit+arc*.72)*(.25+.75*smoothstep(-.34,.4,r.y+localPos.y*.48))+.49*overhead;
    vec3 reflected=vec3(.56,.77,1.12)*(gloss+edge*.94+.047*rim);
    reflected+=vec3(1.63,.756,.238)*(arc*.37+slit*.32+edge*.34);
    reflected+=vec3(.94,1.31,1.6)*(.116*exp(-abs(azimuth-2.29)*33.)+rim*.218);
    float opacity=clamp(.127+.53*edge+gloss*.43+face*.829+receiver*.04,0.,.988);
    gl_FragColor=vec4(color+reflected+vec3(.006,.011,.021),opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function vessel(root, { x, y, z = 0, radius, height, receiver = false }) {
  const u = {
    width: { value: radius },
    halfSpan: { value: height / 2 },
    receiver: { value: +receiver },
    deep: { value: new T.Color() },
    light: { value: new T.Color() },
    level: { value: 0 },
    time: { value: 0 },
    pulse: { value: 0 },
    mixDepth: { value: 0 },
    turn: { value: 0 },
    tremor: { value: 0 },
  }
  const mesh = new T.Mesh(
    new T.CylinderGeometry(radius, radius, height, 64, 1),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: wall,
      fragmentShader: liquid,
    }),
  )
  mesh.position.set(x, y, z)
  mesh.name = receiver ? 'Éprouvette' : x === 0 ? 'Cuve de verre' : 'Doseur'
  mesh.renderOrder = receiver ? 5 : 3
  root.add(mesh)
  return (time, level, deep, light, pulse = 0, tremor = 0, turn = 0, mixDepth = 1) => {
    u.time.value = time
    u.deep.value.copy(deep)
    u.light.value.copy(light)
    u.level.value = T.MathUtils.clamp(level, 0, 1)
    u.tremor.value = tremor
    u.turn.value = turn
    u.pulse.value = pulse
    u.mixDepth.value = mixDepth
  }
}
