const fx=(()=>{
let master,ac,mix,dry,noise,bed,muted=false,prevStep=-1,prevBeat=-1,crunch=false;
let resting=false,nativeTrack=null,nativeKey='',nativeOffset=0
function playbackSession(){
 try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}
}
function stopNative(){
 if(nativeTrack)nativeTrack.pause()
 nativeKey='';nativeOffset=0
}
function playNative(key,time=0){
 if(muted||resting||typeof Audio==='undefined')return
 if(!nativeTrack)nativeTrack=new Audio()
 if(key!==nativeKey){
  nativeKey=key;nativeTrack.src=sources[key];nativeTrack.preload='auto'
 }
 nativeOffset=time
 try{nativeTrack.currentTime=time}catch{}
 try{nativeTrack.play()?.catch(()=>{})}catch{}
}
function wake(){
 if(muted||resting)return
 playbackSession()
 if(!ac||ac.state==='closed'){init();if(ac)decode(level)}
 else if(ac.state&&ac.state!=='running')ac.resume().catch(()=>{})
 if(nativeKey&&nativeTrack?.paused)playNative(nativeKey,nativeOffset)
}
function init(){
 resting=false
 if(!muted)playbackSession()
 if(nativeKey&&nativeTrack?.paused)playNative(nativeKey,nativeOffset)
 if(ac&&ac.state!=='closed'){
  ac.resume().catch(()=>{})
  return
 }
 try{
 ac=new (window.AudioContext||window.webkitAudioContext)()
 output=1
 mix=ac.createGain();mix.gain.value=muted?0:.75;
 let limit=ac.createDynamicsCompressor();limit.threshold.value=-13;limit.ratio.value=6;mix.connect(limit)
 // Keep the normal mix intact. Soft-limit only peaks above the knee after the scare lift.
 master=ac.createGain();limit.connect(master)
 // The capture has reflections baked in. Keep it out of the room delay so it cuts with the picture.
 dry=ac.createGain();dry.gain.value=mix.gain.value;dry.connect(limit)
 try{if(ac.createWaveShaper){
  const guard=ac.createWaveShaper(),curve=new Float32Array(4097)
  for(let i=0;i<curve.length;i++){
   const x=i/2048-1,a=Math.abs(x)
   curve[i]=a<=.71?x:Math.sign(x)*(.71+.2*Math.tanh((a-.71)/.2))
  }
  guard.curve=curve;master.connect(guard);guard.connect(ac.destination)
 }else master.connect(ac.destination)}catch{master.connect(ac.destination)}
 let delay=ac.createDelay(),tail=ac.createGain(),damp=ac.createBiquadFilter();delay.delayTime.value=.101;tail.gain.value=.23;damp.frequency.value=1600;mix.connect(delay);delay.connect(damp);damp.connect(tail);tail.connect(delay);tail.connect(limit)
 noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);let v=noise.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
 bed=ac.createGain();bed.connect(mix);bed.gain.value=0
 for(let f of [48.5,50,100,101,145.2]){let a=ac.createOscillator();a.frequency.value=f;a.connect(bed);a.start()}
 ac.onstatechange=()=>{
  if(ac?.state==='interrupted'&&!resting&&!muted)ac.resume().catch(()=>{})
 }
 ac.resume().catch(()=>{})
 }catch(err){console.warn('Audio setup',err);ac=null}
}
function s(f,to,d,v,delay=0,type='sine',attack=.005){
 if(!ac)return
 const t=ac.currentTime+delay;let env=ac.createGain(),a,filter
 if(type==='noise'){
 a=ac.createBufferSource();a.buffer=noise;a.loop=true;filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=.87;filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(to,t+d);a.connect(filter);filter.connect(env)
 }else{
 a=ac.createOscillator();a.type=type;a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(to,t+d);a.connect(env)
 }
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(v,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+d);env.connect(mix)
 watch(a,env,filter)
 if(filter)a.start(t,Math.random()*2);else a.start(t);a.stop(t+d+.02)
}
function metal(v=1,n=3){for(let i=0;i<n;i++){let k=.84+.3*Math.random(),t=i*.047;[1520,2360,4190,6230].forEach((f,j)=>s(k*f,k*f*.993,.14+j*.051,v*.041,t,'sine',.001));s(5800,3700,.092,.29*v,t,'noise')}}
function bolt(){s(175,80,.22,.25);s(2900,410,.21,.7,0,'noise');s(650,340,.12,.08,.102,'triangle');s(1750,250,.22,.6,.095,'noise')}
const sources={rain:'rainfall.mp3',stairs:'iron.mp3',lift:'elevator.mp3',run:'footfall.mp3',home:'inside.mp3',open:'door-open-v3.wav',turn:'turn-v3.wav',insert:'insert-v3.wav',hallway:'hall-laugh-v2.mp3',grab:'howl1-high.mp3',
 climb:'climb11.mp3',outage:'outage.mp3',chase:'chase18.mp3',grab2:'howl2-high.mp3',grab3:'howl3-high.mp3',taunt2:'taunt2-11.mp3',taunt3:'taunt3-11.mp3'}
