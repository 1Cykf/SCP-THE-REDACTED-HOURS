import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {suit} from './avatar.js'
// "SCP-106" by ThatJamGuy, from Sketchfab under CC BY 4.0. See the README for the link.
const url=new URL('../assets/scp-106.glb',import.meta.url).href
// Height against the file, metres a second at the walk clip's own speed, and seconds to climb out.
const TALL=1.08,PACE=.67,RISE=2.2
const waiting=[]
let source,ready=false
// The Old Man. Faces -Z, like every other body here. rise() brings him up through the floor.
export function oldMan(){
 const root=new T.Group(),spot=new T.Vector3()
 let mixer,acts,now='',rising=0
 function play(name,fade){
  if(now===name)return
  const next=acts[name].reset().setEffectiveWeight(1).play()
  if(now&&fade)next.crossFadeFrom(acts[now],fade,false);else if(now)acts[now].stop()
  now=name
 }
 root.rise=()=>{
  rising=RISE
  if(mixer){mixer.stopAllAction();now='';play('Spawn');mixer.update(0)}
 }
 root.rising=()=>rising>0
 root.update=dt=>{
  // His own movement sets the pace, so his feet stay planted.
  const speed=dt?spot.distanceTo(root.position)/dt:0
  spot.copy(root.position);rising=Math.max(0,rising-dt)
  if(!mixer)return
  if(!rising){
   const walking=speed>.12&&speed<6
   play(walking?'Walk':'Idle',.3)
   if(walking)acts.Walk.setEffectiveTimeScale(speed/PACE)
  }
  mixer.update(dt)
 }
 const fill=()=>{
  if(source){
   const body=clone(source.scene);body.rotation.y=Math.PI;body.scale.setScalar(TALL);root.add(body)
   mixer=new T.AnimationMixer(body)
   acts=Object.fromEntries(source.animations.map(c=>[c.name,mixer.clipAction(c)]))
   acts.Spawn.setLoop(T.LoopOnce).clampWhenFinished=true
   acts.Spawn.setEffectiveTimeScale(acts.Spawn.getClip().duration/RISE)
   play('Idle');mixer.update(0)
  }else{
   // Without the model he is only a tall, black shape.
   const body=suit();body.scale.set(.82,1.23,.8);body.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0x080507})});root.add(body)
  }
 }
 if(ready)fill();else waiting.push(fill)
 return root
}
export async function loadOldMan(){
 try{
  const file=await new GLTFLoader().loadAsync(url)
  file.scene.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   // He moves away from the box the file gives him.
   o.frustumCulled=false
   // Supplied mirror-smooth. Wet and rotten, not polished.
   o.material.roughness=.42;o.material.envMapIntensity=1.3;o.material.map.anisotropy=4
  })
  source=file
 }catch(e){console.error('SCP-106 model',e)}
 ready=true
 for(const fill of waiting.splice(0))fill()
}
