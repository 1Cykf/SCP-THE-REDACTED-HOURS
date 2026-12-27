import {run} from '../game/shift.js'
const VOICE_KEY='site08.voice'
export const MAX_PLAYERS=4
const panel=document.createElement('dialog')
panel.id='squad'
panel.innerHTML=`<form method="dialog"><button>×</button></form><h2>Invite players</h2>
<p>Co-op is for one to ${MAX_PLAYERS} players. Start alone and invite others whenever you like, including mid-shift.</p>
<p>Host creates an invite and shares it privately. The guest pastes it and creates a reply. The host pastes that reply and connects. Make a new invite for each guest. Invites may contain network addresses.</p>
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
open.textContent='Invite players';open.onclick=()=>panel.showModal()
document.querySelector('nav').prepend(open)
const [input,out]=panel.querySelectorAll('textarea'),status=panel.querySelector('#linkStatus')
const voiceBtn=panel.querySelector('#voice'),modeBtn=panel.querySelector('#micMode')
const volInput=panel.querySelector('#voiceVol'),volVal=panel.querySelector('#voiceVolVal')

// The host is player 0 and links to each guest, relaying movement and voice between them.
const ids=Array.from({length:MAX_PLAYERS},(_,i)=>i)
const lanes=guest=>ids.filter(i=>i!==guest)
const conns=new Map(),voices=new Map()
let self=0,pending=null,squad=1,mic,receive,departed,ctx
let micStream,micCtx,micSource,micAnalyser,micBins
let openMic=false,pttHeld=false,latchedMic=false,voiceVol=1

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

function resumeAudio(){
 if(ctx?.state==='suspended')ctx.resume().catch(()=>{})
 for(const v of voices.values())if(v.sink.paused)v.sink.play().catch(()=>{})
}
function addVoice(id,track){
 dropVoice(id)
 const stream=new MediaStream([track]),sink=new Audio(),v={sink}
 sink.autoplay=true;sink.playsInline=true;sink.srcObject=stream;sink.volume=0
 voices.set(id,v)
 const AC=window.AudioContext||window.webkitAudioContext
 if(AC){
  ctx??=new AC()
  sink.muted=true
  v.source=ctx.createMediaStreamSource(stream)
  v.filter=ctx.createBiquadFilter()
  v.filter.type='lowpass';v.filter.frequency.value=18000;v.filter.Q.value=.85
  v.panner=new PannerNode(ctx,{panningModel:'HRTF',distanceModel:'inverse',refDistance:1.6,maxDistance:24,rolloffFactor:1.35})
  v.gain=ctx.createGain();v.gain.gain.value=0
  v.analyser=ctx.createAnalyser();v.analyser.fftSize=256
  v.bins=new Uint8Array(v.analyser.fftSize)
  v.source.connect(v.filter).connect(v.panner).connect(v.gain).connect(ctx.destination)
  v.source.connect(v.analyser)
 }
 resumeAudio()
}
function dropVoice(id){
 const v=voices.get(id)
 if(!v)return
 voices.delete(id)
 v.source?.disconnect();v.gain?.disconnect()
 v.sink.pause();v.sink.srcObject=null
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
const opened=()=>[...conns.values()].filter(c=>c.link?.readyState==='open')
function showSquad(){
 open.textContent=net.online?'Linked '+squad+'/'+MAX_PLAYERS:'Invite players'
 status.value=net.online?'Connected  ·  '+squad+' of '+MAX_PLAYERS+' players':'Offline'
}
function post(conn,text){if(conn.link.bufferedAmount<64000)conn.link.send(text)}
function shareRoster(){
 const present=opened()
 squad=present.length+1
 const text=JSON.stringify({roster:[0,...present.map(c=>c.id)]})
 for(const c of present)post(c,text)
 showSquad()
}
function drop(conn){
 if(conns.get(conn.id)!==conn)return
 conns.delete(conn.id)
 if(pending===conn)pending=null
 conn.link?.close();conn.pc.close()
 if(self){
  // Everything arrives through the host, so losing it ends the whole session.
  for(const id of lanes(self)){dropVoice(id);departed?.(id)}
  self=0;squad=1;showSquad()
 }else{
  dropVoice(conn.id);departed?.(conn.id)
  for(const c of conns.values())c.senders[lanes(c.id).indexOf(conn.id)]?.replaceTrack(null).catch(()=>{})
  shareRoster()
 }
 if(!net.online)mute()
}
function leave(){
 stopMic()
 for(const conn of [...conns.values()])drop(conn)
 out.value=input.value='';showSquad()
}
function create(id){
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}],bundlePolicy:'max-bundle'})
 const conn={id,pc,senders:[],link:null,voice:null}
 conns.set(id,conn)
 pc.ontrack=e=>{
  const lane=pc.getTransceivers().indexOf(e.transceiver)
  if(self)addVoice(lanes(self)[lane],e.track)
  else if(lane===0){
   conn.voice=e.track;addVoice(id,e.track)
   for(const other of conns.values())if(other!==conn){
    other.senders[lanes(other.id).indexOf(id)]?.replaceTrack(e.track).catch(()=>{})
    if(other.voice)conn.senders[lanes(id).indexOf(other.id)]?.replaceTrack(other.voice).catch(()=>{})
   }
  }
 }
 pc.ondatachannel=e=>attach(conn,e.channel)
 pc.onconnectionstatechange=()=>{
  if(pc.connectionState==='failed'){drop(conn);status.value='Connection failed'}
  else if(!net.online)status.value=pc.connectionState
 }
 return conn
}
function validPacket(d){
 return Number.isInteger(d.n)&&d.n>=0&&d.n<=6&&
  Array.isArray(d.p)&&d.p.length===3&&[...d.p,d.y,d.phase,d.speed,d.low,d.side,d.forward].every(Number.isFinite)&&
  (d.talk===undefined||Number.isFinite(d.talk)&&d.talk>=0&&d.talk<=1)&&
  Array.isArray(d.flags)&&d.flags.every(k=>typeof k==='string'&&k.length<18)
}
function attach(conn,channel){
 conn.link=channel
 channel.onopen=()=>{if(self)showSquad();else shareRoster()}
 channel.onclose=()=>drop(conn)
 channel.onmessage=e=>{
  if(typeof e.data!=='string'||e.data.length>4096)return
  try{
   const d=JSON.parse(e.data)
   if(self&&Array.isArray(d.roster)){
    if(!d.roster.every(id=>ids.includes(id)))return
    squad=d.roster.length
    for(const id of lanes(self))if(!d.roster.includes(id))departed?.(id)
    showSquad();return
   }
   if(!validPacket(d))return
   if(self){if(!lanes(self).includes(d.id))return}
   else{
    // Stamp the sender here so a guest cannot pose as someone else.
    d.id=conn.id
    const text=JSON.stringify(d)
    for(const other of opened())if(other!==conn)post(other,text)
   }
   receive?.(d)
  }catch{}
 }
}
async function exportSignal(link,key){
 const conn=link.pc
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
 if(conns.get(link.id)!==link)return
 out.value=JSON.stringify({sdp:conn.localDescription,seed:run.seed,slot:link.id,key});status.value='Ready to share'
}
function bind(id,fn){panel.querySelector('#'+id).onclick=async()=>{resumeAudio();try{await fn()}catch(e){status.value=e.message}}}
bind('offer',async()=>{
 if(self)throw Error('Only the host can invite. Leave first to host.')
 if(pending)drop(pending)
 const slot=lanes(0).find(id=>!conns.has(id))
 if(!slot)throw Error('Squad is full. '+MAX_PLAYERS+' players maximum.')
 out.value=input.value=''
 const conn=pending=create(slot)
 conn.key=crypto.getRandomValues(new Uint32Array(1))[0]
 conn.senders=lanes(slot).map(()=>conn.pc.addTransceiver('audio',{direction:'sendrecv'}).sender)
 if(mic)conn.senders[0].replaceTrack(mic).catch(()=>{})
 attach(conn,conn.pc.createDataChannel('team'));await exportSignal(conn,conn.key)
})
bind('answer',async()=>{
 const data=JSON.parse(input.value)
 if(data.sdp?.type!=='offer'||!Number.isInteger(data.seed)||!lanes(0).includes(data.slot))throw Error('Invalid invite')
 if(net.online)throw Error('Leave your current squad first')
 leave();self=data.slot
 const conn=create(self)
 try{
  await conn.pc.setRemoteDescription(data.sdp)
  conn.senders=conn.pc.getTransceivers().map(t=>{t.direction='sendrecv';return t.sender})
  run.seed=data.seed
  await exportSignal(conn,data.key)
 }catch(e){drop(conn);throw e}
})
bind('accept',async()=>{
 const data=JSON.parse(input.value)
 if(!pending||data.sdp?.type!=='answer')throw Error('Create an invite first')
 if(data.key!==pending.key)throw Error('That reply is for a different invite')
 const conn=pending
 await conn.pc.setRemoteDescription(data.sdp)
 pending=null
})
bind('copyLink',()=>navigator.clipboard.writeText(out.value))
bind('hang',leave)
bind('voice',async()=>{
 if(mic){stopMic();return}
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone unsupported')
 micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
 mic=micStream.getAudioTracks()[0];mute()
 await Promise.all([...conns.values()].map(c=>c.senders[0]?.replaceTrack(mic)))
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
 get paired(){return conns.size>0},
 get online(){return opened().length>0},
 get hasMic(){return Boolean(mic)},
 get talking(){return Boolean(mic?.enabled&&net.online&&document.pointerLockElement)},
 get openMic(){return openMic},
 micLevel(){return net.talking?rms(micAnalyser,micBins):0},
 remoteLevel(id){
  const v=voices.get(id)
  return ctx?.state==='running'?rms(v?.analyser,v?.bins):0
 },
 send(data){
  const text=JSON.stringify({...data,id:self})
  for(const conn of opened())post(conn,text)
 },
 listen(fn){receive=fn},
 onLeave(fn){departed=fn},
 hearFrom(pos,forward,up){
  if(ctx?.state!=='running')return
  const t=ctx.currentTime,L=ctx.listener
  if('positionX' in L)for(const [k,v] of [['position',pos],['forward',forward],['up',up]])
   for(const axis of 'XYZ')L[k+axis].setTargetAtTime(v[axis.toLowerCase()],t,.02)
  else L.setPosition(pos.x,pos.y,pos.z),L.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z)
 },
 // Leave out the position to silence a player who is away or on another floor.
 voice(id,pos,distance=100,occluded=false){
  const v=voices.get(id)
  if(!v)return
  const level=pos&&distance<20?Math.pow(1-distance/20,1.55)*(occluded?.52:1)*voiceVol:0
  if(ctx?.state!=='running'){v.sink.muted=false;v.sink.volume=Math.min(1,level);return}
  v.sink.muted=true
  const t=ctx.currentTime
  if(pos)for(const axis of 'XYZ')v.panner['position'+axis].setTargetAtTime(pos[axis.toLowerCase()],t,.02)
  v.filter.frequency.setTargetAtTime(occluded?560:18000,t,.04)
  v.gain.gain.setTargetAtTime(level,t,.035)
 }
}