const effects=new Set()
// Include scheduled oscillators and noise, even if their start time is in the future.
function watch(src,...nodes){
 effects.add(src)
 src.onended=()=>{effects.delete(src);src.disconnect();for(const node of nodes)node?.disconnect()}
}
function cancelEffects(){
 for(const src of effects){src.stop();src.disconnect()}
 effects.clear()
}
function effect(key,gain,delay=0,offset=0){
 if(!ac||!buffers[key])return false
 const src=ac.createBufferSource(),level=ac.createGain()
 src.buffer=buffers[key];level.gain.value=gain
 src.connect(level);level.connect(mix)
 watch(src,level)
 src.start(ac.currentTime+delay,offset)
 return true
}
function insertKey(right){metal(.32,2);s(281,1460,.277,.067,.16,"noise",.088);if(!effect('insert',right?.86:.54,.49))s(1750,250,.22,.6,.5,'noise')}
function turnKey(){if(!effect('turn',.91))bolt()}
function open(){s(2800,1030,.197,.072,.106,'noise');metal(.23,2);s(166,1105,.284,.086,.208,'noise',.12);s(127,55,.226,.139,.514);if(effect('open',.86,.545))return;bolt();s(355,218,.9,.12,.13,'triangle',.06);s(267,162,.84,.09,.21,'triangle',.09);s(700,154,1,.35,.13,'noise',.11);s(110,37,1,.55,.79);s(1400,91,.8,.7,.79,'noise')}
function fallbackCry(){
 // A missing file should not leave silence while the grab is on screen.
 const now=ac.currentTime
 for(const [hz,amp,type] of [[424,.074,'sawtooth'],[696,.097,'triangle'],[789,.09,'triangle']]){
  const a=ac.createOscillator(),gain=ac.createGain()
  a.type=type;gain.gain.value=amp
  a.frequency.setValueAtTime(hz*.78,now)
  for(let i=1;i<=42;i++)a.frequency.exponentialRampToValueAtTime(hz*(1+.105*Math.sin(i*2.13)+.07*Math.sin(i*.66)),now+.085*i)
  a.connect(gain);gain.connect(dry);watch(a,gain);a.start(now)
 }
 s(154,52,.42,.48);s(2100,190,.36,.46,0,'noise')
}
// Playback starts at a different scene time for each approach.
const voices=[null,{approach:'hallway',caught:'grab',offset:0},{approach:'climb',caught:'grab2',offset:.75},{approach:'outage',caught:'grab3',offset:1.75},{approach:'chase',caught:'grab3',offset:2.75}]
let level=1,late=false,taunts=0
const files={}, buffers={}, pending={}
let voice=null, scene=null, startedAt=0
const groups=[[],['hallway','grab','rain','run'],['climb','grab2','stairs','taunt2','lift'],['outage','grab3','taunt3','run'],['chase','grab3','taunt3','home']]
const common=['insert','turn','open']
function load(key){
 if(!files[key])files[key]=fetch(sources[key]).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null).then(bytes=>{
  if(!bytes)delete files[key]
  return bytes
 })
 return files[key]
}
function preload(n=1){
 return Promise.all([...common,...groups[n]].map(load))
}
function decode(n=level){
 if(!ac)return
 const keep=new Set([...common,...groups[n]])
 for(const key in pending)if(!keep.has(key)){
  delete pending[key];delete buffers[key];delete files[key]
 }
 for(const key of keep)if(!pending[key]){
  const job=(async()=>{
   for(let i=0;i<2;i++){
    const bytes=await load(key)
    if(!bytes)continue
    try{
     // Safari may detach the input. Keep the compressed data available for another attempt.
     const buf=await new Promise((ok,fail)=>{
      const result=ac.decodeAudioData(bytes.slice(0),ok,fail)
      result?.then(ok,fail)
     })
     if(pending[key]===job)buffers[key]=buf
     return
    }catch{if(pending[key]===job)delete files[key]}
   }
   if(pending[key]===job)delete pending[key]
  })()
  pending[key]=job
 }
}
function silence(){
 if(voice){voice.onended=null;try{voice.stop()}catch{}voice.disconnect();voice=null}
}
function track(key,time){
 if(!ac)return
 if(key!==scene){silence();scene=key}
 if(!buffers[key]||time>=buffers[key].duration)return
 if(voice&&Math.abs(ac.currentTime-startedAt-time)<.125)return
 silence()
 voice=ac.createBufferSource();voice.buffer=buffers[key];voice.connect(mix)
 startedAt=ac.currentTime-time;voice.start(0,time)
}
let output=1
function setOutput(g,fade=.004){
 if(!ac||g===output)return
 output=g
 master.gain.setTargetAtTime(g,ac.currentTime,fade)
}
function tick(t){
 if(t<0)return
 const approach=voices[level].approach,offset=t-voices[level].offset
 if(!ac||(ac.state&&ac.state!=='running')||(!buffers[approach]&&(nativeKey||!pending[approach]))){
  if(nativeKey!==approach)playNative(approach,offset)
  if(nativeKey)nativeOffset=offset
  if(!ac||(ac.state&&ac.state!=='running'))return
 }else if(nativeKey)stopNative()
 // Fill the end of the approach, including the quiet patch in the staircase and sprint recordings.
 // This slice stops at contact even on a last-frame escape.
 const remaining=12.77-t,clip=buffers[voices[level].caught]
 if(!rising&&clip&&remaining>0&&remaining<=lead){
  const src=ac.createBufferSource()
  src.buffer=clip;src.connect(dry);watch(src);rising=true
  src.start(ac.currentTime,lead-remaining,remaining)
 }
 track(approach,offset)
 late=t>12.1
 const x=Math.min(1,t/12.77),b=Math.floor(1.04*t+.038*t*t)
 if(!voice){
  let p=level===4?Math.floor((t-2.75)/.295):t<9.58?Math.floor((t+.23)/.53):18+[10.85,11.42,11.78,12.09,12.37,12.63].filter(at=>t>=at).length
  if(p!==prevStep){let v=.09+.83*x**3;prevStep=p;s(112,46,.4,v*.44);s(1900,360,.18,v*.65,0,'noise');s(430,140,.26,v*.43,.063,'noise')}
  if(level<3&&t>=9.74&&!crunch){crunch=true;for(let i=0;i<6;i++)s(3000,105,.14,.4,i*.083,'noise');s(194,74,1.7,.091,.1,'sawtooth',.39)}
 }
 if(b!==prevBeat){prevBeat=b;s(78,37,.26,.043+x*.067);s(66,42,.22,.032+x*.046,.14)}
}
const lead=.24
let rising=false
function caught(front,frontOffset){
 stopNative()
 const offset=lead+(front?frontOffset:0)
 const key=voices[level].caught
 generation++
 if(!ac||(ac.state&&ac.state!=='running')||!buffers[key]){
  silence()
  if(typeof Audio!=='undefined'){
   playNative(key,offset);return
  }
  if(!ac)return
 }
 silence();scene=null
 setOutput(1.43,.002)
 const clip=buffers[voices[level].caught]
 if(!clip){fallbackCry();return}
 // Start on contact for either view. Use a single source all the way to blackout,
 // including when video playback falls back to still frames or the phone pauses.
 const src=ac.createBufferSource(),attack=ac.createGain()
 const now=ac.currentTime
 src.buffer=clip;src.connect(attack);attack.connect(dry);watch(src,attack)
 attack.gain.setValueAtTime(.01,now)
 attack.gain.exponentialRampToValueAtTime(1,now+.0025)
 // This safety loop is beyond the normal cut, only reached on a prolonged stall.
 src.loopStart=clip.duration-1.07;src.loopEnd=clip.duration-.06;src.loop=true
 src.start(now,offset)
}
function jam(){
 if(level>1&&!late){
  // Answer the stuck key after the click. Stop this layer on escape or capture.
  const id='taunt'+Math.min(level,3)
  if(buffers[id]){
   const src=ac.createBufferSource(),volume=ac.createGain()
   src.buffer=buffers[id]
   src.playbackRate && (src.playbackRate.value=[1,1.08,.934][taunts++%3])
   volume.gain.value=.95
   src.connect(volume);volume.connect(mix);watch(src,volume)
   src.start(ac.currentTime+.116)
  }
 }
 for(let i=0;i<3;i++){s(230,95,.103,.12,i*.134);s(3260,570,.124,.33,i*.134,'noise')}}
