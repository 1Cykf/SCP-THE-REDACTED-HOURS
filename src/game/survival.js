import * as T from 'three'
import {record,lost,traces,playback} from './residue.js'
import {annex} from '../world/sector-h.js'
let clip=[],archive=false,night=false,decoy=null
let downId=0,rescued=0
import {hands} from './avatar.js'
import {oldMan} from './oldman.js'
import {player} from './player.js'
import {mapKey,drawMap,closeMap} from '../ui/map.js'
import {haunt,leaveFloor,outage} from './haunting.js'
import {chamber,station,supply,cabinet} from '../world/equipment.js'
import {run,save,mission,variant,transmit,inspect,wings,wingAt} from './shift.js'
import {fuse} from '../engine/fuse.js'
import {openingLocker} from '../world/models.js'
import {net,MAX_PLAYERS} from '../net/link.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {canvas,sign,steel,amber,dark} from '../engine/materials.js'
import {cam,scene,torch,r,stir} from '../engine/render.js'
import {sound,rustle} from '../engine/audio.js'
const arms=hands(cam),self=player(true),enemy=oldMan(),security=new T.PerspectiveCamera(76,1.6,.1,32)
const peers=new Map(),aidPoints=Array.from({length:MAX_PLAYERS},()=>new T.Vector3())
const peerDir=new T.Vector3(),listenerFwd=new T.Vector3(),listenerUp=new T.Vector3(),upAxis=new T.Vector3(0,1,0)
function teammate(id){
 if(!peers.has(id)){
  const body=player(),beacon=new T.MeshBasicMaterial({color:0x7ef6ce,transparent:true,opacity:0})
  const light=new T.Mesh(new T.BoxGeometry(.12,.024,.025),beacon)
  light.position.set(0,1.59,-.13);body.add(light);scene.add(body);body.visible=false
  peers.set(id,{id,body,beacon,goal:new T.Vector3(),yaw:0,talk:0,motion:null,ready:false,last:-1e4,floor:-1,down:0})
 }
 return peers.get(id)
}
const here=q=>net.online&&q.ready&&q.floor===n&&performance.now()-q.last<1200
function movePeers(dt){
 const k=1-Math.exp(-14*dt)
 for(const q of peers.values()){
  q.body.visible=here(q)
  if(q.body.visible)stir()
  if(!q.ready)continue
  q.body.position.lerp(q.goal,k)
  const dy=q.yaw-q.body.rotation.y;q.body.rotation.y+=Math.atan2(Math.sin(dy),Math.cos(dy))*k
  q.body.walk(q.motion.phase,q.motion.speed,q.motion.low,q.motion.side,q.motion.forward)
  aidPoints[q.id].copy(q.body.position).setY(.83)
 }
}
function hearPeers(){
 cam.getWorldDirection(listenerFwd);listenerUp.copy(upAxis).applyQuaternion(cam.quaternion)
 net.hearFrom(cam.position,listenerFwd,listenerUp)
 const lines=[]
 for(const q of peers.values()){
  if(!q.body.visible){net.voice(q.id);q.beacon.opacity=0;continue}
  const head={x:q.body.position.x,y:1.54,z:q.body.position.z}
  peerDir.subVectors(head,cam.position)
  const distance=peerDir.length()
  const occluded=distance>.35&&!!level.world.castRay(new physics.Ray(cam.position,peerDir.clone().divideScalar(distance)),distance-.2,true,physics.QueryFilterFlags.ONLY_FIXED)
  net.voice(q.id,head,distance,occluded)
  const voice=Math.max(net.remoteLevel(q.id),q.talk)
  q.beacon.opacity=Math.min(1,voice*1.8)
  if(voice>.05&&distance<20)lines.push('VOICE  ·  P'+(q.id+1)+'  ·  '+distance.toFixed(1)+'m'+(occluded?'  (MUFFLED)':''))
 }
 return lines
}
torch.position.set(.12,-.18,-.65)
torch.target.position.set(0,0,-6)
scene.add(self,enemy);enemy.visible=false
security.layers.enable(2)
const feed=new T.WebGLRenderTarget(640,400)
const double=player()
scene.add(double);double.visible=false
const reflection=player(),mirror=new Reflector(new T.PlaneGeometry(2.3,2.42),{textureWidth:384,textureHeight:448,multisample:0,color:0xbacac9})
mirror.position.set(-4.1,1.49,-35.66)
mirror.camera.layers.enable(4)
reflection.traverse(obj=>obj.layers.set(4))
mirror.visible=false;scene.add(mirror,reflection)
const shade=canvas(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#000d');g.addColorStop(1,'#0000')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const shadow=new T.Mesh(new T.PlaneGeometry(.98,1.73),new T.MeshBasicMaterial({transparent:true,map:shade,depthWrite:false}))
shadow.rotation.order='YXZ';shadow.rotation.x=-Math.PI/2;scene.add(shadow)
const fringe=oldMan();scene.add(fringe);fringe.visible=false
const routes=new Map()
let nextGlance=16,glance=0,glanceYaw=0
const lockers=[],AJAR=.14
// Hiding is a place, not an overlay: nook is where you tuck in, tuck is the move in or out.
let nook=null,tuck=null
const stand=new T.Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
function settle(dt){
 if(!nook)return
 tuck.t=Math.min(1,tuck.t+dt/.8)
 const t=tuck.t,k=T.MathUtils.smoothstep(t,0,1)
 if(!hidden){cam.position.lerpVectors(tuck.p,cam.position.clone(),k);if(t===1)nook=null;return}
 cam.position.lerpVectors(tuck.p,nook.p,k)
 if(t<1){
  cam.rotation.y=tuck.yaw+wrap(nook.yaw-tuck.yaw)*T.MathUtils.smoothstep(t,.2,1)
  cam.rotation.x=tuck.pitch*(1-k)
 }else{
  cam.rotation.y=nook.yaw+T.MathUtils.clamp(wrap(cam.rotation.y-nook.yaw),-nook.look,nook.look)
  cam.rotation.x=T.MathUtils.clamp(cam.rotation.x,-.3,.3)
 }
}
let replayed=false
const screen=new T.Mesh(new T.PlaneGeometry(1.2,.75),new T.MeshBasicMaterial({map:feed.texture,toneMapped:false}))
const stamp=canvas(640,400,c=>c.clearRect(0,0,640,400))
const overlay=new T.Mesh(screen.geometry,new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false,toneMapped:false}))
overlay.position.z=.002;screen.add(overlay)
let stampText='',blackStart=0,wake=0
function timecode(seconds,replay){
 const t=Math.floor(seconds)
 const text=(archive?'TAPE   -01   ':driving?'RAIL   H-08   ':replay?'PLAY   03:18:':'LIVE   CAM 02   ')+String(t%60).padStart(2,'0')
 if(text===stampText)return
 stampText=text
 const c=stamp.image.getContext('2d')
 c.clearRect(0,0,640,400);c.fillStyle='#0002'
 for(let i=0;i<400;i+=3)c.fillRect(0,i,640,1)
 c.fillStyle='#000a';c.fillRect(15,15,188,28);c.font='bold 17px monospace';c.fillStyle='#e5eee5';c.fillText(text,24,35)
 if(replay){c.fillStyle='#e44';c.fillRect(602,22,10,10)}
 stamp.needsUpdate=true
}
screen.position.z=-.82;cam.add(screen);screen.visible=false
const ui=document.createElement('div')
ui.style.cssText='position:absolute;inset:0;pointer-events:none;white-space:pre-line;text-shadow:0 1px 4px black'
document.body.append(ui)
ui.innerHTML='<div style="position:absolute;top:4%;right:3%;text-align:right"></div><div style="position:absolute;bottom:12%;width:100%;text-align:center"></div><div style="position:absolute;inset:22% 14%;padding:3%;background:#121717f5;border:6px ridge #555;line-height:2;overflow:auto"></div>'
const [status,msg,bag]=ui.children
bag.removeAttribute('style')
bag.id='pockets'
bag.innerHTML=Array.from({length:6},(_,i)=>'<div><small>'+(i+1)+'</small><span></span></div>').join('')
msg.style.font='14px Arial'
const comms=document.createElement('div')
comms.id='comms';comms.style.cssText='position:fixed;top:4%;left:3%;font:12px monospace;letter-spacing:1.5px;text-shadow:0 1px 4px black;pointer-events:none;white-space:pre-line'
document.body.append(comms)
const progress=new Set(),memory={},inventory=['Badge 1','Battery','Battery'],states=['WHITE','YELLOW','ORANGE','RED','BLACK']
let level,n,clock=0,alert=0,stress=0,battery=100,power=1,eye=0,flash=false,notice='',until=0,phase=0,lean=0,pack=false,selected=0,watch=0,looked=false,hidden='',danger=0,noise=0,ended='',barricade,vent=false
export const game={locked:false,stage:0,weight:0,
 // Doors open for the whole squad, not only for whoever is playing on this screen.
 crewNear:(p,reach)=>[...peers.values()].some(q=>q.body.visible&&Math.hypot(q.body.position.x-p.x,q.body.position.z-p.z)<reach)}
