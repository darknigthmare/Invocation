// One gesture per phase. The scene clock triggers these separately so pausing
// an invocation cannot leave the next three phases queued on the audio thread.
// Shapes use seconds, start/end Hz, linear amplitude, then optional attack,
// offset from the listener and resonance. All layers are synthetic.
const voices = {
  infernal: {
    anticipation(tone, air) {
      air(0, 0.54, 260, 1740, 0.58, 0.34)
      tone(0.07, 0.46, 58, 103, 0.135, 0.32)
      air(0.28, 0.12, 4530, 1530, 0.2, 0.002, -0.34)
      air(0.43, 0.087, 5460, 2430, 0.16, 0.002, 0.32)
    },
    apparition(tone, air) {
      tone(0, 0.82, 155, 34, 0.41)
      air(0, 0.94, 1950, 212, 1.18, 0.018)
      air(0.09, 0.59, 548, 1360, 0.51, 0.1, -0.28)
      air(0.22, 0.09, 4720, 2900, 0.3, 0.003, 0.42)
      air(0.38, 0.13, 6430, 3640, 0.23, 0.003, -0.37)
    },
    stabilisation(tone, air) {
      // Stone settling under the seal.
      tone(0, 0.65, 123, 51, 0.21)
      air(0, 0.58, 621, 287, 0.9, 0.014)
      air(0.17, 0.56, 1210, 417, 0.65, 0.19, -0.3)
      air(0.48, 0.31, 3740, 1253, 0.19, 0.01, 0.31)
    },
    residu(tone, air) {
      air(0, 1.08, 2610, 349, 0.35, 0.036)
      for (const [i, t] of [0, 0.075, 0.27, 0.33, 0.54, 0.82].entries()) {
        air(t, 0.062, 5820 - 406 * i, 2380, 0.21 - 0.023 * i, 0.001, i % 2 ? 0.4 : -0.38)
      }
    },
  },
  spectral: {
    // Formants of exhaled air drift between the two ears.
    anticipation(tone, air) {
      air(0, 0.56, 680, 3150, 0.53, 0.41, -0.46, 3)
      air(0.1, 0.52, 1240, 2570, 0.38, 0.27, 0.32, 6)
    },
    apparition(tone, air) {
      air(0, 0.88, 1860, 408, 0.68, 0.067, 0.28, 4)
      air(0.045, 0.72, 3830, 780, 0.39, 0.041, -0.5, 6)
      tone(0.11, 0.83, 369, 157, 0.067, 0.13)
      air(0.31, 0.75, 698, 1720, 0.42, 0.25, -0.28, 5)
    },
    stabilisation(tone, air) {
      air(0, 0.76, 764, 1730, 0.42, 0.11, -0.23, 4)
      air(0.19, 0.74, 2580, 1070, 0.33, 0.24, 0.45, 5)
      tone(0.22, 0.59, 242, 89, 0.049, 0.17)
    },
    residu(tone, air) {
      air(0, 1.13, 2340, 550, 0.4, 0.11, -0.48, 4)
      air(0.29, 0.76, 3760, 1030, 0.19, 0.084, 0.46, 5)
    },
  },
  cosmic: {
    anticipation(tone, air) {
      tone(0, 0.57, 175, 41, 0.18, 0.36)
      air(0.04, 0.51, 2720, 331, 0.54, 0.32, 0.25, 4)
    },
    apparition(tone, air) {
      tone(0, 1.2, 97, 28, 0.33, 0.036, -0.32)
      tone(0.04, 1.08, 102, 43, 0.19, 0.085, 0.32)
      air(0, 0.86, 290, 2300, 0.7, 0.093, -0.24, 2)
      air(0.16, 0.72, 2560, 368, 0.36, 0.12, 0.37, 3)
    },
    stabilisation(tone, air) {
      tone(0, 0.89, 84, 55, 0.22, 0.065)
      air(0.02, 0.87, 1240, 302, 0.62, 0.036, -0.35, 3)
      tone(0.13, 0.45, 332, 109, 0.058, 0.08, 0.5)
    },
    residu(tone, air) {
      tone(0, 1.11, 64, 32, 0.12, 0.078)
      air(0.06, 1.07, 2190, 474, 0.39, 0.12, 0.36, 5)
    },
  },
  organic: {
    anticipation(tone, air) {
      pulse(tone, air, 0.045, 0.17)
      pulse(tone, air, 0.21, 0.1)
      air(0.08, 0.45, 216, 943, 0.4, 0.24)
    },
    apparition(tone, air) {
      pulse(tone, air, 0, 0.36)
      air(0.012, 0.74, 1590, 470, 0.73, 0.04)
      pulse(tone, air, 0.18, 0.23)
      droplet(tone, 0.32, 0.31, 1.35)
      droplet(tone, 0.414, -0.22, 0.82)
      air(0.4, 0.36, 627, 259, 0.51, 0.08)
    },
    stabilisation(tone, air) {
      pulse(tone, air, 0, 0.22)
      pulse(tone, air, 0.21, 0.14)
      air(0.23, 0.59, 232, 1230, 0.34, 0.21, -0.18)
    },
    residu(tone, air) {
      pulse(tone, air, 0, 0.15)
      pulse(tone, air, 0.24, 0.075)
      droplet(tone, 0.51, 0.28, 0.79)
      air(0.47, 0.58, 671, 380, 0.31, 0.07)
    },
  },
  mechanical: {
    anticipation(tone, air) {
      air(0, 0.51, 382, 2280, 0.61, 0.38, 0, 6)
      air(0.21, 0.138, 2410, 772, 0.49, 0.003, -0.33)
      air(0.36, 0.117, 3310, 1270, 0.4, 0.003, 0.33)
      air(0.464, 0.08, 3190, 1940, 0.34, 0.003, -0.33)
    },
    apparition(tone, air) {
      bolt(tone, air, 0, -0.2)
      tone(0.045, 0.65, 149, 43, 0.27)
      air(0.13, 0.66, 3680, 790, 0.38, 0.077)
      bolt(tone, air, 0.42, 0.35)
    },
    stabilisation(tone, air) {
      air(0, 0.56, 1430, 341, 0.56, 0.052, -0.24, 6)
      bolt(tone, air, 0.27, 0.37)
      air(0.56, 0.18, 2530, 414, 0.5)
    },
    residu(tone, air) {
      air(0, 1.13, 3350, 430, 0.34, 0.025)
      air(0.18, 0.19, 2780, 641, 0.14, 0.003, 0.23)
      air(0.56, 0.17, 3470, 865, 0.08, 0.003, -0.32)
    },
  },
  kawaii: {
    // Short, independently panned glints in the high band.
    anticipation(tone, air) {
      air(0, 0.53, 970, 3190, 0.39, 0.37, 0, 3)
      sparkle(tone, air, 0.14, 0.32, 1)
      sparkle(tone, air, 0.31, -0.31, 1.24)
    },
    apparition(tone, air) {
      air(0, 0.84, 3370, 880, 0.64, 0.04)
      tone(0, 0.43, 220, 93, 0.18)
      sparkle(tone, air, 0.017, -0.17, 0.86)
      sparkle(tone, air, 0.085, 0.38, 1.18)
      sparkle(tone, air, 0.27, -0.32, 1.37)
    },
    stabilisation(tone, air) {
      air(0, 0.71, 2130, 870, 0.42, 0.11, 0, 4)
      sparkle(tone, air, 0.054, -0.29, 0.75)
      sparkle(tone, air, 0.16, 0.31, 0.92)
    },
    residu(tone, air) {
      air(0, 1.1, 3790, 1080, 0.27, 0.098, 0, 5)
      sparkle(tone, air, 0.091, 0.31, 1.31)
      sparkle(tone, air, 0.46, -0.24, 1.06)
    },
  },
  chibi: {
    anticipation(tone, air) {
      air(0, 0.49, 490, 1210, 0.39, 0.34)
      tone(0.13, 0.21, 273, 983, 0.074, 0.085)
      tone(0.28, 0.23, 840, 395, 0.061, 0.052)
    },
    apparition(tone, air) {
      air(0, 0.43, 3100, 470, 0.46, 0.031)
      bounce(tone, 0, 0, 0.26)
      bounce(tone, 0.35, -0.34, 0.154)
      bounce(tone, 0.583, 0.26, 0.086)
    },
    stabilisation(tone, air) {
      bounce(tone, 0, 0, 0.167)
      air(0.05, 0.44, 830, 1820, 0.29, 0.136)
      tone(0.22, 0.183, 368, 1092, 0.083, 0.058)
      tone(0.347, 0.27, 951, 372, 0.068, 0.079)
    },
    residu(tone, air) {
      air(0, 0.77, 1340, 324, 0.29, 0.051)
      bounce(tone, 0.19, -0.22, 0.075)
      bounce(tone, 0.488, 0.21, 0.043)
    },
  },
  joke: {
    // A squeak, a deliberately late impact and a loose spring.
    anticipation(tone, air) {
      air(0, 0.35, 1850, 3740, 0.43, 0.223, 0, 5)
      tone(0.021, 0.33, 431, 1730, 0.075, 0.238)
    },
    apparition(tone, air) {
      tone(0.17, 0.47, 970, 105, 0.084, 0.052)
      air(0.504, 0.26, 4140, 820, 0.58, 0.002)
      tone(0.504, 0.39, 190, 45, 0.26)
      air(0.55, 0.28, 350, 2350, 0.31, 0.074)
    },
    stabilisation(tone, air) {
      air(0, 0.18, 2300, 580, 0.33)
      for (const [i, t] of [0, 0.12, 0.225, 0.31, 0.378, 0.437].entries()) {
        tone(t, 0.14, i % 2 ? 181 : 435, i % 2 ? 435 : 181, 0.137 - 0.018 * i, 0.023)
      }
    },
    residu(tone, air) {
      air(0, 0.51, 1320, 362, 0.21)
      air(0.41, 0.16, 4280, 920, 0.18, 0.002, 0.31)
      tone(0.41, 0.334, 231, 42, 0.125, 0.004, 0.31)
    },
  },
}

