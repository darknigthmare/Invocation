// Use the stonework vertex shader. Grain and glass stay in object space
// while the lanterns and the changing reflections use world positions.
export const fragment = `
varying vec3 p,n,local;
varying vec4 coat;
uniform sampler2D clouds;
uniform float time;
uniform vec2 transit;
uniform vec3 carriages;
const vec3 bronze=vec3(.873,.391,.137),ice=vec3(.16,.62,.97),sea=vec3(.047,.708,.65),fire=vec3(1.,.303,.047);
float cloud(vec2 q){return texture2D(clouds,q).r;}
float line(float d,float w){float aa=max(fwidth(d)*.7,.0001);return 1.-smoothstep(w-aa,w+aa,abs(d));}
vec3 glass(vec2 q,float phase){
  vec2 t=vec2(time*.013,phase);
  float r=length(q-vec2(0.,1.76));
  float a=atan(q.y-1.76,q.x+.00001);
  float swirl=cloud(q*.291+t*.53);
  float grain=cloud(q*.634+swirl*.135-t*.77);
  float s=cloud(q*1.478+grain*.061+t);
  float mica=cloud(q*3.13+grain*.019);
  float fog=.47*swirl+.34*grain+.19*s;
  float stream=sin(a*3.+r*5.+fog*4.4-time*.28);
  float edge=smoothstep(.72,1.16,r*.71+abs(q.x)*.456);
  float glint=exp(-abs(fog-.66)*41.);
  float light=pow(max(0.,fog),2.)*(.54+.34*stream+.38*glint);
  vec3 tint=mix(vec3(.167,.123,.493),vec3(.05,.539,.701),smoothstep(.19,.85,s+.221*q.y-.29));
  vec3 c=tint*(.041+light+edge*.165)+sea*glint*(.029+.193*edge);
  float scratch=pow(smoothstep(.52,.98,mica),5.);
  float ray=pow(max(0.,sin(q.x*4.91+q.y*2.813+phase+grain*.184)),12.);
  c+=ice*(.014+.071*ray+.235*scratch);
  float limb=abs(length(vec2(abs(q.x)+.421,max(0.,q.y-1.9)))-1.644);
  c+=sea*exp(-limb*6.)*(.31+.714*swirl);
  return c;
}
vec3 lantern(vec3 light, vec3 src, vec3 N, vec3 R, float gloss){
  vec3 d=src-p;
  vec3 l=normalize(d);
  return light*(.078+max(0.,dot(N,l))+pow(max(0.,dot(R,l)),26.)*gloss)/(.18+dot(d,d));
}
vec3 pavement(vec3 R,float stone){
  vec2 ground=p.xz;
  vec2 q=vec2(abs(p.x)-1.42,p.z-.65);
  float r=length(q), a=atan(q.y,q.x+.00001);
  vec2 grid=fract(ground*vec2(1./.71,1./.71)+.5)-.5;
  float seam=1.-line(.5-max(abs(grid.x),abs(grid.y)),.005);
  vec3 c=vec3(.021,.028,.064)*(.57+.7*stone)*seam;
  // Evaluate the door and lamp field along the reflected ray through a
  // polished slab. There is no recursive scene pass or mirrored creature.
  vec3 hit=p-R*(p.z+1.05)/min(-.012,R.z);
  vec2 h=vec2(abs(hit.x)-1.42,hit.y);
  float dist=length(vec2(abs(h.x)+.42,max(0.,h.y-1.9)));
  float mask=1.-smoothstep(1.48,1.74,dist);
  float metal=exp(-abs(dist-1.73)*17.);
  float glow=exp(-abs(abs(hit.x)-3.24)*5.);
  float open=hit.x<0.?transit.x:transit.y;
  vec3 env=metal*bronze+glow*fire+mask*mix(ice,sea,open)*(.084+open*.512+pow(stone,3.))+vec3(.053,.038,.144);
  float strip=abs(fract(a*5.093+.5)-.5);
  float wheel=line(r-1.126,.012)+line(r-1.316,.015)+line(r-1.351,.004);
  float runes=line(r-1.217,.045)*line(strip,.019);
  float frieze=.68*line(r-1.216-.059*sin(a*16.),.008);
  float rail=line(abs(q.x)-.761,.009)*step(q.y,0.)*smoothstep(.0,.13,-q.y);
  float hall=line(abs(p.x)-2.84,.013)+line(abs(p.x)-2.96,.008);
  c+=bronze*(wheel+runes+frieze+rail+hall)*(.39+.61*stone);
  c+=sea*rail*.45;
  // Echo the tracery of the clerestory on the foreground tiles.
  vec2 seal=ground-vec2(0.,3.59);
  float radius=length(seal),angle=atan(seal.y,seal.x+.00001);
  float rays=abs(cos(8.*angle));
  float bevel=line(radius-1.483,.014)+line(radius-1.552,.006)+line(radius-1.186,.007);
  bevel+=line(radius-1.345-.126*rays,.008);
  bevel+=line(radius-.967-.151*rays,.004);
  bevel+=line(radius-.423,.008)+line(radius-.393,.005);
  c+=bronze*(.136+.371*stone)*bevel;
  c+=env*(.23+.46*pow(max(0.,1.-R.y),2.))*(.21+.53*stone);
  float candle=abs(abs(p.x)-3.12-.49*p.z);
  c+=fire*exp(-candle*7.311)*(.19+stone*.25);
  float foot=length(vec2(abs(p.x)-3.25,p.z-.211));
  float wall=length(vec2(min(abs(p.x),abs(abs(p.x)-2.87)),p.z+1.05));
  vec2 rel=vec2(q.x,p.z-(p.x<0.?carriages.x:carriages.y));
  float occlusion=(1.-smoothstep(1.014,1.184,length(rel)))*carriages.z;
  return c*(.164+.836*smoothstep(.04,.461,min(foot,wall)))*(1.-.91*occlusion);
}
void main(){
  int kind=int(coat.a+.5);
  vec3 V=normalize(cameraPosition-p);
  vec2 uv=abs(n.y)>.68?local.xz:abs(n.x)>.71?local.zy:local.xy;
  vec3 grain=texture2D(clouds,uv*.647).rgb;
  vec3 detail=texture2D(clouds,uv*2.31).rgb;
  bool metal=kind==1;
  vec3 N=normalize((gl_FrontFacing?n:-n)+(vec3(grain.gb,detail.g)-.5)*(metal?.076:kind==4?.121:.168));
  vec3 R=reflect(-V,N);
  float wave=.98+.07*sin(time*6.)+.053*sin(time*9.1);
  float f=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float s=p.x<0.?-1.:1.;
  float u=s<0.?transit.x:transit.y;
  float stone=grain.r*.62+detail.r*.38;
  float vein=exp(-abs(stone-.39)*41.);
  float gloss=metal?9.:.57;
  vec3 base=coat.rgb*(.43+.77*stone);
  vec3 lit=vec3(.216,.242,.447)*(.64+.44*N.y);
  lit+=lantern(fire*wave,vec3(3.21*s,1.533,.23),N,R,gloss)*1.664;
  lit+=lantern(fire*wave,vec3(3.91*s,1.193,1.52),N,R,gloss)*.81;
  lit+=lantern(ice,vec3(1.42*s,2.4,-.17),N,R,gloss)*2.153;
  lit+=lantern(sea,vec3(1.42*s,1.38,-2.36),N,R,gloss)*(.85+u*5.);
  lit+=lantern(vec3(.53,.217,.427),vec3(0.,3.77,2.63),N,R,gloss)*7.;
  vec3 c=lit*base;
  if(metal){
    vec3 sky=mix(vec3(.51,.12,.233),ice,.5+.49*R.x)*(.75+.46*cos(R.x*23.))*smoothstep(-.4,.74,R.y);
    vec3 env=sky+fire*(.12+1.41*exp(-abs(R.y+.17)*14.))+.111;
    float shine=exp(-abs(R.x+.51)*31.);
    c=c*.394+(base+.023)*(.76*env+shine*1.163+.786*f);
    c=mix(c,vec3(.052,.13,.129)*lit,smoothstep(.815,.984,stone)*.7);
  }
  if(kind==0)c+=vec3(.087,.131,.206)*vein*.19;
  if(kind==3)c=coat.rgb*(1.71+stone+1.21*f);
  if(kind==4)c=pavement(R,stone);
  if(kind==5)c=glass(local.xy,0.)+ice*.354*f;
  if(kind==6){
    // Deep-water shafts beyond the opened leaves.
    float x=abs(p.x)-1.42;
    vec2 q=vec2(x,p.y);
    float r=length(q-vec2(0.,1.46));
    float glow=exp(-r*r*.74);
    float rays=cloud(vec2(x*.322+p.y*.021,time*.018));
    c=glass(q*.41,1.634)+sea*(glow*.752+.711*rays*smoothstep(.31,1.32,p.y));
    c+=ice*exp(-abs(r-.87)*32.)*.35+vec3(.49,1.,1.)*pow(glow,5.)*1.34;
  }
  if(kind==7)c=base*(.14+.316*lit)+vec3(.19,.059,.067)*f;
  if(kind==8){
    vec2 q=p.xy-vec2(0.,4.926);
    float r=length(q);
    float a=atan(q.x,q.y+.00001);
    float rose=cos(a*10.);
    float facet=1.-smoothstep(.31,.38,abs(rose+.514*sin(r*16.)));
    vec3 pane=mix(ice,sea,rose*.5+.5);
    pane=mix(pane,vec3(.97,.12,.17),facet);
    float gleam=.23+.47*smoothstep(.18,.68,stone)+1.4*exp(-r*r*5.);
    c=pane*gleam*(.76+.24*cos(a*20.))*(.63+.37*abs(sin(r*23.)));
  }
  c*=1.-.85*smoothstep(5.35,8.35,p.y);
  if(kind<=1)c*=.521+.479*smoothstep(.0,.32,p.y);
  float d=distance(p,cameraPosition);
  c=mix(c,vec3(.017,.041,.086),1.-exp(-.00055*d*d));
  gl_FragColor=vec4(c,1.);
    #ifndef TONE_MAPPING
      if(metal)gl_FragColor.a=.32+.27*clamp(stone,0.,1.);
    #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
