// Both passes use the actual inverse projection, including the asymmetric
// frustum used when a page of the grimoire is open on one side.
const projection = `
  varying vec2 st;
  uniform sampler2D eyeDepth, lampDepth;
  uniform mat4 worldFromClip, lightFromWorld;
  uniform vec3 eyePosition, toLight, lightTint;
  uniform float opacityPerMetre, fieldWidth;
  uniform bool useRose;
  vec3 surfacePoint(){
    float z=texture2D(eyeDepth,st).r;
    vec4 p=worldFromClip*vec4(vec3(st,z)*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec3 lightUV(vec3 p){
    return (lightFromWorld*vec4(p,1.)).xyz*.5+.5;
  }
  float coverage(vec3 uv){
    vec3 edge=abs(uv-.5);
    return 1.-smoothstep(.425,.5,max(max(edge.x,edge.y),edge.z));
  }
  vec2 pane(vec3 p){
    return (p.xy-vec2(0.,4.04)-(p.z+6.02)*toLight.xy/toLight.z)/3.58;
  }
`

// Stratified single scattering. Each sample tests the light's view of the
// point, not just the colour of the nearest bright pixel on the screen.
// No time-varying noise: the same camera pose gives the same photograph.
export const scatterPass =
  projection +
  `
  uniform sampler2D stainedGlass;
  uniform int stepCount;
  uniform float beamPower;
  uniform highp sampler3D vapourField;
  vec3 illumination(vec3 p){
    vec3 uv=lightUV(p);
    float open=coverage(uv);
    if(open==0. || uv.z>textureLod(lampDepth,uv.xy,0.).r) return vec3(0.);
    if(useRose){
      vec2 q=pane(p);
      if(length(q)>.5 || p.z < -6.) return vec3(0.);
      vec4 glass=textureLod(stainedGlass,q+.5,4.05);
      // The clear centre and the brighter leaded petals project distinct
      // shafts. Widen their penumbra towards the end of the nave.
      float centre=exp(-dot(q,q)*135.);
      float focus=1.-smoothstep(.0,10.,p.z+6.);
      float paneLight=smoothstep(.15,.55,glass.g);
      float transmission=(.4+2.*paneLight+3.*centre)*(.33+.67*focus);
      return (glass.rgb+.22)*glass.a*open*transmission*6.;
    }
    return vec3(open);
  }
  // Sub-sample apertures in the glass are thinner than a march step.
  // Integrate a Gaussian at the closest point of the sightline to each
  // transmitted shaft. Test both the eye depth and the light depth there.
  float shaft(vec3 ray, float reach, vec2 q, vec2 axis, vec2 opening, float radius) {
    float speed2=max(.000001,dot(axis,axis));
    float t=dot(opening-q,axis)/speed2;
    float lengthScale=radius*inversesqrt(speed2);
    float area=smoothstep(-lengthScale,lengthScale,t)*
               (1.-smoothstep(reach-lengthScale,reach+lengthScale,t));
    if(area<=0.) return 0.;
    t=clamp(t,0.,reach);
    vec2 delta=(q+axis*t-opening)/radius;
    float r2=dot(delta,delta);
    if(r2>7.) return 0.;
    vec3 p=eyePosition+t*ray;
    vec3 uv=lightUV(p);
    if(uv.z>textureLod(lampDepth,uv.xy,0.).r) return 0.;
    float fade=smoothstep(-6.02,-5.7,p.z)*(1.-smoothstep(-5.4,1.9,p.z));
    return area*fade*exp(-r2)*min(1.,lengthScale*4.);
  }
  void main(){
    vec3 ray=surfacePoint()-eyePosition;
    float distanceToSurface=max(.001,length(ray));
    ray/=distanceToSurface;
    float reach=min(distanceToSurface,fieldWidth*1.35);
    float start=0.;
    vec3 filaments=vec3(0.);
    if(useRose){
      // Integrate only the chord that intersects the projected rose.
      // This concentrates samples on the glass even in a wide-angle shot.
      vec2 q=pane(eyePosition);
      vec2 axis=pane(eyePosition+ray)-q;
      float a=max(.0000001,dot(axis,axis));
      float b=dot(q,axis);
      float chord=sqrt(max(0.,b*b-a*(dot(q,q)-.25)));
      start=max(0.,(-b-chord)/a);
      reach=min(reach,(-b+chord)/a);
      if(reach<=start){
        gl_FragColor=vec4(0.,0.,0.,distanceToSurface);
        return;
      }
      float core=.59*shaft(ray,reach,q,axis,vec2(0.),.063)
                +.93*shaft(ray,reach,q,axis,vec2(.031,.01),.014)
                +.51*shaft(ray,reach,q,axis,vec2(-.084,-.041),.026);
      float petal=.61*shaft(ray,reach,q,axis,vec2(.185,.077),.033)
                 +.71*shaft(ray,reach,q,axis,vec2(.239,.099),.012)
                 +.42*shaft(ray,reach,q,axis,vec2(-.24,-.099),.031)
                 +.55*shaft(ray,reach,q,axis,vec2(-.31,-.129),.009);
      filaments=vec3(.18,.22,.24)*core+vec3(.086,.176,.24)*petal;
    }
    float stride=(reach-start)/float(stepCount);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float t=start+(.04+.92*jitter)*stride;
    float transmission=exp(-opacityPerMetre*start);
    vec3 energy=vec3(0.);
    for(int i=0;i<16;++i){
      if(i>=stepCount) break;
      vec3 point=eyePosition+ray*t;
      float grain=textureLod(vapourField,point*vec3(.11,.193,.11),0.).r;
      float low=exp(-max(0.,point.y)*1.31);
      float density=(.45+1.15*grain)*(.94+.79*low);
      float decay=exp(-opacityPerMetre*stride*density);
      energy+=illumination(point)*(transmission*(1.-decay));
      transmission*=decay;
      t+=stride;
    }
    // Rayleigh angular response and a forward Henyey-Greenstein lobe for dust.
    float mu=clamp(dot(ray,toLight),-1.,1.);
    const float g=.58;
    float mie=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
    float rayleigh=.75*(1.+mu*mu);
    vec3 light=lightTint*energy*beamPower*(.16*rayleigh+.19*mie);
    gl_FragColor=vec4(light+filaments*beamPower,distanceToSurface);
  }
`

