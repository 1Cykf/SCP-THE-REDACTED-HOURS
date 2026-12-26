import {run} from '../game/shift.js'
const VOICE_KEY='site08.voice'
const panel=document.createElement('dialog')
panel.id='squad'
panel.innerHTML=`<form method="dialog"><button>×</button></form><h2>Private link</h2>
<p>Host creates an invite. Share it privately. The guest pastes the invite and creates a reply. The host pastes that reply and connects. Invites may contain network addresses.</p>
<button id="offer">Create invite</button>
<textarea aria-label="Incoming signal" placeholder="Paste invite or reply"></textarea>
<button id="answer">Create reply</button> <button id="accept">Connect</button>
<textarea readonly aria-label="Outgoing signal" placeholder="Your signal"></textarea>
<div class="row"><button id="copyLink">Copy signal</button> <button id="voice">Enable mic</button> <button id="micMode" type="button">Mode: Hold Y</button> <button id="hang">Leave</button></div>
<label class="vol">Voice volume <input id="voiceVol" type="range" min="0" max="150" value="100"> <output id="voiceVolVal">100%</output></label>
<p>Spatial 3D voice fades with distance and muffles behind walls and closed doors. Microphone off by default.</p>
<output id="linkStatus">Offline</output>`
document.body.append(panel)
const open=document.createElement('button')
open.textContent='Co-op';open.onclick=()=>panel.showModal()
document.querySelector('nav').append(open)
const [input,out]=panel.querySelectorAll('textarea'),status=panel.querySelector('#linkStatus')
const voiceBtn=panel.querySelector('#voice'),modeBtn=panel.querySelector('#micMode')
const volInput=panel.querySelector('#voiceVol'),volVal=panel.querySelector('#voiceVolVal')

const sink=new Audio()
sink.autoplay=true;sink.playsInline=true

let pc,link,mic,sendAudio,receive
let ctx,remoteStream,remoteSource,filter,panner,gain,remoteAnalyser,remoteBins
let micStream,micCtx,micSource,micAnalyser,micBins
let openMic=false,pttHeld=false,latchedMic=false,voiceVol=1
const audioStats={distance:100,occluded:false,gain:0,freq:18000}

try{
 const saved=JSON.parse(localStorage.getItem(VOICE_KEY)||'{}')
 if(typeof saved.openMic==='boolean')openMic=saved.openMic
 if(Number.isFinite(saved.vol))voiceVol=Math.max(0,Math.min(1.5,saved.vol))
}catch{}
volInput.value=String(Math.round(voiceVol*100));volVal.value=volInput.value+'%'
modeBtn.textContent=openMic?'Mode: Toggle Y':'Mode: Hold Y'
function savePrefs(){
 try{localStorage.setItem(VOICE_KEY,JSON.stringify({openMic,vol:voiceVol}))}catch{}
}
volInput.oninput=()=>{voiceVol=Number(volInput.value)/100;volVal.value=volInput.value+'%';savePrefs()}
modeBtn.onclick=()=>{
 openMic=!openMic;latchedMic=false;pttHeld=false
 modeBtn.textContent=openMic?'Mode: Toggle Y':'Mode: Hold Y'
 syncMic();savePrefs()
}

function ensureAudio(){
 const AC=window.AudioContext||window.webkitAudioContext
 if(!AC)return null
 if(!ctx){
  ctx=new AC()
  filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=18000;filter.Q.value=.85
  panner=ctx.createPanner()
  panner.panningModel='HRTF'
  panner.distanceModel='inverse'
  panner.refDistance=1.6
  panner.maxDistance=24
  panner.rolloffFactor=1.35
  gain=ctx.createGain()
  gain.gain.value=0
  remoteAnalyser=ctx.createAnalyser()
  remoteAnalyser.fftSize=256
  remoteBins=new Uint8Array(remoteAnalyser.fftSize)
  filter.connect(panner).connect(gain).connect(ctx.destination)
 }
 return ctx
}
function resumeAudio(){
 if(ctx&&ctx.state==='suspended')ctx.resume().then(()=>{if(remoteSource)sink.muted=true}).catch(()=>{})
 if(remoteStream&&sink.paused)sink.play().catch(()=>{})
}
function attachRemote(stream){
 remoteStream=stream
 sink.srcObject=stream
 sink.muted=!!ensureAudio()
 sink.play().catch(()=>{})
 if(!ctx)return
 remoteSource?.disconnect()
 remoteSource=ctx.createMediaStreamSource(stream)
 remoteSource.connect(filter)
 remoteSource.connect(remoteAnalyser)
 resumeAudio()
}
function rms(analyser,bins){
 if(!analyser||!bins)return 0
 analyser.getByteTimeDomainData(bins)
 let sum=0
 for(let i=0;i<bins.length;i++){const s=(bins[i]-128)/128;sum+=s*s}
 return Math.min(1,Math.sqrt(sum/bins.length)*3.4)
}

