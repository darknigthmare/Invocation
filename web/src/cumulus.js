import * as T from 'three'
import { vapour } from './air-density.js'

// Each sky retains its own landmark (eclipse, moon, planet or distant ridge).
// Integrate a layer above the horizon in kilometres. Both the reflected and
// the main camera sample the same field in world space.
export const atmosphere = `
  #define ABYSS_WEATHER 1
  uniform sampler2D overcastSky, moonriseSky;
  uniform highp sampler3D cloudMass;
  uniform vec4 cloudState;
  uniform vec3 sunVector;
  uniform int cloudSteps;
  uniform float skyFlash;
  #ifndef ABYSS_SURFACE
    uniform vec4 squall,season;
  #endif

  float skyDensity(vec3 p){
    float h=(p.y-1.42)*.74;
    float profile=smoothstep(.0,.19,h)*(1.-smoothstep(.41,1.,h));
    vec3 advect=vec3(.0031,-.00015,.00095)*cloudState.x*(.44+squall.w);
    vec3 w=p*vec3(.136,.191,.136)+advect;
    float cumulus=texture(cloudMass,w).r;
    float border=texture(cloudMass,2.83*w-advect*.34).r;
    float erosion=texture(cloudMass,9.43*w+advect*.53).r;
    float cover=.328*squall.y;
    return profile*smoothstep(.656-cover,.81-cover,cumulus*.61+border*.28+.11*erosion);
  }

  float columnShade(vec3 p,vec3 sunward) {
    // Two quadrature points across the sunlit part of a cloud.
    float inside=skyDensity(p+.132*sunward);
    float edge=skyDensity(p+.414*sunward);
    return exp(-inside*1.72-edge*1.51);
  }

  vec3 airColumn(vec3 initial,vec3 d,float density) {
    if(cloudState.w<.5||d.y<-.17)return initial;
    vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
    float light=season.x;
    float warmth=season.y;
    vec3 film=mix(texture2D(moonriseSky,uv).rgb*.083,texture2D(overcastSky,uv).rgb*.63,light);
    float mu=clamp(dot(d,sunVector),-1.,1.);
    float vertical=max(.02,d.y);
    float distanceScale=1./sqrt(vertical*vertical+.016);
    vec3 beta=vec3(.061,.131,.302);
    float aerosol=.068+squall.z*.113;
    float rayleigh=.75*(1.+mu*mu);
    float g=.77;
    float mie=(1.-g*g)/pow(max(.02,1.+g*g-2.*g*mu),1.5);
    vec3 extinct=exp(-(beta+aerosol)*distanceScale*.71);
    vec3 scatter=(1.-extinct)*(rayleigh*beta+.16*mie*aerosol)/(beta+aerosol);
    vec3 source=mix(vec3(.114,.162,.213),vec3(.64,.74,.826),light);
    source=mix(source,vec3(.81,.476,.241),.48*warmth);
    vec3 sky=film*extinct+scatter*source*(.43+.35*light);
    sky+=source*pow(max(0.,mu),1876.)*3.1*light;
    float horizon=smoothstep(-.156,.116,d.y);
    #ifdef ABYSS_SURFACE
    initial*=vec3(.36,.34,.31);
    sky*=.47+.31*light-.17*squall.y;
    #endif
    vec3 c=mix(initial,sky,density*horizon*cloudState.z);
    // Keep small, bright celestial bodies behind the passing cloud bank.
    c+=max(initial-vec3(.55),vec3(0.))*density*horizon*cloudState.z;
    if(cloudSteps>0&&d.y>.016){
      vec3 origin=cameraPosition*.001;
      float elevation=sqrt(d.y*d.y+.0064);
      float start=(1.42-origin.y)/elevation;
      float ds=1.35/(elevation*float(cloudSteps));
      vec3 toward=normalize(vec3(d.x,elevation,d.z));
      vec3 energy=vec3(0.);
      float through=1.;
      vec3 sunward=normalize(vec3(sunVector.x,max(sunVector.y,.23),sunVector.z));
      for(int k=0;k<22;k++){
        if(k>=cloudSteps||through<.024)break;
        vec3 p=origin+toward*(start+(float(k)+.5)*ds);
        float fill=skyDensity(p);
        if(fill<.004)continue;
        float brightness=cloudSteps<9?1.-.7*fill:columnShade(p,sunward);
        float absorbed=1.-exp(-fill*ds*3.66);
        vec3 ambient=vec3(.038,.062,.086)*(.49+1.6*light+.35*warmth);
        vec3 diffuse=source*(.36+.056*mie)*brightness;
        energy+=through*absorbed*(ambient+diffuse)*(.54+.46*light);
        through*=1.-absorbed;
      }
      c=mix(c,c*through+energy,smoothstep(.015,.15,d.y)*density);
    }
    vec3 veil=mix(vec3(.025,.056,.069),vec3(.29,.335,.37),light);
    c+=skyFlash*horizon*vec3(.17,.28,.41);
    return mix(c,veil,squall.z*.43*exp(-abs(d.y)*3.3)*density);
  }
`

export function cloudBudget(q, weather, options) {
  if (!options.atmosphere || !options.cinema || q <= 0.55 || weather.id === 'off') return 0
  return q < 1 ? 7 : q < 1.25 ? 13 : 22
}
export function cumulus(maps) {
  const seed = vapour()
  const uniforms = {
    overcastSky: { value: maps.sky },
    moonriseSky: { value: maps.moon },
    cloudMass: { value: seed },
    cloudState: { value: new T.Vector4() },
    sunVector: { value: new T.Vector3() },
    cloudSteps: { value: 0 },
    skyFlash: { value: 0 },
  }
  return {
    uniforms,
    update(q, options, clock, seconds) {
      uniforms.sunVector.value.set(-clock.azimuth, clock.altitude, -0.42).normalize()
      uniforms.cloudState.value.set(
        options.motion ? seconds : 0,
        clock.age,
        options.artDirection === 'abyss' ? 0.904 : 0.53,
        clock.id === 'off' ? 0 : 1,
      )
      uniforms.cloudSteps.value = cloudBudget(q, clock, options)
    },
    dispose() {
      seed.dispose()
    },
  }
}
