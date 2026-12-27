import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {fuse} from '../engine/fuse.js'
import {canvas,natural} from '../engine/materials.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
// "Retro computer" by Urpo, "Office Desk_7_MB" by Mehdi Shahsavan, "Locker" by Zambur,
// "Office Chair" by Hafizh_Mohamad, "Sci-fi Corridor" by Eliu_Villanueva,
// "SciFi floor" by sciencevr "Scifi_ Wall_" by princewright, all from Sketchfab under CC BY 4.0 and cut down for this game.
// "Sci Fi Laboratory Modular Kit" by ChickenHatMan is CC BY-NC 4.0: not for commercial use. See the README for links.
const urls={
 computer:new URL('../assets/retro-computer.glb',import.meta.url).href,
 desk:new URL('../assets/office-desk.glb',import.meta.url).href,
 locker:new URL('../assets/locker.glb',import.meta.url).href,
 chair:new URL('../assets/office-chair.glb',import.meta.url).href,
 corridor:new URL('../assets/corridor.glb',import.meta.url).href,
 plates:new URL('../assets/room-floor.glb',import.meta.url).href,
 bay:new URL('../assets/room-wall.glb',import.meta.url).href,
 lab:new URL('../assets/lab-kit.glb',import.meta.url).href
}
const kinds={computer:[],desk:[],deskMirrored:[],locker:[],chair:[],plates:[],bay:[],bayPlain:[],labPillar:[],labCanister:[],labPipes:[]}
// The corridor kit, with each piece's extent in the file: centre X, base Y, front Z, then its size.
const kit={
 wall:[-.595,0,-3.02,8.07,10.06,4.15],window:[10.245,-.11,-5.25,8.11,7.82,1.35],pillar:[-6.81,0,-2.82,1.34,10.06,4.35],
 frame:[1.475,0,-4.8,7.13,7.95,1.74],leaf:[1.475,0,-5.19,5.41,6.54,.69],floor:[3.42,0,1.015,9.08,.37,9.33],ceiling:[1.47,10.5,.43,8.32,1.15,9.34]
}
for(const name in kit)kinds[name]=[]
// Lockers are a unit box too: this is their size in metres.
export const LOCKER=new T.Vector3(.665,2.12,.62)
// What the wall bays are made of. Colours come from the model itself, except the sector's own stripe.
const readout=()=>canvas(160,256,c=>{
 c.fillStyle='#071016';c.fillRect(0,0,160,256)
 c.fillStyle='#12303a';c.fillRect(8,8,144,26)
 c.fillStyle='#bfe9ea';c.font='bold 15px monospace';c.fillText('SERVICE 04',16,26)
 c.strokeStyle='#17343c';c.lineWidth=1
 for(let i=0;i<6;i++){c.beginPath();c.moveTo(10,52+i*14);c.lineTo(150,52+i*14);c.stroke()}
 c.strokeStyle='#5fd0c4';c.lineWidth=2;c.beginPath()
 for(let x=10;x<=150;x+=2)c.lineTo(x,88+17*Math.sin(x*.09)+7*Math.sin(x*.31))
 c.stroke();c.font='12px monospace'
 ;['FLOW  2.41','PRESS 1.08','TEMP  18.6','VALVE OPEN'].forEach((s,i)=>{c.fillStyle='#8fb9bd';c.fillText(s,16,156+i*22);c.fillStyle=i===1?'#e0a24a':'#4fae8c';c.fillRect(130,147+i*22,14,8)})
})
const bays={
 paint:()=>natural(new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.02,envMapIntensity:.8})),
 metal:()=>natural(new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.62,envMapIntensity:2.4})),
 accent:()=>natural(new T.MeshStandardMaterial({roughness:.5,metalness:.05,envMapIntensity:.7})),
 led:()=>new T.MeshBasicMaterial({vertexColors:true}),
 display:()=>{const map=readout();map.flipY=false;return new T.MeshBasicMaterial({map,color:0xb8b8b8})}
}
async function parts(url,matrix){
 const {scene}=await new GLTFLoader().loadAsync(url),out=[]
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isMesh)return
  o.material.envMapIntensity=.7
  out.push({name:o.name,geo:o.geometry.clone().applyMatrix4(matrix.clone().multiply(o.matrixWorld)),m:o.material})
 })
 return out
}
// The kit's double door is a single mesh. Cut it down the middle so the halves can slide apart.
function half(geo,side){
 const flat=geo.toNonIndexed(),names=Object.keys(flat.attributes),out=Object.fromEntries(names.map(n=>[n,[]]))
 const corner=i=>Object.fromEntries(names.map(n=>{const a=flat.attributes[n];return [n,Array.from({length:a.itemSize},(_,c)=>a.getComponent(i,c))]}))
 const inside=v=>v.position[0]*side>=0
 for(let i=0;i<flat.attributes.position.count;i+=3){
  const tri=[corner(i),corner(i+1),corner(i+2)],kept=[]
  tri.forEach((a,k)=>{
   const b=tri[(k+1)%3]
   if(inside(a))kept.push(a)
   if(inside(a)!==inside(b)){
    const t=a.position[0]/(a.position[0]-b.position[0])
    kept.push(Object.fromEntries(names.map(n=>[n,a[n].map((v,c)=>v+(b[n][c]-v)*t)])))
   }
  })
  for(let k=1;k+1<kept.length;k++)for(const v of [kept[0],kept[k],kept[k+1]])for(const n of names)out[n].push(...v[n])
 }
 const g=new T.BufferGeometry()
 for(const n of names)g.setAttribute(n,new T.Float32BufferAttribute(out[n],flat.attributes[n].itemSize))
 return mergeVertices(g)
}
// One sliding half of a door, centred on its own middle. Null if the kit did not load.
// slot is the pair of planes either side of the doorway: past them the leaf is inside the wall.
export function doorLeaf(side,w,h,d,slot){
 const list=kinds.leaves?.[side<0?0:1]
 if(!list?.length)return null
 const leaf=new T.Group()
 for(const {geo,m} of list){
  const skin=m.clone();skin.clippingPlanes=slot
  const mesh=new T.Mesh(geo,skin);mesh.scale.set(w*2,h,d);mesh.position.set(-side*w/2,-h/2,d/2)
  mesh.castShadow=mesh.receiveShadow=true;leaf.add(mesh)
 }
 return leaf
}
function mirrored({geo,m}){
 const g=geo.clone().applyMatrix4(new T.Matrix4().makeScale(-1,1,1)),i=g.index
 // Mirroring turns every triangle inside out, so reverse them too.
 for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+2));i.setX(k+2,a)}
 return {geo:g,m}
}
export async function loadModels(){
 await Promise.all([
  // Faces +X in the file, but desks expect screens to face +Z. Stands on y=0.
  parts(urls.computer,new T.Matrix4().makeTranslation(0,.7736*.4,0).multiply(new T.Matrix4().makeRotationY(-Math.PI/2)).scale(new T.Vector3(.4,.4,.4))).then(p=>{kinds.computer=p}),
  // One unit wide, deep and tall, with the back edge at z=0, so each room can choose its size.
  parts(urls.desk,new T.Matrix4().makeScale(1/3.7951,1/1.1837,1/3.0721).multiply(new T.Matrix4().makeTranslation(.496,0,1.7906))).then(p=>{kinds.desk=p;kinds.deskMirrored=p.map(mirrored)}),
  parts(urls.locker,new T.Matrix4()).then(p=>{for(const {m} of p)m.metalness=.45;kinds.locker=p}),
  // Faces -Z, towards the desk.
  parts(urls.chair,new T.Matrix4()).then(p=>{kinds.chair=p}),
  parts(urls.plates,new T.Matrix4()).then(p=>{kinds.plates=p}),
  // One unit wide, tall and deep, with its front at z=0.
  parts(urls.bay,new T.Matrix4()).then(p=>{
   const made={}
   for(const o of p){
    const [group,skin]=o.name.split('_'),part={geo:o.geo,m:made[skin]??=bays[skin](),skin}
    if(group!=='cover')kinds.bay.push(part)
    if(group!=='pipe')kinds.bayPlain.push(part)
   }
  }),
  // Pillar: one unit tall, back at z=0. Canister: hangs from y=0. Pipes: centred. The last two are in metres.
  parts(urls.lab,new T.Matrix4()).then(p=>{for(const o of p){const [k]=o.name.split('_');o.m.envMapIntensity=1.6;kinds['lab'+k[0].toUpperCase()+k.slice(1)].push(o)}}),
  parts(urls.corridor,new T.Matrix4()).then(list=>{
   for(const part of list){
    const [name,skin]=part.name.split('_'),[x,y,z,w,h,d]=kit[name]
    // One unit wide, tall and deep. Walls and doors have their face at z=0, floors and ceilings are centred.
    part.geo.applyMatrix4(new T.Matrix4().makeScale(1/w,1/h,1/d).multiply(new T.Matrix4().makeTranslation(-x,-y,-z)))
    // Cooler and cleaner than the original, which is stained a warm brown.
    if(part.m.map)part.m.color.setRGB(.84,.95,1.04)
    kinds[name].push({...part,skin})
   }
   kinds.leaves=[-1,1].map(side=>kinds.leaf.map(({geo,m})=>({geo:half(geo,side),m})))
  })
 ])
}
// The model's louvres are solid. Whoever hides inside sees this version, with real gaps.
const inside=new T.MeshStandardMaterial({color:0x43474d,roughness:.62,metalness:.3})
function slats(){
 const door=new T.Group(),mid=-LOCKER.x*.43
 const bar=(x,y,w,h,d,tilt=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),inside);o.position.set(x,y,0);o.rotation.x=tilt;door.add(o)}
 bar(mid,.73,.57,1.4,.03);bar(mid,1.95,.57,.27,.03)
 for(const s of [-1,1])bar(mid+s*.262,1.62,.046,.4,.03)
 for(let i=0;i<6;i++)bar(mid,1.465+i*.062,.48,.034,.008,.5)
 return fuse(door)
}
// A locker whose door swings. The hinge edge is on the right as you face it.
export function openingLocker(){
 const group=new T.Group(),hinge=new T.Group()
 let door
 hinge.position.set(LOCKER.x*.43,0,LOCKER.z*.46);group.add(hinge)
 for(const {name,geo,m} of kinds.locker){
  const mesh=new T.Mesh(geo,m);mesh.scale.copy(LOCKER);mesh.castShadow=mesh.receiveShadow=true
  if(name==='Door'){mesh.position.copy(hinge.position).negate();hinge.add(mesh);door=mesh}else group.add(mesh)
 }
 const gaps=slats();gaps.visible=false;hinge.add(gaps)
 return {group,hinge,look(from){gaps.visible=from;if(door)door.visible=!from}}
}
// Each spot: {kind, p, turn, size, zone, tint}. One draw per part of a model in each zone, however many there are.
// Returns what can go undrawn: the corridor, and the walls of each room.
export function placeModels(root,spots){
 const corridor=[],rooms=[[],[],[],[]]
 const groups=new Map(),at=({p,turn,size})=>{
  const o=new T.Matrix4().makeRotationY(turn).setPosition(p)
  return size?o.scale(size):o
 }
 for(const s of spots){const key=s.kind+'/'+(s.zone??'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(s)}
 for(const list of groups.values()){
  const kind=list[0].kind
  for(const {geo,m,skin} of kinds[kind]){
   if(skin==='glow'&&list[0].glow){
    // Corridor lamps change colour one by one, so each keeps its own material.
    for(const s of list){const lamp=new T.Mesh(geo,s.glow);lamp.applyMatrix4(at(s));lamp.userData.keep=true;root.add(lamp);corridor.push(lamp)}
    continue
   }
   let paint=m
   if(skin==='accent'){paint=m.clone();paint.color.copy(list[0].tint)}
   const mesh=new T.InstancedMesh(geo,paint,list.length)
   list.forEach((s,i)=>mesh.setMatrixAt(i,at(s)))
   mesh.castShadow=!kit[kind]&&kind!=='plates'&&!kind.startsWith('bay');mesh.receiveShadow=true;root.add(mesh)
   // Door frames can be seen from inside a room, so they always stay.
   if(kit[kind]&&kind!=='frame')corridor.push(mesh)
   if(/^(bay|lab)/.test(kind))rooms[list[0].zone].push(mesh)
  }
 }
 return {corridor,rooms}
}