let generation=0
function stop(blackout=false){
 stopNative()
 if(ac){
  master.gain.cancelScheduledValues?.(ac.currentTime)
  output=blackout?0:1
  master.gain.setValueAtTime(output,ac.currentTime)
 }
 generation++;cancelEffects();silence();scene=null;if(ac)bed.gain.setTargetAtTime(.0001,ac.currentTime,.025)}
return {preload,init,wake,tick,cancelEffects,insertKey,turnKey,metal,open,jam,caught,whoosh(){s(281,1300,.36,.26,0,'noise',.1)},
 travel(n){effect(['','run','lift','run','home'][n],.88)},
 wind(){
  s(1680,412,.84,.36,.12,'noise',.37)
  for(let i=0;i<9;i++)s(3371,1250,.074,.21,.43+.046*i,'noise')
 },
 start(n,offset=0){init();stop();level=n;late=false;taunts=0;decode()
 if(!ac||(ac.state&&ac.state!=='running'))playNative(voices[n].approach,offset)
 const runId=++generation
 if(n<3){
  const key=n===1?'rain':'stairs'

  pending[key]?.then(()=>{if(runId===generation)effect(key,n===1?.62:.81,0,offset)})
 }
 prevStep=prevBeat=-1;crunch=rising=false},
 stop,pause(){resting=true;if(nativeTrack){nativeOffset=nativeTrack.currentTime;nativeTrack.pause()}if(ac)ac.suspend().catch(()=>{})},
 toggle(){muted=!muted;if(nativeTrack)nativeTrack.muted=muted;if(ac)dry.gain.value=mix.gain.value=muted?0:.75;return muted}}
})()
