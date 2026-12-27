// Fixed stonework and all the living colonies share a single draw.
// The depth of the blue haze changes with the viewer's actual distance.
export const reefVertex = `
  varying vec3 p,n;
  varying vec4 coat;
  attribute vec4 finish;
  uniform float time;
  void main() {
    vec3 q=position;
    if(finish.w>4.5 && finish.w<6.5){
      float a=sin(time*1.3+q.z+q.x*.45+q.y*2.);
      q.x+=a*.042*q.y;
      q.z+=sin(time+q.x+q.y*.87)*.034*q.y;
    }
    p=(modelMatrix*vec4(q,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    coat=finish;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`

const light = `
  uniform sampler2D clouds;
  uniform float time;
  const vec3 moon=vec3(.183,.679,1.),gold=vec3(1.,.51,.141),reef=vec3(.044,.873,.758);
  float foam(vec2 q){return texture2D(clouds,q).r;}
  float wave(vec2 q){
    vec2 t=time*vec2(.018,-.012);
    vec2 st=q*.22;
    float a=foam(st+t),b=foam(st.yx*.97-t.yx);
    float v=foam(st*.84+.134*vec2(b,a)+t*.7);
    float w=foam(st.yx*1.12-.13*vec2(a,b)-t*.75);
    float narrow=exp(-19.*abs(v-w));
    float layer=exp(-24.*abs(a+b-.89));
    return narrow*(.46+.76*a)+.52*layer;
  }
  float shafts(vec2 q){
    float angle=(q.x+.91)/(max(.48,6.1-q.y*.7));
    vec2 uv=vec2(angle*.68,time*.012);
    float bars=foam(uv)+.54*foam(uv*vec2(4.5,1.3)+.3);
    return smoothstep(.44,1.46,bars);
  }
  float stripe(float d,float w){
    float aa=max(.0001,fwidth(d)*.7);
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
`

