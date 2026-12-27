// Headless Chrome still grabs the real mouse when a page locks the pointer.
// Pretend instead, so running the tests never moves the developer's cursor.
export const fakePointer=page=>page.addInitScript(()=>{
 let held=null
 const set=el=>{held=el;setTimeout(()=>document.dispatchEvent(new Event('pointerlockchange')))}
 Object.defineProperty(Document.prototype,'pointerLockElement',{configurable:true,get:()=>held})
 Element.prototype.requestPointerLock=function(){set(this);return Promise.resolve()}
 Document.prototype.exitPointerLock=()=>set(null)
})
