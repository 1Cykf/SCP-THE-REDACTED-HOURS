import {chromium} from 'playwright'
import {fakePointer} from './pointer.mjs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 page.on('pageerror',e=>console.error(e.message))
 await fakePointer(page)
 await page.goto('http://localhost:5173')
 await page.waitForSelector('#actions button')
 await page.selectOption('#quality','Medium',{force:true})
 await page.click('#actions button')
 await page.waitForTimeout(7800)
 await page.screenshot({path:'tests/screenshots/hall.png'})
 for(let i=0;i<2;i++){
 await page.keyboard.press('Space')
 await page.waitForTimeout(650)
 }
 await page.screenshot({path:'tests/screenshots/haunting.png'})
}finally{await browser.close()}