export const incidentLight =
  projection +
  `
  uniform bool shade, scatter;
  uniform sampler2D volumeLight;

  uniform bool useAO;
  uniform int stepCount;
  uniform float screenFocal;
  // A blocker near the receiver leaves a sharp contact. As their light-space
  // separation grows, spread the disk over a wider penumbra.
  float occlusion(vec3 p) {
    vec3 uv=lightUV(p);
    float amount=coverage(uv);
    if(useRose) amount*=1.-smoothstep(.42,.60,length(pane(p)));
    if(amount==0.) return 0.;
    vec2 texel=1./vec2(textureSize(lampDepth,0));
    float z=uv.z-.35*texel.x;
    float sum=0., hits=0.;
    const vec2 disk[12]=vec2[12](
      vec2(.15,.16), vec2(-.31,-.02), vec2(.27,-.32), vec2(-.10,.50),
      vec2(-.35,-.48), vec2(.63,.11), vec2(-.58,.36), vec2(.21,-.75),
      vec2(.35,.76), vec2(-.86,-.23), vec2(.84,-.43),vec2(-.51,.85));
    for(int i=0;i<4;i++){
      float delta=z-textureLod(lampDepth,uv.xy+disk[i]*texel*3.1,0.).r;
      sum+=max(0.,delta);
      hits+=step(.00001,delta);
    }
    float radius=1.12+min(3.6,.062*sum/(max(hits,1.)*texel.x));
    float blocked=0.;
    int limit=stepCount<12 ? 6 : 12;
    for(int i=0;i<12;i++){
      if (i>=limit) break;
      vec2 offset=disk[i]*radius*texel;
      float depth=textureLod(lampDepth,uv.xy+offset,0.).r;
      blocked+=smoothstep(-.17*texel.x,.17*texel.x,z-depth);
    }
    return amount*blocked/float(limit);
  }

  // Horizon contact term in world units. Reconstruct the sampling radius
  // from the active lens instead of scaling it with the output resolution.
  float contact(vec3 p, float distanceToSurface) {
    vec3 crossN=cross(dFdx(p),dFdy(p));
    if(dot(crossN,crossN)<1.e-16 || distanceToSurface>24.)return 0.;
    vec3 N=normalize(crossN);
    vec2 texel=1./vec2(textureSize(eyeDepth,0));
    float radius=clamp(.24*screenFocal/max(.05,distanceToSurface),2.,36.);
    vec2 dir=vec2(.92388,.38268);
    mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
    float value=0.;
    for(int i=0;i<10;i++){
      vec2 uv=st+texel*dir*(1.3+radius*(.045+.103*float(i)));
      dir=spin*dir;
      float z=textureLod(eyeDepth,uv,0.).r;
      vec4 point=worldFromClip*vec4(vec3(uv,z)*2.-1.,1.);
      vec3 delta=point.xyz/point.w-p;
      float length2=dot(delta,delta);
      float above=max(.0,dot(N,delta)*inversesqrt(length2+.00001)-.14);
      value+=above*(1.-smoothstep(.002,.144,length2));
    }
    return min(.48,.195*value)*(1.-smoothstep(14.,24.,distanceToSurface));
  }
  // Joint bilateral upsampling keeps the far shaft behind a near wing.
  vec3 upsample(float distanceToSurface) {
    ivec2 size=textureSize(volumeLight,0);
    vec2 pixel=st*vec2(size)-.5;
    ivec2 centre=ivec2(floor(pixel+.5));
    vec4 sum=vec4(0.);
    for(int x=-1;x<=1;x++){
      for(int y=-1;y<=1;y++){
        ivec2 coord=centre+ivec2(x,y);
        vec4 tap=texelFetch(volumeLight,clamp(coord,ivec2(0),size-1),0);
        vec2 area=1.5-abs(vec2(coord)-pixel);
        float w=area.x*area.y/(1.+8.*abs(tap.a-distanceToSurface));
        sum+=vec4(tap.rgb*min(1.,distanceToSurface/max(.001,tap.a)),1.)*w;
      }
    }
    return sum.rgb/max(sum.a,.0001);
  }
  vec3 illuminate(vec3 color){
    if(!shade && !scatter && !useAO) return color;
    vec3 p=surfacePoint();
    float d=distance(eyePosition,p);
    if(useAO){
      float glow=max(color.r,max(color.g,color.b));
      color*=1.-contact(p,d)*(1.-smoothstep(.35,1.3,glow));
    }
    if(shade) {
      // Preserve the fill from candles, emissive glints and the sky.
      float highlight=smoothstep(.55,2.1,max(color.r,max(color.g,color.b)));
      color*=1.-occlusion(p)*mix(.38,.05,highlight);
    }
    if(scatter){
      // Integral of an exponential ground layer over the camera ray.
      float low=max(.0,min(p.y,eyePosition.y));
      float dy=abs(max(p.y,0.)-max(eyePosition.y,0.))*1.31;
      float layer=exp(-low*1.31)*(dy<.001?1.:(1.-exp(-dy))/dy);
      float transmission=exp(-opacityPerMetre*(.94+.79*layer)*min(d,fieldWidth*1.35));
      vec3 ambient=vec3(.029,.059,.096);
      color=mix(ambient,color,transmission)+upsample(d);
    }
    return color;
  }
`
