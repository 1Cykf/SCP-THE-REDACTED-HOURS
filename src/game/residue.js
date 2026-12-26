import * as T from 'three'
const key='site08.lastShift.1'
let prior,frames=[],elapsed=0,visit=0
try{
 const d=JSON.parse(localStorage.getItem(key))
 if(d?.frames?.length&&d.frames.length<=600&&d.frames.every(f=>Array.isArray(f)&&f.length===10&&f.every(Number.isFinite)))prior=d
}catch{}
export function record(dt,n,body,phase,speed,low,doors){
 elapsed+=dt
 if(elapsed<.15)return
 elapsed-=.15
 const {x,z}=body.position
 frames.push([n,x,z,body.rotation.y,phase,speed,+low,doors.reduce((a,d,i)=>a|(+(d.v>.6)<<i),0),visit,Date.now()])
 if(frames.length>600)frames.shift()
}
export function lost(items){
 if(!frames.length)return
 try{localStorage.setItem(key,JSON.stringify({frames,cell:items.includes('Battery')}))}catch{}
}
export function traces(n,l,pickup,state){
 visit++
 const end=prior?.frames.findLast(f=>f[0]===n)
 if(!end)return []
 const footage=prior.frames.filter(f=>f[8]===end[8])
 l.doors.forEach((d,i)=>{
 if(end[7]>>i&1&&!d.blocked){
 d.open=true;d.v=1
 for(const m of d.leaves){m.leaf.position.copy(m.p).add(m.dir);m.body.setTranslation(m.leaf.position)}
 }
 })
 if(prior.frames.at(-1)===end&&prior.cell&&!state.has('salvage')){
 pickup('Battery',end[1],end[2],.08,{set taken(v){if(v)state.add('salvage')}})
 }
 return footage
}
export function playback(clip,t,actor,camera,doors){
 const time=t/.15%clip.length,i=Math.floor(time),a=clip[i],b=clip[Math.min(i+1,clip.length-1)]
 const f=time-i,mix=k=>T.MathUtils.lerp(a[k],b[k],f)
 const angle=k=>a[k]+Math.atan2(Math.sin(b[k]-a[k]),Math.cos(b[k]-a[k]))*f
 actor.position.set(mix(1),0,mix(2));actor.rotation.y=angle(3)
 actor.walk(angle(4),mix(5),mix(6),0,1)
 const x=a[1],z=a[2],wing=z< -36,room=z> -12&&Math.abs(x)>2.2
 camera.position.set(wing?x+1:room?Math.sign(x)*6.5:z< -12?x+1:1.45,2.86,room?Math.sign(z)*3.6:z>9?7:z+2.4)
 camera.lookAt(actor.position.x,1,actor.position.z)
 doors.forEach((d,j)=>d.leaves.forEach(m=>m.leaf.position.copy(m.p).addScaledVector(m.dir,a[7]>>j&1)))
}
