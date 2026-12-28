import { outdoors } from './climate.js'

// Resolve one optional set of materials per viewport. Switching back while
// a pack is in flight must never repaint or retain the abandoned scene.
export function direction(renderer, context, changed, load = () => import('./abyss-engine.js')) {
  let key = '',
    pending,
    engine,
    flight
  const report = (state) => changed?.(state)
  function release() {
    pending?.abort()
    engine?.dispose()
    engine = pending = flight = null
    key = ''
  }
  function prepare(options, quality) {
    const dark = options.artDirection === 'abyss'
    const tier =
      options.quality === 'auto' ? 'auto' : quality < 0.75 ? 'low' : quality < 1 ? 'medium' : 'high'
    const next = dark ? 'abyss:' + tier : outdoors(options) ? 'weather' : ''
    if (next === key) return flight
    release()
    key = next
    if (!next) {
      report('original')
      return
    }
    const request = new AbortController()
    pending = request
    report('loading')
    flight = load()
      .then((module) => {
        if (!request.signal.aborted) return module.environment(renderer, dark, quality, request.signal)
      })
      .then((result) => {
        if (request.signal.aborted) return result?.dispose()
        engine = result
        pending = null
        report('ready')
      })
      .catch((error) => {
        if (request.signal.aborted) return
        pending = null
        request.abort()
        // The base scene is always available, even offline with an incomplete
        // optional install. Selecting the style again can retry the transfer.
        console.warn('Ambiance indisponible', error)
        report('fallback')
      })
    return flight
  }
  function frame(scene, view, options, quality, sun, cinema) {
    prepare(options, quality)
    return engine?.visit(scene, view, options, quality, sun, cinema, context?.() || {})
  }
  return { prepare, frame, release }
}

// Work in linear light before the common ACES transform. Keep red and
// green distinct on the puzzle boards, even under a cold moon.
export const emulsion = `
  vec3 abyssPrint(vec3 value) {
    vec3 base=max(value,vec3(0.));
    float l=dot(base,vec3(.2126,.7152,.0722));
    float low=1.-smoothstep(.017,.43,l);
    float hot=smoothstep(.22,2.4,l);
    vec3 desat=mix(vec3(l),base,.63+hot*.13);
    vec3 cold=vec3(.72,.93,.91);
    vec3 warm=vec3(1.085,.996,.86);
    vec3 c=desat*mix(warm,cold,low);
    c+=low*vec3(.0019,.0038,.0032);
    return c*mix(.91,1.08,smoothstep(.03,1.7,l));
  }
`
