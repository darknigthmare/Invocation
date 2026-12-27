// Body plan, hide, underside, living light, shell, gill trim.
// A plan defines the crown and silhouette. The genome still determines
// the number of eyes and gripping fins and whether a caudal thread grows.
export const littoral = {
  'MUT-1': ['guise', 0x635285, 0x211c42, 0x91fce1, 0xaca8d5, 0xc57866],
  'MUT-2': ['limpet', 0x7d263c, 0x241527, 0xff963a, 0xd3c293, 0xc55239],
  'MUT-3': ['reef', 0x176a79, 0x193351, 0xffc159, 0x56b297, 0xeb765c],
  'MUT-4': ['tide', 0x156c71, 0x143844, 0x77fbea, 0x66c6be, 0x9fe5ba],
  'MUT-101': ['cairn', 0x6a5560, 0x221f30, 0xff6934, 0x847472, 0xf0af6c],
  'MUT-102': ['isopod', 0x775135, 0x332640, 0x9ad1ff, 0xd39347, 0x77aea1],
  'MUT-103': ['cathedral', 0x497ba9, 0x173363, 0xb6f8ff, 0x79c6be, 0xf7a694],
  'MUT-104': ['swarm', 0x524552, 0x37202e, 0xffdb71, 0xf7b235, 0xb96634],
  'MUT-105': ['speculum', 0x498194, 0x1a2348, 0xffa6c1, 0xa9d9fb, 0x9567b0],
  'MUT-106': ['prism', 0x534876, 0x211b43, 0xff8cff, 0xe475b3, 0x939bd4],
  'MUT-107': ['silk', 0x8b354c, 0x291937, 0x91eafe, 0xf36f53, 0x579fa1],
  'MUT-108': ['laces', 0x166252, 0x163543, 0xd1ff84, 0x81bda2, 0xe7be85],
  'MUT-109': ['throne', 0x933444, 0x2a1325, 0xff994c, 0xb17a3b, 0xebe1ae],
  'MUT-110': ['cysts', 0x6066a9, 0x242958, 0x77ffcb, 0xea879c, 0x8cbde4],
  'MUT-111': ['wisps', 0x2b4d79, 0x191f4c, 0x88d7ff, 0x8e91d8, 0x92c4dd],
  'MUT-112': ['lattice', 0x346080, 0x201c3a, 0x62ffd7, 0x68b7b2, 0xd2a266],
  'DLC03-A1': ['claw', 0x792f3d, 0x281321, 0xff755a, 0xc56135, 0xf3b568],
  'DLC03-A2': ['slough', 0x595b89, 0x1c2043, 0xa8efff, 0xddb9aa, 0x9693c9],
  'DLC03-A3': ['twins', 0x406d73, 0x14283b, 0xffbf93, 0xe79294, 0x7cb6b5],
  'DLC03-A4': ['rafts', 0x884660, 0x2a1832, 0xffde98, 0xcd6783, 0xe5a46f],
  'DLC03-A5': ['weevil', 0x204c42, 0x12202b, 0xf5eb75, 0x60b978, 0xc8923d],
  'DLC03-A6': ['sprout', 0x2d594a, 0x193330, 0xc0ff6e, 0xadca69, 0xeb967b],
  'DLC03-B1': ['octave', 0x376b98, 0x1c2a52, 0xffc3f6, 0xc071ae, 0x79acc7],
  'DLC03-B2': ['shield', 0x80552d, 0x2e2032, 0x6affed, 0xe8a04f, 0x42a2a3],
  'DLC03-B3': ['fractal', 0x945254, 0x382334, 0xffe6bf, 0xec6a5a, 0xeab688],
  'DLC03-B4': ['marrow', 0x645c80, 0x242338, 0xffbd66, 0xe0ceae, 0x995573],
  'DLC03-B5': ['mantle', 0x48467c, 0x171744, 0xff8fed, 0x62bbbc, 0xe89672],
  'DLC03-B6': ['feelers', 0x964864, 0x371b38, 0xc2ffde, 0xd36f8f, 0xffbc76],
}

// Three coatings share one atlas and a draw per joint. Hold the pulsing
// chromatophores in UV space, independently of camera motion. The fringe
// on the lamellae also responds to the actual normal and viewing angle.
export function pearlFinish(shader, hue) {
  shader.uniforms.oceanLight = { value: hue }
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
       uniform vec3 oceanLight;`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       vec3 coral=diffuseColor.rgb;
       float pearlSheen=0.;
       float livingSpark=0.;`,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      if(lane==11.||lane==12.||lane==13.||lane==14.){
        float pulse=.5+.5*cos(17.*st.y+phaseLight*2.7+sin(11.*st.x));
        vec2 cell=st*vec2(23.,12.);
        cell.x+=.5*mod(floor(cell.y),2.);
        float d=length(fract(cell)-.5);
        float px=max(fwidth(cell.x),fwidth(cell.y));
        float sparse=1.-smoothstep(.21,.89,px);
        float pore=sparse*(1.-smoothstep(.066,.118+.26*px,d));
        float lip=(1.-smoothstep(.016,.039+.24*px,abs(d-.393)))*sparse;
        float rake=sin(224.*st.y+sin(st.x*14.)*4.+grain*.51)*sparse;
        float flow=sin(st.x*43.+4.*sin(18.*st.y+grain*.66));
        if(lane==11.){
          // Nacre holds its fine ridges as the animal turns.
          diffuseColor.rgb=coral*(.754+.286*grain+.064*rake)+.04*lip;
          metalnessFactor=.48+.126*grain;
          roughnessFactor=.212+.081*grain+.046*rake;
          pearlSheen=.41+.213*flow;
        }else if(lane==12.){
          // A dark membrane covers the slow wave of light in the jelly.
          diffuseColor.rgb=coral*(.38+.693*grain-.083*lip);
          roughnessFactor=.175+.108*grain;
          metalnessFactor=.087;
          livingSpark=.033+pulse*(.136+.343*pore)+.028*lip;
        }else if(lane==13.){
          // The mirror and the edges of the cut facets show the studio map.
          diffuseColor.rgb=mix(coral,vec3(.62,.85,.96),.127+.037*flow);
          roughnessFactor=.088+grain*.083;
          metalnessFactor=.894;
          pearlSheen=.69;
        }else{
          // Layered basalt and ivory leave a rough porous silhouette.
          diffuseColor.rgb=coral*(.65+.54*grain-.253*pore+.069*rake);
          roughnessFactor=.64+.11*grain;
          metalnessFactor=.047;
        }
      }`,
    )
    .replace(
      '#include <opaque_fragment>',
      `
       float theta=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 interference=.5+.5*cos(vec3(0.,2.0944,4.1888)+theta*11.7+grain*1.6+st.y*2.45);
       outgoingLight+=pearlSheen*interference*(.039+.624*pow(1.-theta,2.1));
       outgoingLight+=livingSpark*oceanLight;
       #include <opaque_fragment>`,
    )
}
