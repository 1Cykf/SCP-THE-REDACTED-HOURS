import {chromium} from 'playwright'
import {fakePointer} from './pointer.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
 const [p,q]=await Promise.all([b.newPage({viewport:{width:900,height:540}}),b.newPage({viewport:{width:720,height:480}})])
 const errors=[]
 await Promise.all([p,q].map(async page=>{
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
 const RTC=window.RTCPeerConnection
 window.RTCPeerConnection=class extends RTC{constructor(opts){super(opts);window.testPeer=this}}
 })
 await fakePointer(page)
 await page.goto('http://localhost:5173')
 await page.waitForSelector('#actions button',{timeout:60000})
 await page.selectOption('#quality','Low',{force:true})
 await page.getByRole('button',{name:'Invite players'}).click()
 }))
 await p.click('#offer')
 async function signal(a,d){
 await a.waitForFunction(()=>document.querySelector('#squad textarea[readonly]').value.length>0)
 await d.fill('#squad textarea:not([readonly])',await a.inputValue('#squad textarea[readonly]'))
 }
 await signal(p,q);await q.click('#answer');await signal(q,p);await p.click('#accept')
 await p.waitForFunction(()=>testPeer.connectionState==='connected'&&document.querySelector('nav').textContent.toLowerCase().includes('linked'),null,{timeout:45000}).catch(async e=>{
 for(const page of [p,q])console.log(await page.evaluate(()=>[window.testPeer?.connectionState,window.testPeer?.iceConnectionState,document.querySelector('#squad output')?.value]))
 throw e})
 console.log('Data channel connected')
 await p.click('#voice')
 await p.waitForFunction(()=>document.querySelector('#voice').textContent==='Disable mic')
 await p.click('#squad form button')
 await p.click('#actions button')
 await p.waitForFunction(()=>document.pointerLockElement!==null)
 await p.keyboard.down('y')
 await p.waitForFunction(()=>testPeer.getSenders()[0].track.enabled)
 await q.waitForFunction(async()=>Array.from((await testPeer.getStats()).values()).some(r=>r.type==='inbound-rtp'&&r.kind==='audio'&&r.totalAudioEnergy>0))
 await p.keyboard.up('y')
 await p.waitForFunction(()=>!testPeer.getSenders()[0].track.enabled)
 console.log('Synthetic audio received and push-to-talk muted')
 await q.close()
 await p.evaluate(async()=>{
 const mod=async name=>import(performance.getEntriesByType('resource').find(e=>e.name.includes('/'+name+'.js')).name)
 const {save}=await mod('shift')
 save({n:1,items:['Badge 1','Battery'],clock:57,battery:90,alert:0,flags:[],supplies:[],drops:[]})
 })
 await p.reload()
 await p.selectOption('#quality','Medium',{force:true})
 await p.getByText('Continue',{exact:true}).click()
 await p.waitForFunction(()=>hud.textContent.includes('LIGHT CONTAINMENT'))
 await p.waitForFunction(()=>document.querySelector('#focus span').textContent==='CCTV')
 await p.keyboard.down('r')
 await p.waitForTimeout(4800)
 await p.keyboard.up('r')
 await p.screenshot({path:'tests/screenshots/security-replay.png'})
 await p.waitForTimeout(3400)
 await p.screenshot({path:'tests/screenshots/second-camera.png'})
 await p.keyboard.press('r')
 await p.keyboard.down('h')
 await p.waitForTimeout(600)
 await p.screenshot({path:'tests/screenshots/timepiece.png'})
 assert.deepEqual(errors,[])
 console.log('Checkpoint loaded and hour shifted')
}finally{await b.close()}
