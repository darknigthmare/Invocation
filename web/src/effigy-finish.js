// Opaque wax, vellum, came glass, woven thread, vitreous enamel and
// turned metal share the skeleton's UV atlas through all three LODs.
export const wax = 22,
  paper = 24,
  enamel = 26,
  glass = 28,
  fabric = 30,
  copper = 32
export function patinate(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      'diffuseColor.rgb = saturate(diffuseColor.rgb);',
      `
 if(lane==11.){
   float tallow=sin(23.*st.y+.97*grain+1.6*cos(18.*st.x));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.43,.183),.089+.041*tallow)*(.923+.146*grain);
 }else if(lane==12.||lane==15.){
   vec2 threads=st*vec2(67.,83.);
   float detail=1.-smoothstep(.085,.498,max(fwidth(threads.x),fwidth(threads.y)));
   float crossing=sin(6.283*threads.x)*sin(6.283*threads.y);
   float thread=lane==12.?sin(54.*st.y+4.*grain)*.131:crossing*.384;
   diffuseColor.rgb*=1.+detail*thread;
   diffuseColor.rgb*=.816+.317*grain;
 }else if(lane==13.||lane==14.){
   float q=st.y*22.+grain*1.93;
   float ripple=cos(q+.57*sin(q+st.x*11.));
   diffuseColor.rgb*=1.+ripple*(lane==14.?.37:.081);
   if(lane==13.){
     float line=abs(st.y-.64+.032*sin(28.*st.x));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.093,.174,.273),.77*(1.-smoothstep(.009,.015+fwidth(line),line)));
   }
 }else if(lane==16.){
   float cut=st.y*77.;
   float lathe=cos(6.283*cut)*(1.-smoothstep(.09,.47,fwidth(cut)));
   diffuseColor.rgb*=.93+.156*lathe+.094*grain;
   float verdigris=smoothstep(.57,.872,grain+.147*sin(29.*st.x+12.*st.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.046,.167,.139),verdigris*.87);
 }
 diffuseColor.rgb = saturate(diffuseColor.rgb);
 `,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `
 if(lane>=11.&&lane<=16.){
   float grazing=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
   roughnessFactor=lane==11.?.481:lane==12.?.839:lane==13.?.206:lane==14.?.149:lane==15.?.79:.34;
   roughnessFactor+=.18*(grain-.5);
   metalnessFactor=lane==16.?.857:.023;
   if(lane==14.) totalEmissiveRadiance+=diffuseColor.rgb*(.18+.48*grazing);
   if(lane==11.) totalEmissiveRadiance+=diffuseColor.rgb*vec3(.42,.17,.027)*grazing;
 }
 #include <lights_physical_fragment>
 `,
    )
}
