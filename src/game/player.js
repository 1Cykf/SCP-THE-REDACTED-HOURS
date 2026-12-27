import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {gait,suit} from './avatar.js'
// "Prisoner Hostage Low Poly Character" by 00amza, from Sketchfab under CC BY 4.0. See the README for the link.
const url=new URL('../assets/prisoner.glb',import.meta.url).href
const waiting=[],turned=new T.Quaternion(0,1,0,0),none=new T.Quaternion()
let source
// The model only comes in a T-pose, so its bones follow the game's own walk cycle.
function dress(root,firstPerson){
 const inner=clone(source);inner.rotation.y=Math.PI
 const bones={};let skin
 inner.updateMatrixWorld(true)
 inner.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?|_\d+$/g,'')]=o;if(o.isSkinnedMesh)skin=o})
 const back=inner.getWorldQuaternion(new T.Quaternion()).invert(),place=b=>inner.worldToLocal(b.getWorldPosition(new T.Vector3()))
 const facing=b=>back.clone().multiply(b.getWorldQuaternion(new T.Quaternion()))
 const rest=new Map(Object.values(bones).map(b=>[b,facing(b)]))
 const hips=bones.Hips,above=facing(hips.parent),spot=place(hips),toParent=hips.parent.matrixWorld.clone().invert().multiply(inner.matrixWorld)
 const ankle=place(bones.LeftFoot).y,thigh=place(bones.LeftUpLeg).y,scale=(thigh-ankle)/.841
 // Hanging arms: the turn that takes each one from the T-pose to straight down.
 const drop={}
 for(const side of ['Left','Right'])drop[side]=new T.Quaternion().setFromUnitVectors(place(bones[side+'ForeArm']).sub(place(bones[side+'Arm'])).normalize(),new T.Vector3(0,-1,0))
 // Relaxed fingers instead of the T-pose's flat, spread ones.
 for(const k in bones)if(/Hand(Index|Middle|Ring)[123]$/.test(k))bones[k].rotateX(.42);else if(/HandThumb[23]$/.test(k))bones[k].rotateX(.2)
 const torso=new T.Object3D(),legs=[-1,1].map(s=>Object.assign({s},Object.fromEntries(['thigh','shin','foot','upperArm','forearm'].map(k=>[k,new T.Object3D()]))))
 const step=gait(torso,legs),now=new Map(),q=new T.Quaternion(),p=new T.Quaternion(),lean=new T.Quaternion(),at=new T.Vector3()
 // Turn a bone to face `turn` away from its rest pose, whatever its parents are doing.
 function pose(bone,turn,extra){
  const goal=now.get(bone)??now.set(bone,new T.Quaternion()).get(bone)
  goal.copy(turn);if(extra)goal.multiply(extra);goal.multiply(rest.get(bone))
  bone.quaternion.copy(p.copy(bone===hips?above:now.get(bone.parent)).invert()).multiply(goal)
 }
 function follow(bone){
  const goal=now.get(bone)??now.set(bone,new T.Quaternion()).get(bone)
  goal.copy(now.get(bone.parent)).multiply(bone.quaternion)
 }
 // The walk cycle faces -Z and the model +Z.
 const flip=o=>o.set(-o.x,o.y,-o.z,o.w)
 let cap
 root.walk=(...a)=>{
  step(...a)
  at.set(spot.x-torso.position.x,spot.y+ankle+scale*(torso.position.y-.097)-thigh,spot.z-torso.position.z)
  if(cap)cap.position.copy(at).y+=.055
  hips.position.copy(at).applyMatrix4(toParent)
  lean.copy(flip(q.copy(torso.quaternion)))
  pose(hips,q.copy(none).slerp(lean,.3));pose(bones.Spine,q.copy(none).slerp(lean,.7));follow(bones.Spine1);pose(bones.Spine2,lean)
  follow(bones.Neck);pose(bones.Head,q.copy(none).slerp(lean,.25))
  for(const {s,thigh,shin,foot,upperArm,forearm} of legs){
   const side=s>0?'Right':'Left'
   pose(bones[side+'UpLeg'],flip(q.copy(thigh.quaternion)));pose(bones[side+'Leg'],flip(q.copy(shin.quaternion)));pose(bones[side+'Foot'],flip(q.copy(foot.quaternion)))
   follow(bones[side+'Shoulder'])
   q.copy(torso.quaternion).multiply(upperArm.quaternion);pose(bones[side+'Arm'],flip(q),drop[side])
   q.copy(torso.quaternion).multiply(upperArm.quaternion).multiply(forearm.quaternion);pose(bones[side+'ForeArm'],flip(q),drop[side])
  }
 }
 skin.frustumCulled=false;skin.castShadow=skin.receiveShadow=true
 if(firstPerson){
  // Looking down you see your own legs. Everything above the belt is for cameras and mirrors only.
  const names=skin.skeleton.bones.map(b=>/Hips|Leg|Foot|Toe/.test(b.name)),g=skin.geometry,{skinIndex,skinWeight}=g.attributes,low=[],high=[]
  const owner=v=>{let best=0;for(let c=1;c<4;c++)if(skinWeight.getComponent(v,c)>skinWeight.getComponent(v,best))best=c;return names[skinIndex.getComponent(v,best)]}
  for(let i=0;i<g.index.count;i+=3){const t=[0,1,2].map(k=>g.index.getX(i+k));(t.every(owner)?low:high).push(...t)}
  const cut=list=>{const part=new T.BufferGeometry();for(const n in g.attributes)part.setAttribute(n,g.attributes[n]);part.setIndex(list);return part}
  const top=new T.SkinnedMesh(cut(high),skin.material);top.bind(skin.skeleton,skin.bindMatrix);top.frustumCulled=false;top.castShadow=true;top.layers.set(2);skin.parent.add(top)
  skin.geometry=cut(low)
  cap=new T.Mesh(new T.SphereGeometry(1,20,10),new T.MeshStandardMaterial({color:0x9a3a0d,roughness:.9}));cap.scale.set(.145,.03,.1);inner.add(cap)
 }
 root.add(inner)
}
// A player's body. Its walk() does nothing until loadPlayer has finished.
export function player(firstPerson=false){
 const root=new T.Group();root.walk=()=>{}
 const fill=()=>{
  if(source)dress(root,firstPerson)
  else{const body=suit(firstPerson);root.add(body);root.walk=body.walk;body.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  // Mirrors and cameras see chosen layers, which may have been set before the model arrived.
  if(root.layers.mask!==1)root.traverse(o=>{o.layers.mask=root.layers.mask})
  root.walk(0,0,0)
 }
 if(!ready)waiting.push(fill)
 else fill()
 return root
}
let ready=false
export async function loadPlayer(){
 try{
  source=(await new GLTFLoader().loadAsync(url)).scene
  // Supplied unlit, which would glow in the dark.
  source.traverse(o=>{if(o.isMesh){const map=o.material.map;map.anisotropy=4;o.material=new T.MeshStandardMaterial({map,roughness:.86,envMapIntensity:.7,side:T.DoubleSide})}})
 }catch(e){console.error('Player model',e)}
 ready=true
 for(const fill of waiting.splice(0))fill()
}
