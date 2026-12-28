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
    if path in ("/src/foley.js", "/src/sound.js", "/src/acoustics.js", "/src/resident-voice.js", "/src/impacts.js", "/src/glass-sound.js", "/src/chime-sound.js", "/src/retort-sound.js", "/src/dial-sound.js", "/src/parallax-sound.js", "/src/turbine-sound.js", "/src/current-sound.js", "/src/weather-sound.js"):
        return route.fulfill(path=ROOT / path[1:], content_type="application/javascript")
    return route.abort()


RENDER = """async demo => {
  const {createMixer} = await import('/src/sound.js')
  const rate = demo ? 48000 : 24000
  const seconds = demo === 'pearl' ? 51 : demo === 'copper' ? 32 : demo === 'sky' ? 30 : demo === 'cabaret' ? 24 : demo === 'line' ? 14 : demo === 'instruments' ? 18 : demo === 'glass' ? 14 : demo === 'frames' ? 14 : demo === 'voices' ? 24 : demo ? 22 : 46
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
  if (demo === 'weather') {
    m.levels(100,0,100,true)
    const storm={rain:1,wind:.97}
    const snow={snow:.86,wind:.45}
    m.weatherSound('crypt',storm)
    at(3,()=>m.weatherSound('garden',storm,1.14))
    at(6,()=>m.weatherSound('garden',storm,-1.14))
    at(9,()=>m.weatherSound('confluence',storm))
    at(12,()=>m.weatherSound('confluence',storm,0,true,17))
    at(15.7,()=>m.weatherSound('gantry',snow))
    at(18.3,()=>m.weatherSound('confluence',storm,0,false))
    at(20.3,()=>m.levels(100,100,0))
  } else if (demo === 'pearl') {
    m.levels(100,100,0,true)
    m.ambience('hall')
    const fx=(t,...args)=>at(t,()=>m.pearlNoise(...args))
    fx(.18,'gold',-.62)
    fx(1.13,'blue',.62)
    fx(2.07,'begin')
    fx(2.87,'surge',-.6,.57,.386,false)
    fx(3.68,'undo')
    fx(4.21,'surge',.57,-.523,.386,true)
    fx(5.23,'reset')
    fx(6.11,'surge',-.42,0,.32,true)
    fx(7.21,'finish')
    const families=[
      ...Array.from({length:4},(_,i)=>'MUT-'+(i+1)),
      ...Array.from({length:12},(_,i)=>'MUT-'+(101+i)),
      ...[...'AB'].flatMap(a=>[1,2,3,4,5,6].map(b=>'DLC03-'+a+b))
    ]
    families.forEach((family,i)=>at(9.03+i*1.45,()=>check(
        m.residentVoice(resident('amorphous',family,'42'),'greet'),'no welcome '+family)))
    at(50.12,()=>{m.levels(0);m.pearlNoise('blue',-.4)})
  } else if (demo === 'copper') {
    m.levels(100,100,0,true)
    m.ambience('hall')
    const fx=(t,...args)=>at(t,()=>m.windingNoise(...args))
    fx(.18,'plan',0,0,0,0)
    fx(.91,'seat',-.55,0,0,0)
    fx(1.58,'turn',.55,0,0,1)
    fx(2.27,'lift',-.54,0,1,0)
    fx(3.12,'seat',-.21,0,0,1)
    fx(3.82,'seat',.21,1,1,2)
    fx(4.53,'turn',.21,2,2,3)
    fx(5.31,'seat',-.21,3,3,4)
    const keys=['CYB-1','CYB-2','CYB-3',...[...'AB'].flatMap(a=>[1,2,3,4,5,6].map(b=>'DLC09-'+a+b))]
    keys.forEach((family,i)=>at(6.76+1.6*i,()=>check(
        m.residentVoice({genome:{rig:family==='CYB-3'?'quadruped':family==='DLC09-B2'?'arachnid':'articulated_object',family,seed:'42'}},'greet'),'no voice '+family)))
    at(31.17,()=>{m.levels(0);m.windingNoise('seat',.51,0,3,4)})
  } else if (demo === 'sky') {
    m.levels(100,100,0,true)
    m.ambience('hall')
    const fx=(t,...args)=>at(t,()=>m.skyNoise(...args))
    fx(.18,'seek',-.44)
    fx(1.11,'turn',-.54,27,6)
    fx(1.91,'turn',.5,73,3)
    fx(2.64,'turn',0,100,1)
    fx(3.43,'capture')
    fx(4.58,'stamp',.45)
    fx(5.36,'undo',.45)
    fx(6.11,'stamp',.45)
    const keys=['CAM-1','CAM-2',...[...'AB'].flatMap(a=>[1,2,3,4,5,6].map(b=>'DLC11-'+a+b))]
    keys.forEach((family,i)=>at(7.21+1.55*i,()=>check(
        m.residentVoice({genome:{rig:'biped',family,seed:'42'}},'greet'),'no voice '+family)))
    at(29.14,()=>{m.levels(0);m.skyNoise('capture')})
  } else if (demo === 'line' || demo === 'cabaret') {
    m.levels(100,100,0,true)
    m.ambience('hall')
    const who = (family, seed, reaction) => {
      const guest={genome:{rig:'articulated_object',family,seed:String(seed)}}
      check(m.residentVoice(guest,reaction),'missing caller '+family)
    }
    if(demo==='line'){
      const fx=(t,event,digit)=>at(t,()=>m.phoneNoise(event,digit))
      fx(.16,'ring')
      fx(1.48,'lift')
      at(2.15,()=>who('JOK-1','3943126100859003153','greet'))
      fx(3.13,'dial',7)
      fx(4.10,'dial',6)
      fx(5,'dial',0)
      fx(5.96,'wrong')
      fx(6.77,'erase')
      fx(7.46,'dial',7)
      fx(8.33,'dial',6)
      fx(9.27,'dial',2)
      fx(10.27,'connect')
      at(11.25,()=>who('JOK-1','3943126100859003153','play'))
      fx(12.37,'hang')
      at(13.13,()=>{m.levels(0);m.phoneNoise('ring')})
    }else{
      const names=['JOK-1','JOK-2','JOK-3',...[...'AB'].flatMap(a=>[1,2,3,4,5,6].map(b=>'DLC10-'+a+b))]
      names.forEach((f,i)=>at(.131+1.55*i,()=>who(f,42,'apparition')))
      at(23.41,()=>{m.levels(0);m.phoneNoise('demo')})
    }
  } else if (demo === 'instruments') {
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
  if(demo==='weather'){
    const [closed,east,west,rain,thunder,snow,mono]=[[1.5,2.9],[4.4,5.9],[7.38,8.94],[10.49,11.8],[12.25,12.77],[16.9,18.16],[19.65,20.22]].map(args=>rms(...args))
    check(rain[0]>closed[0]*1.55 && rain[0]>snow[0]*1.4,'unfiltered shelter or snow '+[closed,rain,snow])
    check(east[0]>east[1]*1.025 && west[1]>west[0]*1.025,'raindrops do not follow the roof '+[east,west])
    check(thunder[0]>rain[0]*1.07,'missing thunder '+[rain,thunder])
    check(Math.abs(mono[0]/mono[1]-1)<.01,'mono not centred')
    check(rms(20.51,22).every(n=>n===0),'atmosphere mute')
  }
  if(demo==='pearl'){
    const moments=[.18,1.13,2.07,2.87,3.68,4.21,5.23,6.11,7.21,...Array.from({length:28},(_,i)=>9.03+i*1.45)]
    for(const t of moments)check(rms(t,t+.42).every(n=>n>.0002),'silent cue at '+t)
    const left=rms(.18,.75),right=rms(1.13,1.72)
    check(left[0]>left[1]*1.3 && right[1]>right[0]*1.3,'misplaced keepers')
    for(const [t,i] of [[2.87,0],[4.21,1]]){
      const start=rms(t,t+.07), end=rms(t+.4,t+.51)
      check(start[i]>start[1-i] && end[1-i]>end[i],'bead direction')
    }
    check(rms(50.45,51).every(v=>v===0),'mute after pearl')
  }
  if(demo==='copper'){
    const times=[.18,.91,1.58,2.27,3.12,3.82,4.53,5.31,...Array.from({length:15},(_,i)=>6.76+i*1.6)]
    const readings=times.map(t=>rms(t,t+.42))
    check(readings.every(v=>v.every(n=>n>.0002)),'missing winding or voice')
    const [left,right]=readings.slice(1,3)
    check(left[0]>left[1]*1.3 && right[1]>right[0]*1.3,'misplaced gears')
    check(rms(5.79,5.98).every(n=>n>.0005),'missing closed-circuit hum')
    check(rms(31.38,32).every(v=>v===0),'mute after forge')
  }
  if(demo==='sky'){
    const times=[.18,1.11,1.91,2.64,3.43,4.58,5.36,6.11,...Array.from({length:14},(_,i)=>7.21+i*1.55)]
    const readings=times.map(t=>rms(t,t+.42))
    check(readings.every(v=>v.every(n=>n>.0002)),'missing sky effect')
    const [left,right]=readings.slice(1,3)
    check(left[0]>left[1]*1.3 && right[1]>right[0]*1.3,'misplaced wheels')
    check(rms(29.4,30).every(v=>v===0),'mute after sky')
  }
  if(demo==='line'||demo==='cabaret'){
    const moments=demo==='line'?[.16,1.48,2.15,3.13,4.1,5,5.96,6.77,7.46,8.33,9.27,10.27,11.25,12.37]:
        Array.from({length:15},(_,i)=>.131+i*1.55)
    for(const t of moments)check(rms(t,t+.42).every(v=>v>.0002),'silent line at '+t)
    check(rms(seconds-.45,seconds).every(v=>v===0),'mute after phone')
    if(demo==='line'){
      const ring=rms(.16,.86),failure=rms(5.96,6.3)
      check(ring[0]>ring[1]*1.3 && failure[1]>failure[0]*1.3,'misplaced line')
    }
  }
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
    parser.add_argument("--pearl",type=Path,help="Render the two keepers, tidal table and 28 colony greetings")
    parser.add_argument("--copper",type=Path,help="Render all four winding gestures and fifteen Cyber voices")
    parser.add_argument("--sky",type=Path,help="Render all five lens cues and the fourteen visiting voices")
    parser.add_argument("--line",type=Path,help="Render a call with the original mechanical exchange")
    parser.add_argument("--cabaret",type=Path,help="Listen to the fifteen clockworks in catalogue order")
    parser.add_argument("--weather",type=Path,help="Render rain, glass, thunder, snow and mono")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page()
        page.route("**/*", serve)
        page.goto("http://127.0.0.1/")
        print(dumps(page.evaluate(RENDER, False)), flush=True)
        for kind, path in (("weather",args.weather), ("rooms", args.wav), ("voices", args.voices), ("frames", args.frames), ("glass", args.glass), ("instruments", args.instruments), ("sky",args.sky), ("copper",args.copper), ("pearl",args.pearl), ("line",args.line), ("cabaret",args.cabaret)):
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