function syncMic(){
 if(!mic)return
 mic.enabled=Boolean(net.online&&document.pointerLockElement&&(openMic?latchedMic:pttHeld))
}
function mute(){pttHeld=false;latchedMic=false;if(mic)mic.enabled=false}
function stopMic(){
 mute()
 mic?.stop();mic=null
 micStream?.getTracks().forEach(t=>t.stop());micStream=null
 micSource?.disconnect();micSource=null;micAnalyser=null;micBins=null
 micCtx?.close().catch(()=>{});micCtx=null
 voiceBtn.textContent='Enable mic'
}
function leave(){
 stopMic()
 link?.close();pc?.close();pc=null;link=null;sendAudio=null
 remoteSource?.disconnect();remoteSource=null;remoteStream=null
 sink.srcObject=null
 if(gain&&ctx)gain.gain.setTargetAtTime(0,ctx.currentTime,.02)
 Object.assign(audioStats,{distance:100,occluded:false,gain:0,freq:18000})
 out.value=input.value='';status.value='Offline';open.textContent='Co-op'
}
function create(){
 pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
 pc.ontrack=e=>{
  const stream=e.streams?.[0]||new MediaStream([e.track])
  attachRemote(stream)
 }
 pc.ondatachannel=e=>attach(e.channel)
 pc.onconnectionstatechange=()=>{if(pc)status.value=pc.connectionState}
}
function attach(channel){
 link=channel
 channel.onopen=()=>{
  status.value='Connected';open.textContent='Linked'
  if(mic&&sendAudio)sendAudio.replaceTrack(mic).catch(()=>{})
 }
 channel.onclose=()=>{open.textContent='Co-op';status.value='Disconnected';mute()}
 channel.onmessage=e=>{
  if(typeof e.data!=='string'||e.data.length>4096)return
  try{
   const d=JSON.parse(e.data)
   if(!Number.isInteger(d.n)||d.n<0||d.n>6)return
   if(!Array.isArray(d.p)||d.p.length!==3||![...d.p,d.n,d.y,d.phase,d.speed,d.low,d.side,d.forward].every(Number.isFinite))return
   if(d.talk!==undefined&&(!Number.isFinite(d.talk)||d.talk<0||d.talk>1))return
   if(!Array.isArray(d.flags)||!d.flags.every(k=>typeof k==='string'&&k.length<18))return
   receive?.(d)
  }catch{}
 }
}
async function exportSignal(){
 const conn=pc
 status.value='Gathering…'
 await conn.setLocalDescription()
 if(conn.iceGatheringState!=='complete'){
  await new Promise(resolve=>{
   let done=false,hostTimer=0
   const finish=()=>{if(!done){done=true;clearTimeout(hard);clearTimeout(hostTimer);resolve()}}
   const hard=setTimeout(finish,4000)
   conn.onicegatheringstatechange=()=>{if(conn.iceGatheringState==='complete')finish()}
   conn.onicecandidate=e=>{
    if(!e.candidate)finish()
    else if(!hostTimer&&e.candidate.candidate?.includes(' typ host '))hostTimer=setTimeout(finish,900)
   }
  })
 }
 out.value=JSON.stringify({sdp:conn.localDescription,seed:run.seed});status.value='Ready to share'
}
function bind(id,fn){panel.querySelector('#'+id).onclick=async()=>{resumeAudio();try{await fn()}catch(e){status.value=e.message}}}
bind('offer',async()=>{
 leave();create();sendAudio=pc.addTransceiver('audio',{direction:'sendrecv'}).sender
 attach(pc.createDataChannel('team'));await exportSignal()
})
bind('answer',async()=>{
 const data=JSON.parse(input.value)
 if(data.sdp.type!=='offer'||!Number.isInteger(data.seed))throw Error('Invalid invite')
 leave();create();await pc.setRemoteDescription(data.sdp)
 const trans=pc.getTransceivers()[0];trans.direction='sendrecv';sendAudio=trans.sender
 run.seed=data.seed
 await exportSignal()
})
bind('accept',async()=>{
 const data=JSON.parse(input.value)
 if(!pc||data.sdp.type!=='answer')throw Error('Create an invite first')
 await pc.setRemoteDescription(data.sdp)
})
bind('copyLink',()=>navigator.clipboard.writeText(out.value))
bind('hang',leave)
bind('voice',async()=>{
 if(mic){stopMic();return}
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone unsupported')
 micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
 mic=micStream.getAudioTracks()[0];mute()
 if(sendAudio)await sendAudio.replaceTrack(mic)
 const AC=window.AudioContext||window.webkitAudioContext
 if(AC){
  micCtx=new AC()
  micSource=micCtx.createMediaStreamSource(micStream)
  micAnalyser=micCtx.createAnalyser();micAnalyser.fftSize=256
  micBins=new Uint8Array(micAnalyser.fftSize)
  micSource.connect(micAnalyser)
 }
 voiceBtn.textContent='Disable mic'
})

