import * as T from 'three'
import {hands,suit} from './avatar.js'
import {mapKey,drawMap,closeMap} from './map.js'
import {haunt,leaveFloor,outage} from './haunting.js'
import {chamber,station,supply,cabinet} from './equipment.js'
import {run,save,mission,variant,transmit,inspect,wings} from './shift.js'
import {net} from './link.js'
import {cam,scene,torch,r} from './render.js'
import {sound} from './audio.js'
import {sign,steel,amber,dark} from './materials.js'
const arms=hands(cam),self=suit(true),enemy=suit(),peer=suit(),security=new T.PerspectiveCamera(76,1.6,.1,32)
torch.position.set(.12,-.18,-.65)
torch.target.position.set(0,0,-6)
scene.add(self,enemy,peer);peer.visible=enemy.visible=false
security.layers.enable(2)
enemy.scale.set(.82,1.23,.8)
enemy.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0x080507})})
const feed=new T.WebGLRenderTarget(640,400)
const double=suit()
scene.add(double);double.visible=false
let replayed=false
const screen=new T.Mesh(new T.PlaneGeometry(1.2,.75),new T.MeshBasicMaterial({map:feed.texture,toneMapped:false}))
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
const progress=new Set(),memory={},inventory=['Badge 1','Battery','Battery'],states=['WHITE','YELLOW','ORANGE','RED','BLACK']
let level,n,clock=0,alert=0,stress=0,battery=100,power=1,eye=0,flash=false,notice='',until=0,phase=0,lean=0,lastPeer=-10,peerFloor,pack=false,selected=0,watch=0,looked=false,hidden='',danger=0,noise=0,ended='',barricade,vent=false
export const game={locked:false,stage:0}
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
 if(ended||run.missing||clock<60||game.locked)return false
 run.missing=true;run.black=3;alert=60;stress=.81;flash=false;noise=0
 sound(54,2);battery=Math.max(15,battery-22)
 if(inventory.includes('Battery'))inventory.splice(inventory.indexOf('Battery'),1)
 if(!inventory.includes('Tape'))inventory.push('Tape')
 return true
}
let physics
function tell(t){notice=t;until=clock+1.65}
function mark(k){progress.add(k)}
net.listen(d=>{
 lastPeer=performance.now();peerFloor=d.n;peer.position.fromArray(d.p);peer.rotation.y=d.y;peer.walk(d.phase,d.speed,d.low,d.side,d.forward)
 for(const k of d.flags)progress.add(k)
})
const supplies=new Map(),drops=[],panels=[]
let animateChamber,finishedAt=0
function finish(text){
 if(ended)return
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
 level=l;n=index;hidden='';watch=0;vent=false;screen.visible=false;danger=0;enemy.visible=false
 const use=(x,y,z,label,action)=>level.items.push({p:new T.Vector3(x,y,z),label,action})
 panels.length=0
 animateChamber=chamber(l,n,R,progress,mark,tell,finish)
 const recorder=station(l.root,8,-55.48,'FIELD REC')
 recorder.p.set(8,1.36,-55.14)
 const unit=l.root.children.at(-1);unit.rotation.y=0
 panels.push(recorder)
 l.items.push({p:recorder.p,label:'Play recording',action:()=>{
 recorder.activate();mark('tape'+n)
 return wings[n].toUpperCase()+'   /   REC 0'+(n+1)+'\n\n'+transmit(n,true)
 }})
 const savePanel=station(l.root,3,-35.58,'CHECKPOINT')
 l.root.children.at(-1).rotation.y=0;savePanel.p.z=-35.34;panels.push(savePanel)
 l.items.push({p:savePanel.p,label:'Save  ·  '+run.tokens+' tapes',action:()=>{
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
 panel(-1.15,11.72,'CCTV',()=>{watch=clock;screen.visible=true})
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
 it.action=()=>{arms.reach();if(clearance()<rank){d.denied=performance.now()+1100;sound(103,.42);return}sound(840,.16);d.open=!d.open}
 }
 const override=()=>{d.override=!d.override;d.open=d.override}
 for(const wheel of d.wheels){
 const reader=it?.label.startsWith('Swipe')
 level.items.push({p:reader?wheel.userData.reader:wheel.position,radius:reader?.31:.22,label:it?.label??'Manual override',action:it?.action??override})
 }
 if(d.auto)level.items.push({p:d.p,door:d,label:'Manual override',action:override,disabled:()=>d.v>.1})
 }
 for(const s of [-1,1])for(const z of [-6,6]){
 use(s*(n===1||n===2?7.7:8.8),1.3,z,'Hide by lockers',()=>hide('locker'+s+z))
 if(![2,3,4,6].includes(n))use(s*5.9,.55,z+3,'Hide under desk',()=>hide('desk'+s+z))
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
function hide(id){hidden=id;memory[id]=(memory[id]||0)+1;sound(83,.37)}
export function noiseAt(amount){noise=Math.min(1,noise+amount)}
export function reach(){arms.reach(false)}
export function intercept(){
 if(ended)return true
 if(watch){if(run.missing)replayed=true;watch=0;screen.visible=false;looked=true;return true}
 if(hidden){hidden='';return true}
 return pack
}
export function hot(k){
 if(run.black>0)return true
 if(ended){if(k==='Enter')location.reload();return}
 if(!watch&&!hidden&&!pack&&mapKey(k,n))return true
 if(k==='KeyI')pack=!pack
 if(k==='KeyV')tell(transmit(n))
 if(k==='Space'&&eye<10)eye=10.01
 if(k==='KeyF'){flash=!flash;sound(340,.08)}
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
 ui.hidden=false
 if(run.black>0){
 run.black=Math.max(0,run.black-dt);ui.style.background='#000';msg.textContent='';game.locked=true
 if(!run.black){transmit(n);game.locked=false}
 return
 }
 clock+=dt
 if(n===4&&Math.abs(cam.position.x)<.76){
 if(Math.abs(cam.position.z)<3.7&&!vent)vent=Math.sign(cam.position.z)
 if(vent&&cam.position.z*vent< -3.72){mark('drain');vent=false;sound(240,.46)}
 }
 if(ended&&ended.startsWith('SIGNAL')&&net.online&&peerFloor===n&&performance.now()-lastPeer<1200){
 ui.style.background='transparent';bag.hidden=true;self.visible=false;screen.visible=false
 cam.position.copy(peer.position);cam.position.y=1.64;cam.rotation.set(0,peer.rotation.y,0)
 peer.visible=false;msg.textContent='Spectating   /   Enter to restart';return
 }
 if(ended){
 ui.style.background='radial-gradient(ellipse at top,#192326,#030508 75%)';ui.style.zIndex='3'
 bag.hidden=true;status.textContent='SITE 08   /   INCIDENT REPORT'
 msg.style.cssText='position:absolute;top:37%;width:100%;text-align:center;font-size:clamp(14px,2vw,28px);line-height:2'
 msg.textContent=ended+'\n'+Math.floor(finishedAt/60)+'m '+finishedAt%60+'s   •   L'+clearance()+'   •   '+[...progress].filter(k=>k.startsWith('seal')).length+' / 7 isolated\n\n[ ENTER ]  New run';return}
 animateChamber(dt,clock)
 for(const panel of panels)panel.update(dt)
 const before=game.stage
 alert+=dt*(1+noise*2)
 game.stage=Math.min(progress.has('grid')?3:4,Math.floor(alert/30))
 if(before!==game.stage)sound(425,.75)
 const stage=game.stage
 if(stage>=3&&clock%6<dt)sound(560,.7,.04)
 if(clock%21<dt){for(const d of level.doors)if(!d.auto)d.open=false}
 noise=Math.max(0,noise-dt*.24)
 if(stage&&noise>.27&&!danger){danger=1;enemy.position.set(0,0,cam.position.z< -12?(cam.position.z< -24?-14:-34):cam.position.z>0?-8:8)}
 if(danger){
 const goal=cam.position.clone(),pos=enemy.position
 const room=p=>Math.abs(p.x)>1.7?Math.sign(p.x)*(p.z>0?1:2):0
 if(pos.z< -12||goal.z< -12){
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
 const safe=hidden&&memory[hidden]<2
 enemy.visible=!safe
 if(!safe){
 enemy.rotation.y=Math.atan2(-diff.x,-diff.z)
 const rayOrigin={x:pos.x,y:1.2,z:pos.z}
 const direction=diff.normalize()
 const barrier=level.world.castRay(new physics.Ray(rayOrigin,direction),.28,true,physics.QueryFilterFlags.ONLY_FIXED)
 if(!barrier)enemy.position.addScaledVector(direction,dt*(.62+stage*.22))
 else {
 for(const door of level.doors){
 if(!door.blocked&&door.leaves.some(l=>l.body.handle===barrier.collider.handle)){
 door.pressure=(door.pressure||0)+dt
 if(door.pressure>2.8){door.override=door.open=true;door.pressure=0;sound(81,.68)}
 }
 }
 }
 const sight=cam.position.clone().sub(pos);sight.y=0
 const distance=sight.length()
 if(distance<.93&&(distance<.01||!level.world.castRay(new physics.Ray(rayOrigin,sight.normalize()),distance,true,physics.QueryFilterFlags.ONLY_FIXED)))finish('SIGNAL LOST  /  You were found')
 }else if((danger+=dt)>5){danger=0;enemy.visible=false}
 }
 const haunted=haunt(dt,speed,eye>=10,hidden,danger)
 stress=T.MathUtils.clamp(stress+dt*(danger?.19:haunted?.069:stage*.015-.043),0,1)
 if(clock%2<dt&&stress>.3){sound(87,.47,.04*stress);noiseAt(.1)}
 eye+=dt*(1+stress)
 if(eye>10.2)eye=0
 ui.style.background=eye>10?'black':hidden?'linear-gradient(#000 39%,transparent 41% 58%,#000 60%)':'radial-gradient(transparent 38%,rgba(65,0,0,'+stress*.65+'))'
 if(flash)battery=Math.max(0,battery-dt*power*.55)
 torch.visible=flash&&battery>0;torch.intensity=42*power*(stage>1&&clock%7<.16?.09:1)*(1-.95*T.MathUtils.smoothstep(-cam.rotation.x,.5,1.4))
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
 arms.update(dt,phase,speed,stress,torch.visible,side,low,torch,clock,keys.has('KeyH'))
 inspect(pack?inventory[selected]:null,dt)
 if(clock%.1<dt)net.send({n,p:self.position.toArray(),y:facing,phase,speed,low,side,forward,flags:[...progress]})
 peer.visible=net.online&&peerFloor===n&&performance.now()-lastPeer<1200
 net.distance(peer.visible?peer.position.distanceTo(self.position):100)
 game.locked=drawMap(n,level,cam,progress,states[stage],clearance())||!!(hidden||pack||watch)
 bag.hidden=!pack
 if(pack)Array.from(bag.children).forEach((slot,i)=>{
 const item=inventory[i]||''
 slot.className=(selected===i?'selected ':'')+(item==='Battery'?'cell':item?'badge':'')
 slot.lastChild.textContent=item
 })
 msg.textContent=clock<until&&!game.locked?notice:''
 status.textContent=pack?'L'+clearance()+'    /    '+Math.ceil(battery)+'%\n'+(progress.has('tape'+mission())?'Recording recovered':'REC  /  '+wings[mission()]):''
 if(watch){
 security.position.set(1.3,3.01,7);security.lookAt(self.position.x,1.13,self.position.z)
 const saved=enemy.position.clone(),visible=enemy.visible
 if(!looked&&clock-watch>1.6){enemy.visible=true;enemy.position.copy(self.position);enemy.position.x-=.67}
 self.visible=!looked;screen.visible=false
 const replay=run.missing&&!replayed
 const gate=level.doors[3],original=gate.leaves.map(l=>l.leaf.position.clone())
 if(replay){
 const t=(clock-watch)%8
 security.position.set(-1.15,2.82,-2.9);security.lookAt(2,1.24,-6)
 self.visible=enemy.visible=false;double.visible=true
 double.position.set(.8+T.MathUtils.smoothstep(t,3,7)*3.6,0,-6+Math.max(0,2-t))
 double.rotation.y=-Math.PI/2;double.walk(t*6,t<2||t>3&&t<7?.42:0,0)
 for(const l of gate.leaves)l.leaf.position.copy(l.p).addScaledVector(l.dir,T.MathUtils.smoothstep(t,2,3))
 }
 r.setRenderTarget(feed);r.render(scene,security);r.setRenderTarget(null)
 if(replay){double.visible=false;gate.leaves.forEach((l,i)=>l.leaf.position.copy(original[i]))}
 screen.visible=true;self.visible=true;enemy.position.copy(saved);enemy.visible=visible
 }
}
export function pauseUI(){ui.hidden=true;closeMap()}
export function lighting(){
 for(const l of level.lights){
 l.base??=l.power
 l.power=l.base*(game.stage===4?0:game.stage>=2&&l.p.z>cam.position.z+1?.05:game.stage===3?.42:1)*(l.room===undefined?outage(l.p.z):1)
 if(l.room===undefined)level.strips.get(l.p.z)?.color.setHex(game.stage===3||n===3?0xff2020:0xdfffff).multiplyScalar(l.power/l.base)
 if(game.stage===3)l.color=0xff2820;else if(l.color===0xff2820)l.color=0xfff5f2
 }
 scene.environmentIntensity=game.stage===4?.012:.17*Math.max(.24,outage(cam.position.z))
}
