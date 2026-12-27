import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.route('**/main.js*',r=>r.fulfill({contentType:'text/javascript',body:'/* isolated scenario test */'}))
 await p.goto('http://localhost:5173')
 const problems=await p.evaluate(async()=>{
  const R=(await import('/node_modules/.vite/deps/@dimforge_rapier3d-compat.js')).default
  await R.init()
  const {build,SPAN}=await import('/src/world/world.js')
  const survival=await import('/src/game/survival.js')
  const out=[],step=.25,body=new R.Capsule(.57,.32),still={x:0,y:0,z:0,w:1}
  for(let n=0;n<7;n++){
   const l=build(n,R);survival.setup(l,n,R)
   for(const d of l.doors)for(const m of d.leaves)l.world.removeCollider(m.body,true)
   l.world.step()
   const seen=new Set(['0,36']),queue=[[0,36]]
   while(queue.length){
    const [i,j]=queue.pop()
    for(const [a,c] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
     const x=a*step,z=c*step,key=a+','+c
     if(seen.has(key)||Math.abs(x)>SPAN||z>12||z<-12)continue
     // Sector E has a crawl duct across the corridor.
     if(n!==4||Math.abs(x)>.9||Math.abs(z)>3.9)if(l.world.intersectionWithShape({x,y:.96,z},still,body))continue
     seen.add(key);queue.push([a,c])
    }
   }
   const spots=[...seen].map(k=>k.split(',').map(v=>v*step))
   for(const s of [-1,1])for(const z of [-6,6]){
    const area=spots.filter(q=>q[0]*s>3&&q[1]*z>0).length*step*step
    if(area<55)out.push('ABCDEFG'[n]+' room '+s+','+z+' only '+area.toFixed(1)+' m2 walkable')
   }
   for(const item of l.items)if(item.p.z>-12&&item.p.x<30&&!/Revive/.test(item.label)&&!item.disabled?.()){
    if(!spots.some(q=>Math.hypot(q[0]-item.p.x,1.63-item.p.y,q[1]-item.p.z)<(item.range??1.85)))out.push('ABCDEFG'[n]+' cannot reach '+item.label+' '+[item.p.x,item.p.z].map(v=>v.toFixed(1)))
   }
   l.world.free()
  }
  return out
 })
 assert.deepEqual(problems,[])
 console.log('Every room and control is reachable')
}finally{await b.close()}
