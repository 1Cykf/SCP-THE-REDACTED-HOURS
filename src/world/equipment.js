import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {steel,dark,amber,lamp,sign,red,glass,white,armor} from '../engine/materials.js'
import {fuse} from '../engine/fuse.js'
import {sound,rustle} from '../engine/audio.js'

function group(parent,x,y,z){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function mesh(parent,geo,m,x,y,z){
 const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);parent.add(obj);return obj
}
function box(g,x,y,z,w,h,d,m,r=0){
 return mesh(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
function drum(g,x,y,z,r,h,m){
 return mesh(g,new T.CylinderGeometry(r,r,h,32),m,x,y,z)
}
export function supply(parent,item,x,y,z){
 const g=group(parent,x,y,z)
 if(item==='Battery'){
 for(const s of [-1,1]){
 drum(g,s*.037,0,0,.034,.145,dark)
 drum(g,s*.037,.048,0,.035,.041,amber)
 drum(g,s*.037,.076,0,.015,.014,steel)
 }
 box(g,0,-.012,0,.15,.06,.078,steel,.007)
 box(g,0,-.01,.041,.124,.036,.005,sign('12 VOLT'))
 }else{
 box(g,0,0,0,.188,.115,.009,white,.004)
 for(const s of [-1,1]){
 box(g,0,.039,s*.006,.185,.023,.003,amber)
 box(g,0,-.026,s*.007,.175,.037,.005,sign('SITE 08 / L'+item.at(-1))).rotation.y=s<0?Math.PI:0
 box(g,-.058,.01,s*.008,.037,.022,.004,steel)
 }
 }
 return fuse(g)
}
export function station(parent,x,z,text){
 const g=group(parent,x,1.36,z-.055)
 g.rotation.y=Math.PI
 box(g,0,0,0,.81,.75,.17,steel,.045)
 box(g,0,0,.088,.744,.68,.058,dark,.024)
 box(g,0,.178,.125,.694,.146,.018,sign(text))
 box(g,-.177,-.089,.126,.27,.262,.034,armor)
 const lever=group(g,-.177,-.09,.15)
 lever.rotation.x=.58
 for(let s of [-1,1]){
 box(lever,s*.072,0,.057,.023,.03,.124,steel)
 for(let j=0;j<2;j++)drum(g,s*.337,j?.302:-.302,.121,.013,.018,steel).rotation.x=Math.PI/2
 }
 box(lever,0,0,.115,.209,.056,.047,amber,.012)
 const indicator=box(g,.171,.032,.136,.236,.029,.02,red);indicator.userData.keep=true
 for(let i=0;i<9;i++)box(g,.077+i%3*.092,-.049-Math.floor(i/3)*.073,.139,.071,.052,.035,steel,.008)
 fuse(g)
 return {p:new T.Vector3(x,1.36,z-.22),activate(){
 sound(95,.22);indicator.material=lamp;lever.rotation.x=-.63
 },update(dt){lever.rotation.x=T.MathUtils.damp(lever.rotation.x,.58,4,dt)}}
}
export function cabinet(parent,x,z){
 const g=group(parent,x,.47,z)
 box(g,0,0,0,.74,.88,.69,armor,.033)
 for(let s of [-1,1]){
 box(g,s*.35,0,0,.05,.91,.72,steel)
 for(let j=0;j<4;j++){
 box(g,0,.3-j*.204,s*.352,.63,.179,.019,dark)
 box(g,0,.34-j*.204,s*.372,.24,.024,.034,steel)
 }
 }
 return fuse(g)
}
const records=[
 ['PENDULUM','A clock from reception. It loses one minute every time the lift arrives.'],
 ['ECHO','A recorder with no microphone. Its last track contains your breathing.'],
 ['SPLINTER','The fragments keep the shape of the window that broke around them.'],
 ['ORBIT','Two rings around an empty centre. The centre weighs eleven tonnes.'],
 ['SILT','Water from the duct. The sample rises when the pumps stop.'],
 ['WITNESS','A camera removed from a room that has never existed on our plans.'],
 ['DAWN','A light recovered below Gate B. Sunrise has been delayed indefinitely.']
]
export function chamber(l,n,R,progress,mark,tell,finish){
 // East room beyond the clearance reader. Controls face the entrance.
 const g=group(l.root,6.12,0,-6)
 g.rotation.y=-Math.PI/2
 l.world.createCollider(R.ColliderDesc.cuboid(.69,1.5,.69).setTranslation(6.12,1.5,-6))
 for(const y of [.32,2.94]){
 drum(g,0,y,0,.67,.62,dark)
 for(let s of [-1,1])drum(g,0,y+s*.248,0,.69,.047,steel)
 }
 drum(g,0,1.63,0,.586,2.1,glass)
 const band=drum(g,0,.666,0,.581,.036,red)
 for(let i=0;i<6;i++){
 const a=(i+.5)*Math.PI/3
 drum(g,.61*Math.sin(a),1.67,.61*Math.cos(a),.033,2.11,steel)
 }
 box(g,0,1.05,.643,.69,.319,.126,dark,.024)
 box(g,0,1.11,.712,.622,.112,.023,sign('08-'+(n+1)+' / '+records[n][0]))
 const relay=box(g,0,.984,.716,.42,.043,.021,amber)
 const core=group(g,0,1.89,0)
 const ring=(radius,m)=>mesh(core,new T.TorusGeometry(radius,.017,12,48),m,0,0,0)
 if(n===0){ring(.31,steel);box(core,0,.05,0,.019,.44,.02,armor);drum(core,0,-.174,0,.079,.07,amber)}
 if(n===1){box(core,0,0,0,.43,.24,.13,dark,.027);for(let s of [-1,1])drum(core,s*.108,0,.073,.081,.033,steel).rotation.x=Math.PI/2}
 if(n===2)for(let i=0;i<12;i++)mesh(core,new T.OctahedronGeometry(.067),i%3?steel:lamp,.212*Math.sin(i*2),i*.046-.25,.215*Math.cos(i*2)).scale.y=2
 if(n===3)for(let i=0;i<3;i++)ring(.36-i*.073,i===1?amber:steel).rotation.y=i*1.04
 if(n===4)for(let i=0;i<7;i++)mesh(core,new T.SphereGeometry(.092,24,16),steel,.11*Math.sin(i),i*.064-.22,.12*Math.cos(i))
 if(n===5){box(core,0,0,0,.32,.24,.42,armor,.036);drum(core,0,0,.24,.092,.109,dark).rotation.x=Math.PI/2;drum(core,0,0,.298,.054,.01,red).rotation.x=Math.PI/2}
 if(n===6){mesh(core,new T.IcosahedronGeometry(.14,2),lamp,0,0,0);ring(.31,steel);ring(.25,amber).rotation.x=1.4}
 const key='seal'+n
 let pulse=0
 const origins=core.children.map(o=>o.position.clone())
 const it={p:new T.Vector3(5.36,1.1,-6),range:2.25,radius:.39,label:'Isolate '+records[n][0],action(){
 if(progress.has(key))return records[n].join('\n\n')
 mark(key);pulse=1;rustle(510,1.2);sound(173,.86)
 const total=records.filter((_,i)=>progress.has('seal'+i)).length
 if(total===7)finish('ZERO HOUR  /  Seven anomalies isolated')
 else sound(650,.2,.035)
 }}
 l.items.push(it)
 return (dt,time)=>{
 const done=progress.has(key)
 if(!done){
 core.position.y=1.89+.12*Math.sin(time*1.6)
 core.rotation.y=.48*Math.sin(time)
 switch(n){
 case 0: core.rotation.z=.87*Math.sin(time*2.9);break
 case 1: core.rotation.x=.33*Math.cos(time*1.3);break
 case 2: core.rotation.y=time*.6;core.children.forEach((o,i)=>o.rotation.z=time*(i%2?1:-1));break
 case 3: core.children.forEach((o,i)=>o.rotation.x=time*(.55+i*.25));break
 case 4: core.children.forEach((o,i)=>o.position.y=origins[i].y+.14*Math.sin(time*3+i));break
 case 5: core.rotation.y=1.12*Math.sin(time*.83);break
 case 6: core.children[0].scale.setScalar(1+.3*Math.sin(time*4));core.rotation.z=time*.61;break
 }
 }else {
 it.label='Read '+records[n][0]+' file'
 core.position.y=T.MathUtils.damp(core.position.y,1.43,3,dt)
 band.material=relay.material=lamp
 if(pulse>0){
 pulse=Math.max(0,pulse-dt*.68)
 switch(n){
 case 0: core.rotation.z*=Math.exp(-dt*6);break
 case 1: if(Math.floor(pulse*4)!==Math.floor((pulse+dt*.68)*4))rustle(1100,.19,pulse*2-1);break
 case 2: core.children.forEach(o=>o.position.multiplyScalar(Math.exp(-dt*1.9)));break
 case 3: core.children.forEach(o=>o.rotation.set(0,0,0));break
 case 4: core.children.forEach(o=>o.position.y*=Math.exp(-dt*3));break
 case 5: core.rotation.y=T.MathUtils.damp(core.rotation.y,Math.PI,5,dt);break
 case 6: core.children[0].scale.setScalar(pulse);break
 }
 }
 }
 }
}
