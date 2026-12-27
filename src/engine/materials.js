import * as T from 'three'
export function canvas(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'))
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function texData(size,data,srgb=false){
 const t=new T.DataTexture(data,size,size,T.RGBAFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
 t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8
 t.needsUpdate=true;return t
}
// Seamless periodic 2D FBM noise (size must be power of two).
function makeNoise(period,seed){
 const p=new Float32Array(period*period)
 let s=seed>>>0
 const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}
 for(let i=0;i<p.length;i++)p[i]=rnd()
 const mask=period-1
 return (x,y)=>{
  const fx=x*period,fy=y*period
  const x0=Math.floor(fx)&mask,y0=Math.floor(fy)&mask
  const x1=(x0+1)&mask,y1=(y0+1)&mask
  const tx=fx-Math.floor(fx),ty=fy-Math.floor(fy)
  const ux=tx*tx*(3-2*tx),uy=ty*ty*(3-2*ty)
  const a=p[y0*period+x0],b=p[y0*period+x1],c=p[y1*period+x0],d=p[y1*period+x1]
  return (a*(1-ux)+b*ux)*(1-uy)+(c*(1-ux)+d*ux)*uy
 }
}
function surface(color,metalness,roughness,kind='metal',seed=1){
 const N=512
 const n1=makeNoise(8,seed*17+3),n2=makeNoise(16,seed*31+7),n3=makeNoise(32,seed*53+11),n4=makeNoise(64,seed*97+19)
 const fbm=(u,v)=>n1(u,v)*.45+n2(u,v)*.28+n3(u,v)*.17+n4(u,v)*.10
 const height=new Float32Array(N*N)
 const alb=new Uint8Array(N*N*4)
 const rgh=new Uint8Array(N*N*4)
 const nrm=new Uint8Array(N*N*4)
 // Texture bytes are sRGB, while T.Color holds linear values.
 const base=new T.Color(color).convertLinearToSRGB()
 const br=base.r*255,bg=base.g*255,bb=base.b*255
 let s=seed*7919+13
 const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}

 for(let y=0;y<N;y++){
  const v=y/N
  for(let x=0;x<N;x++){
   const u=x/N,idx=y*N+x,p=idx*4
   const f=fbm(u,v),micro=n4((u*3)%1,(v*3)%1)
   let h=f*.5+micro*.25,al=1,r=roughness

   if(kind==='panel'){
    const seam=Math.min(Math.abs((u*2)%1-.5),.5)<.006||v<.006||v>.994
    h=seam?.3:.7+micro*.04
    al=(seam?.72:.97+micro*.03)*(1-f*.05)
    r=seam?.95:roughness*(.94+f*.08)
   }else if(kind==='floor'){
    const joint=(Math.abs((u*2)%1-.5)<.005)||(Math.abs((v*2)%1-.5)<.005)
    const damp=Math.max(0,Math.min(1,(f-.52)/.3))
    const grit=micro*.28+rnd()*.07
    h=(joint?.20:.64+grit*.24)*(1-damp*.35)
    al=(joint?.66:.91+grit*.09)*(1-damp*.08)
    r=joint?.95:Math.max(.36,roughness*(1-damp*.54))
   }else{
    const brush=n4((u*.5)%1,(v*6)%1)*.55+n3(u,(v*4)%1)*.45
    const seam=u<.012||u>.988||v<.012||v>.988
    const smudge=Math.max(0,n1(u,v)-.54)
    h=(seam?.25:.68+brush*.22)-smudge*.18
    al=(seam?.74:.94+brush*.06)*(1-smudge*.08)
    r=Math.min(1,roughness*(.78+brush*.34+smudge*.42))
   }

   height[idx]=h
   alb[p]=Math.min(255,Math.max(0,Math.round(br*al)))
   alb[p+1]=Math.min(255,Math.max(0,Math.round(bg*al)))
   alb[p+2]=Math.min(255,Math.max(0,Math.round(bb*al)))
   alb[p+3]=255
   const rvByte=Math.min(255,Math.max(12,Math.round(r*255)))
   rgh[p]=rgh[p+1]=rgh[p+2]=rvByte;rgh[p+3]=255
  }
 }

 const strength=kind==='panel'?1.6:kind==='floor'?1.6:1.1
 const mask=N-1
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const xm=(x-1)&mask,xp=(x+1)&mask,ym=(y-1)&mask,yp=(y+1)&mask
  const dx=(height[y*N+xp]-height[y*N+xm])*strength
  const dy=(height[yp*N+x]-height[ym*N+x])*strength
  const inv=1/Math.hypot(dx,dy,1)
  const p=(y*N+x)*4
  nrm[p]=Math.round((-dx*inv*.5+.5)*255)
  nrm[p+1]=Math.round((-dy*inv*.5+.5)*255)
  nrm[p+2]=Math.round((inv*.5+.5)*255)
  nrm[p+3]=255
 }

 return new T.MeshStandardMaterial({
  color:0xffffff,
  map:texData(N,alb,true),
  roughness:1,
  roughnessMap:texData(N,rgh,false),
  normalMap:texData(N,nrm,false),
  normalScale:new T.Vector2(.5,.5),
  metalness,
  envMapIntensity:kind==='floor'?1.15:metalness>.4?1.1:.65
 })
}

export const steel=surface(0x98a3a9,.34,.42,'metal',1)
export const dark=surface(0x3c454c,.26,.6,'metal',2)
export const wall=surface(0xb3bab8,.02,.74,'panel',3)
export const floor=surface(0x6c7174,.05,.55,'floor',4)
export const pipe=surface(0x5e8791,.22,.48,'metal',5)
export const white=surface(0xced4d4,.04,.5,'metal',6)
export const stripe=surface(0xb3322b,.08,.52,'metal',7)
export const armor=surface(0x8b979e,.3,.5,'metal',8)

export const edgeShade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,512,c=>{
 const g=c.createLinearGradient(0,0,0,512)
 for(const [y,a] of [[0,.34],[.11,.1],[.30,0],[.70,0],[.93,.12],[1,.34]])g.addColorStop(y,'rgba(12,10,9,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,256,512)
})})
export const glow=color=>new T.MeshBasicMaterial({color})
export const lamp=glow(0xdfffff),amber=glow(0xff9933),red=glow(0xff2020)
export const glass=new T.MeshPhysicalMaterial({color:0x5a8e96,transparent:true,opacity:.26,roughness:.14,metalness:.2,reflectivity:.9,clearcoat:1,clearcoatRoughness:.12})
const labels=new Map()
export function sign(text){
 if(!labels.has(text))labels.set(text,new T.MeshBasicMaterial({map:canvas(768,144,c=>{
  const bg=c.createLinearGradient(0,0,0,144)
  bg.addColorStop(0,'#0c1b22');bg.addColorStop(.5,'#081318');bg.addColorStop(1,'#050d11')
  c.fillStyle=bg;c.fillRect(0,0,768,144)
  c.strokeStyle='#233a42';c.lineWidth=4;c.strokeRect(2,2,764,140)
  c.fillStyle='#ffb451';c.fillRect(14,14,9,116)
  c.fillStyle='#d4f3ef';c.font='bold 56px monospace';c.fillText(text,42,93,690)
  c.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<144;y+=4)c.fillRect(0,y,768,1)
  c.fillStyle='rgba(255,255,255,.08)'
  for(const [sx,sy] of [[24,18],[744,18],[24,126],[744,126]]){c.beginPath();c.arc(sx,sy,4,0,Math.PI*2);c.fill()}
 })}))
 return labels.get(text)
}
