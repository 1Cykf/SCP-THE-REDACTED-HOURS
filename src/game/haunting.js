import * as T from 'three'
import {rustle,sound} from '../engine/audio.js'
import {scene,cam} from '../engine/render.js'
import {oldMan} from './oldman.js'

// The figure is visible to the player and security cameras, but casts no light.
const figure=oldMan()
scene.add(figure);figure.visible=false
let age=0,next=6,active=false,unseen=0,wasClosed=false,echo=0,walking=false,cut=0,retreat=0
const forward=new T.Vector3(),delta=new T.Vector3()
export function leaveFloor(first){
 figure.visible=active=false;age=cut=retreat=echo=unseen=0;walking=false;next=first?5:8+Math.random()*12
}
export function haunt(dt,speed,closed,hidden,chasing){
 age+=dt
 if(walking&&speed<.045)echo=1.5
 walking=speed>.045
 if(walking)echo=0
 for(const beat of [1.22,.78,.29]){
 if(echo>=beat&&echo-dt<beat){
 const pan=beat===.78?-.58:.54
 sound(104,.23,.043,pan);rustle(780,.34,pan,.085)
 }}
 echo-=dt
 if(age<next&&age+dt>=next-2.5&&age<next-2.5)rustle(2650,1.9,-.86,.084)
 if(!active&&age>=next&&!chasing&&!hidden&&cam.position.z> -11&&Math.abs(cam.position.x)<1.35){
 active=true;unseen=0;cut=0
 const direction=cam.getWorldDirection(forward).z>0?1:-1
 const z=cam.position.z+direction*8
 figure.position.set(.18,0,Math.abs(z)<10?z:cam.position.z-direction*8)
 sound(67,.95,.065);rustle(640,.45,.15,.11)
 }
 if(retreat>0){retreat-=dt;figure.visible=retreat>.42;return false}
 if(!active)return false
 if(hidden||chasing||cam.position.z< -12||Math.abs(cam.position.x)>2.45){
 active=figure.visible=false;next=age+20+Math.random()*25;cut=0;return false
 }
 const row=Math.floor(cut)
 cut=Math.min(5,cut+dt*1.24)
 if(row!==Math.floor(cut)){rustle(1620,.18,.3,.13);sound(88,.16,.038)}
 if(cut>.65&&!figure.visible)figure.rise()
 figure.visible=cut>.65
 if(figure.visible)figure.update(dt)
 delta.subVectors(figure.position,cam.position);delta.y=0
 const dist=delta.length()
 figure.rotation.y=Math.atan2(delta.x,delta.z)
 cam.getWorldDirection(forward)
 const seen=forward.dot(delta.normalize())>.7
 unseen=seen?0:unseen+dt
 if(figure.visible&&((closed&&!wasClosed)||unseen>1.55)){
 unseen=0
 figure.position.addScaledVector(delta,-Math.min(2.35,Math.max(0,dist-.84)))
 rustle(1530,.68,Math.sin(age),.103);sound(62,.4,.051)
 }
 wasClosed=closed
 if(dist<1.32){
 rustle(2320,1.68,.72,.13);sound(49,1.12,.085)
 active=false;retreat=.82;next=age+34+Math.random()*22
 }
 return true
}
export function outage(z){
 if(retreat>0)return .01
 if(!active)return 1
 const index=Math.round((z+11)/4)
 const order=cam.position.z>figure.position.z?index:5-index
 return order<Math.floor(cut)?.025:.68
}
