import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 await p.route('**/main.js*',r=>r.fulfill({contentType:'text/javascript',body:'/* isolated scenario test */'}))
 await p.goto('http://localhost:5173')
 await p.evaluate(async()=>{
 const R=(await import('/node_modules/.vite/deps/@dimforge_rapier3d-compat.js')).default
 await R.init()
 const {build}=await import('/src/world/world.js')
 const {cam}=await import('/src/engine/render.js')
 const levels=Array.from({length:7},(_,i)=>build(i,R))
 const chase=await import('/src/game/survival.js?route=chase')
 const hall=build(1,R)
 chase.setup(hall,1,R);hall.world.step()
 cam.position.set(0,1.63,8)
 const still=cam.position.clone().setScalar(0)
 for(let i=0;i<500;i++){
 if(i===300)chase.noiseAt(1)
 chase.update(.1,new Set(),still,0,0)
 }
 if(!document.body.textContent.includes('SIGNAL LOST'))throw Error('Missing capture')
 const scenarios=[
 [[4,'Reset breaker'],[5,'Take Badge 5'],[0,'Gate A']],
 [[4,'duct'],[6,'Gate B']],
 [[4,'Reset breaker'],[5,'Rescue beacon']],
 [[4,'Reset breaker'],[2,'Containment relay'],[3,'Containment relay']],
 [[1,'Read incident log'],[5,'Archive']],
 levels.map((_,i)=>[i,'Isolate'])]
 for(const [index,steps] of scenarios.entries()){
 const api=await import('/src/game/survival.js?route='+index)
 for(const [i,label] of steps){
 const original=levels[i],level={...original,items:original.items.map(o=>({...o}))}
 api.setup(level,i,R)
 if(label==='duct'){
 for(const z of [-3,0,4]){
 cam.position.set(0,1,z);api.update(.016,new Set(),cam.position.clone().setScalar(0),1,0)
 }
 }else{
 const item=level.items.find(o=>o.label.startsWith(label))
 if(!item)throw Error('No '+label)
 item.action()
 }
 }
 }
 })
 const result=await p.evaluate(()=>JSON.parse(localStorage.getItem('site08.endings')))
 console.log(result)
 assert.equal(result.length,6)
}finally{await browser.close()}
