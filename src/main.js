import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {build,names,SPAN} from './world/world.js'
import {loadPlayer} from './game/player.js'
import {loadOldMan} from './game/oldman.js'
import {loadModels} from './world/models.js'
import {cam,scene,torch,r,draw,adapt,stir} from './engine/render.js'
import {audio,sound,footstep} from './engine/audio.js'
import {setup,update,hot,game,intercept,pauseUI,lighting,noiseAt,reach,advanceHour,startShift} from './game/survival.js'
import {aim,begin,cancel,clearFocus} from './engine/interaction.js'
import {lamp,red,amber} from './engine/materials.js'
import {run,checkpoint,roles,wingAt,wings} from './game/shift.js'
import {net} from './net/link.js'
import {createBackdrop} from './ui/backdrop.js'
const renderBackdrop=createBackdrop(menu)
let level,player,body,controller,n,playing=false,debug=false,modal=false,skipMove=false,started=false
const keys=new Set(),v=new T.Vector3(),prev=new T.Vector3(),dir=new T.Vector3()
const SETTINGS_KEY='site08.settings',BASE_TAN=Math.tan(T.MathUtils.degToRad(34))
function loadSettings(){
 try{
 const s=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}')
 if(Number.isInteger(s.quality)&&s.quality>=0&&s.quality<quality.options.length){quality.selectedIndex=s.quality;quality.onchange?.()}
 if(typeof s.bob==='boolean')bob.checked=s.bob
 if(Number.isFinite(s.fov))fov.value=T.MathUtils.clamp(s.fov,55,100)
 if(Number.isFinite(s.sens))sens.value=T.MathUtils.clamp(s.sens,1,100)
 }catch{}
 fovVal.value=fov.value+'°';sensVal.value=sens.value
}
function saveSettings(){
 fovVal.value=fov.value+'°';sensVal.value=sens.value
 try{localStorage.setItem(SETTINGS_KEY,JSON.stringify({quality:quality.selectedIndex,bob:bob.checked,fov:+fov.value,sens:+sens.value}))}catch{}
}
function lookScale(){
 return (Number(sens.value)/25)**1.5*.0016*(Math.tan(T.MathUtils.degToRad(Number(fov.value)/2))/BASE_TAN)
}
loadSettings()
;[quality,bob,fov,sens].forEach(el=>el.addEventListener(el.type==='range'?'input':'change',saveSettings))
function load(index,displaced=false){
 clearFocus()
 if(level){
 scene.remove(level.root);level.world.free();level.strips.forEach(m=>m.dispose())
 level.root.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()})}
 n=index;level=build(n,R);scene.add(level.root)
 const w=level.world
 level.seed=run.seed
 setup(level,index,R)
 body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(displaced?-1:0,.91,displaced?10:index===1&&!started?9:-34))
 player=w.createCollider(R.ColliderDesc.capsule(.57,.32),body)
 controller=w.createCharacterController(.015);controller.enableAutostep(.18,.2,false);controller.enableSnapToGround(.2)
 w.step();prev.copy(body.translation());cam.position.copy(prev);cam.position.y=1.63;cam.rotation.set(0,prev.z<0?Math.PI:0,0);v.setScalar(0)
 hud.textContent='ABCDEFG'[n]+'   /   '+names[n].toUpperCase()
 if(displaced)cam.rotation.y=Math.PI
 travel.setScalar(0)
}
function enter(){
 modal=false;audio(true)
 try{Promise.resolve(r.domElement.requestPointerLock({unadjustedMovement:true})).catch(()=>r.domElement.requestPointerLock())}
 catch{r.domElement.requestPointerLock()}
}
function pause(){
 menu.classList.remove('terminal')
 actions.replaceChildren();button(started?'Resume':'Start co-op',()=>{
 if(!started)startShift()
 // Accepting an invite adopts the host's seed, even partway through a shift.
 if(level.seed!==run.seed)load(started?n:1)
 enter()
 })
 if(!started){
 button(roles[run.role],e=>{run.role=(run.role+1)%3;e.currentTarget.textContent=roles[run.role]})
 const data=checkpoint()
 if(data)button('Continue',()=>{startShift(net.paired?{...data,seed:run.seed}:data);load(data.n);enter()})
 }
 try{records.textContent=JSON.parse(localStorage.getItem('site08.endings')||'[]').length+' / 7 ENDINGS RECOVERED'}catch{}
}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;actions.append(b)}
document.onpointerlockchange=()=>{
 clearFocus()
 playing=!!document.pointerLockElement;menu.hidden=playing;keys.clear();audio(playing)
 if(playing){started=true;skipMove=true}
 if(!playing&&!modal)pause()
}
function interact(){
 if(!playing||intercept()||game.locked)return
 begin()
}
function use(target){
 stir()
 if(target.action==='lift'&&game.stage>=3){hot('KeyT');return}
 sound(target.action==='lift'?680:target.label.startsWith('Take')?214:114,.115,.03)
 reach()
 const result=target.action==='lift'?'lift':target.action()
 if(typeof result!=='string')return
 modal=true;document.exitPointerLock();actions.replaceChildren();button('Return',enter)
 menu.classList.add('terminal')
 displayName.textContent=result==='lift'?'Transit control':'Case file'
 if(result==='lift'){
 const trip=(i,h=false)=>{
 enter();sound(81,1.3);game.transit=1.8
 game.arrive=()=>{load(i);if(h){body.setTranslation({x:50,y:.91,z:9},true);prev.copy(body.translation());cam.rotation.set(0,0,0);hud.textContent='H   /   Records'}sound(760,.34)}
 }
 names.forEach((name,i)=>button('ABCDEFG'[i]+' / '+name+' · '+wings[wingAt(i)],()=>trip(i)))
 if(run.missing)button('H / Records · sublevel',()=>trip(1,true))
 }
 else {const p=document.createElement('p');p.style.whiteSpace='pre-line';p.textContent=result;actions.append(p)}
}
window.onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='KeyP'){debug=!debug;stats.textContent=''}
 if(!playing)return
 if(game.transit){if(e.code==='KeyT'){game.transit=0;game.arrive=null;sound(97,.6)}return}
 keys.add(e.code)
 if(hot(e.code))return
 if(e.code==='KeyR')interact()
}
window.onkeyup=e=>{keys.delete(e.code);if(e.code==='KeyR')cancel()}
window.onmousedown=e=>{if(e.button===0)interact()}
window.onmouseup=e=>{if(e.button===0)cancel()}
window.onmousemove=e=>{
 if(!playing||game.locked&&!game.peeking)return
 const dx=e.movementX,dy=e.movementY
 if(skipMove){skipMove=false;if(Math.abs(dx)>80||Math.abs(dy)>80)return}
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>500||Math.abs(dy)>500)return
 const scale=lookScale()
 cam.rotation.y-=dx*scale
 cam.rotation.x=T.MathUtils.clamp(cam.rotation.x-dy*scale,-1.5,1.5)
}
let stride=0,height=.72,phase=0
const travel=new T.Vector3()
function step(){
 const w=level.world,p=body.translation();prev.copy(p)
 for(const d of level.doors){
 for(const wheel of d.wheels){
 wheel.rotation.order='YXZ';wheel.rotation.z=d.v*2.7
 wheel.userData.signal.material=d.denied>performance.now()?red:d.v>.1?lamp:amber
 }
 const distance=Math.hypot(p.x-d.p.x,p.z-d.p.z)
 // Sensors slide every door open. A door above your clearance refuses once per approach,
 // and once containment fails the sensors die and only the override wheels work.
 const near=distance<d.reach,barred=!!d.needs?.()
 if(near&&barred&&!d.refused)d.refuse()
 d.refused=near&&barred
 d.open=d.override||game.stage<3&&(near&&!barred||game.crewNear(d.p,d.reach))
 if(d.blocked)d.open=false
 const open=d.open||d.v>.8&&distance<1.3
 const brace=keys.has('KeyZ')&&distance<1.85
 const rate=keys.has('KeyC')?.009:open?.042:.028
 const peek=keys.has('KeyL')&&distance<2&&distance>1.04&&open
 const next=T.MathUtils.clamp(d.v+(brace&&distance>1.04?-.03:peek?T.MathUtils.clamp(.28-d.v,-.018,.018):open?rate:-rate),0,1)
 if(next===d.v)continue
 if(!d.v||d.v===1){sound(145,.65,.07,Math.sign(d.p.x)*.6);noiseAt(.34)}
 d.v=next;stir()
 for(const l of d.leaves){l.leaf.position.copy(l.p).addScaledVector(l.dir,next*next*(3-2*next));l.body.setTranslation(l.leaf.position)}
 }
 const key=k=>Number(keys.has(k)),low=key('KeyC')||n===4&&Math.abs(p.x)<.85&&Math.abs(p.z)<3.8
 height+=((low?.19:.72)-height)*.22
 dir.set(key('KeyD')-key('KeyA'),0,key('KeyS')-key('KeyW')).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP,cam.rotation.y)
 const sprint=key('ShiftLeft')||key('ShiftRight')
 // Stop faster than you start, so the player never slides past a doorway.
 v.lerp(dir.multiplyScalar((low?1.9:sprint?5.6:3.3)/(1+.02*game.weight)),dir.lengthSq()?.34:.45)
 if(game.locked)v.setScalar(0)
 controller.computeColliderMovement(player,{x:v.x/60,y:-.04,z:v.z/60})
 const m=controller.computedMovement()
 if(n===4){
 const inside=Math.abs(p.z)<3.8&&Math.abs(p.x)<.85
 if(Math.abs(p.z+m.z)<3.8&&Math.abs(p.x+m.x)<.85&&!inside&&!key('KeyC')){m.z=0;m.x=0}
 if(Math.abs(p.z)<3.75&&Math.abs(Math.abs(p.x)-.8)<.38&&p.x*m.x*(Math.abs(p.x)-.8)<0)m.x=0
 }
 if(p.x>30&&p.z+m.z< -12&&!level.unsealed?.()){
 m.z+=14;prev.z+=14;sound(67,.65)
 }
 body.setNextKinematicTranslation({x:p.x+m.x,y:p.y+m.y,z:p.z+m.z});w.step()
 const distance=Math.hypot(m.x,m.z)
 travel.x+=(m.x*60-travel.x)*.23;travel.z+=(m.z*60-travel.z)*.23
 const fraction=distance/(low?.4:.62+.21*T.MathUtils.smoothstep(distance*60,2.85,5))
 stride+=fraction;phase=(phase+fraction*Math.PI)%(Math.PI*2)
 if(stride>=1){stride-=1;footstep(Math.abs(p.x)>2.5,low,phase<Math.PI?.18:-.18,sprint);noiseAt(low?.015:sprint?.48:.045);if(game.stage&&Math.random()<.28)setTimeout(()=>sound(119,.21,.036,-.75),780)}
}
let last=performance.now(),start=last,count=0,acc=0,fovBoost=0,due=0
function frame(time){
 // Fast displays would otherwise double the work for no visible gain. The menu needs even less.
 if(time<due-2){requestAnimationFrame(frame);return}
 due=Math.max(due+1000/(playing?60:30),time)
 const dt=Math.min(.1,(time-last)/1000);last=time
 renderBackdrop(time)
 if(playing&&game.transit){
 clearFocus();game.transit=Math.max(0,game.transit-dt)
 r.domElement.style.opacity=Math.max(0,1-(1.8-game.transit)*3)
 if(!game.transit){game.arrive();game.arrive=null}
 requestAnimationFrame(frame);return
 }
 r.domElement.style.opacity=1
 if(playing){
 if(advanceHour())load(n===2?1:2,true)
 acc+=dt
 while(acc>=1/60){step();acc-=1/60}
 cam.position.copy(prev).lerp(body.translation(),acc*60);cam.position.y+=height
 update(dt,keys,travel,T.MathUtils.clamp((.72-height)/.53,0,1),phase)
 lighting()
 if(game.locked||keys.has('KeyH'))clearFocus();else aim(level,use)
 }else {clearFocus();pauseUI()}
 const sprinting=playing&&!game.locked&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&travel.length()>3.2
 fovBoost=T.MathUtils.damp(fovBoost,sprinting?3.6:0,7,dt)
 cam.fov=+fov.value+fovBoost;cam.updateProjectionMatrix()
 // From inside a room with its door shut, none of the corridor can be seen, so skip drawing it.
 if(level.corridor){
 const {x,z}=cam.position,room=Math.abs(x)>2.7&&Math.abs(x)<SPAN&&Math.abs(z)<12
 const sealed=room&&level.doors[(z>0?0:2)+(x>0?1:0)].v===0
 for(const o of level.corridor)o.visible=!sealed
 // The same goes for a room's walls, from anywhere outside it.
 level.rooms.forEach((walls,i)=>{
 const within=Math.abs(x)>2.2&&(i%2?x>0:x<0)&&Math.abs(z)<12.2&&(i<2?z>-.2:z<.2)
 for(const o of walls)o.visible=within||level.doors[i].v>0
 })
 }
 // The title artwork covers the facility, so only draw it when it can be seen.
 const lights=playing||menu.classList.contains('terminal')?draw(level.lights,time,game.view):0;count++
 if(time-start>1200){
 const fps=count*1000/(time-start),info=r.info
 if(debug)stats.textContent=Math.round(fps)+' FPS   '+(1000/fps).toFixed(1)+' ms\n'+info.render.calls+' calls   '+info.render.triangles+' triangles\n'+lights+' lights   1 sector / '+names[n]+'\n'+info.memory.textures+' textures   '+info.memory.geometries+' geometries'
 if(playing)adapt(fps);count=0;start=time}
 requestAnimationFrame(frame)
}
async function init(){
 // A missing model should cost the player some props, not the whole game.
 await Promise.all([R.init(),loadModels().catch(e=>console.error('Furniture models',e)),loadPlayer(),loadOldMan()])
 load(1);pause();requestAnimationFrame(frame)
}
init().catch(e=>{actions.textContent=e.message;console.error(e)})
