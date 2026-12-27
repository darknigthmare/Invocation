import * as T from 'three'
import { vapour } from './air-density.js'
import { cellCentres } from './glass-sound.js'

// Seven spherical volumes per active enclosure. Evaluate the ray segment
// inside each moving volume, including noise along the line of sight.
// The same instanced mesh carries a breath, a tap or an impact plume.
export function resonance(root) {
  const age = new T.Vector3(2, 2, 2)
  const kind = new T.Vector3()
  const pulse = new T.Vector3(2, 2, 2)
  const prior = []
  let cloud
  function mount() {
    const material = new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      uniforms: { fogBank: { value: vapour() }, eventTime: { value: age }, impulse: { value: kind } },
      vertexShader: `
        uniform vec3 eventTime, impulse;
        varying vec3 centre, surfacePoint;
        varying float radius, elapsed, force, variant;
        void main(){
          int cell = gl_InstanceID / 7;
          float n=float(gl_InstanceID-cell*7);
          elapsed=eventTime[cell];
          force=impulse[cell];
          variant=n;
          float t=elapsed-n*.014;
          if(t<0. || t>=1.68 || force<.5){
            gl_Position=vec4(3.,3.,3.,1.);
            return;
          }
          float angle=2.39996*n+float(cell)*.62;
          vec3 unit=vec3(cos(angle),sin(angle),sin(n*3.54));
          float spread=.081+.43*sqrt(t);
          vec3 origin=vec3((float(cell)-1.)*4.5, 1.53, 1.64);
          if(force>2.5) {
            // The jet is pushed outwards by the fallen sill.
            origin+=vec3((n-3.)*.456, -1.32+.22*t, .48+.34*t);
            origin+=unit*spread*vec3(.34,.53,.74);
            radius=(.114+.421*sqrt(t))*(.91+.18*unit.z);
          } else {
            // The voice originates behind the pane. A knock spreads
            // towards the listening position on the walkway.
            float tap=step(1.5,force);
            origin+=vec3(0.,-.23+.31*t+.29*tap, mix(-.38+.22*t,.26+.16*t,tap));
            origin+=unit*spread*vec3(1.,.92,.17);
            radius=(.065+.18*sqrt(t))*(1.+.21*unit.z);
          }
          centre=(modelMatrix*vec4(origin,1.)).xyz;
          surfacePoint=centre+position*radius;
          gl_Position=projectionMatrix*viewMatrix*vec4(surfacePoint,1.);
        }`,
      fragmentShader: `
        precision highp sampler3D;
        uniform sampler3D fogBank;
        varying vec3 centre, surfacePoint;
        varying float radius, elapsed, force, variant;
        void main(){
          vec3 direction = normalize(surfacePoint-cameraPosition);
          vec3 delta = centre-cameraPosition;
          float proj = dot(direction,delta);
          float extent = sqrt(max(0.,radius*radius-dot(delta,delta)+proj*proj));
          float stepLen = extent/3.;
          float shift=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          vec3 start = cameraPosition+direction*(proj-extent+stepLen*shift);
          vec3 uvw = vec3(.19*variant,-elapsed*.42,elapsed*.078);
          float transmittance=1., radiance=0.;
          for(int i=0;i<6;i++) {
             vec3 p=start+direction*(float(i)*stepLen);
             vec3 local=(p-centre)/radius;
             float density = texture(fogBank,local*.37+uvw).r;
             float d=smoothstep(.238,.72,density)*max(0.,1.-dot(local,local));
             float opacity=1.-exp(-d*stepLen*1.73/radius);
             radiance+=transmittance*opacity*(1.12+.6*local.y+.35*density);
             transmittance*=1.-opacity;
          }
          vec3 tint=force>2.5 ? vec3(.55,.38,.31) : force>1.5 ? vec3(1.45,.64,.19) : vec3(.13,1.05,1.35);
          float gate=smoothstep(0.,.11,elapsed)*(1.-smoothstep(.31,1.65,elapsed));
          float alpha=(1.-transmittance)*gate*(force>2.5?.6:.36);
          vec3 color=tint*(radiance/max(.002,1.-transmittance));
          gl_FragColor=vec4(color,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    cloud = new T.InstancedMesh(new T.SphereGeometry(1, 16, 10), material, 21)
    cloud.name = 'Souffle et poussière · 21 volumes'
    cloud.frustumCulled = false
    cloud.visible = false
    cloud.renderOrder = 4
    root.add(cloud)
  }
  function signal(i, tap) {
    kind.setComponent(i, tap ? 2 : 1)
    age.setComponent(i, 0)
    pulse.setComponent(i, 0)
  }
  function step(index, slot, sample, dt, motion) {
    const same = prior[index] === slot?.room
    prior[index] = slot?.room
    let time = Math.min(2, age.getComponent(index) + dt)
    if (!motion || !slot || !same) {
      time = 2
      kind.setComponent(index, 0)
    } else if (sample.elapsed < 0.001 && slot.breach?.aggravated) {
      kind.setComponent(index, 3)
      time = 0
    }
    age.setComponent(index, time)
    pulse.setComponent(index, time)
    if (index !== cellCentres.length - 1) return
    const visible = Math.min(age.x, age.y, age.z) < 1.68
    if (visible && !cloud) mount()
    if (cloud) cloud.visible = visible
  }
  return { signal, step, pulse, kind, dispose: () => cloud?.dispose() }
}
