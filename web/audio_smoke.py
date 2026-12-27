"""Measure the real browser mix without a device. Optionally export original stereo SFX."""
import argparse
from base64 import b64decode
from json import dumps
from pathlib import Path
from shutil import which
from urllib.parse import urlparse
import wave

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent

# Only these production modules are served. No test tones, assets or network.
def serve(route):
    path = urlparse(route.request.url).path
    if path == "/":
        return route.fulfill(body="<title>Audio</title>", content_type="text/html")
    if path in ("/src/foley.js", "/src/sound.js", "/src/acoustics.js", "/src/resident-voice.js", "/src/impacts.js", "/src/glass-sound.js", "/src/chime-sound.js", "/src/retort-sound.js"):
        return route.fulfill(path=ROOT / path[1:], content_type="application/javascript")
    return route.abort()


RENDER = """async demo => {
  const {createMixer} = await import('/src/sound.js')
  const rate = demo ? 48000 : 24000
  const seconds = demo === 'instruments' ? 18 : demo === 'glass' ? 14 : demo === 'frames' ? 14 : demo === 'voices' ? 24 : demo ? 22 : 46
  const ctx = new OfflineAudioContext(2, seconds * rate, rate)
  const m = createMixer(ctx)
  const camera = yaw => ({
    position: {x: 0, y: 1.4, z: 0},
    quaternion: {x: 0, y: Math.sin(yaw/2), z: 0, w: Math.cos(yaw/2)}
  })
  const tasks = []
  const at = (time, fn) => {
    if (time === 0) return fn()
    tasks.push(ctx.suspend(time).then(async () => { fn(); await ctx.resume() }))
  }
  function check(condition, message) {
    if (!condition) throw Error(message)
  }
  const resident = (rig, family, seed='21547098365409613') =>
    ({genome:{rig,family,seed,stability:0.73},stress:8,trust:72,energy:79})
  const imp = resident('biped','INF-3')
  const materials = ['stone','wood','glass','water','metal','seal']
  // Identical distance, pose and genome. Shift both endpoints laterally
  // across a divider in hall.js. The cage faces a clear aisle.
  function acrossHall(x) {
    const listener = camera(0)
    listener.position = {x, y:1.4, z:3}
    const source = [x,1.4,-3]
    m.acousticFrame(listener,source)
    check(m.residentVoice(imp,'alert',source),'missing alert')
  }
  function throughPane(t, bands, who=resident('flying','INS-105'), x=0) {
    at(t,()=>{
      m.ambience('gallery')
      m.levels(100,100,0,true)
      const listener=camera(0)
      listener.position={x:0,y:1.75,z:4.3}
      const source=[x,1.33,.16]
      const panes=[null,null,null]
      panes[Math.round(x/4.5)+1]={bands,elapsed:2}
      m.acousticFrame(listener,source,1,panes)
      check(m.residentVoice(who,'greet',source),'missing glass response')
    })
  }
  if (demo === 'instruments') {
    m.levels(100,100,0,true)
    m.ambience('hall')
    const action=(move,part,amount)=>m.workshopNoise(
      {move,part,amount},{fill:[52,0],gear:[1,0,2]})
    at(.16,()=>action('load'))
    at(.87,()=>action('siphon'))
    at(1.81,()=>action('pour',0,48))
    at(2.94,()=>action('pour',1,100))
    at(4.12,()=>action('stir',null,360))
    at(5.09,()=>action('stir',null,-275))
    at(6.07,()=>action('draw',null,100))
    at(7.24,()=>action('tune',1,4))
    at(8.42,()=>action('pump',null,81))
    at(9.03,()=>action('release'))
    at(10.21,()=>action('join',3,100))
    at(11.02,()=>action('return'))
    at(11.83,()=>m.bellImpact(0,2,2,true,1,true))
    at(13.71,()=>m.bellImpact(5,0,1,false,0,true))
    at(15.09,()=>m.bellImpact(7,1,3,true,0,true))
    at(17.33,()=>{m.levels(0);action('pump',null,60);m.bellImpact(4,1,2,true,0,false)})
  } else if (demo === 'glass') {
    // Listen from the corridor. First the same call on either side of
    // the break. Then restore the enclosure and hear the adjacent cells.
    m.levels(100,100,0,true)
    m.ambience('gallery')
    const listener=camera(0)
    listener.position={x:0,y:1.75,z:4.3}
    m.acousticFrame(listener,[0,1.33,.16])
    at(.26,()=>m.impact('pane',.54,[0,1.65,1.86]))
    throughPane(1.13,[0,0,0])
    at(2.4,()=>{
      m.impact('glass',.69,[0,1.65,1.86])
      m.impact('timber',.43,[0,1.65,1.86])
    })
    at(2.84,()=>m.impact('rubble',.49,[0,.24,2.38]))
    throughPane(4.29,[1,1,1])
    for(let i=0;i<3;i++) at(5.62+.96*i,()=>m.impact('rebuild',.62,[0,.72+i*1.34,1.86]))
    throughPane(8.67,[0,0,0])
    throughPane(10,[0,0,0],imp,-4.5)
    throughPane(11.57,[1,1,1],resident('quadruped','INF-4'),4.5)
    at(13.9,()=>m.levels(0))
  } else if (demo === 'frames') {
    m.levels(100,100,24,true)
    m.ambience('gallery')
    const listener = camera(0)
    listener.position = {x:-.65,y:1.55,z:4.7}
    m.acousticFrame(listener,[0,1.35,1.12])
    at(.44,()=>{
      m.impact('glass',.98,[0,1.35,1.12])
      m.impact('timber',.88,[0,1.4,1.12])
    })
    at(.88,()=>m.impact('rubble',.88,[0,.24,2.38]))
    for(let i=0;i<3;i++) at(2.42+1.12*i,()=>m.impact('rebuild',.72,[0,.72+i*1.34,1.12]))
    at(5.96,()=>{
      m.levels(100,100,0,true)
      m.ambience('hall')
    })
    for (const [j,material] of ['timber','rubble','rebuild'].entries()) {
      for (const [i,x] of [3,6].entries()) at(6.36+2.44*j+1.22*i,()=>{
        listener.position={x,y:1.4,z:3}
        const source = [x,1.4,-3]
        m.acousticFrame(listener,source)
        check(m.impact(material,.88,source),'missing '+material)
      })
    }
    at(13.83,()=>m.levels(0))
  } else if (demo === 'voices') {
    m.levels(97,100,32,true)
    m.ambience('hall')
    m.acousticFrame(camera(0),[0,1.4,-2])
    const rigs = [
      ['biped','INF-3'], ['quadruped','INF-4'], ['floating','SPE-1'], ['flying','INS-105'],
      ['serpentine','AQU-105'], ['arachnid','ARA-101'], ['amorphous','MUT-1'], ['articulated_object','ART-101']
    ]
    rigs.forEach(([rig,family],i)=>at(0.23+1.23*i,()=>
      m.residentVoice(resident(rig,family),'greet',[(i%2 ? 1 : -1)*1.1,1.45,-1.7])))
    const second = resident('biped','INF-3','21547098365409614')
    for (const [t,who,response] of [[10.1,imp,'feed'],[11.2,imp,'care'],[12.3,imp,'play'],[13.4,second,'play']])
      at(t,()=>m.residentVoice(who,response,[0,1.4,-2]))
    materials.forEach((v,i)=>at(14.55+i*0.72,()=>m.impact(v,0.86,[i*0.68-1.7,1.2,-2])))
    at(18.9,()=>m.levels(97,100,0))
    for (const [i,x] of [3,6,3].entries()) at(19.25+i*1.52,()=>acrossHall(x))
    at(23.8,()=>m.levels(0))
  } else if (demo) {
    // All motion is an actual listener or emitter update. A 3.6 s
    // invocation starts at 1.2 s, and a second one at 12.2 s.
    m.levels(93,100,80,true)
    const phases = ['anticipation','apparition','stabilisation','residu']
    const scenes = ['hall','garden','crypt','tide']
    for (let i=0; i<220; i++) at(i/10, () => {
      const room = Math.floor(i/55)
      const t = (i%55)/55
      if (i%55===0) m.ambience(scenes[room])
      const angle = (room%2 ? -1 : 1) * (t-0.5) * 2.45
      const pose = camera(room===2 ? angle : 0)
      const distance = room===1 ? 6.2-5*t : 2.5
      const source = room===2 ? [0,1.7,-2.5] :
        [distance*Math.sin(angle), 1.3+0.6*Math.sin(t*7), -distance*Math.cos(angle)]
      m.acousticFrame(pose,source, room===2 ? 0 : t)
      if(i===2 || i===7) m.sound('step')
      if(i===56 || i===63 || i===72) m.playCue('pour')
      if(i===81) m.playCue('clean')
      if(i===92 || i===99) m.playCue('harvest')
      if(i===111) m.sound('gem')
      if(i===166 || i===177 || i===188) m.sound('splash')
      if(i===170 || i===181) m.playCue('turn')
      if(i===194) m.playCue('seal')
      if(i>=212) m.levels((219-i)**2,100,80)
    })
    for (const [t,family] of [[1.23,'infernal'],[12.23,'spectral']])
      phases.forEach((phase,i) => at(t + [0,.55,1.45,2.4][i], () => m.playCue(phase,family)))
  } else {
    m.levels(100,100,0)
    // Camera yaw and source coordinates must independently change the image.
    const probes = [
      [-2,-1,0,'hall'], [2,-1,0,'hall'], [2,-1,Math.PI,'hall'],
      [0,-2,0,'crypt'], [0,-18,0,'crypt'], [0,-2,0,'garden'],
      [2,-1,0,'hall'], [2,-1,0,'crypt'], [2,-1,0,'crypt']
    ]
    probes.forEach(([x,z,yaw,room],i) => at(i+0.25,()=>{
      m.ambience(room)
      m.levels(100,100,0,i!==6)
      m.acousticFrame(camera(yaw),[x,1.4,z])
      m.playCue(i<3 ? 'clean' : 'turn')
    }))
    at(7.31, () => m.stopCues())
    at(8.31, () => m.quietAudio(true))
    at(8.75, () => {
      m.levels(100,100,100)
      check(!m.playCue('turn'), 'hidden page played an action')
    })
    at(9.25, () => {
      m.quietAudio(false)
      m.levels(100,0,100)
      check(!m.playCue('powerOn'), 'muted SFX started')
      m.ambience('tide')
      m.acousticFrame(camera(0),null,0)
    })
    at(10.6, () => m.acousticFrame(camera(0),null,1))
    at(12.25, () => m.levels(0))
    at(13.25, () => {
      m.levels(100,100,0)
      m.ambience('mirror')
      m.acousticFrame(camera(Math.PI),[4,1,-1])
      m.heartbeat([2,2])
    })
    at(16.6, () => {
      m.ambience('hall')
      m.acousticFrame(camera(0),[-2,1.4,-1])
      m.sound('gem',[2,1.4,-1])
    })
    at(17.7, () => {
      for (let i=0; i<60; i++) m.sound('ritual',[i%5,1.4,-1])
    })
    at(18.9, () => m.levels(100,0,0))
    at(20.1, () => {
      m.levels(100,100,0)
      m.acousticFrame(camera(0),[0,1.4,-1])
      m.playCue('seal')
    })
    for(const [i,x] of [3,6,3].entries()) at(21.3+i*1.3,()=>{
      m.ambience('hall')
      acrossHall(x)
    })
    materials.forEach((material,i)=>at(25+i*0.7,()=>{
      m.ambience('hall')
      m.acousticFrame(camera(0),[0,1.4,-2])
      check(m.impact(material,0.8),'impact refused')
      check(!m.impact(material,0.8),'duplicate contact')
    }))
    at(29.4,()=>{
      m.residentVoice(imp,'rest')
      m.stopCues()
    })
    at(30.1,()=>{
      m.quietAudio(true)
      check(!m.residentVoice(imp,'feed') && !m.impact('wood'),'hidden voice')
    })
    // Strike the same number of times, at the same distance and heading,
    // with an unobstructed ray and then across the chapel divider.
    for (const [j,material] of ['timber','rubble','rebuild'].entries()) {
      for (const [i,x] of [3,6].entries()) at(32.2+2.5*j+1.25*i,()=>{
        m.ambience('hall')
        const listener=camera(0)
        listener.position={x,y:1.4,z:3}
        const source = [x,1.4,-3]
        m.acousticFrame(listener,source)
        check(m.impact(material,.88,source),'missing '+material)
      })
    }
    for (const [i,bands] of [[0,0,0],[1,1,1],[1,0,0],[0,0,0]].entries())
      throughPane(40.2+1.35*i,bands)
    at(31.1,()=>{
      m.quietAudio(false)
      m.residentVoice(imp,'play')
      m.impact('glass')
    })
  }
  const [mix] = await Promise.all([ctx.startRendering(),...tasks])
  const channels = [mix.getChannelData(0),mix.getChannelData(1)]
  const rms = (a,b) => channels.map(c=>{
    let n=0
    for(let i=Math.round(a*rate); i<Math.round(b*rate); ++i) n+=c[i]*c[i]
    return Math.sqrt(n/((b-a)*rate))
  })
  let peak=0
  for(const c of channels) for(const v of c) peak=Math.max(peak,Math.abs(v))
  check(peak>0.01 && peak<0.85,'missing audio, nonfinite sample or clipping')
  if(demo==='instruments'){
    const passages=[.16,.87,1.81,2.94,4.12,5.09,6.07,7.24,8.42,9.03,10.21,11.02,11.83,13.71,15.09]
    const signals=passages.map(t=>rms(t,t+.44))
    check(signals.every(pair=>pair.every(v=>v>.0002)),'missing machine impact')
    const [left,right]=signals.slice(2,4)
    check(left[0]>left[1]*1.3 && right[1]>right[0]*1.3,'inlet positions')
    check(rms(17.4,18).every(v=>v===0),'new instruments ignored mute')
  }
  if(demo){
    const pcm = new Int16Array(2*mix.length)
    for(let i=0;i<mix.length;i++){
      pcm[2*i]=Math.round(32767*channels[0][i])
      pcm[2*i+1]=Math.round(32767*channels[1][i])
    }
    window.pcm = new Uint8Array(pcm.buffer)
    return {rate,peak,bytes:window.pcm.byteLength}
  }
  const left = rms(.32,.68), right = rms(1.32,1.68), turned = rms(2.32,2.68)
  const near = rms(3.26,3.37)[0], far = rms(4.26,4.37)[0]
  const crypt = rms(3.43,4)[0], garden = rms(5.43,6)[0]
  const flat = rms(6.26,6.37), fixed = rms(16.61,16.98)
  check(left[0]>left[1]*1.08 && right[1]>right[0]*1.08 && turned[0]>turned[1]*1.08,'rotation')
  check(fixed[1]>fixed[0],'fixed source ignored')
  check(near>far*2.5 && far>0,'distance')
  check(crypt>garden*6 && garden>0,'room decay')
  check(Math.abs(flat[1]-flat[0])<0.000001 && flat[0]>0,'2D mix')
  for(const [a,b] of [[7.36,8.2],[8.36,9.2],[12.35,13.2],[19.1,20]])
    check(rms(a,b).every(v=>v===0),'tail after stop or mute at '+a)
  check(rms(9.5,12).every(v=>v>0.0002),'wind muted with effects')
  check(rms(13.26,13.98)[0]>rms(13.26,13.98)[1]*3,'left pulse')
  check(rms(15.31,16.03)[1]>rms(15.31,16.03)[0]*3,'right pulse')
  check(rms(20.11,20.45).every(v=>v>0.001),'failed to restore')
  const [direct,blocked,restored] = [21.3,22.6,23.9].map(t=>rms(t+0.12,t+0.67)[0])
  check(direct > blocked * 2.7 && blocked > 0 && Math.abs(restored/direct - 1) < 0.05, 'occlusion')
  const impacts = materials.map((_,i)=>rms(25.01+i*0.7,25.17+i*0.7)[0])
  check(impacts.every(v=>v>0.001), 'inaudible material')
  check(rms(29.5,31).every(v=>v===0) && rms(31.15,31.54)[0]>0.001,'pending call on mute')
  const frameImpacts=[32.2,34.7,37.2].map(t=>[rms(t,t+.9)[0],rms(t+1.25,t+2.15)[0]])
  check(frameImpacts.every(([clear,muffled]) => clear > 2.2 * muffled && muffled>0),'impact behind wall')
  const panes=[40.2,41.55,42.9,44.25].map(t=>rms(t+.11,t+.56)[0])
  check(panes.every(n=>n>0) && panes[1]>panes[0] && Math.abs(1-panes[3]/panes[0])<.05,'glass '+panes)
  return {rate,peak,panes,left,right,turned,near,far,crypt,garden,flat,fixed,direct,blocked,restored,impacts,frameImpacts}
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wav", type=Path, help="Render a separate 22-second headphone demonstration")
    parser.add_argument("--voices", type=Path, help="Render 24 seconds of anatomies, responses, contacts and occlusion")
    parser.add_argument("--frames", type=Path, help="Render 14 seconds of collapse, repairs and hall occlusion")
    parser.add_argument("--glass", type=Path, help="Render 14 seconds of calls, a collapse and the repair")
    parser.add_argument("--instruments", type=Path, help="Render the laboratory controls and three bell impacts")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page()
        page.route("**/*", serve)
        page.goto("http://127.0.0.1/")
        print(dumps(page.evaluate(RENDER, False)), flush=True)
        for kind, path in (("rooms", args.wav), ("voices", args.voices), ("frames", args.frames), ("glass", args.glass), ("instruments", args.instruments)):
            if not path:
                continue
            result = page.evaluate(RENDER, kind)
            with wave.open(str(path), "wb") as target:
                target.setnchannels(2)
                target.setsampwidth(2)
                target.setframerate(result["rate"])
                step = 131072
                for i in range(0, result["bytes"], step):
                    part = page.evaluate("""([i,n])=>{
                      const bytes=window.pcm.subarray(i,i+n)
                      let text=''
                      for(let j=0;j<bytes.length;j+=8192)
                        text+=String.fromCharCode(...bytes.subarray(j,j+8192))
                      return btoa(text)
                    }""", [i, step])
                    target.writeframesraw(b64decode(part))
            print(dumps(result))
        browser.close()


if __name__ == "__main__":
    main()
