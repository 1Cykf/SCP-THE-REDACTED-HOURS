import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 await p.route('**/main.js*',r=>r.fulfill({contentType:'text/javascript',body:'/* test */'}))
 await p.goto('http://localhost:5173')
 await p.evaluate(async()=>{
 const R=(await import('/node_modules/.vite/deps/@dimforge_rapier3d-compat.js')).default
 await R.init()
 const {build}=await import('/world.js'),{cam}=await import('/render.js')
 const api=await import('/survival.js'),l=build(1,R)
 api.setup(l,1,R);l.world.step();cam.position.set(0,1.63,8)
 const frame=()=>api.update(.1,new Set(),cam.position.clone().setScalar(0),0,0)
 api.hot('KeyJ');api.hot('KeyN')
 for(let i=0;i<150;i++){l.world.step();frame()}
 if(!l.items.some(o=>o.label==='Take Battery'&&o.p.y<.1))throw Error('Cell failed to land')
 for(let i=0;i<500;i++){if(i===300)api.noiseAt(1);frame()}
 if(!localStorage.getItem('site08.lastShift.1'))throw Error('No recording')
 })
 await p.reload()
 await p.evaluate(async()=>{
 const R=(await import('/node_modules/.vite/deps/@dimforge_rapier3d-compat.js')).default
 await R.init()
 const {build}=await import('/world.js'),{cam}=await import('/render.js')
 const api=await import('/survival.js'),l=build(1,R)
 api.setup(l,1,R);l.world.step();cam.position.set(0,1.63,8)
 const use=name=>l.items.find(o=>o.label===name).action()
 use('Previous shift')
 api.update(.1,new Set(),cam.position.clone().setScalar(0),0,0)
 api.intercept()
 use('Break glass');use('Break tube');use('6 A')
 if(l.unsealed())throw Error('Short circuit')
 use('18 A')
 if(!l.unsealed())throw Error('Locked bus')
 use('Erase master')
 if(!localStorage.getItem('site08.endings').includes('EXPUNGED'))throw Error('Ending')
 })
 console.log('Throw, death, reload, footage, glass, bus and ending passed')
}finally{await b.close()}
