// The wing charts occupy the same surface batch as skin. U crosses the
// vane, V runs from the base to the tip, even after a level change.
export const vane = 22,
  ocellus = 24,
  glassWing = 26,
  choroid = 28

export function plumage(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      'diffuseColor.rgb = saturate(diffuseColor.rgb);',
      `
  if(lane==11.){
    float across=2.*st.x-1.;
    float shaft=1.-smoothstep(.012,.036+fwidth(across),abs(across));
    float barb=st.y*53.-7.*abs(across)+.36*grain;
    float bristle=sin(6.283*barb)*(.224+.143*grain)*(1.-smoothstep(.072,.61,fwidth(barb)));
    float oil=.5+.5*cos(st.y*13.+across*1.74+.61*grain);
    diffuseColor.rgb*=vec3(1.+bristle)*mix(vec3(.697,.851,.968),vec3(1.094,.98,.963),oil);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.256,.139),shaft*.666);
    diffuseColor.rgb*=1.-.311*pow(abs(across),3.);
  }else if(lane==12.){
    // False pupil, iris, torn silver band and enamel-like dark border.
    vec2 q=(st-vec2(.391,.691))*vec2(1.05,1.);
    float d=length(q)+.004*grain;
    float a=atan(q.y,q.x+.0001);
    float aa=.007+fwidth(d);
    float iris=1.-smoothstep(.142-aa,.142+aa,d);
    float thread=cos(31.*a+sin(61.*d))*(1.-smoothstep(.021,.141,fwidth(a)));
    float spot=1.-smoothstep(.048-aa,.048+aa,length(q*vec2(1.88,1.)));
    float band=1.-smoothstep(.004,.012+aa,abs(d-.177+.013*cos(a*6.)));
    vec3 copper=vec3(.57,.231,.074)*(.73+.22*thread+.153*grain);
    vec3 core=mix(copper,vec3(.005,.004,.013),spot);
    vec3 rim=mix(vec3(.032,.014,.026),core,iris);
    float mottling=.81+.18*cos((st.y-.19*sin(6.28*st.x))*42.+1.72*grain);
    diffuseColor.rgb=mix(diffuseColor.rgb*mottling,rim,1.-smoothstep(.183,.209+aa,d))+.57*band;
  }else if(lane==13.){
    float tension=.5+.5*sin(st.x*61.+st.y*21.+1.23*grain);
    diffuseColor.rgb*=mix(vec3(.536,.913,1.23),vec3(1.15,.84,.59),tension);
  }else if(lane==14.){
    vec2 n=st*vec2(24.,14.);
    n.x+=.5*mod(floor(n.y),2.);
    vec2 cell=fract(n)-.5;
    float scale=1.-smoothstep(.136,.89,max(fwidth(n.x),fwidth(n.y)));
    float bead=1.-smoothstep(.27,.517,length(cell));
    diffuseColor.rgb*=1.+(.73*bead-.395)*scale;
  }
  diffuseColor.rgb = saturate(diffuseColor.rgb);
 `,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `
  if(lane==11.){
    roughnessFactor=clamp(roughnessFactor+.162,.37,.784);
    metalnessFactor=.042;
  }else if(lane==12.){
    roughnessFactor=.718;
    metalnessFactor=.028;
  }else if(lane==13.||lane==14.){
    roughnessFactor=lane==13.?.212:.168;
    metalnessFactor=.216;
    float edgeLight=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
    diffuseColor.rgb+=edgeLight*(.081+.074*grain)*vec3(.31,.67,1.);
  }
  #include <lights_physical_fragment>
 `,
    )
}
