import * as T from 'three'

// One leading drop and two satellites per wet tooth. At most 100 groups
// per second, each lasting <= .56 s, so no live group gets overwritten.
const groups = 60
const lifetime = 0.56

export function wheelSpray(root) {
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  const launch = new T.InstancedBufferAttribute(new Float32Array(groups * 4), 4, false, 3)
  geometry.setAttribute('launch', launch.setUsage(T.DynamicDrawUsage))
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, lifetime: { value: lifetime } },
    vertexShader: `
      uniform float clock, lifetime;
      attribute vec4 launch; // angle, signed speed, release time, pigment
      varying vec2 disc;
      varying vec4 tint;
      void main(){
        float age=clock-launch.z;
        float id=float(gl_InstanceID);
        vec3 rnd=fract((id+1.)*vec3(.618034,.41421,.73205));
        float phase=age/(lifetime*(.62+.38*rnd.y));
        vec2 radial=vec2(sin(launch.x),cos(launch.x));
        vec2 tangent=vec2(radial.y,-radial.x);
        vec3 p=(modelMatrix*vec4(radial*1.35,.126,1.)).xyz;
        vec2 v=tangent*launch.y*(.67+.34*rnd.z)+radial*(.48+1.12*rnd.x);
        vec3 speed=mat3(modelMatrix)*vec3(v,.25+.92*rnd.y);
        p+=speed*age;
        p.y-=4.905*age*age;
        speed.y-=9.81*age;
        if(phase>=1. || p.y<=0.){
          gl_Position=vec4(0.,0.,2.,1.);
          return;
        }

        // Stretch the droplet along its projected velocity. Keep the
        // reflection of the overhead glass fixed in camera space.
        vec4 eye=viewMatrix*vec4(p,1.);
        vec3 flow=mat3(viewMatrix)*speed;
        vec2 projected=flow.xy-flow.z*eye.xy/eye.z;
        vec2 axis=length(projected)>.001 ? normalize(projected) : vec2(0.,1.);
        vec2 along=axis*position.y;
        disc=along+vec2(axis.y,-axis.x)*position.x;
        float radius=(gl_InstanceID%3==0 ? .022 : .011)*(.66+.51*rnd.x);
        eye.xy+=radius*(disc+along*min(1.7,.48*length(projected)));
        gl_Position=projectionMatrix*eye;
        vec3 dye=mix(vec3(.054,.84,1.),vec3(.57,.24,1.),smoothstep(.3,.48,launch.w));
        dye=mix(dye,vec3(1.,.246,.077),smoothstep(.52,.7,launch.w));
        float fade=(1.-smoothstep(.48,1.,phase))*smoothstep(0.,.09,p.y);
        tint=vec4(dye,fade);
      }`,
    fragmentShader: `
      varying vec2 disc;
      varying vec4 tint;
      void main(){
        float r=dot(disc,disc);
        float edge=1.-smoothstep(.62,1.,r);
        float glint=max(0.,1.-1.68*length(disc-vec2(-.3,.4)));
        vec3 color=tint.rgb*(.82+1.4*r)+vec3(2.4,2.7,3.)*glint*glint;
        gl_FragColor=vec4(color,tint.a*edge*(.5+.48*max(r,glint)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const spray = new T.Mesh(geometry, material)
  spray.name = 'wheel-spray'
  spray.frustumCulled = false
  root.add(spray)

  let slot, carry, last
  function clear() {
    spray.visible = false
    geometry.instanceCount = clock.value = slot = carry = 0
    last = -Infinity
  }
  clear()
  function update(from, to, dt, ichor) {
    if (dt <= 0 || (!geometry.instanceCount && from === to)) return
    const turn = to - from
    const amount = Math.min(10 * Math.abs(turn), 100 * dt)
    const speed = T.MathUtils.clamp((1.35 * turn) / dt, -3.1, 3.1)
    // Sample the arc swept this frame, including fractional emissions
    // carried from the previous one. Stride 5 visits all twelve teeth.
    const count = Math.floor(carry + amount)
    for (let i = 1; i <= count; i++) {
      const fraction = (i - carry) / amount
      const angle = from + turn * fraction + ((slot * 5) % 12) * (Math.PI / 6)
      last = clock.value + dt * fraction
      launch.setXYZW(slot, angle, speed, last, ichor / 100)
      slot = (slot + 1) % groups
    }
    carry = carry + amount - count
    if (count) {
      geometry.instanceCount = Math.min(groups * 3, geometry.instanceCount + count * 3)
      launch.needsUpdate = true
    }
    clock.value += dt
    if (!geometry.instanceCount) return
    spray.visible = clock.value - last < lifetime
    if (!spray.visible) {
      // Rebase timestamps between bursts without losing a slow drag.
      geometry.instanceCount = clock.value = slot = 0
    }
  }
  return { update, clear }
}
