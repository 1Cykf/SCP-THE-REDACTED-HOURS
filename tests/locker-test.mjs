import {chromium} from 'playwright'
import {fakePointer} from './pointer.mjs'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:960,height:540}})
 p.on('pageerror',e=>{console.log(e.message);process.exitCode=1})
 await fakePointer(p)
 await p.route('**/src/main.js*',async r=>{const x=await r.fetch();await r.fulfill({response:x,body:await x.text()+'\n;window.t={cam,get level(){return level},stand(x,z){body.setTranslation({x,y:.91,z},true);prev.copy(body.translation())}}'})})
 await p.goto('http://localhost:5173')
 await p.waitForSelector('#actions button')
 await p.selectOption('#quality','High',{force:true})
 await p.click('#actions button')
 await p.waitForFunction(()=>menu.hidden)
 const total=await p.evaluate(()=>t.level.items.filter(i=>i.hinge).length)
 if(total!==12)throw Error('Expected 12 hiding lockers, found '+total)
 const prompt=text=>p.waitForSelector(`#focus:not([hidden]) span:text("${text}")`,{timeout:6000})
 const press=async()=>{await p.mouse.down();await p.waitForTimeout(80);await p.mouse.up()}
 for(let k=0;k<total;k++){
  await p.evaluate(k=>{
   const i=t.level.items.filter(i=>i.hinge)[k],turn=i.hinge.parent.rotation.y,out={x:Math.sin(turn),z:Math.cos(turn)}
   window.item=i;window.out=out;window.gap=()=>(t.cam.position.x-i.p.x)*out.x+(t.cam.position.z-i.p.z)*out.z
   t.stand(i.p.x+out.x*.75,i.p.z+out.z*.75)
   window.face=()=>t.cam.rotation.set(-.25,turn,0);face()
  },k)
  await p.waitForTimeout(300) // Or the last locker's prompt is still up, and gets the click.
  await prompt('Open locker').catch(async e=>{await p.screenshot({path:'tests/screenshots/locker-fail.png'});throw Error('Locker '+k+' '+JSON.stringify(await p.evaluate(()=>[t.cam.position,t.cam.rotation.y,item.p,item.label,item.open]))+e.message)})
  if(k%4)continue
  await press();await prompt('Hide').catch(async e=>{throw Error('No Hide at '+k+' '+JSON.stringify(await p.evaluate(()=>[t.cam.position,t.cam.rotation.y,item.p,item.label,item.open,menu.hidden]))+e.message)});await p.waitForTimeout(700)
  if(!await p.evaluate(()=>item.hinge.rotation.y>1))throw Error('Door did not swing open')
  if(k===4)await p.screenshot({path:'tests/screenshots/locker-open.png'})
  await press();await p.waitForTimeout(1500)
  if(!await p.evaluate(()=>item.hinge.rotation.y<.1))throw Error('Door stayed open while hiding')
  const facing=await p.evaluate(()=>({out:-Math.sin(t.cam.rotation.y)*out.x-Math.cos(t.cam.rotation.y)*out.z,deep:-gap()}))
  if(facing.out<.95||facing.deep<.2)throw Error('Not inside facing out '+JSON.stringify(facing))
  if(k===4)await p.screenshot({path:'tests/screenshots/locker-hidden.png'})
  await press();await p.waitForTimeout(1100)
  if(!await p.evaluate(()=>gap()>.4))throw Error('Did not step out')
  await p.evaluate(()=>face());await prompt('Open locker')
 }
 await p.evaluate(()=>{const i=t.level.items.find(i=>i.label==='Hide under desk');window.desk=i;t.stand(i.p.x-Math.sign(i.p.x)*.9,i.p.z);t.cam.rotation.set(-.85,-Math.sign(i.p.x)*Math.PI/2,0)})
 await prompt('Hide');await press();await p.waitForTimeout(1500)
 await p.screenshot({path:'tests/screenshots/desk-hidden.png'})
 if(!await p.evaluate(()=>t.cam.position.y<.7))throw Error('Not under the desk')
 await press()
 console.log('All',total,'lockers reachable; opened, hid and left')
}finally{await b.close()}
