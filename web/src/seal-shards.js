import * as T from 'three'

// Six enamel stones between adjacent sockets. Keep them on the existing
// luminous floor draw, each with a closed back and a raised central facet.
// The brass and masonry underneath remain part of the room at all times.
export function inlaidSeal() {
  const count = 42,
    step = (2 * Math.PI) / count
  const p = [-3.3, 3.3, 0, -3.3, -3.3, 0, 3.3, 3.3, 0, 3.3, -3.3, 0]
  const launch = new Array(16).fill(0)
  const bevel = new Array(8).fill(0)
  const indices = [0, 1, 2, 2, 1, 3]
  for (let i = 0; i < count; i++) {
    const angle = (i + 0.5) * step
    const delay = 0.624 + (0.21 * ((i * 23) % 41)) / 41
    const speed = 3.82 + (1.49 * ((i * 17) % 43)) / 43
    const travel = 0.25 + (0.64 * ((i * 13) % 41)) / 41
    const inner = -0.061 - 0.023 * Math.sin(i * 2.7),
      outer = 0.08 + 0.029 * Math.cos(i * 1.7)
    const cut = 0.5 + 0.5 * Math.sin(i * 3.43)
    const rim = [
      [-0.108, 0.033, inner],
      [0.055 + 0.064 * cut, 0.013, inner * 0.76],
      [0.069 * cut, 0.029, outer * 1.29],
      [-0.105 + 0.064 * cut, 0.019, outer * 0.44],
    ]
    const peak = [0.036 * Math.sin(i * 3.1), 0.116 + 0.029 * Math.cos(i), 0.009]
    function vertex(position, edge, value) {
      indices.push(p.length / 3)
      p.push(...position)
      launch.push(angle, delay, speed, travel)
      bevel.push(edge, value)
    }
    for (let edge = 0; edge < 4; edge++) {
      const a = rim[edge],
        b = rim[(edge + 1) % 4]
      const tint = [0.28, 0.6, 0.35, 0.76][edge]
      vertex(a, 1, tint)
      vertex(b, 1, tint)
      vertex(peak, 0, tint)
      vertex(a, 1, 0.08)
      vertex([0, 0, 0], 0, 0.08)
      vertex(b, 1, 0.08)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('launch', new T.Float32BufferAttribute(launch, 4))
  geo.setAttribute('bevel', new T.Float32BufferAttribute(bevel, 2))
  geo.setIndex(indices)
  return geo
}

// Time in seconds from confirmation. Gravity, a single damped rebound and
// horizontal drag are evaluated analytically, including after a dropped frame.
export const scatter = `
  attribute vec4 launch;
  attribute vec2 bevel;
  varying vec2 floorPos;
  varying vec4 chip;
  // Match WatchShards.ush on devices with approximate native trig.
  // Only the 1,008 corners of the seal pass through this function.
  float chipSin(float x){
    float t=x-tau*floor(x/tau+.5);
    t=min(t, .5*tau-t);
    t=max(t,-.5*tau-t);
    float q=t*t;
    float p=-2.50521084e-8;
    p=p*q+2.75573192e-6;
    p=p*q-1.98412698e-4;
    p=p*q+8.33333333e-3;
    p=p*q-1.66666667e-1;
    return t+t*q*p;
  }
  float chipCos(float x){return chipSin(x+.25*tau);}
  void main(){
    floorPos=position.xy;
    chip=vec4(0.);
    vec3 p=vec3(position.x,.077,position.y);
    if(launch.z>0.){
      float a=launch.x;
      int id=int(floor(a*42./tau));
      float spin=float(((id*2+1)*19)%84)*(tau/84.);
      float dt=max(0.,time-launch.y);
      float speed=launch.z;
      float flight=2.*speed/9.81;
      float bounce=.24*flight;
      float first=min(dt,flight);
      float second=clamp(dt-flight,0.,bounce);
      float h=first*(speed-4.905*first)+second*(.24*speed-4.905*second);
      float drift=1.-exp(-1.48*dt);
      float tumble=tau*first/flight+.44*chipSin(3.141593*second/bounce);
      float sn=chipSin(tumble),cs=chipCos(tumble);
      float crumble=1.-smoothstep(3.,3.85+.11*chipSin(a*7.),cue);
      vec3 local=position*crumble;
      local.yz=mat2(cs,sn,-sn,cs)*local.yz;
      float roll=chipSin(3.141593*first/flight)*chipSin(spin)*2.;
      sn=chipSin(roll);
      cs=chipCos(roll);
      local.xz=mat2(cs,sn,-sn,cs)*local.xz;
      float radius=1.68+launch.w*drift;
      a+=.12*drift*chipCos(3.*a);
      vec2 outward=vec2(chipSin(a),-chipCos(a));
      vec2 tangent=vec2(-outward.y,outward.x);
      p.xz=outward*(radius+local.z)+tangent*local.x;
      p.y=.081+local.y+max(0.,h);
      float view=dot(outward,cameraPosition.xz/max(.01,length(cameraPosition.xz)));
      float alpha=.62*crumble*(1.-.7*smoothstep(.55,.99,view)*smoothstep(.41,1.,h));
      float impact=1.-smoothstep(.0,.13,abs(dt-flight));
      chip=vec4(bevel,alpha*(1.+.68*impact),1.);
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
