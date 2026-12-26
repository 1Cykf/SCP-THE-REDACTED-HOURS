import {run} from './shift.js'
const panel=document.createElement('dialog')
panel.id='squad'
panel.innerHTML=`<form method="dialog"><button>×</button></form><h2>Private link</h2>
<p>Host creates an invite. Share it privately. The guest pastes the invite and creates a reply. The host pastes that reply and connects. Invites may contain network addresses.</p>
<button id="offer">Create invite</button>
<textarea aria-label="Incoming signal" placeholder="Paste invite or reply"></textarea>
<button id="answer">Create reply</button> <button id="accept">Connect</button>
<textarea readonly aria-label="Outgoing signal" placeholder="Your signal"></textarea>
<button id="copyLink">Copy signal</button> <button id="voice">Enable mic</button> <button id="hang">Leave</button>
<p>Hold Y to talk. Voice fades with distance. Microphone off by default.</p><output>Offline</output>`
document.body.append(panel)
const open=document.createElement('button')
open.textContent='Co-op';open.onclick=()=>panel.showModal()
document.querySelector('nav').append(open)
const [input,out]=panel.querySelectorAll('textarea'),status=panel.querySelector('output')
const audio=new Audio();audio.autoplay=true
let pc,link,mic,sendAudio,receive
export const net={get online(){return link?.readyState==='open'},send(data){if(net.online&&link.bufferedAmount<64000)link.send(JSON.stringify(data))},listen(fn){receive=fn},distance(d){audio.volume=Math.max(0,1-d/14)**2}}
function attach(channel){
 link=channel
 channel.onopen=()=>{status.value='Connected';open.textContent='Linked'}
 channel.onclose=()=>{open.textContent='Co-op';status.value='Disconnected';mute()}
 channel.onmessage=e=>{
 if(typeof e.data!=='string'||e.data.length>4096)return
 try{
 const d=JSON.parse(e.data)
 if(!Array.isArray(d.p)||d.p.length!==3||![...d.p,d.n,d.y,d.phase,d.speed,d.low,d.side,d.forward].every(Number.isFinite))return
 if(!Array.isArray(d.flags)||!d.flags.every(k=>typeof k==='string'&&k.length<18))return
 receive?.(d)
 }catch{}
 }
}
function mute(){if(mic)mic.enabled=false}
function leave(){
 mute();mic?.stop();mic=null;link?.close();pc?.close();pc=null;link=null
 audio.srcObject=null;out.value=input.value='';status.value='Offline'
 panel.querySelector('#voice').textContent='Enable mic'
}
function create(){
 pc=new RTCPeerConnection()
 pc.ontrack=e=>{audio.srcObject=new MediaStream([e.track]);audio.play().catch(()=>{})}
 pc.ondatachannel=e=>attach(e.channel)
 pc.onconnectionstatechange=()=>{if(pc)status.value=pc.connectionState}
}
async function exportSignal(){
 const conn=pc
 status.value='Gathering…'
 await conn.setLocalDescription()
 if(conn.iceGatheringState!=='complete')await new Promise(resolve=>{
 conn.onicegatheringstatechange=()=>{if(conn.iceGatheringState==='complete')resolve()}
 setTimeout(resolve,5000)
 })
 out.value=JSON.stringify({sdp:conn.localDescription,seed:run.seed});status.value='Ready to share'
}
function bind(id,fn){panel.querySelector('#'+id).onclick=async()=>{try{await fn()}catch(e){status.value=e.message}}}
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
 if(!net.online)throw Error('Connect first')
 if(mic){mute();mic.stop();mic=null;panel.querySelector('#voice').textContent='Enable mic';return}
 const stream=await navigator.mediaDevices.getUserMedia({audio:true})
 mic=stream.getAudioTracks()[0];mute();await sendAudio.replaceTrack(mic)
 panel.querySelector('#voice').textContent='Disable mic'
})
window.addEventListener('keydown',e=>{if(e.code==='KeyY'&&mic&&document.pointerLockElement&&net.online)mic.enabled=true})
window.addEventListener('keyup',e=>{if(e.code==='KeyY')mute()})
window.addEventListener('blur',mute)
document.addEventListener('pointerlockchange',()=>{mute();if(document.pointerLockElement&&audio.srcObject)audio.play().catch(()=>{})})