window.addEventListener('keydown',e=>{
 resumeAudio()
 if(e.code==='KeyY'&&!e.repeat&&mic&&document.pointerLockElement&&net.online){
  if(openMic)latchedMic=!latchedMic
  else pttHeld=true
  syncMic()
 }
})
window.addEventListener('keyup',e=>{if(e.code==='KeyY'&&!openMic){pttHeld=false;syncMic()}})
window.addEventListener('blur',mute)
document.addEventListener('pointerlockchange',()=>{mute();resumeAudio()})

export const net={
 get online(){return link?.readyState==='open'},
 get hasMic(){return Boolean(mic)},
 get talking(){return Boolean(mic?.enabled&&net.online&&document.pointerLockElement)},
 get openMic(){return openMic},
 get stats(){return {...audioStats,talking:net.talking,remoteLevel:net.remoteLevel()}},
 micLevel(){return net.talking?rms(micAnalyser,micBins):0},
 remoteLevel(){return ctx?.state==='running'?rms(remoteAnalyser,remoteBins):0},
 send(data){if(net.online&&link.bufferedAmount<64000)link.send(JSON.stringify(data))},
 listen(fn){receive=fn},
 distance(d){
  const active=net.online&&d<20
  const att=active?Math.pow(Math.max(0,1-d/20),1.55)*voiceVol:0
  Object.assign(audioStats,{distance:d,occluded:false,gain:att,freq:18000})
  if(ctx&&gain&&ctx.state==='running'){
   sink.muted=true
   gain.gain.setTargetAtTime(att,ctx.currentTime,.035)
  }else{
   sink.muted=false
   sink.volume=Math.min(1,att)
  }
 },
 spatial(listenerPos,forward,up,speakerPos,sameFloor,occluded=false){
  if(!net.online||!sameFloor){net.distance(100);return}
  const dx=speakerPos.x-listenerPos.x,dy=speakerPos.y-listenerPos.y,dz=speakerPos.z-listenerPos.z
  const d=Math.hypot(dx,dy,dz)
  const att=d>=20?0:Math.pow(Math.max(0,1-d/20),1.55)*(occluded?.52:1)*voiceVol
  const freq=occluded?560:18000
  Object.assign(audioStats,{distance:d,occluded,gain:att,freq})
  if(ctx&&gain&&panner&&filter&&ctx.state==='running'){
   sink.muted=true
   const t=ctx.currentTime,L=ctx.listener
   if('positionX' in L){
    L.positionX.setTargetAtTime(listenerPos.x,t,.02)
    L.positionY.setTargetAtTime(listenerPos.y,t,.02)
    L.positionZ.setTargetAtTime(listenerPos.z,t,.02)
    L.forwardX.setTargetAtTime(forward.x,t,.02)
    L.forwardY.setTargetAtTime(forward.y,t,.02)
    L.forwardZ.setTargetAtTime(forward.z,t,.02)
    L.upX.setTargetAtTime(up.x,t,.02)
    L.upY.setTargetAtTime(up.y,t,.02)
    L.upZ.setTargetAtTime(up.z,t,.02)
   }else L.setPosition(listenerPos.x,listenerPos.y,listenerPos.z),L.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z)
   if('positionX' in panner){
    panner.positionX.setTargetAtTime(speakerPos.x,t,.02)
    panner.positionY.setTargetAtTime(speakerPos.y,t,.02)
    panner.positionZ.setTargetAtTime(speakerPos.z,t,.02)
   }else panner.setPosition(speakerPos.x,speakerPos.y,speakerPos.z)
   filter.frequency.setTargetAtTime(freq,t,.04)
   gain.gain.setTargetAtTime(att,t,.035)
  }else{
   sink.muted=false
   sink.volume=Math.min(1,att)
  }
 }
}
