import * as T from 'three'
import {variant,wings,wingAt} from '../game/shift.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {placeModels,doorLeaf,LOCKER} from './models.js'
import {fuse} from '../engine/fuse.js'
import {steel,dark,wall,floor,pipe,white,lamp,amber,red,glass,sign,armor,edgeShade,natural} from '../engine/materials.js'
const warm=new T.MeshBasicMaterial({color:new T.Color(4,1.15,.58)})
const black=natural(new T.MeshStandardMaterial({color:0x24282b,metalness:.2,roughness:.5}))
const screenGlow=new T.MeshBasicMaterial({color:0x1d6470})
// Half-width of a sector and the ceiling height inside its rooms.
export const SPAN=21
const HIGH=5.2
// Measured from a room's door: its back wall, and where the corner lockers start.
const BACK=.2-SPAN+2.5,CORNER=BACK+.65+4*LOCKER.x
const paint=(color,roughness=.6)=>natural(new T.MeshStandardMaterial({color,roughness,metalness:.05}))
const accents=[0x2f6f9f,0x2a8f86,0xc98a2b,0xb5382f,0x5c7f3a,0x4a5aa8,0x7d8a94].map(c=>paint(c))
const trim=paint(0xe6e9ea,.46)
const fabric=paint(0x3f5f7a,.95),leaf=paint(0x3f7a45,.9),wood=paint(0xa67c52,.7),crate=paint(0x7f8a5c,.8)
// Furniture for the far half of each room, in the same order as the names in layouts.
const kits=['lounge desks cafe benches','lab console bed benches','cell console cell cell','generator tank generator tank','tank generator rack workbench','console desks rack shelf','crates shelf crates console']
export const names=['Administration','Research','Light containment','Heavy containment','Maintenance','Command','Surface access']
export const layouts=['Reception Offices Cafeteria Lockers','Biochemistry Observation Examination Decontamination','Cell-01 Monitoring Cell-02 Isolation','Compressors Extraction Turbines Ventilation','Pumps Generators Electrical Workshop','CCTV Dispatch Servers Security','Cargo Storage Loading Checkpoint']
export function build(n,R){
 const root=new T.Group(),world=new R.World({x:0,y:0,z:0}),doors=[],items=[],lights=[],batches=new Map()
 const code='ABCDEFG'[n],industrial=[3,4,6].includes(n)
 const stripe=accents[n]
 let origin=new T.Vector3(),angle=0
 function point(x,y,z){return new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),angle).add(origin)}
 function solid(p,w,h,d){
 return world.createCollider(R.ColliderDesc.cuboid((angle?d:w)/2,h/2,(angle?w:d)/2).setTranslation(p.x,p.y,p.z))}
 function box(x,y,z,w,h,d,m=dark,block=false,type=''){
 const key=[w,h,d,type,m.uuid].join('/')
 if(!batches.has(key)){
 // Real edges catch light, so soften every furniture-sized block.
 const thin=Math.min(w,h,d),bevel=!type&&!m.isMeshBasicMaterial&&thin>.035&&Math.max(w,h,d)<4
 let geo=bevel?new RoundedBoxGeometry(w,h,d,1,Math.min(.014,thin*.3)):type==='r'?new RoundedBoxGeometry(w,h,d,2,.05):type?new T.CylinderGeometry(w/2,w/2,h,24):new T.BoxGeometry(w,h,d)
 if((!type||type==='r')&&!m.isMeshBasicMaterial){
 // Lay textures at real size: one repeat every two metres.
 const {uv,position:q,normal:o}=geo.attributes
 for(let i=0;i<uv.count;i++){
 const ax=Math.abs(o.getX(i)),ay=Math.abs(o.getY(i)),az=Math.abs(o.getZ(i))
 if(ax>=ay&&ax>=az)uv.setXY(i,(q.getZ(i)+d/2)/2,(q.getY(i)+h/2)/2)
 else if(ay>=az)uv.setXY(i,(q.getX(i)+w/2)/2,(q.getZ(i)+d/2)/2)
 else uv.setXY(i,(q.getX(i)+w/2)/2,(q.getY(i)+h/2)/2)
 }}
 batches.set(key,{geo,m,list:[]})}
 const p=point(x,y,z)
 if(block)solid(p,w,h,d)
 batches.get(key).list.push(new T.Matrix4().makeRotationFromEuler(new T.Euler(type==='h'?Math.PI/2:0,angle,0,'YXZ')).setPosition(p))
 }
 // Corridor kit. x, y, z is the middle of a wall's face, or of a floor or ceiling panel.
 const models=[]
 function piece(kind,x,y,z,w,h,d,turn=0,glow){models.push({kind,glow,zone:origin.z+z<-12?'annex':'hall',p:point(x,y,z),turn:angle+turn,size:new T.Vector3(w,h,d)})}
 function plate(x,y,z,w,t){box(x,y,z,w,w*.1875,.025,sign(t))}
 function light(x,z,color,power,room,y=2.93){lights.push({p:point(x,y,z),color,power,room})}
 const lockers=[]
 function computer(x,y,z,turn=0){models.push({kind:'computer',p:point(x,y,z),turn:angle+turn})}
 // L-shaped desk. z is its back edge; the short arm runs along the outer wall, a says which.
 function desk(a,x,z,w,d,h){
 models.push({kind:a>0?'deskMirrored':'desk',p:point(x,0,z),turn:angle,size:new T.Vector3(w,h,d)})
 solid(point(x,h-.04,z+d*.21),w,.08,d*.42)
 solid(point(x+a*w*.311,h-.04,z+d*.71),w*.377,.08,d*.58)
 solid(point(x-a*w*.39,h*.45,z+d*.22),w*.19,h*.9,d*.42)
 }
 function chair(x,z){
 // Nobody leaves a chair perfectly square to the desk.
 models.push({kind:'chair',p:point(x,0,z),turn:angle+.5*Math.sin(x*7.3+z*3.1+n)})
 solid(point(x,.36,z),.5,.72,.5)
 }
 function furnish(kind,x,z){
 const a=Math.sign(x)
 if(kind==='lounge'){
 box(x,.27,z,2.5,.36,.95,fabric,true,'r');box(x,.66,z-.4,2.5,.62,.22,fabric,false,'r')
 for(const b of [-1,1])box(x+b*1.17,.48,z,.2,.42,.95,fabric,false,'r')
 box(x,.38,z+1.35,1.3,.07,.62,wood,true,'r');box(x,.18,z+1.35,.9,.34,.36,dark)
 box(a*5.1,.28,z,.56,.56,.56,white,true,'v')
 for(let j=0;j<9;j++)box(a*5.1+.17*Math.sin(j*2.4),.86+j%3*.16,z+.17*Math.cos(j*2.4),.05,.7,.16,leaf)
 }else if(kind==='desks'||kind==='console'){
 desk(a,x,z-.8,3.2,1.95,.78)
 for(const b of kind==='desks'?[-.35,1.1]:[-1.15,-.3,1.1])computer(x+a*b,.78,z-.4,b>1?-a*.5:0)
 chair(x-a*.3,z+.45)
 }else if(kind==='cafe'){
 box(x,.76,z,1.3,.06,1.3,white,true,'v');box(x,.38,z,.14,.74,.14,steel,false,'v')
 for(let j=0;j<4;j++){
 const u=x+1.05*Math.cos(j*Math.PI/2),v=z+1.05*Math.sin(j*Math.PI/2)
 box(u,.46,v,.42,.07,.42,stripe,true,'v');box(u,.22,v,.07,.44,.07,steel,false,'v')}
 }else if(kind==='benches'){
 for(const v of [-.8,.8]){box(x,.46,z+v,2.8,.08,.42,wood,true,'r');for(const b of [-1.1,1.1])box(x+b,.21,z+v,.07,.42,.36,steel)}
 }else if(kind==='lab'){
 box(x,.45,z,2.9,.9,1.05,white,true);box(x,.93,z,3.05,.06,1.18,dark)
 box(x,1.42,z,2.7,.05,.32,glass);for(const b of [-1.3,1.3])box(x+b,1.18,z,.05,.48,.05,steel)
 for(let j=0;j<8;j++)box(x-1.1+j*.3,1.06,z+.32,.09,.2,.09,j%3?glass:stripe,false,'v')
 box(x+.7,1.1,z-.3,.3,.3,.26,armor,false,'r')
 }else if(kind==='bed'){
 box(x,.42,z,1,.14,2.1,steel,true);box(x,.58,z,.94,.18,2.04,white,false,'r');box(x,.72,z-.75,.62,.12,.38,fabric,false,'r')
 for(const b of [-.42,.42])for(const v of [-.9,.9])box(x+b,.18,z+v,.06,.36,.06,steel)
 box(x+.85,.95,z-.7,.05,1.9,.05,steel,false,'v');box(x+.85,1.75,z-.6,.3,.22,.1,black,false,'r');box(x+.85,1.75,z-.54,.25,.17,.012,screenGlow)
 }else if(kind==='cell'){
 // Open-fronted bay: bed on the side wall, bars either side of the way in.
 box(a*4.92,.38,z,1.05,.2,2.1,steel,true);box(a*4.92,.54,z,.98,.14,2.02,fabric,false,'r');box(a*4.92,.65,z-.78,.6,.1,.36,white,false,'r')
 box(a*3.6,.4,z-1.1,.42,.8,.42,white,true,'v')
 for(let j=0;j<7;j++)box(a*(3.1+j*.42),1.6,z+1.5,.045,3.2,.045,steel,true,'v')
 for(const y of [.1,1.7,3.2])box(a*4.36,y,z+1.5,2.9,.07,.07,steel)
 }else if(kind==='tank'){
 box(x,HIGH/2,z,1.5,HIGH,1.5,pipe,true,'v')
 for(const y of [.2,1.3,2.9,4.3])box(x,y,z,1.62,.1,1.62,steel,false,'v')
 box(x,1.7,z+.76,.5,.5,.1,white,false,'r');box(x,1.7,z+.82,.34,.05,.02,red)
 box(x-1.1,HIGH/2,z,.18,HIGH,.18,stripe,false,'v')
 }else if(kind==='generator'){
 box(x,.09,z,3,.18,1.6,dark);box(x,.95,z,2.7,1.55,1.3,pipe,true,'r')
 for(let j=0;j<8;j++)box(x-.9+j*.16,.95,z+.66,.08,.9,.03,dark)
 box(x+.85,1.1,z+.66,.62,.5,.04,black);box(x+.85,1.2,z+.69,.44,.06,.02,lamp);box(x+.85,1.05,z+.69,.44,.05,.02,amber)
 box(x-.8,3.1,z,.3,2.9,.3,steel,false,'v')
 }else if(kind==='rack'){
 for(let k=-1;k<=1;k++){
 box(x+k*.95,1.15,z,.86,2.3,.95,black,true,'r')
 for(let j=0;j<9;j++){box(x+k*.95,.3+j*.22,z+.48,.74,.16,.02,dark);box(x+k*.95+.28,.3+j*.22,z+.495,.05,.03,.01,(j+k)%4?lamp:amber)}
 }
 }else if(kind==='shelf'){
 for(const b of [-1.4,1.4])for(const v of [-.35,.35])box(x+b,1.2,z+v,.06,2.4,.06,steel)
 for(let j=0;j<4;j++){box(x,.2+j*.7,z,2.9,.05,.8,steel)
 if(j<3)for(let k=0;k<4;k++)if((j+k)%4)box(x-1.02+k*.68,.42+j*.7,z,.5,.38,.56,(j+k)%3?wood:crate)}
 solid(point(x,1.2,z),2.9,2.4,.8)
 }else if(kind==='workbench'){
 box(x,.86,z,2.9,.09,.95,wood,true);for(const b of [-1.3,1.3])box(x+b,.41,z,.1,.82,.85,steel)
 box(x,1.65,z-.45,2.9,1.2,.05,stripe)
 for(let j=0;j<9;j++)box(x-1.2+j*.3,1.65+(j%3)*.1,z-.4,.05,.42-(j%3)*.1,.03,steel)
 box(x+.9,1,z+.2,.26,.22,.3,armor,false,'r')
 }else if(kind==='crates'){
 for(const [u,y,v,w] of [[-.65,.5,0,1],[.6,.45,.15,.9],[-.1,1.35,.05,.7]]){
 box(x+u,y,z+v,w,w,w,crate,true);for(const q of [-.36,.36])box(x+u,y+q*w,z+v,w+.03,.07,w+.03,dark)}
 }}
 function use(x,z,label,action,extra={}){items.push({p:point(x,1.5,z),label,action,...extra})}
 box(0,-.09,0,SPAN*2,.18,24,floor,true);box(0,4.05,0,4.9,.3,23.9,dark)
 // Room floors: plates with open seams, turned about so the pattern does not repeat.
 for(const s of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<6;j++)
 models.push({kind:'plates',p:point(s*(4.46+i*3.64),-.01,-10+j*4),turn:(i+j)%2*Math.PI,size:new T.Vector3(3.61,.022,3.97)})
 const strips=new Map()
 for(let z=-10;z<12;z+=4){
 strips.set(z,lamp.clone())
 piece('floor',0,-.056,z,4.2,.1,4);piece('ceiling',0,3.4,z,4.4,.42,4,0,strips.get(z))
 light(0,z,0xfff1e4,5.5)
 }
 for(const s of [-1,1])for(const z of [-11.8,0,11.8])piece('pillar',s*1.76,0,z,.42,3.5,.8,-s*Math.PI/2)
 for(let s of [-1,1]){
 box((SPAN-.1)*s,HIGH/2,0,.2,HIGH,24,wall,true)
 if(s===1)box(0,HIGH/2,12,SPAN*2,HIGH,.2,wall,true)
 box(s*(SPAN+1.6)/2,HIGH/2,-12,SPAN-1.6,HIGH,.2,wall,true)
 box(s*(SPAN+2.4)/2,HIGH/2,0,SPAN-2.4,HIGH,.2,wall,true)
 box(s*(SPAN+2.4)/2,HIGH+.15,0,SPAN-2.4,.3,24,white)
 box(s*2.5,(HIGH+3.5)/2,0,.2,HIGH-3.5,24,wall)
 }
 // North annex: a ring around the central plant with a cross passage.
 box(0,-.09,-24,32,.18,24,floor,true)
 box(0,3.65,-24,32,.3,24,dark)
 box(-3,1.75,-36,26,3.5,.2,wall,true)
 box(14.5,1.75,-36,3,3.5,.2,wall,true)
 function windows(x,z,w,turn){
 piece('window',x,0,z+(turn?-.3:.3),w,3.5,.3,turn);box(x,2.6,z,w,1.3,.04,black)
 }
 for(const [x,w] of [[-14.2,3.6],[-10.6,3.6],[-7,3.6],[-3.4,3.6],[3.7,4.2],[7.9,4.2],[14.5,3]])windows(x,-35.9,w,0)
 buildWing(wingAt(n),variant(n))
 function buildWing(n,layout){
 plate(11.5,2.94,-35.83,2.9,wings[n].toUpperCase())
 box(11.5,3,-36,3,1,.24,steel)
 box(8,-.09,-46,16,.18,20,n===6?white:floor,true)
 if(n!==6)box(8,3.72,-46,16,.4,20,dark)
 for(let x of [.1,15.9])box(x,1.75,-46,.2,3.5,20,wall,true)
 box(8,1.75,-55.9,16,3.5,.2,wall,true)
 for(let j=0;j<3;j++){
 const z=-40-j*5,west=(layout+j)%2===0
 const x=west?4:12
 box(x,1.35,z,7.5,2.7,.34,wall,true)
 box(x,1.4,z+.19,7.5,.16,.045,stripe)
 plate(x,2,z+.21,2.33,'0'+(j+1)+'   '+(west?'EXIT →':'← EXIT'))
 light(16-x,z,0xf1f6ff,14,9)
 box(16-x,3.18,z,2.63,.08,.23,lamp)
 light(x,z-2.6,0xf1f6ff,11,9)
 box(x,3.4,z-2.6,2.63,.08,.23,lamp)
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
 box(u,1.55,v,1.72,3.1,1.72,n===2?pipe:dark,true,'v')
 for(let y of [.2,.58,1.5,2.59,2.9])box(u,y,v,1.84,.088,1.84,n===3?red:steel,false,'v')
 }else if(n===4){
 for(let a of [-1,1])box(u+a*.57,1.65,v,.58,3.3,.58,pipe,true,'v')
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
 box(s*15.9,1.75,-24,.2,3.5,24,wall,true)
 box(s*15.76,1.27,-24,.09,.2,24,stripe)
 for(const z of [-29,-19]){
 // Solid to its full depth, but the machinery is set back into both faces.
 if(s>0){solid(point(0,1.75,z),16,3.5,6);box(0,1.75,z,16,3.5,4.4,dark)}
 for(const side of [-1,1])for(let j=1;j<=7;j+=2)piece('wall',s*j,0,z+side*3,2,3.5,.78,side>0?0:Math.PI)
 box(s*8.06,1.75,z,.16,3.5,5.9,dark)
 for(let j=-2;j<=2;j++)box(s*8.26,1.75,z+j,.34,3.5,.34,j===0?pipe:steel,true,'v')
 }
 for(let z=-34;z<-12;z+=4)piece('floor',s*11.55,-.056,z,4.2,.1,4)
 for(let j=0;j<4;j++)windows(s*(3.4+j*3.6),-12.1,3.6,Math.PI)
 for(let j=0;j<3;j++)box(s*(9+j*.42),3.19,-24,.29,24,.29,j===1?pipe:steel,false,'h')
 for(let z=-34;z<=-14;z+=4){
 const x=s*11.55
 box(x,3.34,z,2.5,.23,.42,dark)
 box(x,3.21,z,2.34,.05,.22,lamp)
 light(x,z,s<0?0xeaf3ff:0xfff0dd,13,8)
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
 piece('ceiling',s*x,3.18,z,4,.34,4,Math.PI/2);piece('floor',s*x,-.056,z,4,.1,4,Math.PI/2)
 light(s*x,z,0xfff3e2,11,8)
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
 solid(point(a*3.55,1.75,.28),4.9,3.5,.84);box(a*3.55,1.75,-.09,4.9,3.5,.1,wall)
 for(const u of [2.99,4.99])piece('wall',a*u,0,.7,2.02,3.5,.76)
 piece('pillar',a*1.74,0,.74,.42,3.5,.8)
 solid(point(a*1.21,1.13,.41),.34,2.26,1.12)
 box(a*1.21,1.26,.91,.36,1,.1,armor,false,'r')
 box(a*1.21,1.26,.966,.34,.94,.04,black)
 plate(a*1.21,1.76,.995,.27,'OVERRIDE')
 box(a*1.21,1.43,1.007,.19,.055,.19,steel,false,'h')
 box(a*1.21,1.43,1.066,.095,.105,.095,black,false,'h')
 box(a*1.21,1.43,1.122,.051,.015,.051,steel,false,'h')
 box(a*1.21,.93,1,.26,.14,.07,black)
 plate(a*1.21,.94,1.053,.25,String(3541+i*317))
 const signal=new T.Mesh(new T.BoxGeometry(.105,.031,.033),red)
 signal.position.copy(point(a*1.21,.81,1.033));signal.rotation.y=angle;signal.userData.keep=true;root.add(signal)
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
 piece('frame',0,0,.884,2.85,3.11,.95);box(0,3.3,.3,2.9,.4,.8,dark);box(0,3.18,.08,2.3,.62,.42,dark)
 plate(0,2.86,.93,1.2,'SCP-R '+(3541+i*317))
 box(0,(HIGH+3.52)/2,-.29,2.24,HIGH-3.52,.34,trim)
 box(0,.015,.44,2.1,.03,1.04,steel,false)
 for(let k=-8;k<=8;k++)box(k*.12,.032,.87,.05,.01,.14,black)
 const door={p:point(0,1.3,0),reach:[2.86,4.6,2.2,2.2][i],open:false,v:i===1?1:0,leaves:[]}
 for(let a of [-1,1]){
 const leaf=doorLeaf(a,1.09,2.6,.29,[new T.Plane(new T.Vector3(0,0,1),1.4-z),new T.Plane(new T.Vector3(0,0,-1),1.4+z)])??new T.Group().add(new T.Mesh(new RoundedBoxGeometry(1.09,2.56,.19,2,.045),armor))
 leaf.rotation.y=angle
 root.add(leaf);const p=point(a*.55,1.28,.48),dir=point(a*1.12,0,0).sub(origin)
 leaf.position.copy(p).addScaledVector(dir,door.v)
 door.leaves.push({leaf,p,dir,body:solid(leaf.position,1.09,2.56,.2)})}
 doors.push(door)
 door.wheels=root.children.filter(o=>o.userData.doorIndex===i)
 if(i===3)use(0,.48,'Scan staff badge',()=>{},{door})
 use(-1.78,.77,'Toggle room lights',()=>lights.filter(l=>l.room===i).forEach(l=>l.off=!l.off))
 const rocker=new T.Mesh(new RoundedBoxGeometry(.141,.206,.074,2,.012),steel)
 rocker.position.copy(point(-1.78,1.48,.789));rocker.rotation.order='YXZ';rocker.rotation.y=angle;rocker.userData.keep=true
 root.add(rocker)
 const toggle=items.at(-1)
 toggle.radius=.195
 const change=toggle.action
 toggle.action=()=>{change();rocker.rotation.x=rocker.rotation.x>0?-.32:.32}
 for(let y of [1.1,1.86]){
 box(-1.78,y,.755,.36,.42,.11,black)
 for(let j=0;j<9;j++)box(-1.8,y+.1-j*.022,.815,.18+(j%3)*.036,.006,.01,amber)}
 for(let a of [-1,1]){
 const x=a*3
 for(const z of [-3.6,-9.2,-14.6]){
 box(x,HIGH-.08,z,2.9,.16,.6,steel)
 box(x,HIGH-.18,z,2.73,.04,.42,lamp)
 light(x,z,0xeaf2ff,z>-5?12.5:11,i,HIGH-.75)
 }
 // Wall bays, mostly plain. Pipes and controls only in the middle of each side and on one side of the door.
 const tint=stripe.color.clone().lerp(new T.Color(0x59636a),.4)
 const bay=(kind,x,y,z,w,h,d,turn)=>models.push({kind,zone:i,tint,p:point(x,y,z),turn:angle+turn,size:new T.Vector3(w,h,d)})
 const run=(-.5-CORNER)/4
 for(let j=0;j<4;j++)bay(j%2?'bay':'bayPlain',a*5.45,0,-.5-run*(j+.5),run,HIGH,.42,-a*Math.PI/2)
 // Above the lockers the wall carries on as shorter bays.
 bay('bayPlain',a*5.45,2.13,(CORNER+BACK)/2,CORNER-BACK,HIGH-2.13,.42,-a*Math.PI/2)
 bay('bayPlain',a*3.98,2.13,BACK+.45,2.95,HIGH-2.13,.42,0)
 bay(a>0?'bay':'bayPlain',a*3.32,0,-.47,4.26,HIGH,.3,Math.PI)
 if(a>0)bay('bay',0,0,BACK+.45,5.02,HIGH,.42,0)
 // Pieces of the laboratory kit: pillars over the joins between bays, and service pipes in the working sectors.
 const lab=(kind,x,y,z,k,turn=0,size=new T.Vector3(k,k,k))=>models.push({kind,zone:i,p:point(x,y,z),turn:angle+turn,size})
 for(const z of kits[n].split(' ')[i]==='cell'?[-3.78,-11]:[-3.78,-8.08,-11]){
 lab('labPillar',a*6,0,z,1,-a*Math.PI/2,new T.Vector3(3.45,HIGH,4.6));solid(point(a*5.5,1.75,z),.84,3.5,.9)}
 if(industrial)for(const z of [-2.2,-5.67,-9.14,-12.61])lab('labPipes',a*4.95,HIGH-.24,z,1,Math.PI/2,new T.Vector3(1.93,.45,.3))
 if(a>0)for(const z of [-3.6,-9.2,-14.6])lab('labCanister',0,HIGH,z,.42)
 // Corner posts and door jambs close the gaps between bays.
 box(a*5.66,HIGH/2,-.32,.5,HIGH,.4,trim);box(a*5.66,HIGH/2,BACK+.22,.5,HIGH,.46,trim);box(a*1.16,HIGH/2,-.31,.12,HIGH,.38,trim)
 solid(point(a*5.675,1.75,(BACK-.2)/2),.45,3.5,-BACK-.2);solid(point(a*3.35,1.75,-.305),4.2,3.5,.33)
 furnish(kits[n].split(' ')[i],a*3.4,-8.9)
 // The far end stays open, with one more piece on alternate sides.
 if(a===(i%3?1:-1))furnish(kits[n].split(' ')[(i+2)%4],a*3.4,-13.2)
 if(industrial||n===2){
 furnish(n===6?'crates':n===2?(i===1?'rack':'bed'):n===3?'tank':i<2?'tank':'generator',x,-3.8)
 }else{
 // The containment chamber stands in the middle of the last room, so its desks keep clear.
 const x=a*(i===3?3.5:3)
 desk(a,x,-4.5,i===3?3.2:3.5,2.15,.84)
 computer(x-a*.3,.84,-4.05);computer(x+a*1.1,.84,-3.98,-a*.5)
 chair(x-a*.38,-2.85)
 if(n===1){
 box(x-a*1.28,.9,-3.85,.62,.025,.1,steel)
 for(let j=0;j<7;j++)box(x-a*(1.55-j*.09),.92,-3.85,.03,.15,.03,glass,false,'v')}
 use(x-a*.3,-3.5,'Read workstation',()=>code+'0'+(i+1)+' / '+t+'\n02:14   Pressure drop in service line 4.\n02:17   East bulkhead sealed. Staff clearance active.')
 }}
 // Lockers wrap both back corners: four on the back wall and four on the side wall of each.
 for(const [c,a] of [-1,1].entries()){
 for(let k=0;k<8;k++){
 const side=k>3,face=side?-a*Math.PI/2:0,off=(k%4+.5)*LOCKER.x
 const x=side?a*5.56:a*(5.25-off),z=side?BACK+.65+off:BACK+.34
 const p=point(x,0,z)
 // Three in each room open. The ones tight in the corner never do.
 if([1+i%3,5+(i+n)%3,9+(i+2*n)%3].includes(c*8+k))lockers.push({p,turn:angle+face,front:point(side?x-a*.34:x,1.3,side?z:z+.34)})
 else models.push({kind:'locker',p,turn:angle+face,size:LOCKER})
 }
 box(a*5.57,LOCKER.y/2,BACK+.32,.64,LOCKER.y,.64,trim)
 solid(point(a*(5.9+2.59)/2,LOCKER.y/2,BACK+.34),3.31,LOCKER.y,LOCKER.z)
 solid(point(a*5.56,LOCKER.y/2,(CORNER+BACK+.65)/2),LOCKER.z,LOCKER.y,CORNER-BACK-.65)
 }
 solid(point(0,1.75,BACK+.22),5.2,3.5,.45)
 if(n===1||n===2){
 for(const a of [-1,1]){
 box(a*3.6,1.65,-6.6,4.6,3.3,.055,glass,true)
 for(const x of [1.3,3.6,5.86])box(a*x,1.65,-6.6,.09,3.3,.12,steel)}
 box(0,3.34,-6.6,11.8,.12,.14,steel)
 plate(0,3.1,-6.52,2.2,'RESTRICTED ACCESS')}
 }
 for(const {geo,m,list} of batches.values()){
 const mesh=new T.InstancedMesh(geo,m,list.length)
 list.forEach((mat,i)=>mesh.setMatrixAt(i,mat));mesh.receiveShadow=true;mesh.castShadow=!m.isMeshBasicMaterial&&!m.transparent;root.add(mesh)}
 const {corridor,rooms}=placeModels(root,models)
 return {root:fuse(root),world,doors,items,lights,strips,lockers,corridor,rooms}
}
