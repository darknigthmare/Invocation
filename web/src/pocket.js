// The save stores the same rigs and mutation choices as the rest of the cast.
// The toy maker supplies the cut of the coat, the enamel and the silhouette.
export const pocket = {
  'CHI-1': ['quadruped', 'pup', 0x635285, 0x211932, 0xffac55],
  'CHI-2': ['flying', 'wyvern', 0x61b8a2, 0x113f48, 0xfdc83d],
  'CHI-3': ['biped', 'night', 0x8379d4, 0x21163d, 0x7affff],
  'DLC08-A1': ['biped', 'sheet', 0xc3eeec, 0x416b7a, 0x78ffdf],
  'DLC08-A2': ['serpentine', 'hydra', 0x42a99b, 0x183751, 0xa8ffe5],
  'DLC08-A3': ['biped', 'golem', 0x967b71, 0x382d36, 0xffab47],
  'DLC08-A4': ['biped', 'bolete', 0xffd49c, 0x843039, 0xff923d],
  'DLC08-A5': ['biped', 'casket', 0xb06740, 0x4c2631, 0x8cfff9],
  'DLC08-A6': ['biped', 'cowl', 0x454764, 0x241733, 0x75fff9],
  'DLC08-B1': ['biped', 'beetle', 0x2d8195, 0x192939, 0x89ffe6],
  'DLC08-B2': ['biped', 'cloud', 0x848eb5, 0x3a335e, 0x83ddff],
  'DLC08-B3': ['quadruped', 'turtle', 0x769477, 0x244756, 0x85ecfe],
  'DLC08-B4': ['biped', 'minstrel', 0xd1c4a4, 0x3b2959, 0xcac0ff],
  'DLC08-B5': ['flying', 'fold', 0xe8c98b, 0x8a3043, 0xffb946],
  'DLC08-B6': ['biped', 'sprout', 0x73936b, 0x203640, 0xffcf56],
}
export function patternFor(id, rig) {
  const pattern = Object.hasOwn(pocket, id) ? pocket[id] : null
  return pattern?.[0] === rig ? pattern : null
}

// Tailor's seam on the round panels only. Grain is woven at two frequencies
// and filtered with derivatives so a close-up and a pocket view agree.
export function fabric(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec3 dye=diffuseColor.rgb;
 `,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `
 #include <metalnessmap_fragment>
 vec2 canvas=st*vec2(99.,54.);
 float detail=1.-smoothstep(.15,.83,max(fwidth(canvas.x),fwidth(canvas.y)));
 float warp=sin(6.283*canvas.x+sin(3.142*canvas.y));
 float weft=cos(6.283*canvas.y+.46*warp);
 float nap=.096*(grain-.5)+.046*(warp+weft)*detail;
 bool square=lane==10.||lane==11.;
 float soot=.94+.085*hollow;
 float plate=1.-step(.4,abs(lane-1.));
 float gilded=1.-step(.4,abs(lane-2.));
 float satin=max(plate,gilded);
 vec3 fabric=mix(dye,diffuseColor.rgb,lane==4.?.44:.125)*soot*(1.025+nap);
 float seam=0.;
 if(square){
   float strip=abs(fract(st.x*2.+.47)-.5);
   float cord=st.y*24.;
   float stitch=fract(cord);
   float aa=clamp(fwidth(strip),.001,.06);
   float groove=exp(-123.*strip);
   float offset=strip-.017;
   float mask=1.-smoothstep(.005,.006+aa,abs(offset-.004*cos(6.28*stitch)));
   mask*=1.-smoothstep(.26,.39,abs(stitch-.5));
   seam=mask*(1.-smoothstep(.2,.8,fwidth(cord)));
   fabric=mix(fabric*(1.-.37*groove),vec3(.99,.74,.38),seam*.82);
   // Warm, softly tinted cheeks emerge from the face panel.
   if(lane==10.) {
     vec2 q=vec2(abs(st.x-.25)-.109,st.y-.398)*vec2(22.,16.);
     fabric=mix(fabric,vec3(.98,.32,.187),.57*exp(-dot(q,q)));
   }
 }
 float toyGlaze=max(satin,step(.49,metalnessFactor));
 float fired=step(.49,metalnessFactor);
 diffuseColor.rgb=mix(fabric,dye*(.921+.129*grain),satin*.9);
 roughnessFactor=mix(.63+nap,.247+.114*grain,toyGlaze)+.061*seam;
 metalnessFactor=mix(.036+.48*fired,.817,gilded);
 `,
    )
    .replace(
      'normal=normalize(tbn*vec3(fibre,',
      `
 fibre*=mix(.21,.105,toyGlaze);
 fibre+=vec2(warp,weft)*.061*detail*(1.-toyGlaze);
 normal=normalize(tbn*vec3(fibre,`,
    )
}
