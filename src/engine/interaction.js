import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {cam} from './render.js'

const hand=document.createElement('div')
hand.id='focus'
hand.innerHTML=`<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
<circle cx="22" cy="22" r="19" opacity=".27"/>
<circle class="charge" cx="22" cy="22" r="19" pathLength="1" stroke-dasharray="1" transform="rotate(-90 22 22)"/>
<path d="M17 23v-8a1.6 1.6 0 0 1 3.2 0v6-9a1.6 1.6 0 0 1 3.2 0v9-7a1.6 1.6 0 0 1 3.2 0v8-5a1.6 1.6 0 0 1 3.2 0v7q0 8-7 8h-1q-4 0-7-5l-3-5q-.5-3 2-2z"/></svg><span></span>`
hand.hidden=true
document.body.append(hand)
const ring=hand.querySelector('.charge'),caption=hand.querySelector('span')
const delta=new T.Vector3(),forward=new T.Vector3()
let focus=null,held=null,startedAt=0,run=null
// Everyday actions fire on the press. Only weighty ones ask for a short hold.
const holdFor=item=>/^(Revive|Isolate|Erase|Break|Gate|Rescue|Archive$)/.test(item.label)?700:0
export const grip={amount:0,card:false}
export function cancel(){held=null;grip.amount=0;ring.style.strokeDashoffset=1}
export function clearFocus(){cancel();focus=null;hand.hidden=true}
export function begin(){
 if(!focus||held)return
 if(!holdFor(focus)){const item=focus;clearFocus();run(item);return}
 startedAt=performance.now()
 held=focus
}
export function aim(level,activate){
 run=activate
 cam.getWorldDirection(forward)
 let best=Infinity,next=null
 for(const item of level.items){
 if(item.disabled?.())continue
 const door=item.door
 const radius=item.radius??(door?.56:item.action==='lift'?.8:/^(Hide|Read workstation)/.test(item.label)?.54:/^Take/.test(item.label)?.17:.32)
 delta.subVectors(item.p,cam.position)
 const distance=delta.length(),depth=delta.dot(forward)
 if(depth<=0||distance>(item.range??(door||item.action==='lift'?2.25:1.85)))continue
 const miss=Math.sqrt(Math.max(0,distance*distance-depth*depth))
 if(miss>radius+distance*.045)continue
 const score=miss/radius+distance*.09
 if(score>=best)continue
 const hit=level.world.castRay(new R.Ray(cam.position,delta.normalize()),distance,true,R.QueryFilterFlags.ONLY_FIXED)
 if(hit&&hit.timeOfImpact<distance-(item.tolerance??.21)&&!door?.leaves.some(l=>l.body.handle===hit.collider.handle))continue
 next=item;best=score
 }
 if(next!==focus){cancel();focus=next}
 hand.hidden=!focus
 if(!focus)return
 hand.classList.toggle('hold',holdFor(focus)>0)
 const label=focus.verb??focus.label.replace('Take Badge ','Badge · L').replace('Swipe • ','Swipe · ').replace('Move cabinet • barricade east door','Move cabinet').replace('Hide by lockers','Hide').replace('Hide under desk','Hide').replace('Toggle room lights','Lights').replace('Cycle bulkhead','Door').replace('Read workstation','Read')
 caption.textContent=label
 if(held){
 const progress=(performance.now()-startedAt)/holdFor(held)
 grip.amount=T.MathUtils.smoothstep(progress,.1,.85)
 grip.card=held.label.startsWith('Swipe')
 ring.style.strokeDashoffset=1-Math.min(1,progress)
 if(progress>=1){const item=held;clearFocus();activate(item)}
 }
}