export const tideWall =
  light +
  `
  varying vec3 p;
  void main(){
    vec3 D=normalize(p-cameraPosition);
    vec2 q=vec2(D.x,D.y)*8.;
    vec2 uv=q*.061;
    vec2 t=vec2(.008,-.009)*time;
    float fog=foam(uv+t);
    float noise=foam(uv*3.86+t-fog*.105);
    float speck=foam(uv*11.+noise*.084);
    float depth=smoothstep(-3.,2.15,q.y+.31*(noise-.5));
    float haze=shafts(q)*(.4+.54*noise+.21*fog);
    float sun=exp(-.15*dot(q-vec2(-.82,2.4),q-vec2(-.82,2.4)));
    float edge=smoothstep(.35,2.42,abs(q.x));
    float rim=mix(.18,1.,smoothstep(-2.2,2.64,q.y));
    vec3 ambient=mix(vec3(.006,.011,.036),vec3(.009,.216,.317),depth);
    vec3 glow=mix(vec3(.015,.302,.452),vec3(.022,.62,.738),noise);
    vec3 c=ambient*(.5+.69*fog)+glow*(.17+.4*edge+haze*.67)*depth;
    c+=vec3(.226,.937,.966)*sun*depth*(.34+1.57*haze);
    c+=moon*.13*rim*pow(speck,3.);
    // The undulating surface seen through a break in the vault.
    float top=smoothstep(.58,2.89,q.y);
    float b=wave(vec2(q.x,q.y*3.13)/(abs(q.y)+.94));
    c+=vec3(.33,1.,1.)*(.25+b*.85)*top*top;
    c*=.39+.61*smoothstep(.15,2.93,length((q+vec2(0.,.86))*vec2(.81,1.)));
    c*=.49*(1.-.82*smoothstep(2.7,5.25,length(q*vec2(.92,.56))));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export const reefFragment =
  light +
  `
  varying vec3 p,n;
  varying vec4 coat;
  vec3 lantern(vec3 light,vec3 source,vec3 N,vec3 R,float polish){
    vec3 d=source-p;
    vec3 L=normalize(d);
    float gloss=pow(max(0.,dot(R,L)),34.)*polish;
    float diffuse=.122+max(0.,dot(L,N));
    return light*(diffuse+gloss)/(.192+dot(d,d));
  }
  vec3 marble(vec3 R,float stone,float pattern,float vein){
    vec2 st=p.xz;
    float r=length(st),a=atan(p.x,p.z+.00001);
    float seam=stripe(abs(fract(r*.89)-.5)-.49,.008);
    float h=abs(sin(a*14.));
    float edge=stripe(h,.04);
    vec3 base=vec3(.019,.059,.096)*(.39+stone)+vec3(.04,.068,.087)*vein;
    base*=1.-.72*max(seam,edge);
    float ring=stripe(r-2.014,.016)+stripe(r-2.113,.007)+stripe(r-2.323,.015);
    ring+=stripe(r-2.204-.084*cos(28.*a),.007);
    ring+=stripe(r-1.855-.098*h,.007);
    ring+=stripe(r-2.79-.28*abs(cos(7.*a)),.013);
    ring+=stripe(r-3.177,.008)+stripe(r-3.21,.017);
    base+=gold*ring*(.116+.336*stone);
    vec3 wall=p-R*(p.z+1.79)/min(-.013,R.z);
    float beam=exp(-abs(abs(wall.x)-3.122)*3.);
    float rainbow=exp(-abs(abs(p.x)-2.94)*2.);
    float center=1.-smoothstep(1.46,3.54,abs(wall.x));
    vec3 glow=reef*(.14+.24*center)+.71*gold*beam+vec3(.591,.044,.155)*rainbow;
    vec3 c=base+glow*(.082+.24*stone+.21*pattern);
    c+=moon*pattern*(.044+.117*stone);
    float bank=smoothstep(1.68,3.26,abs(p.x));
    float shade=1.-.814*bank;
    return c*shade*(.31+.69*smoothstep(.56,1.59,r));
  }
  void main(){
    int k=int(coat.a+.5);
    bool metal=k==1;
    vec3 V=normalize(cameraPosition-p);
    float d=distance(cameraPosition,p);
    float side=p.x<0.?-1.:1.;
    vec2 st=(abs(n.y)>.67?p.xz:(abs(n.x)>.68?p.zy:p.xy));
    vec3 grain=texture2D(clouds,st*.514).rgb;
    vec3 detail=texture2D(clouds,st*2.7).rgb;
    float stone=.73*grain.r+.27*detail.r;
    float vein=exp(-abs(stone-.4)*41.);
    vec3 N=normalize((gl_FrontFacing?n:-n)+(vec3(grain.gb,detail.g)-.5)*(metal?.073:k==0?.316:.104));
    vec3 R=reflect(-V,N);
    float F=pow(1.-clamp(dot(N,V),0.,1.),3.);
    vec2 causticUV=p.xz+vec2(.33,.56)*p.y;
    float pattern=wave(causticUV);
    float gloss=metal?11.:.8;
    vec3 base=coat.xyz*(.52+.83*stone);
    vec3 lit=vec3(.154,.246,.38)*(.72+.58*N.y);
    float puddle=smoothstep(.14,1.28,pattern);
    lit+=moon*(.31+.97*puddle)*max(0.,dot(N,vec3(-.25,.84,-.59)));
    lit+=lantern(gold,vec3(3.166*side,2.232,-1.288),N,R,gloss)*1.12;
    lit+=lantern(vec3(.96,.105,.069),vec3(3.23*side,.933,.62),N,R,gloss)*1.33;
    lit+=lantern(reef,vec3(2.441*side,.3,-1.11),N,R,gloss)*.79;
    lit+=lantern(moon,vec3(-1.,5.,-.8),N,R,gloss)*14.;
    vec3 c=base*lit;
    if(metal){
      vec3 env=mix(reef,moon,.5+.48*R.x)*(.75+.46*cos(R.x*23.))*smoothstep(-.4,.74,R.y);
      env+=gold*(.126+1.71*exp(-abs(R.y+.17)*14.))+.124;
      float gleam=exp(-abs(R.x+.51)*31.);
      c=c*.334+(base+.023)*(.81*env+gleam*1.363+.876*F);
      c=mix(c,vec3(.052,.13,.129)*lit,smoothstep(.76,.979,stone)*.78);
    }
    if(k==0)c+=vec3(.087,.131,.206)*vein*.23;
    if(k==3)c=coat.xyz*(1.9+stone+1.21*F);
    if(k==4)c=marble(R,stone,pattern,vein);
    if(k==7)c=vec3(.009,.029,.064)*(.66+abs(N.y)+stone);
    c*=.36+.64*smoothstep(-.02,.58,p.y+float(k==4));
    float fog=1.-exp(-.176*max(0.,d-9.88));
    vec2 q=normalize(p-cameraPosition).xy*8.;
    vec3 haze=mix(vec3(.005,.037,.086),vec3(.017,.37,.474),smoothstep(-3.2,2.33,q.y));
    c=mix(c,haze*(.63+.617*shafts(q)),fog);
    gl_FragColor=vec4(c,1.);
    #ifndef TONE_MAPPING
      if(metal)gl_FragColor.a=.32+.27*clamp(stone,0.,1.);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// A cheaper translucent-looking wrap light for the overlapping coral fronds.
export const colony = `
  varying vec3 p,n;
  varying vec4 coat;
  uniform sampler2D clouds;
  void main(){
    vec3 V=normalize(cameraPosition-p);
    vec3 N=normalize(gl_FrontFacing?n:-n);
    float rim=pow(1.-clamp(dot(N,V),0.,1.),2.);
    vec3 L=normalize(vec3(-.25,.84,-.59));
    float stone=texture2D(clouds,p.xy*1.41).r;
    float light=max(0.,dot(N,L));
    float specular=pow(clamp(dot(reflect(-V,N),L),0.,1.),21.);
    vec3 base=coat.xyz*(.52+.83*stone);
    float edge=smoothstep(.0,.56,p.y);
    vec3 c=base*(vec3(.152,.218,.36)+vec3(.221,.337,.43)*(1.36*light+.66*rim));
    float pulse=distance(vec3(abs(p.x),p.y,p.z),vec3(2.71,.454,.52));
    c+=base*vec3(.551,.11,.053)*exp(-2.*pulse);
    c+=(vec3(.007,.062,.071)*rim+vec3(.083,.121,.136)*specular)*edge;
    if(coat.w>5.5)c+=coat.xyz*(.58+.9*rim);
    c*=.43+.64*edge;
    c*=1.-.78*smoothstep(2.97,4.52,abs(p.x));
    c*=1.-.72*smoothstep(.94,2.77,p.z);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export const shoalVertex = `
  attribute vec4 swim;
  uniform float time;
  varying float glint;
  void main(){
    float phase=swim.w;
    float direction=sign(swim.z);
    float size=abs(swim.z);
    float a=phase+time*(1.81+size*1.32);
    float z=-3.71-.04*phase;
    vec3 q=position;
    q.z+=sin(a*3.71+q.x*3.)*max(-q.x,0.)*.29;
    q.x*=direction;
    q.y+=q.x*.082*sin(a*.31);
    q*=size;
    q.x+=mod(swim.x+time*direction*.33+12.,24.)-12.;
    q.y+=swim.y+.1*sin(a*.58)+.29*cos(time*.49+z);
    q.z+=z+.35*sin(a*.61);
    glint=position.y+sin(a*.71)*.14;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
  }`
export const shoalFragment = `
  varying float glint;
  void main(){
    vec3 c=mix(vec3(.004,.042,.084),vec3(.124,.393,.372),smoothstep(.162,.39,glint));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export const particlesVertex = `
  uniform float time;
  attribute vec2 bubble;
  varying float alpha,size;
  void main(){
    vec3 q=position;
    float b=position.x*5.39+position.z;
    q.y=mod(q.y+time*bubble.x,7.);
    q.x+=.121*sin(time*.78+b+q.y*2.);
    vec4 mv=modelViewMatrix*vec4(q,1.);
    size=bubble.y;
    alpha=(1.-smoothstep(3.43,6.83,q.y))*smoothstep(.0,.47,q.y);
    gl_PointSize=max(1.,size*8./(-mv.z));
    gl_Position=projectionMatrix*mv;
  }`
export const particlesFragment = `
  varying float alpha,size;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=length(p);
    if(d>1.) discard;
    float a=pow(1.-d,2.);
    if(size>4.5){
      float shell=1.-smoothstep(.022,.24,abs(d-.77));
      float flash=1.-smoothstep(.02,.31,length(p+vec2(.31,.47)));
      a=.184*shell+.17*shell*abs(p.y)+.67*flash;
    }
    gl_FragColor=vec4(.457,.874,1.,alpha*a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
