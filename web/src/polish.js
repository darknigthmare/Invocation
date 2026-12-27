// Opaque HDR draws have a free alpha channel. Carry a reflection mask with
// the colour so it uses the exact same UVs, detail level and deformations.
// Transparent draws and the direct ACES path keep their normal coverage.
export function polish(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
      #include <opaque_fragment>
      #if defined(OPAQUE) && !defined(TONE_MAPPING)
        float coatResponse=(1.-smoothstep(.19,.62,roughnessFactor))*
          mix(.22,.91,metalnessFactor);
        #ifdef USE_CLEARCOAT
          coatResponse=max(coatResponse,.26*material.clearcoat*(1.-material.clearcoatRoughness));
        #endif
        gl_FragColor.a=1.-coatResponse;
      #endif
    `,
  )
}
