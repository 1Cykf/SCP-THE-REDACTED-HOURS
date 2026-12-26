import * as T from 'three'
import {cam} from '../engine/render.js'
import {canvas} from '../engine/materials.js'
import {supply} from '../world/equipment.js'
import {rustle,sound} from '../engine/audio.js'
export const roles=['Researcher','Guard','Technician']
export const wings=['Detention','Medical','Old containment','Reactor','Floodway','Rail platform','Snowfield']
export const run={seed:Math.floor(Math.random()*99999),role:0,tokens:2,missing:false,black:0,save:null}
const slot='site08.shift.1'
export function checkpoint(){
 try{return JSON.parse(localStorage.getItem(slot))}catch{return null}
}
export function save(data){
 if(!run.tokens)return 'No blank tapes remain.'
 const state={...data,seed:run.seed,missing:run.missing,role:run.role,tokens:run.tokens-1}
 try{localStorage.setItem(slot,JSON.stringify(state))}catch{return 'Recorder unavailable.'}
 run.tokens--;sound(360,.24)
 return 'REC   /   '+wings[wingAt(data.n)]+'\n\nCheckpoint written. Blank tapes remaining  '+run.tokens
}
export function variant(n){return ((run.seed*31+n*19)%7+Number(run.missing)*3)%7}
export function mission(){return (run.seed+Number(run.missing)*3)%7}
// Keep the surface outdoors. Shift all six subterranean destinations together.
export function wingAt(floor){return floor===6?6:(floor+run.seed%6+(run.missing?1+run.seed%5:0))%6}
const radioLines=[
 'Return the uniforms. There were six of us when they locked the door.',
 'Do not sedate the patient. The second pulse is coming from the bed.',
 'All cells were empty at intake. Something sealed them from the inside.',
 'The reactor is cold. We have been powering it with the clocks.',
 'The water is flowing uphill again. Shut the intake.',
 'Do not board the last train. It arrived without tracks.',
 'The perimeter lights are on. There are no tracks leading out.'
]
export function transmit(n,recording=false,override=''){
 rustle(3400,.5,-.45)
 const text=override||(recording?radioLines[wingAt(n)]:run.missing?'This is your voice. I opened the doors. Check the south camera.':'Dispatch. Recover the tape in '+wings[wingAt(mission())]+'. Take the east aisle past the lift.')
 if('speechSynthesis' in window){
 speechSynthesis.cancel()
 const line=new SpeechSynthesisUtterance(text)
 line.volume=.4;line.rate=run.missing?.82:.95;line.pitch=run.missing?.56:.88
 const local=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
 if(local){line.voice=local;speechSynthesis.speak(line)}
 }
 return text
}
const display=canvas(512,512,c=>{
 c.fillStyle='#111818';c.fillRect(0,0,512,512)
 c.translate(256,256);c.textAlign='center';c.font='bold 36px monospace'
 for(let i=0;i<60;i++){
 c.fillStyle=i%5?'#82938e':'#e1f5db';c.fillRect(-3,-238,6,i%5?10:22)
 if(i%5===0){c.save();c.translate(0,-184);c.rotate(-i*Math.PI/30);c.fillText(String(i/5||12),0,12);c.restore()}
 c.rotate(Math.PI/30)}
 c.fillStyle='#e7a954';c.font='22px monospace';c.fillText('SITE 08',0,92)
})
export function watch(parent){
 const g=new T.Group();parent.add(g)
 g.position.set(.054,.013,.082);g.rotation.set(0,1.32,.08)
 const rim=new T.Mesh(new T.CylinderGeometry(.045,.045,.014,48),new T.MeshStandardMaterial({color:0x5a6263,metalness:.8}))
 rim.rotation.x=Math.PI/2;g.add(rim)
 const face=new T.Mesh(new T.CircleGeometry(.039,48),new T.MeshBasicMaterial({map:display}))
 face.position.z=.008;g.add(face)
 const hands=[.021,.03,.035].map((length,i)=>{
 const pivot=new T.Group();g.add(pivot)
 const h=new T.Mesh(new T.BoxGeometry(i===2?.00075:.002,length,.001),new T.MeshBasicMaterial({color:i===2?0xff5333:0xd5f1df}))
 h.position.set(0,length*.4,.009+i*.001);pivot.add(h);return pivot})
 return seconds=>{
 const t=seconds+(run.missing?3600:0)+10740
 hands.forEach((h,i)=>h.rotation.z=-Math.PI*2*t/[43200,3600,60][i])
 }
}
const preview=new T.Group();cam.add(preview);preview.position.set(0,0,-.42)
let last=''
export function inspect(name,dt){
 preview.visible=!!name
 if(!name)return
 if(name!==last){
 preview.traverse(o=>o.geometry?.dispose());preview.clear()
 if(name==='Tape'){
 const tape=new T.Mesh(new T.BoxGeometry(.18,.11,.024),new T.MeshStandardMaterial({color:0x636161}))
 preview.add(tape)
 for(let x of [-.048,.048]){const spool=new T.Mesh(new T.CircleGeometry(.023,24),new T.MeshBasicMaterial({color:0x151515}));spool.position.set(x,0,.013);preview.add(spool)}
 }else supply(preview,name,0,0,0)
 last=name;preview.rotation.y=0
 }
 preview.rotation.y+=dt*.68;preview.rotation.x=.19
}
