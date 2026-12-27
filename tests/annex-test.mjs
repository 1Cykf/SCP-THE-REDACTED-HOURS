import {chromium} from 'playwright'
import {fakePointer} from './pointer.mjs'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:960,height:540}})
 p.on('pageerror',e=>console.log(e.message))
 await fakePointer(p)
 await p.goto('http://localhost:5173')
 await p.waitForSelector('#actions button')
 await p.selectOption('#quality','Low',{force:true})
 await p.click('#actions button')
 await p.evaluate(async()=>window.camera=(await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/render.js')).name)).cam)
 await p.keyboard.down('Shift')
 async function move(key,axis,value,sign){
 await p.keyboard.down(key)
 // Let go inside the page. A busy computer can take metres of sprinting to hear back from here.
 await p.evaluate(([k,a,v,s])=>new Promise(done=>{(function look(){
 if(camera.position[a]*s<v*s)return requestAnimationFrame(look)
 dispatchEvent(new KeyboardEvent('keyup',{code:'Key'+k.toUpperCase()}));done()})()}),[key,axis,value,sign])
 await p.keyboard.up(key)
 console.log(await p.evaluate(()=>camera.position.toArray()))
 }
 await move('w','z',-13.6,-1)
 await move('a','x',-10.4,-1)
 await p.screenshot({path:'tests/screenshots/annex.png'})
 await move('w','z',-33.15,-1)
 await move('d','x',-.5,1)
 await p.keyboard.up('Shift')
 await p.waitForSelector('#focus:not([hidden]) span:text("Lift")',{timeout:4000})
 await p.keyboard.press('m')
 await p.waitForSelector('canvas[width="1800"]')
 await p.screenshot({path:'tests/screenshots/annex-map.png'})
 await p.keyboard.press('m')
 await p.waitForSelector('canvas[width="1800"]',{state:'hidden'})
 await p.keyboard.down('r')
 await p.waitForSelector('.terminal #actions button')
 await p.keyboard.up('r')
 await p.getByText('D / Heavy containment').click()
 await p.waitForFunction(()=>hud.textContent.includes('HEAVY'))
 console.log(await p.evaluate(()=>[hud.textContent,camera.position.toArray()]))
}finally{await b.close()}
