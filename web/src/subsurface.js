// These panels share a draw with opaque bones, claws and inlays. Mark the
// second V tile after painting, keeping the repeated bump map continuous.
export function markMembrane(geometry) {
  const { uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + 2)
}

// Approximate single scattering through a thin, pigmented layer. Thickness
// is expressed in optical depths. Absorption is evaluated once per fragment
// in linear space. Three has already applied attenuation and shadows to
// each direct light by the time it calls RE_Direct (point, spot or sun).
export function subsurface(material, shader, thickness, mask) {
  if (!material.defines.THIN_MEMBRANE) return
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <lights_physical_pars_fragment>',
      `
      #include <lights_physical_pars_fragment>
      vec3 tissueTransmission;
      void RE_Direct_Tissue(IncidentLight source, vec3 positionVS, vec3 n, vec3 eye,
                            vec3 clearcoatN, PhysicalMaterial pbr, inout ReflectedLight lit) {
        RE_Direct_Physical(source, positionVS, n, eye, clearcoatN, pbr, lit);
        float back = saturate(-dot(n, source.direction));
        float forwardLobe = saturate(-dot(eye, source.direction));
        float scatter = back * (.45 + .55 * forwardLobe * forwardLobe);
        lit.directDiffuse += RECIPROCAL_PI * source.color * tissueTransmission * scatter;
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Tissue
      `,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `
      #include <lights_physical_fragment>
      vec3 pigment = sqrt(saturate(material.diffuseColor));
      vec3 absorption = mix(vec3(3.2), vec3(.38), pigment);
      float opticalDepth = max(0., ${thickness});
      tissueTransmission = .76 * saturate(${mask}) * pigment * exp2(-opticalDepth * absorption);
      `,
    )
}
