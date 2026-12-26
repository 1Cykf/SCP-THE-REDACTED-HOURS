import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const [p,q]=await Promise.all([b.newPage({viewport:{width:900,height:540}}),b.newPage({viewport:{width:720,height:480}})])
 const errors=[]
 await Promise.all([p,q].map(async page=>{
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://localhost:5173')
 await page.waitForSelector('#actions button',{timeout:60000})
 await page.selectOption('#quality','Low',{force:true})
 await page.getByText('Co-op',{exact:true}).click()
 }))
 await p.click('#offer')
 async function signal(a,d){
 await a.waitForFunction(()=>document.querySelector('#squad textarea[readonly]').value.length>0)
 await d.fill('#squad textarea:not([readonly])',await a.inputValue('#squad textarea[readonly]'))
 }
 await signal(p,q);await q.click('#answer');await signal(q,p);await p.click('#accept')
 await p.waitForFunction(()=>document.querySelector('nav').innerText.toLowerCase().includes('linked'))
 console.log('Data channel connected')
 await q.close()
 await p.click('#squad form button')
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
 await p.waitForTimeout(3100)
 await p.keyboard.up('r')
 await p.screenshot({path:'security-replay.png'})
 await p.keyboard.press('r')
 await p.keyboard.down('h')
 await p.waitForTimeout(600)
 await p.screenshot({path:'timepiece.png'})
 assert.deepEqual(errors,[])
 console.log('Checkpoint loaded and hour shifted')
}finally{await b.close()}
