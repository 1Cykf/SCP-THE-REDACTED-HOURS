import * as T from 'three'
import {variant,wings,wingAt} from '../game/shift.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {steel,dark,wall,floor,rust,white,lamp,amber,red,glass,sign,stripe,armor,edgeShade} from '../engine/materials.js'
const warm=new T.MeshBasicMaterial({color:new T.Color(4,1.15,.58)})
const black=new T.MeshStandardMaterial({color:0x201e20,metalness:.48,roughness:.51})
export const names=['Administration','Research','Light containment','Heavy containment','Maintenance','Command','Surface access']
export const layouts=['Reception Offices Cafeteria Lockers','Biochemistry Observation Examination Decontamination','Cell-01 Monitoring Cell-02 Isolation','Compressors Extraction Turbines Ventilation','Pumps Generators Electrical Workshop','CCTV Dispatch Servers Security','Cargo Storage Loading Checkpoint']
export function build(n,R){
 const root=new T.Group(),world=new R.World({x:0,y:0,z:0}),doors=[],items=[],lights=[],batches=new Map()
 const code='ABCDEFG'[n],industrial=[3,4,6].includes(n)
 let origin=new T.Vector3(),angle=0
 function point(x,y,z){return new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),angle).add(origin)}
 function solid(p,w,h,d){
 return world.createCollider(R.ColliderDesc.cuboid((angle?d:w)/2,h/2,(angle?w:d)/2).setTranslation(p.x,p.y,p.z))}
 function box(x,y,z,w,h,d,m=dark,block=false,type=''){
 const key=[w,h,d,type,m.uuid].join('/')
 if(!batches.has(key)){
 let geo=type==='r'?new RoundedBoxGeometry(w,h,d,2,.05):type?new T.CylinderGeometry(w/2,w/2,h,24):new T.BoxGeometry(w,h,d)
 if(!type&&!m.isMeshBasicMaterial){const uv=geo.attributes.uv
 for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/2,uv.getY(i)*(i>=8&&i<16?d:h)/2)}
 batches.set(key,{geo,m,list:[]})}
 const p=point(x,y,z)
 if(block)solid(p,w,h,d)
 batches.get(key).list.push(new T.Matrix4().makeRotationFromEuler(new T.Euler(type==='h'?Math.PI/2:0,angle,0,'YXZ')).setPosition(p))
 }
 function plate(x,y,z,w,t){box(x,y,z,w,w*.1875,.025,sign(t))}
 function light(x,z,color,power,room){lights.push({p:point(x,2.93,z),color,power,room})}
 function use(x,z,label,action,extra={}){items.push({p:point(x,1.5,z),label,action,...extra})}
 box(0,-.09,0,20,.18,24,floor,true);box(0,3.65,0,20,.3,24,dark)
 const strips=new Map()
 for(let s of [-1,1]){
 box(9.9*s,1.75,0,.2,3.5,24,industrial?dark:wall,true)
 if(s===1)box(0,1.75,12,20,3.5,.2,dark,true)
 box(s*5.8,1.75,-12,8.4,3.5,.2,dark,true)
 box(6.2*s,1.75,0,7.5,3.5,.2,steel,true)
 box(s*.42,3.24,0,.048,24,.048,steel,false,'h')
 box(s*1.64,3.34,0,.29,.32,24,black)
 for(let z=-11;z<12;z+=2){
 box(s*.79,3.26,z,.56,.44,1.98,armor)
 box(s*.79,3.25,z-.98,.59,.47,.035,steel)
 box(s*.47,3.03,z,.035,.1,1.94,steel)
 if((z+11)%4===0){
 if(!strips.has(z))strips.set(z,(n===3?red:lamp).clone())
 box(s*.04,3.16,z,.08,.075,1.36,strips.get(z))
 box(s*1.42,3.22,z,.14,.08,1.85,strips.get(z))
 }
 }}
 for(let z=-11;z<12;z+=4)light(0,z,n===3?0xff2519:n===4?0xffb671:0xfff5f2,n===3?8:14)
 // North annex: a ring around the central plant with a cross passage.
 box(0,-.09,-24,32,.18,24,floor,true)
 box(0,3.65,-24,32,.3,24,dark)
 box(-3,1.75,-36,26,3.5,.2,wall,true)
 box(14.5,1.75,-36,3,3.5,.2,wall,true)
 buildWing(wingAt(n),variant(n))
 function buildWing(n,layout){
 plate(11.5,2.94,-35.83,2.9,wings[n].toUpperCase())
 box(11.5,3,-36,3,1,.24,steel)
 box(8,-.09,-46,16,.18,20,n===6?white:floor,true)
 if(n!==6)box(8,3.72,-46,16,.4,20,dark)
 for(let x of [.1,15.9])box(x,1.75,-46,.2,3.5,20,industrial?dark:wall,true)
 box(8,1.75,-55.9,16,3.5,.2,dark,true)
 for(let j=0;j<3;j++){
 const z=-40-j*5,west=(layout+j)%2===0
 const x=west?4:12
 box(x,1.35,z,7.5,2.7,.34,steel,true)
 box(x,1.4,z+.19,7.5,.16,.045,stripe)
 plate(x,2,z+.21,2.33,'0'+(j+1)+'   '+(west?'EXIT →':'← EXIT'))
 light(16-x,z,n===3?0xff472a:0xc7ebff,24,9)
 box(16-x,3.18,z,2.63,.08,.23,n===3?red:lamp)
 for(let k=0;k<2;k++){
 const u=x+(k?1.76:-1.76),v=z-1.32
 if(n===0){
 for(let q=-5;q<=5;q++)box(u+q*.26,1.65,v,.056,3.3,.056,steel,false,'v')
 box(u,1.5,v,2.7,.12,.08,dark,true)
 box(u,.5,v-.88,2.38,.16,1.11,armor,true)
 }else if(n===1){
 box(u,.69,v,2.35,.14,1.07,steel,true)
 box(u,.84,v,2.23,.19,1,white,false,'r')
 box(u-.79,1,v,.46,.12,.86,white,false,'r')
 for(let s of [-1,1])box(u+s, .35,v,.08,.7,.87,dark)
 box(u-1.24,1.1,v,.043,2.2,.043,steel,false,'v')
 box(u-1.14,1.91,v,.18,.32,.11,glass)
 }else if(n===2||n===3){
 box(u,1.55,v,1.72,3.1,1.72,n===2?rust:dark,true,'v')
 for(let y of [.2,.58,1.5,2.59,2.9])box(u,y,v,1.84,.088,1.84,n===3?red:steel,false,'v')
 }else if(n===4){
 for(let a of [-1,1])box(u+a*.57,1.65,v,.58,3.3,.58,rust,true,'v')
 }else if(n===5){
 box(u,1.34,v,3.46,2.66,1.9,armor,true,'r')
 box(u,1.79,v-.96,2.96,.88,.035,black)
 box(u,.75,v-.96,3.46,.22,.03,stripe)
 }else{
 box(u,.62,v,1.8,1.22,1.5,dark,true,'r')
 box(u,1.25,v,1.85,.17,1.55,white,false,'r')
 }
 }
 }
 if(n===4)box(8,.032,-46,15.7,.05,19.6,glass)
 if(n===5)for(let x of [7.2,8.8])box(x,.04,-46,.09,.08,19,steel)
 if(n===6){
 for(let j=0;j<16;j++){
 const peak=new T.Mesh(new T.ConeGeometry(9,11+Math.sin(j*7)*6,8),white)
 peak.position.set(-28+j*5,3,-65-j%3*6);root.add(peak)}
 const sky=new T.Mesh(new T.SphereGeometry(65,32,12),new T.MeshBasicMaterial({color:0x596875,side:T.BackSide}))
 sky.position.set(8,0,-46);root.add(sky)
 }
 light(8,-54,0xffd8aa,25,9)
 }
 box(0,3.1,-12,3.2,.8,.35,steel)
 plate(0,3.04,-11.79,2.8,'NORTH ANNEX / LIFT')
 for(const s of [-1,1]){
 box(s*12.9,1.75,-12,6.2,3.5,.2,dark,true)
 box(s*15.9,1.75,-24,.2,3.5,24,wall,true)
 box(s*15.76,1.27,-24,.09,.2,24,stripe)
 for(const z of [-29,-19]){
 box(0,1.75,z,16,3.5,6,steel,true)
 for(const side of [-1,1]){
 box(s*4,1.28,z+side*3.02,8,.24,.06,stripe)
 for(let j=1;j<=7;j+=2)box(s*j,1.75,z+side*3.09,.14,3.5,.18,dark)
 }
 box(s*8.06,1.75,z,.16,3.5,5.9,dark)
 for(let j=-2;j<=2;j++)box(s*8.26,1.75,z+j,.34,3.5,.34,j===0?rust:steel,true,'v')
 }
 for(let j=0;j<3;j++)box(s*(9+j*.42),3.19,-24,.29,24,.29,j===1?rust:steel,false,'h')
 for(let z=-34;z<=-14;z+=4){
 const x=s*11.55
 box(x,3.34,z,2.5,.23,.42,dark)
 box(x,3.21,z,2.34,.05,.22,s<0?lamp:amber)
 light(x,z,s<0?0xb6daff:0xff8650,19,8)
 box(x-1.38,.006,z,.06,.01,4,white)
 box(x+1.38,.006,z,.06,.01,4,white)
 if(s<0){
 box(-14.55,1.5,z,1.52,3,3,dark,true)
 for(let j=0;j<11;j++){
 box(-13.76,.3+j*.23,z,.09,.18,2.78,steel)
 box(-13.7,.3+j*.23,z+.92,.03,.04,.21,j%3?lamp:amber)
 }
 }else{
 box(14.44,1.75,z,1.84,3.5,1.84,steel,true,'v')
 for(let y of [.22,1.4,2.99])box(14.44,y,z,2,.17,2,dark,false,'v')
 }
 }
 for(const z of [-34,-24,-14]){
 for(const x of [2,6]){
 box(s*x,3.32,z,.44,.24,2.33,dark)
 box(s*x,3.18,z,.22,.04,2.13,z===-24?red:lamp)
 light(s*x,z,z===-24?0xff3222:0xffeacb,17,8)
 }
 }
 }
 plate(-4,2.1,-15.94,3.8,'←  SERVER AISLE')
 plate(4,2.1,-15.94,3.8,'PUMP HALL  →')
 plate(0,2.08,-25.94,3.4,'CROSS PASSAGE')
 box(0,1.35,-35.78,2.9,2.7,.19,steel,true)
 box(0,1.35,-35.66,.04,2.7,.06,dark)
 plate(0,2.95,-35.7,2.5,'↑   SITE TRANSIT   ↓')
 box(1.7,1.45,-35.69,.27,.55,.18,amber)
 use(0,-35.5,'Lift','lift')
 use(1.7,-35.55,'Lift','lift',{radius:.29})
 angle=Math.PI;plate(0,1.7,11.79,4,code+' / '+names[n].toUpperCase())
 for(let i=0;i<4;i++){
 const s=i%2?1:-1,z=i<2?6:-6,t=layouts[n].split(' ')[i]
 origin.set(s*2.5,0,z);angle=-s*Math.PI/2
 for(let a of [-1,1]){
 box(a*3.55,1.75,.28,4.9,3.5,.84,industrial?steel:wall,true)
 box(a*3.55,1.75,.702,4.9,3.5,.002,edgeShade)
 box(a*3.55,.132,.72,4.9,.024,.04,steel)
 box(a*3.55,3.13,.732,4.9,.06,.08,dark)
 box(a*3.55,1.3,.707,4.9,.18,.015,stripe)
 box(a*3.55,.06,.71,4.9,.12,.03,stripe)
 box(a*1.21,1.13,.41,.34,2.26,1.12,armor,true,'r')
 box(a*1.21,1.26,.966,.34,.94,.04,black)
 box(a*1.21,.14,.966,.34,.28,.04,black)
 for(let j=0;j<7;j++)box(a*1.21,.052+j*.029,.993,.254,.013,.024,steel)
 for(const side of [-1,1]){
 box(a*1.21+side*.148,1.12,.977,.012,2.19,.018,steel)
 for(const y of [.26,.84,1.67,2.18])box(a*1.21+side*.122,y,.995,.024,.022,.024,steel,false,'h')
 }
 plate(a*1.21,1.76,.995,.27,'OVERRIDE')
 box(a*1.21,1.43,1.007,.19,.055,.19,steel,false,'h')
 box(a*1.21,1.43,1.066,.095,.105,.095,black,false,'h')
 box(a*1.21,1.43,1.122,.051,.015,.051,steel,false,'h')
 const arch=new T.Mesh(new T.RingGeometry(.34,.69,48,1,a===1?0:Math.PI/2,Math.PI/2),black)
 arch.position.copy(point(a*.69,2.23,.969));arch.rotation.y=angle;root.add(arch)
 for(const radius of [.35,.45,.57,.68]){
 const trim=radius===.35||radius===.68
 const arc=new T.Mesh(new T.TorusGeometry(radius,trim?.012:.009,8,48,Math.PI/2),trim?steel:warm)
 arc.position.copy(point(a*.69,2.23,.989));arc.rotation.order='YXZ';arc.rotation.y=angle;arc.rotation.z=a===1?0:Math.PI/2;root.add(arc)}
 box(a*1.21,.93,1,.26,.14,.07,black)
 plate(a*1.21,.94,1.053,.25,String(3541+i*317))
 const signal=new T.Mesh(new T.BoxGeometry(.105,.031,.033),red)
 signal.position.copy(point(a*1.21,.81,1.033));signal.rotation.y=angle;root.add(signal)
 const wheel=new T.Group();wheel.position.copy(point(a*1.21,1.43,1.064));wheel.rotation.y=angle
 wheel.add(new T.Mesh(new T.TorusGeometry(.141,.019,10,36),black))
 for(let k=0;k<3;k++){
 const spoke=new T.Mesh(new T.BoxGeometry(.14,.024,.025),steel)
 spoke.rotation.z=k*2*Math.PI/3;spoke.position.set(.07*Math.cos(spoke.rotation.z),.07*Math.sin(spoke.rotation.z),0);wheel.add(spoke)}
 root.add(wheel)
 wheel.userData.signal=signal
 wheel.userData.doorIndex=i
 wheel.userData.reader=point(a*1.21,1.03,1.05)
 }
 box(0,3,.28,2.3,1,.84,wall)
 box(0,2.74,.44,1.41,.36,1.08,armor,false,'r')
 plate(0,2.76,1,1.43,'SCP-R '+(3541+i*317))
 box(0,.015,.44,2.1,.03,1.04,steel,false)
 for(let k=-8;k<=8;k++)box(k*.12,.032,.87,.05,.01,.14,black)
 if(i===1)for(let k=-5;k<=5;k++)for(let j=0;j<11;j++)box(k*.48,.013,-.32-j*.48,.476,.025,.476,(k+j)%2?armor:black)
 const door={p:point(0,1.3,0),auto:i<2,open:false,v:i===1?1:0,leaves:[]}
 for(let a of [-1,1]){
 const leaf=new T.Group();leaf.rotation.y=angle
 for(const y of [-1.13,1.13]){
 const rail=new T.Mesh(new RoundedBoxGeometry(.98,.052,.03,2,.009),steel)
 rail.position.set(0,y,.096);leaf.add(rail)}
 for(const y of [-.92,-.65,-.38]){
 const rib=new T.Mesh(new RoundedBoxGeometry(.082,.19,.036,2,.012),dark)
 rib.position.set(a*.448,y,.099);leaf.add(rib)}
 for(let [w,h,d,y,m] of [[1.09,2.56,.14,0,steel],[1.086,2.53,.19,0,armor]]){
 const part=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,.045),m);part.position.y=y;part.castShadow=true;leaf.add(part)}
 const start=a>0?-Math.PI/2:Math.PI/2
 for(const geo of [new T.CircleGeometry(.35,48,start,Math.PI),new T.TorusGeometry(.35,.02,10,48,Math.PI),new T.TorusGeometry(.39,.008,8,48,Math.PI)]){
 const port=new T.Mesh(geo,geo.type==='CircleGeometry'?black:steel)
 if(geo.type==='TorusGeometry')port.rotation.z=start
 port.position.set(-a*.545,.42,.105);leaf.add(port)}
 root.add(leaf);const p=point(a*.55,1.28,.48),dir=point(a*1.12,0,0).sub(origin)
 leaf.position.copy(p).addScaledVector(dir,door.v)
 door.leaves.push({leaf,p,dir,body:solid(leaf.position,1.09,2.56,.2)})}
 doors.push(door)
 door.wheels=root.children.filter(o=>o.userData.doorIndex===i)
 if(!door.auto)use(0,.48,i===3?'Scan staff badge':'Cycle bulkhead',()=>door.open=!door.open,{door})
 use(-1.78,.77,'Toggle room lights',()=>lights.filter(l=>l.room===i).forEach(l=>l.off=!l.off))
 const rocker=new T.Mesh(new RoundedBoxGeometry(.141,.206,.074,2,.012),steel)
 rocker.position.copy(point(-1.78,1.48,.789));rocker.rotation.order='YXZ';rocker.rotation.y=angle
 root.add(rocker)
 const toggle=items.at(-1)
 toggle.radius=.195
 const change=toggle.action
 toggle.action=()=>{change();rocker.rotation.x=rocker.rotation.x>0?-.32:.32}
 for(let y of [1.1,1.86]){
 box(-1.78,y,.755,.36,.42,.11,black)
 for(let j=0;j<9;j++)box(-1.8,y+.1-j*.022,.815,.18+(j%3)*.036,.006,.01,amber)}
 for(let a of [-1,1]){
 let x=a*3
 box(x,3.34,-3.6,2.9,.22,.44,dark)
 box(x,3.21,-3.6,2.73,.04,.28,lamp)
 light(x,-3.6,n===5?0x68ffdf:0xcaf3ff,25,i)
 for(let k=0;k<4;k++){
 let u=a*(1.35+k*1.17)
 box(u,1.25,-6.91,1.14,2.5,.65,dark,true)
 box(u,1.31,-6.56,1.08,2.31,.06,industrial?steel:white)
 box(u+.38,1.2,-6.5,.045,.39,.07,dark)
 for(let j=0;j<6;j++)box(u,2.06+j*.045,-6.52,.71,.021,.034,dark)
 }
 if(industrial||n===2||i===3&&n===1){
 box(x,1.65,-3.5,1.68,3.3,1.68,n===4?rust:steel,true,'v')
 for(let y of [.2,.42,1.9,2.94,3.2])box(x,y,-3.5,1.87,.14,1.87,dark,false,'v')
 box(x,1.21,-2.61,.72,1.14,.28,dark,false,'r');plate(x,1.44,-2.45,.68,'CAUTION')
 for(let k=0;k<6;k++)box(x,.85+k*.06,-2.45,.53,.025,.04,steel)
 }else{
 box(x,.81,-3.9,3.55,.11,1.28,white,true,'r')
 for(let b of [-1,1]){
 box(x+b*1.38,.4,-3.9,.61,.8,1.15,steel)
 for(let j=0;j<3;j++)box(x+b*1.38,.16+j*.24,-3.31,.56,.21,.05,dark)
 box(x+b*.65,1.2,-4.11,.1,.68,.1,steel)
 box(x+b*.65,1.45,-4.05,1.23,.78,.12,dark,false,'r')
 for(let j=0;j<7;j++)plate(x+b*.65,1.7-j*.072,-3.978,.43,'SYS  /  ONLINE')
 for(let j=0;j<12;j++)box(x+b*.65+.24+j*.024,1.35,-3.98,.015,.08+.32*Math.abs(Math.sin(j+i)),.02,j===8?amber:lamp)
 }
 box(x,.9,-3.48,.75,.05,.26,dark)
 box(x,.46,-2.6,.62,.13,.63,dark,true,'r');box(x,.26,-2.6,.1,.5,.1,steel,false,'v');box(x,.85,-2.32,.62,.78,.12,dark,false,'r')
 if(n===1)for(let j=0;j<7;j++)box(x-1.48+j*.09,1,-3.6,.068,.28,.068,j%2?glass:steel,false,'v')
 use(x,-3.27,'Read workstation',()=>code+'0'+(i+1)+' / '+t+'\n02:14   Pressure drop in service line 4.\n02:17   East bulkhead sealed. Staff clearance active.')
 }}
 if(n===1||n===2){
 box(0,1.65,-5.5,10,3.3,.055,glass,true)
 for(let x=-5;x<=5;x+=2.5)box(x,1.65,-5.5,.09,3.3,.12,dark)
 plate(0,1.5,-5.4,2.2,'RESTRICTED ACCESS')}
 }
 for(const {geo,m,list} of batches.values()){
 const mesh=new T.InstancedMesh(geo,m,list.length)
 list.forEach((mat,i)=>mesh.setMatrixAt(i,mat));mesh.receiveShadow=true;mesh.castShadow=!m.isMeshBasicMaterial&&!m.transparent;root.add(mesh)}
 return {root,world,doors,items,lights,strips}
}
