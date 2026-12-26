import * as T from 'three'
import {steel,wall,stripe,dark,white,glass,floor,sign,lamp,amber,red} from '../engine/materials.js'
import {sound,rustle} from '../engine/audio.js'
import {run} from '../game/shift.js'

export function annex(l,R,state,add,tell,finish,noise,drive){
 const point=(x,y,z)=>new T.Vector3(50+x,y,z)
 function box(x,y,z,w,h,d,m,solid=false){
 const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m)
 obj.position.copy(point(x,y,z));l.root.add(obj)
 if(solid)l.world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x+50,y,z))
 return obj
 }
 function use(x,y,z,label,action,disabled){
 l.items.push({p:point(x,y,z),label,action,disabled,radius:.19})
 }
 box(0,-.1,-4,6,.2,32,floor,true)
 box(0,3.36,-4,6,.2,32,dark)
 for(const side of [-1,1]){
 box(0,1.65,-4+16*side,6,3.3,.2,wall,true)
 box(side*2.96,1.65,-4,.16,3.3,32,wall,true)
 for(const y of [.1,1.04])box(side*2.87,y,-4,.04,.14,32,stripe)
 box(side*.84,3.09,-4,.62,.3,32,steel)
 for(let z=11.8;z>-20;z-=2)box(side*.84,3.08,z,.65,.33,.038,dark)
 }
 for(let z=9;z>-20;z-=4){
 box(0,3.16,z,.53,.16,1.8,dark)
 const tube=box(0,3.06,z,.38,.05,1.62,lamp)
 const light={p:point(0,2.88,z),power:15,color:0xfff4e3,room:8}
 l.lights.push(light)
 use(0,3,z,'Break tube',()=>{tube.material=dark;light.base=.001;noise(1);rustle(3600,.56)},()=>tube.material===dark)
 for(const s of [-1,1]){
 box(s*2.78,1.62,z,.24,3.24,.21,dark,true)
 box(s*2.64,1.62,z,.05,3.24,.18,steel)
 }
 }
 box(0,1.45,11.76,2.4,2.9,.22,steel)
 box(0,1.45,11.64,.04,2.9,.03,dark)
 box(0,1.5,11.59,.22,.22,.05,amber)
 box(0,2.62,11.6,1.45,.28,.04,sign('RETURN   /   B'))
 use(0,1.5,11.58,'Return','lift')
 box(.49,3.04,-4,.08,.12,31,dark)
 const carriage=box(.49,2.83,8,.31,.32,.43,steel)
 const lens=box(.49,2.8,7.77,.19,.17,.055,dark)
 box(-1.99,.68,7,.85,1.36,.6,dark,true)
 box(-1.99,1.44,7.32,.83,.33,.1,steel)
 box(-1.99,1.44,7.38,.78,.15,.03,sign('RAIL   /   W S'))
 use(-1.99,1.44,7.42,'Inspection camera',drive)
 // The sentry trips the bus if it tracks an upright target through the arch.
 box(0,2.99,-11,.41,.55,.41,dark)
 const head=box(0,2.61,-11,.57,.28,.34,steel)
 const sensor=box(0,2.61,-10.81,.13,.12,.08,red)
 const marker=box(0,2.27,-11,1.74,.31,.04,sign('LOW CLEARANCE'))
 let lock=0
 l.scan=(dt,cam,low)=>{
 const {x,z}=cam.position
 const active=x>47&&z< -6&&z> -11&&low<.6&&!state.has('survey')
 const target=active?Math.atan2(x-50,z+11):.65*Math.sin(performance.now()*.001)
 head.rotation.y=T.MathUtils.damp(head.rotation.y,target,5,dt)
 sensor.position.set(50+.2*Math.sin(head.rotation.y),2.61,-11+.2*Math.cos(head.rotation.y))
 sensor.material=active?red:amber
 if(!active){lock=0;return}
 if(!lock)sound(919,.18)
 lock+=dt
 if(lock>1.35){
 state.delete('bus24');total=0;for(const reset of resets)reset()
 sound(104,.75);lock=-3;marker.material=sign('BUS DISCONNECTED')
 }
 }
 let velocity=0
 l.drive=(dt,keys,camera)=>{
 velocity=T.MathUtils.damp(velocity,3.7*(+keys.has('KeyS')-keys.has('KeyW')),6,dt)
 carriage.position.z=T.MathUtils.clamp(carriage.position.z+velocity*dt,-17.6,9)
 lens.position.z=carriage.position.z-.23
 camera.position.copy(lens.position);camera.position.z-=.09
 camera.lookAt(50,1.14,camera.position.z-3.5)
 if(carriage.position.z< -15)state.add('survey')
 }
 const tasks=['order','survey','bus24']
 box(-1.99,1.07,7.32,.6,.17,.015,sign('SEALED ORDERS'))
 use(-1.99,1.07,7.38,'Private orders',()=>{
 if(state.has(tasks[run.role])&&!state.has('award'+run.role)){
 state.add('award'+run.role);run.tokens++;return 'Duty discharged. One blank tape issued.'
 }
 return ['Read the discharge order','Survey the far end by rail','Restore the 24 A bus'][run.role]+' and report back here.'
 })
 // Service cabinet and metered emergency bus
 box(1.97,1.04,5,.98,2.08,.6,dark,true)
 box(1.97,1.29,4.68,.84,1.38,.05,steel)
 box(1.97,1.78,4.64,.79,.15,.03,sign('CELL   /   01'))
 box(1.97,.83,4.62,.58,.28,.08,dark)
 box(2.2,1.36,4.61,.11,.07,.08,amber)
 const pins=[]
 let pin=0
 for(let i=0;i<3;i++){
 const tumbler=box(1.71+i*.14,1.35,4.59,.09,.17,.09,dark)
 pins.push(tumbler)
 l.items.push({p:tumbler.position,label:'Set pin '+(i+1),radius:.064,disabled:()=>state.has('picked'),action:()=>{
 if(i===[1,0,2][pin]){pin++;sound(590,.095);tumbler.material=amber}
 else{pin=0;sound(93,.24);for(const o of pins)o.material=dark}
 if(pin===3){state.add('picked');sound(840,.18)}
 }})
 }
 use(2.2,1.36,4.55,'Dispense cell',()=>{if(!state.has('picked'))return tell('Service lock engaged')
 if(add('Battery')){state.add('dispensed');sound(83,.54)}},()=>state.has('dispensed'))
 box(-2,1.25,1,1.54,2.5,.53,steel,true)
 box(-2,1.44,1.29,1.4,1.3,.08,dark)
 box(-2,1.93,1.35,1.31,.24,.04,sign('BUS   /   24 A'))
 let total=0
 const resets=[]
 l.unsealed=()=>state.has('bus24')
 for(const [j,amps] of [6,10,18].entries()){
 const x=-2.46+.46*j
 box(x,1.24,1.36,.37,.49,.12,white)
 box(x,1.63,1.37,.38,.1,.03,sign(amps+' A'))
 const lever=box(x,1.17,1.48,.24,.09,.2,dark)
 let up=false
 resets.push(()=>{up=false;lever.position.y=1.17})
 use(x,1.24,1.53,amps+' A',()=>{
 up=!up;lever.position.y=up?1.36:1.17;total+=up?amps:-amps
 sound(120,.14)
 if(total===24){state.add('bus24');marker.material=sign('LOW CLEARANCE');sound(610,.38)}
 else tell(total+' A')
 },l.unsealed)
 }
 // Observation bays
 for(const [i,name] of ['WARD 04','NURSERY','HYDROPONICS','TRANSIT','IMMERSION'].entries()){
 const z=-2-i*4,s=i%2?1:-1,x=s*2.11
 box(x,2.43,z+1.31,1.42,.27,.04,sign(name))
 const pane=box(x,1.24,z+1.28,1.42,2.28,.04,glass)
 const collider=l.world.createCollider(R.ColliderDesc.cuboid(.71,1.14,.02).setTranslation(50+x,1.24,z+1.28))
 use(x,1.4,z+1.37,'Break glass',()=>{pane.visible=false;l.world.removeCollider(collider,true);rustle(4400,.8);noise(1)},()=>!pane.visible)
 for(const a of [-1,1])box(x+.71*a,1.25,z+1.28,.05,2.5,.08,steel)
 box(x,.39,z,1.18,.68,2.1,dark,true)
 box(x,.77,z,1.24,.12,2.2,steel)
 if(i<2){
 box(x,.91,z,1.1,.18,2,white)
 box(x,1.05,z-.69,.74,.13,.42,wall)
 for(const a of [-1,1]){
 box(x+.56*a,1.35,z,.04,.04,2,steel)
 for(let k=-.9;k<1;k+=.2)box(x+.56*a,1.09,z+k,.024,.53,.024,steel)
 }
 }else if(i===2){
 for(let j=0;j<26;j++){
 const leaf=box(x+.33*Math.sin(j*6.7),1.15,z+.83*Math.cos(j),.13,.72,.02,dark)
 leaf.rotation.set(Math.sin(j),j,Math.cos(j))
 }
 }else if(i===3){
 for(const a of [-1,1])box(x+.4*a,.91,z,.06,.14,2,steel)
 for(let k=-1;k<=1;k+=.25)box(x,.86,z+k,1.14,.04,.09,wall)
 }else box(x,1.43,z,1.12,1.2,2,glass)
 }
 box(0,1.5,-19.74,2,2.9,.23,dark)
 box(0,2.42,-19.58,1.74,.33,.04,sign('H   /   03:59'))
 box(0,1.42,-19.54,.68,.46,.19,steel)
 box(0,1.42,-19.42,.47,.12,.06,red)
 use(0,1.42,-19.35,'Erase master',()=>finish('EXPUNGED  /  No record of your admission exists.'))
 use(0,2.42,-19.42,'Read transfer',()=>{state.add('order');return '04:17   /   DISCHARGE\n\nThe subject left through Gate A tomorrow. Their replacement has already arrived.'})
}
