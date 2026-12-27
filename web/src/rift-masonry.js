import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Batch the world spatially so a turn of the head can discard entire islands.
// Colour and surface type are per vertex instead of separate draw calls.
export function masonry(scene, uniforms) {
  const cells = new Map()
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 tint;
      attribute float kind;
      varying vec3 pos,n,base;
      varying vec2 uvRock;
      varying float surface, distanceToEye;
      void main(){
        pos=position; n=normal; base=tint; surface=kind;
        vec3 a=abs(normal);
        uvRock=a.y>max(a.x,a.z)?pos.xz:(a.x>a.z?pos.zy:pos.xy);
        distanceToEye=distance(position,cameraPosition);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 pos,n,base;
      varying vec2 uvRock;
      varying float surface,distanceToEye;
      uniform sampler2D clouds;
      uniform vec3 zenith,horizon,glow,sun;
      uniform float time;
      uniform int realm;
      void main(){
        vec3 eye=normalize(cameraPosition-pos);
        vec3 viewLight=normalize(vec3(.054,.281,-1.));
        vec3 grain=texture2D(clouds,uvRock*.42).rgb;
        float strata=texture2D(clouds,uvRock*.096).r;
        vec2 rough=grain.gb-.5;
        vec3 normal=normalize(n+.4*vec3(rough.x,rough.y,rough.x));
        float vein=abs(strata+.21*grain.r-.63);
        float cracks=exp(-vein*104.);
        float diffuse=max(dot(normal,normalize(vec3(-.72,.88,-.43))),0.);
        float up=max(0.,n.y);
        vec3 lit=vec3(.09)+horizon*.51+sun*(.17+diffuse*.69);
        vec3 albedo=base*(.24+grain.r*.72+.55*strata)*(1.-.44*cracks);
        if(realm==2 && surface<.5) albedo=mix(albedo,vec3(.44,.67,.77),up*up*strata*.42);
        vec3 color=albedo*lit;
        float spec=pow(max(0.,dot(normal,normalize(eye+viewLight))),28.);
        color+=sun*spec*grain.r*(.28+base)*.98;
        color+=glow*(.035+.14*max(-normal.y,0.))*smoothstep(.0,5.,-pos.y);
        if(realm==1 && surface<.5) color+=glow*cracks*max(0.,.57-pos.y)*.46;
        // Gold inlay, glass shards, then narrow emissive veins.
        if(surface>.5 && surface<1.5){
          float rim=pow(1.-abs(dot(eye,normal)),3.);
          color+=base*(.12+rim*.28+spec*.36);
        }
        if(surface>1.5){
          float rim=pow(1.-abs(dot(eye,normal)),2.);
          float shimmer=.72+.08*sin(time*2.7+pos.x);
          color=base*(.42+shimmer*(rim+1.6*diffuse)+.41*grain.r);
          color+=sun*rim*.31;
        }
        if(surface>2.5) color=base;
        float d=max(0.,distanceToEye-3.);
        float haze=1.-exp(-d*d*.00116);
        vec3 mist=mix(zenith,horizon,.37+.54*exp(-abs(eye.y)*5.));
        mist+=sun*pow(max(0.,dot(-eye,viewLight)),18.)*.09;
        mist+=glow*.18*smoothstep(0.,12.,-pos.y);
        color=mix(color,mist,haze);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  function add(g, x, y, z, c, kind = 0, rot = null, strength = 1) {
    if (rot) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2])
    g.translate(x, y, z)
    const color = new T.Color(c).multiplyScalar(strength)
    const count = g.attributes.position.count
    const tint = new T.BufferAttribute(new Float32Array(count * 3), 3)
    const style = new T.BufferAttribute(new Float32Array(count).fill(kind), 1)
    for (let i = 0; i < count; i++) tint.setXYZ(i, color.r, color.g, color.b)
    g.deleteAttribute('uv')
    g.setAttribute('tint', tint)
    g.setAttribute('kind', style)
    if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i))
    const key = Math.floor(x / 12) + ':' + Math.floor(z / 12)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(g)
  }
  function finish() {
    for (const geometries of cells.values()) {
      const mesh = new T.Mesh(mergeGeometries(geometries), material)
      mesh.castShadow = true
      scene.add(mesh)
    }
    cells.clear()
  }
  function box(x, y, z, w, h, d, c, rot, kind = 0, strength = 1) {
    add(new T.BoxGeometry(w, h, d), x, y, z, c, kind, rot, strength)
  }
  function pillar(x, y, z, r, h, c, top = r, sides = 8, kind = 0, rot, strength) {
    add(new T.CylinderGeometry(top, r, h, sides), x, y, z, c, kind, rot, strength)
  }
  function rod(a, b, w, d, c, kind = 0) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const dir = end.clone().sub(start)
    const g = new T.BoxGeometry(w, dir.length() + 0.01, d)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    const mid = start.lerp(end, 0.5)
    add(g, mid.x, mid.y, mid.z, c, kind)
  }
  function ring(x, y, z, r, w, c, kind = 1, rot = [Math.PI / 2, 0, 0]) {
    add(new T.TorusGeometry(r, w, 5, Math.max(28, Math.round(r * 22))), x, y, z, c, kind, rot)
  }
  return { add, box, pillar, rod, ring, finish }
}
