import * as T from 'three'
import { seals, winding } from './belfry-seal.js'
import { mouths } from './belfry-bronze.js'
import { attachmentPosition } from './sockets.js'

// The voice starts at the animated feeding socket. Small, independent
// eddies follow the front, then either bounce off a ward or fall as embers.
export function arcs(scene, rand) {
  const foil = seals(scene)
  const count = 2376
  const dust = new T.BufferGeometry()
  const data = new Float32Array(count * 3)
  for (let i = 0; i < data.length; i++) data[i] = rand()
  dust.setAttribute('position', new T.BufferAttribute(data, 3))
  const u = {
    emission: { value: new T.Vector3() },
    age: { value: 0 },
    power: { value: new T.Vector3() },
    chimes: { value: mouths.map(([x, y, z]) => new T.Vector3(x, y - 0.19, z - 0.295)) },
    hue: { value: new T.Color() },
    air: { value: 0 },
    strike: { value: 0 },
    spill: { value: 0 },
    row: { value: 0 },
    viewport: { value: 1 },
  }
  const spark = new T.Points(
    dust,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: u,
      vertexShader: `
      uniform vec3 emission,chimes[3],power,hue;
      uniform float age,air,strike,spill,row,viewport;
      varying vec3 tint;
      varying float glint;
      const float tau=6.2831853;
      void main(){
        int k=gl_VertexID%3;
        float id=float(k);
        float a=position.x*tau;
        float r=position.y;
        float size=position.z;
        float speed=.37+.12*r;
        float t=clamp((age-.42*position.y)/speed,0.,1.);
        if (size>.53) t=position.y;
        vec3 p;
        float f;
        if(size>.26){
          vec3 q=chimes[k];
          vec3 line=q-emission;
          float width=sin(t*3.141592);
          vec3 side=normalize(cross(line,vec3(0.,0.,1.)));
          vec3 normal=normalize(cross(side,line));
          float turn=position.x>.5?1.:-1.;
          float v=turn*t*(7.9+row*.16)+age*3.4+floor(3.*position.x)*2.09;
          float spread=.052+.135*(1.-width)+.031*sin(v*1.83);
          p=emission+t*line;
          p.y+=width*(.32+.25*air);
          p.z+=width*.78;
          p+=(side*cos(v)+normal*sin(v))*spread*width;
          p+=vec3(cos(a),sin(a),cos(a*3.))*.253*pow(position.z,5.);
          tint=mix(hue,vec3(1.,.928,.632),smoothstep(.85,1.,size))*(.9+2.6*size);
          float front=smoothstep(.04,.31,age-.21*t)*(1.-smoothstep(.41,.69,age-.086*t));
          f=power[k]*front*(size>.53?.68:smoothstep(.0,.13,t)*(1.-smoothstep(.83,1.,t)));
        } else {
          float b=max(0.,age-.54-.14*r);
          vec3 impact=chimes[int(strike)];
          float dist=(1.-exp(-4.2*b))*(.29+1.32*size+.61*position.y);
          p=impact+vec3(cos(a)*dist,sin(a)*dist+.44*b,.55*dist*sin(a*7.));
          p.y-=spill*2.7*b*b;
          tint=mix(vec3(.35,2.4,3.8),vec3(3.6,.68,.19),spill);
          f=smoothstep(.0,.071,b)*(1.-smoothstep(.14,.86,b));
        }
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float radius=.54+.53*position.x+.96*position.z;
        gl_PointSize=clamp(viewport*projectionMatrix[1][1]*radius*.025/(-mv.z),1.,48.);
        glint=f*radius*(size>.26?.19:.74);
      }
    `,
      fragmentShader: `
      varying vec3 tint;
      varying float glint;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float d=dot(q,q);
        if(d>1.||glint<.006)discard;
        float a=exp(-4.1*d)+.85*exp(-16.*d);
        gl_FragColor=vec4(tint,glint*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  spark.frustumCulled = false
  spark.visible = false
  const size = new T.Vector4()
  spark.onBeforeRender = (renderer) => {
    u.viewport.value = renderer.getCurrentViewport(size).w
  }
  scene.add(spark)

  const ring = new T.Mesh(
    new T.SphereGeometry(0.887, 42, 26),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec3 normalEye,eye,globe;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        normalEye=normalMatrix*normal;
        eye=-p.xyz;
        globe=normal;
        gl_Position=projectionMatrix*p;
      }
    `,
      fragmentShader: `
      varying vec3 normalEye,eye,globe;
      uniform float age,spill;
      void main(){
        float d=max(.0,dot(normalize(eye),normalize(normalEye)));
        float b=(age-.49);
        float a=atan(globe.y,globe.x)*12.;
        float front=abs(b*4.85-(1.-d)*1.21+.047*cos(a));
        float light=exp(-front*28.)+.119*exp(-front*6.);
        light+=pow(1.-d,2.4)*(.92+.19*cos(a*3.));
        float power=smoothstep(.0,.087,b)*(1.-smoothstep(.26,.64,b));
        vec3 tint=mix(vec3(.114,1.3,1.7),vec3(2.43,.327,.122),spill);
        gl_FragColor=vec4(tint,light*power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  ring.visible = false
  scene.add(ring)
  function start(move, run, school) {
    const fired = run.waves[run.moves.length - 1][0]
    const powers = [0, 0, 0]
    if (move < 6) powers[move % 3] = 1
    for (const cue of run.result.cues) {
      for (let i = 0; i < 3; i++) if (cue.fire[i] || cue.ward[i]) powers[i] = Math.max(0.63, powers[i])
    }
    if (!powers.some(Boolean)) powers[move % 3] = 0.71
    u.power.value.fromArray(powers)
    u.hue.value.set(move < 3 ? '#ffc162' : move < 6 ? '#5ad6ff' : school.color)
    u.air.value = Number(move >= 6)
    u.row.value = winding(run.powers[0])
    foil.strike(run, school.color)
    u.strike.value = fired
    u.spill.value = Number(run.result.loss > 0)
    ring.position.copy(u.chimes.value[fired])
  }
  function update(actor, elapsed, q) {
    foil.update(elapsed)
    spark.visible = elapsed < 1.6
    ring.visible = elapsed > 0.49 && elapsed < 1.16
    if (!spark.visible) return
    actor.group.updateWorldMatrix(true, true)
    attachmentPosition(actor.sockets.mouth[0], u.emission.value)
    u.age.value = elapsed
    dust.setDrawRange(0, q >= 0.95 ? count : 1212)
  }
  return { start, update, dispose: foil.dispose }
}
