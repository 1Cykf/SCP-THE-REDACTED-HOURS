import * as T from 'three'
export function canvas(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'))
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function surface(color,metalness,roughness,tile=false){
 const map=canvas(1024,1024,c=>{
 c.fillStyle='#bbb';c.fillRect(0,0,1024,1024)
 for(let s=4;s<=1024;s*=2){
 let p=document.createElement('canvas');p.width=p.height=s
 let g=p.getContext('2d'),a=g.createImageData(s,s)
 for(let i=0;i<a.data.length;i+=4){a.data[i]=a.data[i+1]=a.data[i+2]=Math.random()*255;a.data[i+3]=255}
 g.putImageData(a,0,0);c.globalAlpha=tile?.026:.064;c.drawImage(p,0,0,1024,1024)}
 for(let i=0;i<1500;i++){c.fillStyle=i%2?'white':'black';c.fillRect(Math.random()*1024,Math.random()*1024,Math.random()*65,.7)}
 if(tile){
 for(let row=0;row<10;row++)for(let col=-1;col<5;col++){
 const x=(col+(row%2)*.5)*204.8,y=row*102.4
 c.globalAlpha=.08;c.fillStyle=Math.random()<.5?'#777':'#eee';c.fillRect(x,y,204.8,102.4)
 c.globalAlpha=.64;c.strokeStyle='#777775';c.lineWidth=2.6;c.strokeRect(x,y,204.8,102.4)
 c.globalAlpha=.55;c.strokeStyle='#faf9f4';c.lineWidth=1.5
 c.beginPath();c.moveTo(x+2,y+100);c.lineTo(x+2,y+2);c.lineTo(x+203,y+2);c.stroke()
 }
 }else{c.globalAlpha=.55;c.strokeStyle='#212629';c.lineWidth=3;c.strokeRect(0,0,1024,1024)}
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const data=map.clone();data.colorSpace=T.NoColorSpace
 return new T.MeshStandardMaterial({color,map,metalness,roughness,roughnessMap:data,bumpMap:data,bumpScale:.015})
}
export const steel=surface(0xbac5ca,.76,.59),dark=surface(0x48525a,.55,.85),wall=surface(0xe1e6e3,.18,.97,true),floor=surface(0x778992,.36,.46),rust=surface(0xaa5431,.65,.89),white=surface(0xfaffff,.3,.72)
export const stripe=surface(0x871b16,.15,.68),armor=surface(0xaca29d,.42,.85)
floor.color.setHex(0x414044)
floor.roughness=.92
floor.metalness=.16
wall.metalness=.04
wall.roughness=.91
wall.bumpScale=.034
wall.map.anisotropy=wall.bumpMap.anisotropy=8
export const edgeShade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,512,c=>{
 const g=c.createLinearGradient(0,0,0,512)
 for(const [y,a] of [[0,.86],[.13,.2],[.31,0],[.72,.02],[.95,.34],[1,.8]])g.addColorStop(y,'rgba(19,14,12,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,256,512)
 c.fillStyle='rgba(34,25,20,.09)'
 for(let i=0;i<450;i++)c.fillRect(Math.random()*256,512-Math.random()**3*94,Math.random()*2,Math.random()*5)
})})
export const glow=color=>new T.MeshBasicMaterial({color})
export const lamp=glow(0xdfffff),amber=glow(0xff9933),red=glow(0xff2020),glass=new T.MeshStandardMaterial({color:0x609ba2,transparent:true,opacity:.28,roughness:.12,metalness:.6})
const labels=new Map()
export function sign(text){
 if(!labels.has(text))labels.set(text,new T.MeshBasicMaterial({map:canvas(768,144,c=>{
 c.fillStyle='#0a171e';c.fillRect(0,0,768,144);c.fillStyle='#ffb451';c.fillRect(12,12,9,120);c.fillStyle='#d4f3ef';c.font='bold 58px monospace';c.fillText(text,44,94,690)
 })}))
 return labels.get(text)
}
