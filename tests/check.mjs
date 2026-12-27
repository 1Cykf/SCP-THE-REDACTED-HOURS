import {chromium} from 'playwright'
import {fakePointer} from './pointer.mjs'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:800,height:450}})
p.on('pageerror',e=>console.log(e.message))
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(-500))})
await fakePointer(p)
await p.goto('http://localhost:5173')
await p.waitForSelector('button',{timeout:20000})
await p.selectOption('select','Low')
await p.click('button')
await p.keyboard.press('p')
await p.keyboard.down('w')
await p.keyboard.down('Shift')
await p.waitForFunction(()=>hint.textContent.includes('lift'),null,{timeout:30000})
await p.keyboard.up('w')
console.log(await p.locator('body').innerText())
await p.screenshot({path:'tests/screenshots/test.png'})
await p.keyboard.press('e')
await p.getByText('D / Heavy containment').click()
await p.waitForFunction(()=>hud.textContent.includes('HEAVY'))
console.log(await p.locator('body').innerText())
}finally{await b.close()}
