import * as T from 'three'

// The same curved arch as the intact pane in watch-light.js. Adjacent triangles
// share the perturbed corners. Their edges meet again when a seal is traced.
export function glassFragments() {
  const pos = [],
    centre = [],
    edges = [],
    motion = []
  const jitter = (n) => Math.sin(17.2 * n + 0.7) * 0.19
  function corner(i, j) {
    const k = j * 9 + i
    const u = (i + (i === 0 || i === 8 ? 0 : jitter(k))) / 4 - 1
    const v = (j + (j === 0 || j === 6 ? 0 : jitter(k + 51))) / 6
    return [1.98 * u, 0.2 + v * (1.93 + 2.155 * Math.sqrt(Math.max(0, 1 - u * u))), 0.65 + 1.17 * (1 - u * u)]
  }
  function triangle(a, b, c, band) {
    const id = pos.length / 9
    const mid = a.map((value, i) => (value + b[i] + c[i]) / 3)
    const spin = Math.sin(49.68 * id)
    const delay = 0.025 + 0.05 * Math.hypot(mid[0], mid[1] - 1.67)
    const velocity = 1.05 + Math.cos(id * 9.68) * 0.59
    for (const [i, p] of [a, b, c].entries()) {
      pos.push(...p)
      centre.push(...mid)
      edges.push(Number(!i), Number(i === 1), Number(i === 2))
      motion.push(spin, delay, velocity, band)
    }
  }
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 8; i++) {
      const a = corner(i, j),
        b = corner(i + 1, j),
        c = corner(i, j + 1),
        d = corner(i + 1, j + 1)
      const band = Math.floor(j / 2)
      if ((i + j) % 2) {
        triangle(a, b, c, band)
        triangle(b, d, c, band)
      } else {
        triangle(a, b, d, band)
        triangle(a, d, c, band)
      }
    }
  const geo = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['centre', centre, 3],
    ['edge', edges, 3],
    ['flight', motion, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 1.9), 4.6)
  return geo
}

// Three repair stages are derived exclusively from the saved breach, without
// a second counter. Loading a broken cell shows settled glass immediately.
export function paneState() {
  let previous,
    elapsed = 2,
    broken = false
  const bands = [0, 0, 0]
  return (slot, dt, motion) => {
    const b = slot?.breach
    const fresh = previous !== slot?.room
    const damage = !!b?.aggravated
    if (!motion || fresh) elapsed = 2
    else if (damage && !broken) elapsed = 0
    else elapsed = Math.min(2, elapsed + dt)
    for (let i = 0; i < 3; i++) {
      const target = damage && (b.progress || 0) <= i ? 1 : 0
      bands[i] =
        !motion || fresh || !broken ? target : T.MathUtils.clamp(target, bands[i] - dt * 2, bands[i] + dt * 2)
    }
    broken = damage
    previous = slot?.room
    return { elapsed, bands, visible: damage || bands.some(Boolean) }
  }
}

export function fallingPane(geometry, x) {
  const age = { value: 0 },
    damage = { value: new T.Vector3() }
  const material = new T.ShaderMaterial({
    uniforms: { age, damage },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      attribute vec3 centre,edge;
      attribute vec4 flight;
      uniform float age;
      uniform vec3 damage;
      varying vec3 bary;
      varying float flash,freefall;
      mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      void main(){
        bary=edge;
        float unrest=damage[int(flight.w)];
        float k=smoothstep(0.,1.,unrest);
        float t=max(0.,age-flight.y);
        float vy=.41+flight.z*.57;
        float floorY=.022+.02*abs(flight.x);
        float landing=(vy+sqrt(vy*vy+19.62*(centre.y-floorY)))/9.81;
        float fall=min(t,landing), bounce=clamp(t-landing,0.,.26);
        float y=max(floorY,centre.y+vy*fall-4.905*fall*fall)+4.905*bounce*(.26-bounce);
        vec3 p=position-centre;
        // Steer the curved fragments outward, flatten and settle on the walkway.
        p.z*=1.-smoothstep(.0,landing,fall);
        p.xy=spin(k*fall*(3.+flight.x*6.))*p.xy;
        p.yz=spin(k*smoothstep(0.,landing,fall)*1.5707963)*p.yz;
        vec3 target=vec3(centre.x+.33*flight.x*fall,y,2.4+.82*flight.x+.18*flight.z);
        target.z=max(target.z,2.25+.12*flight.z);
        target.z=mix(centre.z,target.z,smoothstep(0.,landing,fall));
        vec3 q=mix(centre,target,k)+p*(1.-.33*k*smoothstep(0.,landing,fall));
        q.y=max(q.y,floorY);
        flash=.5+.5*cos(flight.x*22.+fall*8.);
        freefall=k;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader: `
      varying vec3 bary;
      varying float flash,freefall;
      void main(){
        float d=min(bary.x,min(bary.y,bary.z));
        float bevel=1.-smoothstep(0.,max(.004,fwidth(d)*1.4),d);
        vec3 tint=mix(vec3(.11,.84,.96),vec3(.39,.54,.99),freefall);
        vec3 rgb=tint*(.27+.79*flash)+bevel*vec3(.81,1.02,1.31);
        gl_FragColor=vec4(rgb,.06+freefall*.29+bevel*.54);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.position.x = x
  mesh.visible = false
  const state = paneState()
  function update(slot, dt, motion) {
    const sample = state(slot, dt, motion)
    mesh.visible = sample.visible
    age.value = sample.elapsed
    damage.value.fromArray(sample.bands)
    return sample.visible
  }
  return { mesh, update }
}
