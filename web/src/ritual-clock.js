// The simulation has already committed the result before this clock starts.
// No timers, randomness, save data or game commands belong in the presentation.
const marks = [0, 0.55, 1.45, 2.4, 3.6]
const ids = ['anticipation', 'apparition', 'stabilisation', 'residu']
const ease = (x) => x * x * (3 - 2 * x)

const families = {
  INF: 'infernal',
  DLC05: 'infernal',
  SPE: 'spectral',
  COS: 'cosmic',
  DLC06: 'cosmic',
  NEC: 'organic',
  CYB: 'mechanical',
  BIO: 'mechanical',
  ART: 'mechanical',
  DLC09: 'mechanical',
  KAW: 'kawaii',
  DLC07: 'kawaii',
  CHI: 'chibi',
  DLC08: 'chibi',
  JOK: 'joke',
  DLC10: 'joke',
}

export function ritualFamily(entity) {
  if (entity.echo_of) return 'spectral'
  const { family, rig } = entity.genome
  const prefix = family.split('-')[0]
  return families[prefix] ?? (rig === 'articulated_object' ? 'mechanical' : 'organic')
}

export function ritualFrame(seconds, family = 'infernal', softened = false, motion = true) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds >= marks[4]) return null
  const phase = marks.findIndex((mark) => mark > seconds) - 1
  const progress = (seconds - marks[phase]) / (marks[phase + 1] - marks[phase])
  const p = ease(progress)
  let intensity
  if (phase === 0) intensity = 0.35 * p
  else if (phase === 1)
    intensity = progress < 0.3 ? 0.35 + 0.65 * ease(progress / 0.3) : 1 - 0.62 * ease((progress - 0.3) / 0.7)
  else if (phase === 2) intensity = 0.38 - 0.26 * p
  else intensity = 0.12 * (1 - p)
  return {
    id: ids[phase],
    phase,
    progress,
    age: seconds / marks[4],
    family,
    softened,
    motion,
    magic: motion ? intensity * (softened ? 0.15 : 1) : 0,
    scale: !motion || phase > 1 ? 1 : phase ? p : 0,
  }
}

export function ritualClock(onPhase, onEnd, { readable = false } = {}) {
  let run
  function cancel() {
    if (!run) return
    run = null
    onEnd()
  }
  function sample(now) {
    if (!run) return null
    // A frame timestamp can predate the action or skip whole phases on slow GPUs.
    run.elapsed = Math.max(run.elapsed, (now - run.start) / 1000)
    // A cold shader can hold the very first frame for several seconds.
    // In the visible HUD, keep at least 400 ms for each new announcement.
    // Shift the remaining presentation instead of replaying a burst of cues.
    if (readable && run.phase >= 0 && run.phase < 3) {
      const latest = marks[run.phase + 2] - 0.4
      if (run.elapsed > latest) {
        run.elapsed = marks[run.phase + 1] + 0.22
        run.start = now - run.elapsed * 1000
      }
    }
    const frame = ritualFrame(run.elapsed, run.family, run.softFlashes, run.motion)
    if (!frame) cancel()
    else if (run.phase !== frame.phase) {
      run.phase = frame.phase
      onPhase(frame)
    }
    return frame
  }
  return {
    start(start, family, { softFlashes, motion }) {
      cancel()
      run = { start, family, softFlashes, motion, phase: -1, elapsed: 0 }
      return sample(start)
    },
    get active() {
      return !!run
    },
    sample,
    cancel,
  }
}
