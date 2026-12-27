// Three finishes share the same program for the spinner, puppet and orchid.
// Reserve X tiles beyond the crest and preserve the original vertex pigment.
// Differentiate before selecting the narrow lines so the filaments dissolve
// gradually at distance instead of flickering on alternating frames.
export function guildFinish(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <color_fragment>',
      `
   #include <color_fragment>
   vec3 basePaint=diffuseColor.rgb;
 `,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `
   #include <metalnessmap_fragment>
   float enamel=0.;
   if(lane==7.){
     // The second-nearest centre defines irregular crazing across the glaze.
     vec2 cell=st*vec2(16.,8.);
     vec2 id=floor(cell);
     vec2 local=fract(cell);
     vec2 minima=vec2(8.);
     for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
       vec2 q=vec2(float(i),float(j));
       vec2 lattice=q+id;
       lattice.x=mod(lattice.x,16.);
       vec2 seed=vec2(dot(lattice,vec2(127.1,311.7)),dot(lattice,vec2(269.5,183.3)));
       vec2 delta=q+.12+.76*fract(sin(seed)*4194.56)-local;
       float a=dot(delta,delta);
       minima=vec2(min(minima.x,a),min(minima.y,max(minima.x,a)));
     }
     float d=minima.y-minima.x;
     float aa=clamp(fwidth(d),.005,.35);
     float vein=(1.-smoothstep(.005,.021+aa,d))*(1.-smoothstep(.03,.25,aa));
     float chip=smoothstep(.57,.74,grain);
     enamel=1.-chip;
     vec3 glaze=basePaint*(.925+.136*grain);
     vec3 lacquer=mix(vec3(.073,.035,.067),vec3(.69,.33,.09),smoothstep(.38,.66,grain));
     diffuseColor.rgb=mix(glaze,lacquer,.36*vein+.34*chip);
     roughnessFactor=.195+.086*grain+.26*chip;
     metalnessFactor=.019+.37*vein;
   } else if(lane==8.) {
     // Radial veins fan out from a pale midrib into the petal's pigmented lip.
     float span=abs(2.*st.x-1.);
     float dist=17.*(st.y-.31*span+.088*span*span)+1.4*grain;
     float edge=sin(6.283*dist);
     float aa=fwidth(dist);
     float veins=(1.-smoothstep(.05,.46,abs(edge)))*(1.-smoothstep(.11,.41,aa));
     float rib=exp(-19.*span);
     float lip=smoothstep(.76,.994,span)+smoothstep(.85,1.,st.y);
     float flare=.41+.59*smoothstep(.04,.62,st.y);
     diffuseColor.rgb=basePaint*flare*(.82+.45*grain+.29*veins);
     diffuseColor.rgb+=vec3(.31,.09,.019)*(.61*rib+.74*lip+.13*veins);
     roughnessFactor=.39+.21*grain;
     metalnessFactor=.017;
     enamel=.33;
   } else if(lane==9.) {
     // Alternating bands on the outer chitin. Polished ridges pick up a
     // blue-green highlight and leave recessed segments a darker violet.
     float w=8.*st.x+.17*sin(12.566*st.y);
     float h=8.*st.y+.11*cos(6.283*w);
     float aa=clamp(fwidth(h),.002,.36);
     float lip=1.-smoothstep(.014,.059+aa,abs(fract(h)-.5));
     lip*=1.-smoothstep(.09,.36,aa);
     enamel=.55+.45*lip;
     diffuseColor.rgb=basePaint*(.72+.43*grain)+vec3(.011,.026,.043)*(.29+.27*sin(6.283*w)+lip);
     roughnessFactor=.32+.14*grain-.116*lip;
     metalnessFactor=.34;
   }
 `,
    )
    .replace(
      '#include <lights_fragment_begin>',
      `
   #ifdef USE_CLEARCOAT
   if(enamel>0.) {
      material.clearcoat=enamel;
      material.clearcoatRoughness=.094+.13*(1.-enamel);
      clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.23));
   }
   #endif
   #include <lights_fragment_begin>
 `,
    )
}