export function startShift(data){
 if(data){
 Object.assign(run,{role:data.role,missing:data.missing,tokens:data.tokens,seed:data.seed})
 inventory.splice(0,6,...data.items);clock=data.clock;battery=data.battery;alert=data.alert
 data.flags.forEach(k=>progress.add(k))
 for(const [i,items] of data.supplies)supplies.set(i,items)
 drops.push(...data.drops)
 }else if(run.role===1)inventory[0]='Badge 3'
 else if(run.role===2){inventory.push('Battery');run.tokens++}
}
export function advanceHour(){
 if(ended||run.missing||clock<60)return false
 closeMap();pack=false;bag.hidden=true;inspect(null,0);screen.visible=false
 blackStart=performance.now();clock=60;game.locked=true;torch.visible=false
 run.missing=true;run.black=3;alert=60;stress=.81;flash=false;noise=0
 sound(54,2);battery=Math.max(15,battery-22)
 if(inventory.includes('Battery'))inventory.splice(inventory.indexOf('Battery'),1)
 if(!inventory.includes('Tape'))inventory.push('Tape')
 return true
}
let physics,driving=false,owed=0
const mimic=player();scene.add(mimic);mimic.visible=false
const shiftOffset=Math.random()*27
function tell(t){notice=t;until=clock+1.65}
function mark(k){progress.add(k)}
net.onLeave(id=>{
 const q=peers.get(id)
 if(q){q.ready=false;q.down=0;q.talk=0;q.body.visible=false}
})
net.listen(d=>{
 const q=teammate(d.id)
 q.down=Number.isSafeInteger(d.down)&&d.down>0?d.down:0
 q.last=performance.now();q.floor=d.n
 q.goal.fromArray(d.p);q.yaw=d.y;q.talk=d.talk??0
 q.motion={phase:d.phase,speed:d.speed,low:d.low,side:d.side,forward:d.forward}
 if(!q.ready){q.body.position.copy(q.goal);q.body.rotation.y=q.yaw;q.ready=true}
 if(downId&&d.aid===downId&&d.n===n&&q.goal.distanceTo(self.position)<2.5){
 downId=0;ended='';danger=0;enemy.visible=false;alert=0;noise=0;game.locked=false
 ui.style.zIndex='';arms.visible(true);cam.rotation.set(0,facing,0);sound(380,.38)
 }
 for(const k of d.flags)progress.add(k)
 // The hour changes the layout, so everyone must cross it together.
 if(d.missing===true&&!run.missing)clock=Math.max(clock,60)
})
const supplies=new Map(),drops=[],panels=[]
let animateChamber,finishedAt=0
function finish(text){
 if(ended)return
 if(text.startsWith('SIGNAL')){lost(inventory);downId=Date.now()}
 ended=text;finishedAt=Math.floor(clock);game.locked=true;torch.visible=false;sound(290,2)
 closeMap();screen.visible=false;hint.textContent=''
 const key='site08.endings'
 try{
 const unlocked=new Set(JSON.parse(localStorage.getItem(key)||'[]'))
 if(!text.startsWith('SIGNAL'))unlocked.add(text.split('  /')[0])
 localStorage.setItem(key,JSON.stringify([...unlocked]))
 }catch{}
}
function add(item){if(inventory.length>=6){tell('Full');return false}inventory.push(item);sound(390,.12,.022);return true}
function clearance(){return Math.max(0,...inventory.map(t=>t.startsWith('Badge')?+t.slice(-1):0))}
function prop(x,y,z,w,h,d,m){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);level.root.add(o);o.position.set(x,y,z);return o
}
function pickup(item,x,z,y=.16,source){
 if(source?.taken)return
 const obj=supply(level.root,item,x,y,z)
 const it={p:obj.position,label:'Take '+item,action:()=>{
 if(item.startsWith('Badge')){
 if(clearance()>=Number(item.at(-1))){tell('Already equipped');return}
 const slot=inventory.findIndex(t=>t.startsWith('Badge'))
 if(slot>=0){inventory[slot]=item;sound(790,.19)}
 else if(!add(item))return
 }else if(!add(item))return
 if(source)source.taken=true
 obj.visible=false;level.items.splice(level.items.indexOf(it),1)
 }}
 level.items.push(it)
}
const tasks=['Gate A','Read incident log','Containment relay','Containment relay','Reset breaker','Rescue beacon','Gate B']
export function setup(l,index,R){
 leaveFloor(!level)
 physics=R
 level=l;n=index;hidden='';nook=null;watch=0;vent=false;screen.visible=false;danger=0;enemy.visible=false
 archive=driving=mimic.visible=false;decoy=null
 for(const [id,p] of aidPoints.entries())l.items.push({p,label:'Revive',radius:.52,
 disabled:()=>{const q=peers.get(id);return !q?.down||!q.body.visible||rescued===q.down},
 action:()=>{rescued=peers.get(id).down;sound(650,.32)}})
 clip=traces(n,l,pickup,progress)
 if(n===1)annex(l,R,progress,add,tell,finish,noiseAt,()=>{watch=clock;driving=true;screen.visible=true})
 for(const q of peers.values())if(q.floor!==index){q.ready=false;q.talk=0}
 mirror.visible=fringe.visible=false;glance=0
 prop(-4.1,1.49,-35.77,2.51,2.6,.16,steel)
 prop(-4.1,2.85,-35.68,2.3,.11,.18,amber)
 const use=(x,y,z,label,action)=>level.items.push({p:new T.Vector3(x,y,z),label,action})
 panels.length=0
 lockers.length=0
 animateChamber=chamber(l,n,R,progress,mark,tell,finish)
 const recorder=station(l.root,8,-55.48,'FIELD REC')
 recorder.p.set(8,1.36,-55.14)
 const unit=l.root.children.at(-1);unit.rotation.y=0
 panels.push(recorder)
 l.items.push({p:recorder.p,label:'Play recording',action:()=>{
 recorder.activate()
 const award=n===mission()&&!progress.has('tape'+n)
 if(award)run.tokens++
 mark('tape'+n)
 return wings[wingAt(n)].toUpperCase()+'   /   REC 0'+(n+1)+'\n\n'+transmit(n,true)+(award?'\n\nRecovered one blank tape.':'')
 }})
 const savePanel=station(l.root,3,-35.58,'CHECKPOINT')
 l.root.children.at(-1).rotation.y=0;savePanel.p.z=-35.34;panels.push(savePanel)
 l.items.push({p:savePanel.p,get label(){return 'Save  ·  '+run.tokens+' tapes'},action:()=>{
 savePanel.activate()
 return save({n,items:inventory,clock,battery,alert,flags:[...progress],supplies:[...supplies],drops})
 }})
 const panel=(x,z,t,fn)=>{
 const panel=station(level.root,x,z,t);panels.push(panel)
 l.items.push({p:panel.p,label:t,action:()=>{panel.activate();return fn()}})}
 panel(0,11.73,tasks[n],()=>{
 if(n===0)return progress.has('grid')&&clearance()>=5?finish('GATE A  /  Surface extraction'):tell('Requires breaker E and badge 5 from F')
 if(n===1){mark('log');return '02:14   /   RESEARCH\n\nThe voices started before the breach. Command has the original recording.'}
 if(n===2||n===3){mark('relay'+n);if(progress.has('relay2')&&progress.has('relay3')&&progress.has('grid'))finish('CONTAINMENT  /  Both seals restored');else tell('Reset E, then engage both C and D relays');return}
 if(n===4){mark('grid');alert=0;sound(67,1.1);return}
 if(n===5)return progress.has('grid')?finish('EVACUATION  /  Rescue signal received'):tell('Restore grid in E')
 if(progress.has('drain'))finish('GATE B  /  Service exit');else tell('Cross the flooded service duct in E first')
 })
 panel(-1.15,11.72,'CCTV',()=>{archive=false;watch=clock;screen.visible=true})
 if(clip.length){const deck=station(l.root,5,-35.58,'LAST SHIFT')
 l.root.children.at(-1).rotation.y=0;deck.p.z=-35.34;panels.push(deck)
 l.items.push({p:deck.p,label:'Previous shift',action:()=>{archive=true;watch=clock;screen.visible=true;deck.activate()}})}
 if(n===5)panel(1.15,11.72,'Archive',()=>progress.has('log')?finish('ARCHIVE  /  The alarm was a recording of your own escape.'):tell('Missing B incident log'))
 const rank=[2,1,3,4,2,5,4][n]
 if(!supplies.has(n))supplies.set(n,[{item:'Badge '+rank,x:.85,z:8,y:1.05},{item:'Battery',x:-.95,z:variant(n)%2?-2:2,y:.97}])
 for(const o of [...supplies.get(n),...drops.filter(o=>o.floor===n)]){
 if(o.item.startsWith('Badge')&&clearance()>=rank)continue
 pickup(o.item,o.x,o.z,o.y,o)
 }
 for(const [x,z,h] of [[.85,8,.98],[-.95,supplies.get(n)[1].z,.86]]){
 prop(x,h/2,z,.32,h,.29,dark);prop(x,h-.023,z,.43,.046,.36,steel)
 prop(x,h-.09,z,.334,.021,.301,amber)
 l.world.createCollider(R.ColliderDesc.cuboid(.214,h/2,.18).setTranslation(x,h/2,z))
 }
 for(const d of l.doors){
 const it=l.items.find(o=>o.door===d)
 if(it?.label.includes('badge')){
 it.label='Swipe • L'+rank
 d.refuse=()=>{d.denied=performance.now()+1100;sound(103,.42)}
 d.needs=()=>clearance()<rank
 it.disabled=()=>!d.needs()
 it.action=()=>{arms.reach();d.refuse()}
 }
 const override=()=>{d.override=!d.override;d.open=d.override}
 for(const wheel of d.wheels){
 if(it)level.items.push({p:wheel.userData.reader,radius:.31,label:it.label,action:it.action,disabled:it.disabled})
 level.items.push({p:wheel.position,radius:.22,label:'Manual override',action:override,disabled:()=>!!d.needs?.()})
 }
 level.items.push({p:d.p,door:d,label:'Manual override',action:override,disabled:()=>d.v>.1||!!d.needs?.()})
 }
 l.lockers.forEach(({p,turn,front},i)=>{
 const id='locker'+i,{group,hinge,look}=openingLocker()
 group.position.copy(p);group.rotation.y=turn;l.root.add(group)
 // A door left ajar is how you tell these from the locked ones.
 hinge.rotation.y=AJAR
 const spot={p:new T.Vector3(p.x,1.61,p.z),yaw:turn+Math.PI,look:.5}
 const item={p:front,radius:.4,label:'Open locker',action(){
 if(item.open)hide(id,spot)
 else{item.open=true;item.label='Hide';sound(103,.46)}
 }}
 item.hinge=hinge;item.look=look;item.id=id;lockers.push(item);l.items.push(item)
 })
 for(const s of [-1,1])for(const z of [-6,6]){
 if(![2,3,4,6].includes(n))use(s*5.9,.55,z+3,'Hide under desk',()=>hide('desk'+s+z,{p:new T.Vector3(s*6.55,.56,z+3.12),yaw:s*Math.PI/2,look:.9}))
 }
 const crate=cabinet(l.root,1.02,-4.32)
 const collider=l.world.createCollider(R.ColliderDesc.cuboid(.38,.47,.36).setTranslation(1.02,.47,-4.32))
 barricade=false
 l.items.push({p:crate.position,label:'Move cabinet',radius:.59,tolerance:.58,action:()=>{
 if(!barricade&&Math.hypot(cam.position.x-1.5,cam.position.z+6)<.9)return tell('Step clear of doorway')
 barricade=!barricade;crate.position.set(barricade?1.51:1.02,.47,barricade?-6:-4.32);collider.setTranslation(crate.position);l.doors[3].blocked=barricade
 }})
 if(n===4){
 prop(0,.034,0,3.45,.04,20,new T.MeshStandardMaterial({color:0x254e59,roughness:.17,transparent:true,opacity:.65}))
 for(let z=-3;z<=3;z+=1.5){prop(0,1.17,z,1.64,.1,1.5,steel);for(let s of [-1,1])prop(s*.8,.56,z,.08,1.12,1.5,dark)}
 }
}
function hide(id,spot){
 if(nook)return
 nook=spot;stand.copy(cam.position);tuck={t:0,p:cam.position.clone(),yaw:cam.rotation.y,pitch:cam.rotation.x}
 hidden=id;memory[id]=(memory[id]||0)+1;sound(83,.37)
}
export function noiseAt(amount){noise=Math.min(1,noise+amount)}
export function reach(){arms.reach(false)}
export function intercept(){
 if(ended)return true
 if(watch){if(run.missing&&!archive&&!driving)replayed=true;watch=0;archive=driving=false;screen.visible=false;looked=true;return true}
 if(hidden){for(const item of lockers)if(item.id===hidden){item.open=false;item.label='Open locker';item.until=clock+1.1}
 tuck={t:0,p:cam.position.clone()}
 hidden='';sound(121,.28);return true}
 return pack||!!nook
}
export function hot(k){
 if(run.black>0)return true
 if(ended){if(k==='Enter')location.reload();return}
 if(!watch&&!hidden&&!pack&&mapKey(k,n))return true
 if(k==='KeyI')pack=!pack
 if(k==='KeyV')tell(transmit(n))
 if(k==='Space'&&eye<10)eye=10.01
 if(k==='KeyF'){night=false;flash=!flash;sound(340,.08)}
 if(k==='KeyN'){night=!night;flash=false;sound(740,.09)}
 if(k==='KeyJ'&&!pack&&!hidden&&!watch&&inventory.includes('Battery')){
 const p=cam.position.clone(),v=cam.getWorldDirection(new T.Vector3()).multiplyScalar(6)
 v.y+=1.2
 const cell=physics.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setLinvel(v.x,v.y,v.z)
 const body=level.world.createRigidBody(cell)
 level.world.createCollider(physics.ColliderDesc.cuboid(.05,.04,.076).setRestitution(.38),body)
 body.addForce({x:0,y:-9.81*body.mass(),z:0},true)
 body.setAngvel({x:6,y:1,z:2},true)
 const mesh=prop(p.x,p.y,p.z,.1,.08,.152,steel)
 inventory.splice(inventory.indexOf('Battery'),1)
 panels.push({update(){if(!body.isValid())return
 mesh.position.copy(body.translation());mesh.quaternion.copy(body.rotation())
 if(mesh.position.y<.16&&body.linvel().y>-.6){
 const {x,z}=mesh.position
 decoy={x,z,end:clock+5};noiseAt(1);rustle(2300,.29,Math.sign(x-p.x)*.6)
 level.world.removeRigidBody(body);mesh.visible=false
 const drop={item:'Battery',x,z,y:.084,floor:n};drops.push(drop);pickup(drop.item,x,z,.084,drop)
 }}})
 }
 if(k==='KeyB')power=power===1?.42:1
 if(k.startsWith('Digit'))selected=Math.min(5,Math.max(0,+k.slice(-1)-1))
 if(k==='KeyG'&&(inventory[selected]?.startsWith('Badge')||inventory[selected]==='Tape')){sound(104,.16);return}
 if(k==='KeyG'&&inventory[selected]){
 const p=cam.getWorldDirection(new T.Vector3()).multiplyScalar(.58).add(cam.position)
 const drop={item:inventory.splice(selected,1)[0],x:p.x,z:p.z,y:.084,floor:n}
 drops.push(drop);pickup(drop.item,p.x,p.z,.084,drop);noiseAt(.8);sound(180,.32)}
 if(k==='KeyX'&&inventory.includes('Battery')){inventory.splice(inventory.indexOf('Battery'),1);battery=100;sound(560,.2)}
 if(k==='KeyT'&&game.stage>=3){alert=0;sound(270,.45)}
}
let facing=0
export function update(dt,keys,travel,low,gait){
 const speed=Math.min(1,travel.length()/5)
 ui.hidden=false;comms.hidden=false
 if(run.black>0){
 run.black=Math.max(0,3-(performance.now()-blackStart)/1000);ui.style.background='#000';msg.textContent=status.textContent=comms.textContent='';game.locked=true
 if(!run.black){transmit(n);game.locked=false;wake=3.4;rustle(870,1.8,-.45,.12);eye=0}
 return
 }
 clock+=dt
 wake=Math.max(0,wake-dt)
 if(!run.missing&&clock>=56&&clock-dt<56){sound(1010,.13,.03);rustle(1450,1.8,.76)}
 if(run.missing&&clock>=66&&clock-dt<66){noiseAt(.89);rustle(480,1.1,-.54)}
 if(n===4&&Math.abs(cam.position.x)<.76){
 if(Math.abs(cam.position.z)<3.7&&!vent)vent=Math.sign(cam.position.z)
 if(vent&&cam.position.z*vent< -3.72){mark('drain');vent=false;sound(240,.46)}
 }
 if(downId&&net.online&&clock%.1<dt)net.send({n,p:self.position.toArray(),y:facing,phase:0,speed:0,low:1,side:0,forward:0,flags:[],down:downId})
 const watched=downId&&[...peers.values()].find(q=>here(q)&&!q.down)
 if(watched){
 movePeers(dt)
 arms.visible(false);inspect(null,0)
 ui.style.background='transparent';bag.hidden=true;self.visible=false;screen.visible=false
 cam.position.copy(watched.body.position);cam.position.y=1.64;cam.rotation.set(0,watched.body.rotation.y,0)
 hearPeers()
 watched.body.visible=false;comms.textContent='';msg.textContent='Spectating P'+(watched.id+1)+'   /   Enter to restart';return
 }
 if(ended){
 for(const id of peers.keys())net.voice(id)
 comms.textContent=''
 ui.style.background='radial-gradient(ellipse at top,#192326,#030508 75%)';ui.style.zIndex='3'
 bag.hidden=true;status.textContent='SITE 08   /   INCIDENT REPORT'
 msg.style.cssText='position:absolute;top:37%;width:100%;text-align:center;font-size:clamp(14px,2vw,28px);line-height:2'
 msg.textContent=ended+'\n'+Math.floor(finishedAt/60)+'m '+finishedAt%60+'s   •   L'+clearance()+'   •   '+[...progress].filter(k=>k.startsWith('seal')).length+' / 7 isolated\n\n[ ENTER ]  New run';return}
 settle(dt)
 animateChamber(dt,clock)
 level.scan?.(dt,cam,low)
 for(const item of lockers){
 const mine=hidden===item.id,to=mine?(tuck.t>.6?0:1.6):item.open||clock<item.until?1.6:AJAR
 item.look(mine&&tuck.t>.8)
 if(Math.abs(item.hinge.rotation.y-to)>.01)stir()
 item.hinge.rotation.y=T.MathUtils.damp(item.hinge.rotation.y,to,8,dt)}
 for(const panel of panels)panel.update(dt)
 const before=game.stage
 alert+=dt*(1+noise*2)
 game.stage=Math.min(progress.has('grid')?3:4,Math.floor(alert/30))
 if(before!==game.stage)sound(425,.75)
 const stage=game.stage
 if(stage>=3&&clock%6<dt)sound(560,.7,.04)
 if(clock%21<dt){if(run.missing&&clock%42<dt)transmit(n)}
 noise=Math.max(0,noise-dt*.24)
 const route=n+'-'+Math.round(cam.position.x/4)+'-'+Math.round(cam.position.z/5)
 if(speed>.14)routes.set(route,(routes.get(route)||0)+dt)
 const familiarity=Math.min(1,(routes.get(route)||0)/9)
 if(stage&&cam.position.x<30&&noise>.27-.1*familiarity&&!danger){
 danger=1
 if(cam.position.z< -36)enemy.position.set(11.5,0,-37)
 else enemy.position.set(0,0,cam.position.z< -12?(cam.position.z< -24?-14:-34):cam.position.z>0?-8:8)
 owed=0;enemy.rise();sound(41,1.6,.09);rustle(420,1.7,0,.1)
 }
 if(danger){
 const goal=cam.position.clone(),pos=enemy.position
 if(decoy?.end>clock)goal.set(decoy.x,0,decoy.z)
 const room=p=>Math.abs(p.x)>1.7?Math.sign(p.x)*(p.z>0?1:2):0
 if(pos.z< -36||goal.z< -36){
 const gaps=[0,1,2].map(j=>({z:-40-j*5,x:(variant(n)+j)%2===0?11.5:4.5}))
 if(goal.z> -36)goal.set(11.5,0,-34)
 if(pos.z> -36)goal.set(11.5,0,-37)
 else{
 if(goal.z>pos.z)gaps.reverse()
 for(const gap of gaps)if((gap.z-pos.z)*(gap.z-goal.z)<0){
 goal.set(gap.x,0,Math.abs(pos.x-gap.x)>.5?pos.z:gap.z+Math.sign(goal.z-pos.z));break
 }
 }
 }else if(pos.z< -12||goal.z< -12){
 const lane=pos.x<0?-11:11
 if(goal.z>=-12)goal.set(0,0,Math.abs(pos.x)<.3?-10:-14)
 if(pos.z>=-12)goal.set(0,0,-14)
 else if(Math.abs(pos.x)<8.8&&[-29,-19].some(z=>Math.abs(pos.z-z)>3&&Math.abs(goal.z-z)<Math.abs(pos.z-z)&&Math.abs(goal.z-pos.z)>1.6)){
 goal.set(lane,0,pos.z)
 }else if(Math.abs(pos.x)>=8.8&&Math.abs(goal.z-pos.z)>1.1)goal.set(lane,0,goal.z)
 }else if(room(pos)!==room(goal)){
 const doorZ=(room(pos)?pos.z:goal.z)>0?6:-6
 if(room(pos))goal.set(Math.abs(pos.z-doorZ)>.32?pos.x:0,0,doorZ)
 else if(Math.abs(pos.z-doorZ)>.24)goal.set(0,0,doorZ)
 else goal.set(Math.sign(goal.x)*2.8,0,doorZ)
 }
 const diff=goal.sub(pos);diff.y=0
 const compromised=run.missing&&hidden&&Object.keys(memory).indexOf(hidden)===variant(n)%2
 const safe=hidden&&!compromised&&memory[hidden]<(run.missing?2:3)
 enemy.visible=!safe;stir()
 if(!safe){
 enemy.rotation.y=Math.atan2(-diff.x,-diff.z)
 const rayOrigin={x:pos.x,y:1.2,z:pos.z}
 const direction=diff.normalize()
 const barrier=level.world.castRay(new physics.Ray(rayOrigin,direction),.28,true,physics.QueryFilterFlags.ONLY_FIXED)
 const stride=dt*(.62+stage*.22+.31*familiarity)
 // Climbing out of the floor costs him ground, which he makes up with a surge.
 if(enemy.rising())owed+=stride
 else if(!barrier){const extra=Math.min(owed,stride*.6);owed-=extra;enemy.position.addScaledVector(direction,stride+extra)}
 else {
 for(const door of level.doors){
 if(!door.blocked&&door.leaves.some(l=>l.body.handle===barrier.collider.handle)){
 door.pressure=(door.pressure||0)+dt
 if(door.pressure>2.8){door.override=door.open=true;door.pressure=0;sound(81,.68)}
 }
 }
 }
 const sight=(hidden?stand:cam.position).clone().sub(pos);sight.y=0
 const distance=sight.length()
 if(distance<.93&&(distance<.01||!level.world.castRay(new physics.Ray(rayOrigin,sight.normalize()),distance,true,physics.QueryFilterFlags.ONLY_FIXED)))finish('SIGNAL LOST  /  You were found')
 }else if((danger+=dt)>5){danger=0;enemy.visible=false}
 }
 if(enemy.visible||watch)enemy.update(dt)
 const haunted=haunt(dt,speed,eye>=10,hidden,danger)
 stress=T.MathUtils.clamp(stress+dt*(danger?.19:haunted?.069:stage*.015-.043),0,1)
 if(clock%2<dt&&stress>.3){sound(87,.47,.04*stress);rustle(620,.55,Math.sin(clock)*.2,.022*stress);noiseAt(.1)}
 eye+=dt*(1+stress)
 if(eye>10.2)eye=0
 ui.style.background=eye>10?'black':hidden?'radial-gradient(transparent 42%,rgba(0,0,0,.6))':'radial-gradient(transparent 38%,rgba(65,0,0,'+stress*.65+'))'
 if(flash)battery=Math.max(0,battery-dt*power*.55)
 if(night)battery=Math.max(0,battery-dt*1.25)
 if(!battery)night=false
 r.domElement.style.filter=night?'grayscale(1) sepia(1) hue-rotate(67deg) brightness(2.8) contrast(1.3)':''
 torch.visible=flash&&battery>0;torch.intensity=26*power*(stage>1&&clock%7<.16?.09:1)*(1-.95*T.MathUtils.smoothstep(-cam.rotation.x,.5,1.4))
 torch.target.position.set(Math.sin(phase)*.014*speed+Math.sin(clock*13)*.008*stress,Math.cos(phase*2)*.012*speed-.025*low,-1)
 phase=gait
 const turn=cam.rotation.y-facing
 facing+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-12*dt))
 const magnitude=Math.max(.01,travel.length())
 const side=(travel.x*Math.cos(facing)-travel.z*Math.sin(facing))/magnitude
 const forward=-(travel.x*Math.sin(facing)+travel.z*Math.cos(facing))/magnitude
 const motion=bob.checked?Math.min(1,speed*1.8):0
 cam.position.y+=motion*(-.015*Math.cos(phase*2)+.003*Math.sin(phase))
 lean+=((Number(keys.has('KeyQ'))-Number(keys.has('KeyE')))*.15-lean)*Math.min(1,dt*10)
 cam.rotation.z=lean+.009*motion*Math.sin(phase);cam.translateX(-lean+.016*motion*Math.sin(phase))
 const down=T.MathUtils.smoothstep(-cam.rotation.x,.68,1.45)
 const offset=.16+down*.16
 self.position.set(cam.position.x+Math.sin(cam.rotation.y)*offset,0,cam.position.z+Math.cos(cam.rotation.y)*offset)
 self.rotation.y=facing;self.walk(phase,speed,low,side,forward,down)
 record(dt,n,self,phase,speed,low,level.doors)
 game.weight=inventory.reduce((a,t)=>a+(t==='Battery'?.74:.08),0)
 shadow.position.lerp(self.position,run.missing&&clock%27<2?1-Math.exp(-4*dt):1);shadow.position.y=n===4&&Math.abs(self.position.z)<10?.056:.016
 shadow.rotation.y=facing;self.visible=shadow.visible=!hidden
 mirror.visible=cam.position.distanceTo(mirror.position)<7&&!watch
 if(mirror.visible){
 reflection.position.copy(self.position)
 reflection.rotation.y=facing+(run.missing?.52*Math.sin(clock*1.4):0)
 reflection.walk(phase,run.missing?Math.max(speed,.34):speed,low,side,forward)
 }
 if(clock>nextGlance&&!hidden&&!watch&&!pack){
 nextGlance=clock+16+Math.random()*16;glance=.42;glanceYaw=cam.rotation.y
 const a=glanceYaw+(Math.random()<.5?1:-1)*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect*.83)
 fringe.position.set(cam.position.x-1.86*Math.sin(a),0,cam.position.z-1.86*Math.cos(a))
 fringe.rotation.y=a+Math.PI
 }
 if(glance>0)fringe.update(dt)
 glance-=dt;fringe.visible=glance>0&&Math.abs(glanceYaw-cam.rotation.y)<.13
 const checkTime=(!run.missing&&clock>56)||wake>0
 arms.visible(!watch&&!pack&&!hidden)
 if(wake>0){
 cam.rotation.z+=.12*(wake/3.4)**2
 ui.style.background='radial-gradient(transparent 18%,rgba(0,0,0,'+wake/3.4+'))'
 }
 arms.update(dt,phase,speed,stress,torch.visible,side,low,torch,clock,keys.has('KeyH')||checkTime)
 inspect(pack?inventory[selected]:null,dt)
 const talkLevel=net.micLevel()
 if(net.talking&&talkLevel>.14)noiseAt(dt*talkLevel*.45)
 if(clock%.1<dt)net.send({n,p:self.position.toArray(),y:facing,phase,speed,low,side,forward,talk:net.talking?Number(talkLevel.toFixed(2)):0,flags:[...progress],aid:rescued,missing:run.missing})
 movePeers(dt)
 mimic.visible=false
 const falseTime=(clock+shiftOffset)%47
 const copied=run.missing&&falseTime<3&&[...peers.values()].find(q=>q.body.visible&&!q.down&&q.body.position.distanceTo(self.position)>3)
 if(copied){
 copied.body.visible=false
 mimic.visible=true;mimic.position.copy(copied.body.position);mimic.rotation.y=copied.body.rotation.y+Math.PI
 mimic.walk(phase,.14,0,0,0)
 if(falseTime<dt)tell(transmit(n,false,'I am at the lift. Do not follow the other one.'))
 }
 const voiceLines=hearPeers()
 if(net.online){
  const micLine=net.hasMic?(net.talking?'MIC LIVE'+(talkLevel>.12?'  ●':''):(net.openMic?'MIC MUTED  [Y]':'PTT READY  [HOLD Y]')):'MIC OFF  [INVITE PLAYERS]'
  comms.textContent=[micLine,...voiceLines].join('\n')
 }else comms.textContent=''
 const map=drawMap(n,level,cam,progress,states[stage],clearance())
 game.locked=map||!!(nook||pack||watch)
 game.peeking=!!hidden&&tuck.t===1&&!(map||pack||watch)
 bag.hidden=!pack
 if(pack)Array.from(bag.children).forEach((slot,i)=>{
 const item=inventory[i]||''
 slot.className=(selected===i?'selected ':'')+(item==='Battery'?'cell':item?'badge':'')
 slot.lastChild.textContent=item
 })
 msg.textContent=game.peeking?'Click to step out':clock<until&&!game.locked?notice:''
 status.textContent=pack?'L'+clearance()+'    /    '+Math.ceil(battery)+'%\n'+(progress.has('tape'+mission())?'Recording recovered':'REC  /  '+'ABCDEFG'[mission()]+' · '+wings[wingAt(mission())]):''
 if(watch){
 security.position.set(1.3,3.01,7);security.lookAt(self.position.x,1.13,self.position.z)
 const saved=enemy.position.clone(),visible=enemy.visible
 if(!looked&&clock-watch>1.6){enemy.visible=true;enemy.position.copy(self.position);enemy.position.x-=.67}
 self.visible=!looked;screen.visible=false
 const replay=run.missing&&!replayed&&!archive&&!driving
 timecode(replay||archive?clock-watch:clock,replay)
 game.view=security
 const gate=level.doors[3],original=gate.leaves.map(l=>l.leaf.position.clone())
 if(replay){
 const t=(clock-watch)%8
 if(t<4.8){security.position.set(-1.15,2.82,-2.9);security.lookAt(2,1.24,-6)}
 else{security.position.set(6.8,2.68,-3.3);security.lookAt(3.6,1.33,-6)}
 if(t>=2.2&&t-dt<2.2)rustle(510,.76,.6)
 self.visible=enemy.visible=false;double.visible=true
 double.position.set(.08+T.MathUtils.smoothstep(t,1.7,3)*.92+T.MathUtils.smoothstep(t,3,7)*3.4,0,-6+Math.max(0,2-t))
 double.rotation.y=-Math.PI/2;double.walk(t*6,t<2||t>3&&t<7?.42:0,0)
 for(const l of gate.leaves)l.leaf.position.copy(l.p).addScaledVector(l.dir,T.MathUtils.smoothstep(t,2,3))
 }
 if(driving){level.drive(dt,keys,security);self.visible=true;enemy.visible=false}
 if(archive){
 self.visible=enemy.visible=false;for(const q of peers.values())q.body.visible=false
 double.visible=true
 playback(clip,clock-watch,double,security,level.doors)
 }
 // A dropped CCTV frame leaves movement and controls running.
 if(!run.missing||clock%19>.42){
 r.setRenderTarget(feed);r.render(scene,security);r.setRenderTarget(null)
 }
 if(archive){
 double.visible=false
 for(const d of level.doors)for(const m of d.leaves)m.leaf.position.copy(m.p).addScaledVector(m.dir,d.v*d.v*(3-2*d.v))
 }
 if(replay){double.visible=false;gate.leaves.forEach((l,i)=>l.leaf.position.copy(original[i]))}
 screen.visible=true;self.visible=true;enemy.position.copy(saved);enemy.visible=visible
 }else game.view=cam
}
export function pauseUI(){ui.hidden=true;comms.hidden=true;closeMap()}
export function lighting(){
 for(const l of level.lights){
 l.base??=l.power
 l.power=l.base*(l.p.x>30?.61:game.stage===4?0:game.stage>=2&&l.p.z>cam.position.z+1?.05:game.stage===3?.42:1)*(l.room===undefined?outage(l.p.z):1)
 if(l.room===undefined)level.strips.get(l.p.z)?.color.setHex(game.stage===3?0xff2020:0xdfffff).multiplyScalar(l.power/l.base)
 if(game.stage===3)l.color=0xff2820;else if(l.color===0xff2820)l.color=0xfff5f2
 }
 scene.environmentIntensity=night?.7:game.stage===4?.012:.2*Math.max(.24,outage(cam.position.z))
 if(scene.fog){
  scene.fog.color.setHex(night?0x111a14:game.stage===3?0x260909:n===6&&cam.position.z<-36?0x38424b:0x20262a)
  scene.fog.density=game.stage===4?.042:n===6&&cam.position.z<-36?.02:.014
 }
}