function sparkle(tone, air, t, side, scale) {
  air(t, 0.183, 3120 * scale, 5010 * scale, 0.28, 0.011, side, 6)
  tone(t, 0.162, 1630 * scale, 2790 * scale, 0.036, 0.012, side)
}
function bounce(tone, t, side, gain) {
  tone(t, 0.15, 308, 81, gain, 0.009, side)
  tone(t + 0.075, 0.16, 102, 580, gain * 0.61, 0.022, side)
}
function pulse(tone, air, t, level) {
  tone(t, 0.29, 158, 47, level, 0.015)
  air(t, 0.192, 420, 180, level * 2.4, 0.021)
}
function bolt(tone, air, t, side) {
  air(t, 0.14, 2280, 690, 0.64, 0.003, side)
  tone(t, 0.26, 317, 128, 0.126, 0.003, side)
  air(t + 0.042, 0.3, 848, 282, 0.6, 0.003, side)
}
function droplet(tone, t, side, scale) {
  tone(t, 0.082, 409 * scale, 1210 * scale, 0.069, 0.004, side)
}

const gestures = {
  pour(tone, air) {
    air(0, 0.59, 710, 1820, 0.36, 0.088)
    for (const [i, t] of [0, 0.068, 0.128, 0.184, 0.256, 0.42].entries())
      droplet(tone, t, (i - 3) * 0.09, [0.85, 1.24, 0.68, 0.94, 1.39, 0.78][i])
  },
  feed(tone, air) {
    air(0, 0.18, 3410, 1630, 0.22)
    air(0.11, 0.22, 1930, 642, 0.47)
    tone(0.118, 0.146, 216, 74, 0.145)
    air(0.226, 0.17, 2680, 1450, 0.23)
  },
  play(tone, air) {
    air(0, 0.24, 700, 1790, 0.27, 0.044, -0.36)
    tone(0.023, 0.149, 345, 740, 0.073, 0.027, -0.24)
    tone(0.18, 0.204, 547, 267, 0.063, 0.017, 0.24)
  },
  care(tone, air) {
    air(0, 0.62, 1320, 2780, 0.21, 0.16, -0.25)
    air(0.27, 0.62, 2400, 787, 0.23, 0.099, 0.25)
  },
  clean(tone, air) {
    air(0, 0.34, 900, 4180, 0.42, 0.07, -0.46)
    air(0.18, 0.33, 3230, 839, 0.38, 0.085, 0.46)
    droplet(tone, 0.356, 0.31, 1.53)
  },
  harvest(tone, air) {
    air(0, 0.21, 3200, 640, 0.32)
    tone(0.045, 0.414, 1547, 1520, 0.041)
    tone(0.058, 0.333, 2115, 1930, 0.027)
  },
  transfer(tone, air) {
    air(0, 0.45, 490, 2180, 0.34, 0.146, -0.3)
    air(0.13, 0.46, 2130, 550, 0.41, 0.131, 0.3)
    bolt(tone, air, 0.362, 0.23)
  },
  escape(tone, air) {
    air(0, 0.91, 5110, 608, 0.65)
    tone(0.012, 0.84, 236, 49, 0.3)
    air(0.14, 0.19, 2450, 361, 0.44, 0.003, -0.45)
    air(0.28, 0.34, 3270, 1320, 0.3, 0.003, 0.45)
  },
  warning(tone, air) {
    for (const t of [0, 0.26]) {
      tone(t, 0.23, 394, 252, 0.17, 0.015)
      air(t, 0.15, 710, 230, 0.52)
    }
  },
  hatch(tone, air) {
    air(0, 0.17, 2430, 1230, 0.32)
    air(0.094, 0.124, 3360, 770, 0.46, 0.003, -0.18)
    air(0.19, 0.55, 4420, 1790, 0.31, 0.048, 0.17)
    tone(0.22, 0.32, 475, 984, 0.064, 0.045)
  },
  reject(tone, air) {
    tone(0, 0.23, 182, 91, 0.126)
    air(0, 0.124, 1220, 481, 0.34)
  },
  turn(tone, air) {
    air(0, 0.079, 2090, 1510, 0.32, 0.002)
    tone(0.016, 0.102, 335, 170, 0.098, 0.004)
  },
  seal(tone, air) {
    bolt(tone, air, 0, 0)
    air(0.036, 0.58, 1550, 220, 0.46)
    tone(0.038, 0.56, 97, 46, 0.19)
  },
  powerOff(tone, air) {
    air(0, 0.21, 2380, 760, 0.34)
    tone(0.023, 0.53, 162, 34, 0.15, 0.023)
  },
  powerOn(tone, air) {
    air(0, 0.16, 3230, 830, 0.27)
    tone(0.012, 0.43, 48, 124, 0.149, 0.066)
    air(0.13, 0.23, 880, 1830, 0.35)
  },
}

export function cueFor(id, family = 'infernal') {
  if (Object.hasOwn(gestures, id)) return gestures[id]
  const voice = Object.hasOwn(voices, family) ? voices[family] : voices.infernal
  return Object.hasOwn(voice, id) ? voice[id] : null
}
