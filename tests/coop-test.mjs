import {chromium} from 'playwright'
import {fakePointer} from './pointer.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
 const pages=[],errors=[]
 for(let i=0;i<4;i++){
  const p=await (await b.newContext({viewport:{width:800,height:500}})).newPage();pages.push(p)
  p.on('pageerror',e=>errors.push('P'+(i+1)+' '+e.message))
  await p.addInitScript(()=>{
   window.channels=[];window.pcs=[];window.heard={}
   const watch=c=>{channels.push(c);c.addEventListener('message',e=>{const d=JSON.parse(e.data);if(d.p)heard[d.id??'raw']=d})}
   const RTC=window.RTCPeerConnection
   window.RTCPeerConnection=class extends RTC{
    constructor(o){super(o);pcs.push(this);this.addEventListener('datachannel',e=>watch(e.channel))}
    createDataChannel(...a){const c=super.createDataChannel(...a);watch(c);return c}
   }
   window.mod=name=>import(performance.getEntriesByType('resource').find(e=>e.name.includes('/'+name+'.js')).name)
  })
  await fakePointer(p)
  await p.goto('http://localhost:5173')
  await p.waitForSelector('#actions button',{timeout:60000})
  await p.selectOption('#quality','Low',{force:true})
 }
 const [host,...guests]=pages
 const seed=p=>p.evaluate(async()=>(await mod('shift')).run.seed)
 const play=async p=>{await p.bringToFront();await p.click('#actions button');await p.waitForFunction(()=>document.pointerLockElement&&menu.hidden)}
 const pause=async p=>{await p.evaluate(()=>document.exitPointerLock());await p.waitForFunction(()=>!menu.hidden);await p.waitForTimeout(1500)}
 const out='#squad textarea[readonly]',into='#squad textarea:not([readonly])'
 const signal=async p=>{await p.waitForFunction(s=>document.querySelector(s).value.length>0,out);return p.inputValue(out)}
 const linked=(p,k)=>p.waitForFunction(k=>document.querySelector('nav').textContent.includes('Linked '+k+'/4'),k,{timeout:45000})
 const panel=p=>p.locator('nav button').first().click()
 const join=async p=>{
  await host.click('#offer');await p.fill(into,await signal(host));await p.click('#answer')
  await host.fill(into,await signal(p));await host.click('#accept')
 }
 assert.equal(await host.locator('#actions button').first().textContent(),'Start co-op')
 await play(host);await host.waitForTimeout(1000);await pause(host)
 console.log('Host started alone')
 await play(guests[0]);await pause(guests[0])
 for(const p of pages)await panel(p)
 for(const [i,p] of guests.entries()){await join(p);await linked(host,i+2);await linked(p,i+2)}
 for(const p of pages)await linked(p,4)
 console.log('Four players linked')

 await host.click('#offer')
 await host.waitForFunction(()=>linkStatus.value.includes('full'))
 assert.equal(await host.evaluate(()=>pcs.length),3)
 await guests[0].click('#offer')
 await guests[0].waitForFunction(()=>linkStatus.value.includes('Only the host'))
 console.log('Fifth player refused')

 await guests[0].click('#voice')
 await guests[0].waitForFunction(()=>document.querySelector('#voice').textContent==='Disable mic')
 for(const p of pages)await p.click('#squad form button')
 for(const p of [host,guests[1],guests[2],guests[0]])await play(p)
 const seeds=await Promise.all(pages.map(seed));assert.equal(new Set(seeds).size,1)
 await guests[2].waitForFunction(()=>heard[0]&&heard[1]&&heard[2])
 await guests[0].waitForFunction(()=>heard[0]&&heard[2]&&heard[3])
 console.log('Same facility, movement relayed between guests')

 await guests[0].keyboard.down('y')
 // Players 1, 3 and 4 must all hear player 2, and nobody else.
 for(const p of [host,guests[1],guests[2]]){
  const levels=await p.evaluate(async()=>{
   const {net}=await mod('link'),peak=[0,0,0,0]
   for(let t=0;t<300&&(t<40||peak[1]<.1);t++){
    peak.forEach((v,id)=>peak[id]=Math.max(v,net.remoteLevel(id)))
    await new Promise(r=>setTimeout(r,40))
   }
   return peak
  })
  assert.ok(levels[1]>.1&&levels.every((v,id)=>id===1||v<.05),'voice levels '+levels)
 }
 await guests[0].keyboard.up('y')
 console.log('Voice relayed on the speaker\'s own lane')

 for(const p of guests)await pause(p)
 const spot=await host.evaluate(async()=>{const {cam}=await mod('render');return {x:cam.position.x,z:cam.position.z,f:-Math.cos(cam.rotation.y)}})
 // Hold three teammates in view. Player 3 is down, directly ahead.
 for(const [i,p] of guests.entries())await p.evaluate(({i,spot})=>{
  const d={n:1,p:[spot.x+[-.8,0,.8][i],0,spot.z+spot.f*[2.4,1.3,2.4][i]],y:spot.f<0?Math.PI:0,phase:0,speed:0,low:i===1?1:0,side:0,forward:0,flags:[],id:0}
  if(i===1)d.down=4321
  window.pump=setInterval(()=>channels[0].send(JSON.stringify(d)),100)
 },{i,spot})
 await host.bringToFront();if(!await host.evaluate(()=>menu.hidden))await play(host)
 await host.waitForTimeout(1200)
 await host.screenshot({path:'tests/screenshots/coop-four.png'})
 await host.evaluate(async()=>{const {cam}=await mod('render');cam.rotation.x=-Math.atan(.8/1.3)})
 await host.waitForFunction(()=>document.querySelector('#focus span').textContent==='Revive',null,{timeout:10000})
 await host.keyboard.down('r')
 await guests[1].waitForFunction(()=>heard[0].aid===4321,null,{timeout:10000})
 await host.keyboard.up('r')
 console.log('Teammate revived, sender identity enforced by host')
 for(const p of guests)await p.evaluate(()=>clearInterval(pump))

 await host.evaluate(async()=>{(await mod('shift')).run.missing=true})
 for(const p of guests){await play(p);await p.waitForFunction(async()=>(await mod('shift')).run.missing,null,{timeout:15000})}
 console.log('Everyone crossed the hour')

 await guests[1].close()
 for(const p of [host,guests[0],guests[2]])await linked(p,3)
 await pause(host);await panel(host);await host.click('#offer');await signal(host)
 assert.equal(JSON.parse(await host.inputValue(out)).slot,2)
 console.log('Departed player freed their slot')
 await host.close()
 for(const p of [guests[0],guests[2]])await p.waitForFunction(()=>document.querySelector('nav').textContent.includes('Invite players'),null,{timeout:45000})
 console.log('Host left, guests carry on alone')
 assert.deepEqual(errors,[])
}finally{await b.close()}
