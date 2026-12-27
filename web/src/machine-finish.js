// DLC09 — individual enamel, dark substrate and discharge colour.
// The six surface mutations still use the shared engraved atlas on the shell.
export const machines = {
  'CYB-1': ['bishop', 0xd8d4b8, 0x231832, 0x93f1ff],
  'CYB-2': ['haze', 0x719cf4, 0x1b2b45, 0x4cfff6],
  'CYB-3': ['wolf', 0xa12b32, 0x291e2c, 0xff721d],
  'DLC09-A1': ['node', 0x1a767d, 0x12202b, 0x6fffcb],
  'DLC09-A2': ['flock', 0xf3be51, 0x292022, 0xafffff],
  'DLC09-A3': ['doll', 0xefe9d2, 0x202231, 0xff4646],
  'DLC09-A4': ['smelter', 0xe17833, 0x211c23, 0xffb616],
  'DLC09-A5': ['prism', 0xc7d4e7, 0x211d3f, 0xeb83ff],
  'DLC09-A6': ['shark', 0x3e9094, 0x122b44, 0x8efdff],
  'DLC09-B1': ['ember', 0xc8482c, 0x280e24, 0xff6548],
  'DLC09-B2': ['loom', 0x654086, 0x221b36, 0xe68aff],
  'DLC09-B3': ['sentry', 0xc67c4e, 0x2d1f25, 0x48fff6],
  'DLC09-B4': ['split', 0xddd99b, 0x251e32, 0xb7ff53],
  'DLC09-B5': ['fibre', 0x465b93, 0x0e233c, 0x74f4ff],
  'DLC09-B6': ['wisp', 0x8a68b2, 0x211934, 0xffaccd],
}

export function machineFor(family, rig) {
  if (!Object.hasOwn(machines, family)) return null
  const p = machines[family]
  const expected = p[0] === 'wolf' ? 'quadruped' : p[0] === 'loom' ? 'arachnid' : 'articulated_object'
  return expected === rig ? p : null
}

export function inductor(shader, clock, colour) {
  shader.uniforms.machineClock = clock
  shader.uniforms.diode = { value: colour }
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
       uniform float machineClock;
       uniform vec3 diode;`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       vec3 casing=diffuseColor.rgb;
       float coilPower=0.;`,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
       // The three coatings share geometry. Attenuate subpixel traces
       // before their period becomes shorter than a screen pixel.
       vec2 grid=st*vec2(11.,8.);
       vec2 wall=abs(fract(grid)-.5);
       float px=max(fwidth(grid.x),fwidth(grid.y));
       float printSize=1.-smoothstep(.15,.83,px);
       float pulse=.5+.5*cos(machineClock*2.7+st.y*13.);
       if(lane==10.){
         // Rolled titanium with milled grooves and a pale edge.
         float flute=sin(st.x*231.)*sin(st.y*74.);
         vec2 bevel=min(st,1.-st);
         float border=1.-smoothstep(.012,.036,min(bevel.x,bevel.y));
         diffuseColor.rgb=casing*(.908+.09*grain+.104*flute*printSize)+.093*border;
         roughnessFactor=.28+.144*grain+.095*flute*printSize;
         metalnessFactor=.664;
       }else if(lane==11.){
         // Traces turn at right angles and terminate at round vias.
         vec2 at=fract(grid)-.5;
         float bend=step(.51,fract(sin(dot(floor(grid),vec2(1.776,32.412)))*6841.2));
         float track=min(abs(at.y),abs(at.x)+step(.0,at.y*(bend*2.-1.)));
         float ink=1.-smoothstep(.02,.049+.35*px,track);
         float via=1.-smoothstep(.085,.124+.16*px,length(at));
         float wire=max(via,ink)*printSize;
         diffuseColor.rgb=mix(casing*(.54+.43*grain),vec3(.69,.343,.116),wire);
         roughnessFactor=.201+.2*grain;
         metalnessFactor=.31+wire*.631;
         coilPower=via*printSize*pow(pulse,8.)*.88;
       }else if(lane==12.){
         // Light guide beneath a faceted vacuum envelope.
         float line=1.-smoothstep(.161,.258+.22*px,abs(fract(grid.y*2.-.097*machineClock)-.5));
         float matrix=smoothstep(.417,.493,max(wall.x,wall.y));
         diffuseColor.rgb=mix(casing*.43,diode*.26,grain);
         roughnessFactor=.121+.056*grain;
         metalnessFactor=.346;
         coilPower=.26+.19*pulse+printSize*(.57*line+.314*matrix);
       }else if(lane==13.){
         // Black ceramic etched with a diagonal hazard band.
         float stripe=smoothstep(.41,.44,fract(grid.x*.61+grid.y*.41));
         diffuseColor.rgb=mix(vec3(.015,.021,.028),casing,mix(.5,stripe,printSize))*(.82+.31*grain);
         metalnessFactor=.128;
         roughnessFactor=.384+grain*.16;
       }
    `,
    )
    .replace(
      '#include <opaque_fragment>',
      `outgoingLight+=coilPower*diode;
         #include <opaque_fragment>`,
    )
}
