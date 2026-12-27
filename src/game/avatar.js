import * as T from 'three'
import {watch,run as shift} from './shift.js'
import {canvas} from '../engine/materials.js'
import {fuse} from '../engine/fuse.js'
import {grip} from '../engine/interaction.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const weave=canvas(256,256,c=>{
 const img=c.createImageData(256,256),d=img.data
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const tw=((x+y)%4<2?22:-12)+((x%8===0||y%8===0)?-10:8)
  const v=T.MathUtils.clamp(146+tw+(Math.random()-.5)*46,0,255)
  const i=(y*256+x)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255
 }
 c.putImageData(img,0,0)
})
weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.anisotropy=4

const skinBump=canvas(256,256,c=>{
 const img=c.createImageData(256,256),d=img.data
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const pore=Math.sin(x*.95)*Math.cos(y*1.05)*10+(Math.random()-.5)*28
  const v=T.MathUtils.clamp(132+pore,0,255),i=(y*256+x)*4
  d[i]=d[i+1]=d[i+2]=v;d[i+3]=255
 }
 c.putImageData(img,0,0)
})
skinBump.wrapS=skinBump.wrapT=T.RepeatWrapping;skinBump.anisotropy=4

const skinMap=canvas(512,512,c=>{
 c.fillStyle='#b58368';c.fillRect(0,0,512,512)
 for(let i=0;i<420;i++){
  const x=Math.random()*512,y=Math.random()*512,r=12+Math.random()*42
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,i%3===0?'rgba(154,88,68,.09)':i%3===1?'rgba(214,174,148,.08)':'rgba(116,84,72,.07)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<5000;i++){
  c.fillStyle=i%2?'rgba(82,48,34,.08)':'rgba(235,198,174,.06)'
  c.fillRect(Math.random()*512,Math.random()*512,1.4,1.4)
 }
})
skinMap.colorSpace=T.SRGBColorSpace;skinMap.wrapS=skinMap.wrapT=T.RepeatWrapping;skinMap.anisotropy=4

function fingerMap(side){
 const tex=canvas(256,256,c=>{
  c.fillStyle='#b6856a';c.fillRect(0,0,256,256)
  const pg=c.createLinearGradient(0,0,256,0)
  pg.addColorStop(0,'rgba(192,140,116,.14)');pg.addColorStop(.5,'rgba(176,106,86,.18)');pg.addColorStop(1,'rgba(192,140,116,.14)')
  c.fillStyle=pg;c.fillRect(0,0,256,256)
  // Soft knuckle blush & subtle skin fold lines at PIP and DIP joints
  const dorsalU=side>0?16:128
  for(const ky of [92,162]){
   c.fillStyle='rgba(164,92,74,.22)'
   c.beginPath();c.ellipse(dorsalU<64?12:dorsalU,ky,44,14,0,0,Math.PI*2);c.fill()
   if(dorsalU<64){c.beginPath();c.ellipse(244,ky,44,14,0,0,Math.PI*2);c.fill()}
   c.strokeStyle='rgba(96,54,42,.24)';c.lineWidth=1.1
   for(const dy of [-2,1]){c.beginPath();c.moveTo(0,ky+dy);c.lineTo(256,ky+dy);c.stroke()}
  }
  // Natural dorsal fingernail plate with pale lunula & soft pink bed near tip
  const nailX=side>0?0:128
  const drawNail=cx=>{
   c.fillStyle='rgba(116,70,56,.34)';c.beginPath();c.ellipse(cx,222,20,18,0,0,Math.PI*2);c.fill()
   const ng=c.createLinearGradient(cx,204,cx,242)
   ng.addColorStop(0,'rgba(226,204,192,.9)');ng.addColorStop(.32,'rgba(202,154,136,.88)');ng.addColorStop(1,'rgba(224,206,194,.92)')
   c.fillStyle=ng;c.beginPath();c.ellipse(cx,222,16,15,0,0,Math.PI*2);c.fill()
   c.fillStyle='rgba(245,232,224,.45)';c.beginPath();c.ellipse(cx,211,9,4.5,0,0,Math.PI*2);c.fill()
  }
  if(nailX===0){drawNail(0);drawNail(256)}else drawNail(128)
 })
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=4
 return tex
}

const faceTex=canvas(512,512,c=>{
 // Base natural facial skin matching hand/neck skin warmth
 const base=c.createLinearGradient(0,40,0,480)
 base.addColorStop(0,'#be8d72');base.addColorStop(.52,'#b7866b');base.addColorStop(1,'#a7785e')
 c.fillStyle=base;c.fillRect(0,0,512,512)
 // Warmth in cheeks, nose bridge & forehead glow + five-o'clock jaw shading
 for(const [x,y,rx,ry,col] of [
  [165,286,58,42,'rgba(176,94,76,.22)'],[347,286,58,42,'rgba(176,94,76,.22)'],
  [256,282,18,46,'rgba(178,96,78,.18)'],[256,162,115,44,'rgba(222,186,162,.14)'],
  [256,418,130,82,'rgba(74,60,54,.24)']
 ]){
  const g=c.createRadialGradient(x,y,4,x,y,Math.max(rx,ry))
  g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(x-rx-10,y-ry-10,(rx+10)*2,(ry+10)*2)
 }
 // Fine stubble & skin pore micro-texture along cheeks & chin
 for(let i=0;i<3200;i++){
  const x=105+Math.random()*302,y=325+Math.random()*155
  c.fillStyle=i%2?'rgba(42,32,28,.16)':'rgba(224,190,168,.07)'
  c.fillRect(x,y,1.4,1.6)
 }
 // Eye sockets, clipped almond eyelids overlapping top of iris, sclera, iris, pupil & brows
 for(const s of [-1,1]){
  const ex=256+s*104,ey=234
  const sock=c.createRadialGradient(ex,ey,10,ex,ey,52)
  sock.addColorStop(0,'rgba(78,48,38,.38)');sock.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=sock;c.fillRect(ex-54,ey-54,108,108)
  c.save()
  c.beginPath();c.ellipse(ex,ey,26,9.5,s*-.03,0,Math.PI*2);c.clip()
  c.fillStyle='#dfd7cf';c.fillRect(ex-30,ey-14,60,28)
  // Upper eyelid overhang covers top ~22% of iris so gaze looks calm, never wide-eyed
  c.fillStyle='#463223';c.beginPath();c.arc(ex,ey-1.5,10.2,0,Math.PI*2);c.fill()
  c.fillStyle='#120e0e';c.beginPath();c.arc(ex,ey-1.5,4.8,0,Math.PI*2);c.fill()
  c.fillStyle='rgba(255,250,244,.65)';c.beginPath();c.arc(ex-3.0,ey-3.8,1.9,0,Math.PI*2);c.fill()
  const lid=c.createLinearGradient(0,ey-11,0,ey-2)
  lid.addColorStop(0,'rgba(62,36,28,.55)');lid.addColorStop(1,'rgba(62,36,28,0)')
  c.fillStyle=lid;c.fillRect(ex-30,ey-12,60,12)
  c.restore()
  c.strokeStyle='rgba(44,26,20,.88)';c.lineWidth=3.0
  c.beginPath();c.ellipse(ex,ey,26.5,10,s*-.03,Math.PI*1.02,Math.PI*1.98);c.stroke()
  c.strokeStyle='rgba(92,58,44,.42)';c.lineWidth=1.4
  c.beginPath();c.ellipse(ex,ey,24,8.8,s*-.03,0.08,Math.PI-.08);c.stroke()
  // Soft upper eyelid crease
  c.strokeStyle='rgba(102,62,48,.38)';c.lineWidth=1.4
  c.beginPath();c.ellipse(ex,ey-5,23,8,s*-.03,Math.PI*1.12,Math.PI*1.88);c.stroke()
  c.strokeStyle='#241b16';c.lineWidth=5.6;c.lineCap='round'
  c.beginPath();c.moveTo(ex-s*31,ey-18);c.quadraticCurveTo(ex-s*4,ey-26,ex+s*29,ey-16);c.stroke()
 }
 // Nose bridge highlight & subtle nostril wing shadows
 c.fillStyle='rgba(232,196,174,.24)';c.beginPath();c.ellipse(256,268,9,30,0,0,Math.PI*2);c.fill()
 for(const s of [-1,1]){
  c.fillStyle='rgba(76,40,32,.36)';c.beginPath();c.ellipse(256+s*16,308,8,4.5,s*.22,0,Math.PI*2);c.fill()
 }
 // Natural mouth, philtrum dimple & lower lip shadow well below nasal tip
 c.fillStyle='rgba(150,82,74,.52)';c.beginPath();c.moveTo(212,356);c.quadraticCurveTo(256,343,300,356);c.quadraticCurveTo(256,374,212,356);c.fill()
 c.strokeStyle='rgba(76,36,32,.68)';c.lineWidth=2.3;c.beginPath();c.moveTo(210,357);c.quadraticCurveTo(256,363,302,357);c.stroke()
 c.fillStyle='rgba(68,38,32,.24)';c.beginPath();c.ellipse(256,386,26,8,0,0,Math.PI*2);c.fill()
})
faceTex.colorSpace=T.SRGBColorSpace;faceTex.anisotropy=4

const hairTex=canvas(256,256,c=>{
 c.fillStyle='#241c17';c.fillRect(0,0,256,256)
 for(let i=0;i<1600;i++){
  const x=Math.random()*256,y=Math.random()*256,len=16+Math.random()*36
  c.strokeStyle=i%3===0?'rgba(56,43,35,.55)':i%3===1?'rgba(20,14,11,.65)':'rgba(84,65,52,.28)'
  c.lineWidth=.8+Math.random()*.9
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(Math.random()-.5)*4,y+len*.5,x+(Math.random()-.5)*6,y+len);c.stroke()
 }
})
hairTex.colorSpace=T.SRGBColorSpace;hairTex.wrapS=hairTex.wrapT=T.RepeatWrapping;hairTex.repeat.set(3,2);hairTex.anisotropy=4

const jacketTex=canvas(512,512,c=>{
 c.fillStyle='#3a4541';c.fillRect(0,0,512,512)
 for(let y=0;y<512;y+=2)for(let x=0;x<512;x+=2){
  const n=((x+y)%6<3?9:-7)+(Math.random()-.5)*14
  c.fillStyle=`rgba(${54+n},${66+n},${62+n},.55)`;c.fillRect(x,y,2,2)
 }
 // Subtle fabric seam lines & worn knee/crease patina
 c.strokeStyle='rgba(24,30,28,.45)';c.lineWidth=2
 c.strokeRect(10,10,492,492);c.beginPath();c.moveTo(256,0);c.lineTo(256,512);c.stroke()
})
jacketTex.colorSpace=T.SRGBColorSpace;jacketTex.wrapS=jacketTex.wrapT=T.RepeatWrapping;jacketTex.anisotropy=4

const leatherTex=canvas(256,256,c=>{
 c.fillStyle='#1f1b19';c.fillRect(0,0,256,256)
 for(let i=0;i<1800;i++){
  const x=Math.random()*256,y=Math.random()*256
  c.fillStyle=i%3?'rgba(18,14,13,.45)':'rgba(66,55,48,.32)'
  c.fillRect(x,y,1.8,1.8)
 }
 for(let i=0;i<36;i++){
  c.strokeStyle='rgba(92,76,64,.16)';c.lineWidth=1
  c.beginPath();const x=Math.random()*256,y=Math.random()*256
  c.moveTo(x,y);c.lineTo(x+(Math.random()-.5)*22,y+(Math.random()-.5)*14);c.stroke()
 }
})
leatherTex.colorSpace=T.SRGBColorSpace;leatherTex.wrapS=leatherTex.wrapT=T.RepeatWrapping;leatherTex.anisotropy=4

const badgeTex=canvas(256,160,c=>{
 c.fillStyle='#e5e2d9';c.fillRect(0,0,256,160)
 c.fillStyle='#192830';c.fillRect(0,0,256,36)
 c.fillStyle='#d29446';c.fillRect(0,36,256,9)
 c.fillStyle='#243138';c.fillRect(18,58,64,78)
 c.fillStyle='#c49880';c.beginPath();c.arc(50,86,15,0,Math.PI*2);c.fill()
 c.fillStyle='#374440';c.beginPath();c.arc(50,126,22,Math.PI,0);c.fill()
 c.fillStyle='#111a1e';c.font='bold 17px monospace';c.fillText('SITE-08 STAFF',14,24)
 c.fillStyle='#222c30';c.font='bold 16px monospace';c.fillText('CLEARANCE',96,76)
 c.fillStyle='#9b3124';c.fillText('SECTOR ACCESS',96,98)
 for(let x=96;x<236;x+=5){c.fillStyle=x%10?'#151c20':'#556066';c.fillRect(x,116,2+(x%3),18)}
})
badgeTex.colorSpace=T.SRGBColorSpace;badgeTex.anisotropy=4

const fabric=new T.MeshStandardMaterial({map:jacketTex,bumpMap:weave,bumpScale:.0022,roughness:.88,envMapIntensity:.72})
const sleeveCloth=new T.MeshStandardMaterial({color:0xb4430c,bumpMap:weave,bumpScale:.0024,roughness:.9,envMapIntensity:.7})
const shirt=new T.MeshStandardMaterial({color:0x24282b,bumpMap:weave,bumpScale:.0016,roughness:.9,envMapIntensity:.65})
const rubber=new T.MeshStandardMaterial({map:leatherTex,bumpMap:weave,bumpScale:.002,roughness:.48,metalness:.06,envMapIntensity:.85})
const pad=new T.MeshStandardMaterial({color:0x2f3134,bumpMap:weave,bumpScale:.0018,roughness:.66,metalness:.18,envMapIntensity:.8})
const gunmetal=new T.MeshStandardMaterial({color:0x2f353b,bumpMap:weave,bumpScale:.0014,roughness:.36,metalness:.82})
const brass=new T.MeshStandardMaterial({color:0xa27e4b,roughness:.32,metalness:.8})
const trim=new T.MeshStandardMaterial({map:badgeTex,roughness:.34,metalness:.05})
const lens=new T.MeshBasicMaterial({color:0xfff2d8})
const skinMat=new T.MeshStandardMaterial({map:skinMap,bumpMap:skinBump,bumpScale:.0014,roughness:.62,metalness:0,envMapIntensity:.56})
const fingerMats=[-1,1].map(s=>new T.MeshStandardMaterial({map:fingerMap(s),bumpMap:skinBump,bumpScale:.0013,roughness:.60,metalness:0,envMapIntensity:.58}))
const faceMat=new T.MeshStandardMaterial({map:faceTex,bumpMap:skinBump,bumpScale:.0011,roughness:.56,metalness:0,envMapIntensity:.62})
const hairMat=new T.MeshStandardMaterial({map:hairTex,bumpMap:hairTex,bumpScale:.0026,roughness:.62,metalness:.04,envMapIntensity:.75})

// Vary cross section along the path, keeping a continuous frame through each joint.
function form(parent,points,m,flatten=1,fold=0){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const rows=(points.length-1)*6,cols=24,g=new T.BufferGeometry(),pos=[],uv=[],idx=[]
 const axis=new T.Vector3(1,0,0)
 for(let j=0;j<=rows;j++){
 const t=j/rows,c=path.getPoint(t),tan=path.getTangent(t)
 axis.addScaledVector(tan,-axis.dot(tan)).normalize()
 const other=new T.Vector3().crossVectors(tan,axis)
 const k=Math.min(points.length-2,Math.floor(j/6)),w=T.MathUtils.smoothstep(j/6-k,0,1),radius=T.MathUtils.lerp(points[k][3],points[k+1][3],w)
 const flat=T.MathUtils.lerp(points[k][4]??flatten,points[k+1][4]??flatten,w)
 for(let i=0;i<=cols;i++){
 const a=i*Math.PI*2/cols,r=radius*(1+fold*(Math.sin(a*5+t*6)*.35+Math.sin(t*42+3*Math.sin(a+t*4))))
 const p=c.clone().addScaledVector(axis,r*Math.cos(a)).addScaledVector(other,r*flat*Math.sin(a))
 pos.push(...p.toArray());uv.push(i/cols,t)
 const h=j*(cols+1)+i
 if(i&&j)idx.push(h-cols-2,h-cols-1,h,h-cols-2,h,h-1)
 }}
 const end=rows*(cols+1)
 for(let i=1;i<cols-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const obj=new T.Mesh(g,m);parent.add(obj);return obj
}
function part(parent,x,y,z,w,h,d,m,round=.012){
 const obj=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,round),m)
 parent.add(obj);obj.position.set(x,y,z);return obj
}

// Sculpt an anatomical human cranium, jaw, cheekbones, facial features & layered hair.
function buildHead(parent){
 const head=new T.Group();head.position.set(0,.705,-.006);parent.add(head)
 // Neck column sitting proportionately between shirt collar and skull base
 form(head,[[0,-.132,.012,.054],[0,-.085,.01,.048],[0,-.038,.008,.047]],skinMat,.95,.01)

 // Sculpted cranium + balanced human mandibular jawline & rounded chin
 const skullGeo=new T.SphereGeometry(1,36,26)
 const p=skullGeo.attributes.position,uv=skullGeo.attributes.uv
 const v=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  const ny=v.y
  let x=v.x*.076,y=ny*.108,z=v.z*.095
  if(ny<0){
   const k=T.MathUtils.smoothstep(-ny,0,1)
   x*=T.MathUtils.lerp(1,.72,k*k)
   if(v.z<0)z-=k*.009*(1-Math.abs(v.x)*.65)
   else z*=T.MathUtils.lerp(1,.74,k)
   y*=1.02
  }
  if(ny>.08&&ny<.58&&Math.abs(v.x)>.68&&v.z<.25)x*=.94
  if(ny>.16&&ny<.36&&v.z<-.45)z-=.004*(1-Math.abs(v.x))
  if(ny>-.18&&ny<.06&&Math.abs(v.x)>.35&&Math.abs(v.x)<.82&&v.z<-.3)z-=.0045
  p.setXYZ(i,x,y,z)
  const u=T.MathUtils.clamp(.5+x/.145,.04,.96)
  const vCoord=T.MathUtils.clamp(.5+y/.215,.04,.96)
  uv.setXY(i,v.z<=.02?u:(x>=0?.97:.03),vCoord)
 }
 skullGeo.computeVertexNormals()
 head.add(new T.Mesh(skullGeo,faceMat))

 // Slim realistic 3D nasal bridge & tip leaving clean upper lip clearance
 const nose=form(head,[[0,.016,-.091,.0055],[0,-.004,-.097,.0065],[0,-.016,-.1,.0072],[0,-.021,-.093,.005]],skinMat,.9)
 nose.rotation.x=-.08
 for(const s of [-1,1]){
  const ear=new T.Mesh(new T.SphereGeometry(.017,14,12),skinMat)
  ear.scale.set(.44,1.26,.76);ear.position.set(s*.075,-.005,.01);ear.rotation.y=s*.28;head.add(ear)
 }
 const hairGeo=new T.SphereGeometry(1,32,24)
 const hp=hairGeo.attributes.position
 for(let i=0;i<hp.count;i++){
  v.fromBufferAttribute(hp,i)
  const fringe=Math.sin(v.x*16+1.1)*.04+Math.cos(v.x*7-.6)*.03
  const keep=v.y>.18+fringe||v.z>.02&&v.y>-.38||(Math.abs(v.x)>.68&&v.y>-.22&&v.z>-.28)
  const rad=keep?1.065+.042*Math.max(0,v.y)+.014*Math.sin(v.x*14+v.z*11):.93
  let x=v.x*.078*rad,y=v.y*.111*rad+.006,z=v.z*.097*rad
  if(v.z<-.46&&v.y<.34+fringe)z*=.78
  hp.setXYZ(i,x,y,z)
 }
 hairGeo.computeVertexNormals()
 head.add(new T.Mesh(hairGeo,hairMat))

 const comm=part(head,-.079,-.002,.008,.014,.044,.044,pad,.008)
 comm.rotation.z=-.08
 const boom=form(head,[[-.079,-.015,.006,.0045],[-.071,-.031,-.045,.004],[-.048,-.04,-.086,.0038],[-.025,-.042,-.096,.0042]],pad)
 void boom
 return head
}

const upLeg=new T.Vector3(0,-1,0)
// The walk cycle: moves a torso and two sets of limbs. Shared by the suit and the player model.
export function gait(torso,legs){
 const axis=new T.Vector3(),bend=new T.Vector3(),bone=new T.Vector3()
 return (phase,speed,low,side=0,forward=1,down=0)=>{
  const weight=Math.min(1,speed*2.25),run=T.MathUtils.smoothstep(speed,.58,1)
  const sway=Math.sin(phase)*weight*.031
  const hip=.904-low*.338-weight*(.023+.04*run+.025*Math.cos(phase*2))
  torso.position.set(sway,hip,low*.08)
  torso.rotation.set(-low*.39-run*.19,.105*weight*Math.cos(phase),-sway)
  for(const {thigh,shin,foot,s,upperArm,forearm} of legs){
   const t=(phase/Math.PI+(s>0?1:0))%2
   const swing=Math.max(0,t-1)
   const reach=(t<1?.5-t:T.MathUtils.smoothstep(swing,0,1)-.5)*weight*(.59+run*.21-low*.21)
   const lift=Math.sin(swing*Math.PI)*weight
   const armSwing=s*Math.cos(phase)*weight*(.42+run*.34)
   upperArm.rotation.set(armSwing+.12,0,-s*.08)
   forearm.rotation.set(-.26-Math.max(0,armSwing)*.55-run*.42-low*.22,0,0)
   thigh.position.set(s*.112+sway,hip,low*.09)
   foot.position.set(s*.132+reach*side*.6,.097+lift*(.1+.085*run),-reach*forward-down*.11)
   foot.rotation.set(-lift*Math.cos(swing*Math.PI)*.38*forward,-s*.09,0)
   // Solve two links of fixed length with the kneecap pointing slightly outward.
   axis.subVectors(foot.position,thigh.position)
   const d=axis.length();axis.normalize()
   const along=(.427**2-.414**2+d*d)/(2*d)
   bend.set(s*.17,0,-1);bend.addScaledVector(axis,-bend.dot(axis)).normalize()
   shin.position.copy(thigh.position).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,.427**2-along**2)))
   thigh.quaternion.setFromUnitVectors(upLeg,bone.subVectors(shin.position,thigh.position).normalize())
   shin.quaternion.setFromUnitVectors(upLeg,bone.subVectors(foot.position,shin.position).normalize())
  }
 }
}
export function suit(firstPerson=false){
 const root=new T.Group(),legs=[],torso=new T.Group()
 root.add(torso)
 // Keep pelvis (torso.children[0]) as a Mesh on Layer 0 so 1st-person look-down never shows gaps
 // AND survival.js's enemy.children[0].children[0].material reference keeps working.
 form(torso,[[0,-.085,0,.158],[0,-.032,0,.162],[0,.025,0,.154]],fabric,.58,.02)

 const upperTorso=new T.Group();torso.add(upperTorso)
 part(upperTorso,0,.028,0,.338,.048,.205,rubber,.014)
 part(upperTorso,0,.028,-.106,.044,.042,.012,gunmetal,.004)
 // Natural athletic human torso with smooth shoulder slope & tucked collar
 form(upperTorso,[[0,.015,0,.162],[0,.14,0,.17],[0,.31,0,.202],[0,.46,0,.208],[0,.545,0,.114]],fabric,.61,.03)
 form(upperTorso,[[0,.49,-.005,.074],[0,.548,.004,.064],[0,.588,.006,.055]],shirt,.9)
 part(upperTorso,0,.44,-.104,.038,.14,.02,shirt,.008)
 // Slim utility chest harness hugging torso curve, radio & Site 08 staff ID badge
 part(upperTorso,0,.3,-.104,.225,.19,.028,pad,.014)
 part(upperTorso,-.116,.345,-.115,.042,.08,.022,gunmetal,.006)
 part(upperTorso,.074,.325,-.12,.044,.062,.005,trim,.002)
 for(const s of [-1,1])part(upperTorso,s*.098,.435,-.01,.048,.135,.155,pad,.018)
 buildHead(upperTorso)

 for(const s of [-1,1]){
  part(upperTorso,s*.156,.022,-.038,.044,.07,.06,rubber,.012)
  // Articulated two-link human arm tucked cleanly inside torso shoulder without a protruding step
  const upperArm=new T.Group();upperTorso.add(upperArm);upperArm.position.set(s*.186,.434,0)
  form(upperArm,[[0,.012,0,.034],[s*.018,-.065,0,.056],[s*.016,-.185,.006,.051],[s*.01,-.265,.004,.044]],fabric,1.02,.04)
  const forearm=new T.Group();upperArm.add(forearm);forearm.position.set(s*.01,-.262,.004)
  form(forearm,[[0,.018,0,.048],[s*.004,-.085,-.014,.046],[0,-.18,-.028,.037],[0,-.228,-.036,.031]],fabric,1.02,.035)
  // Wrist + sculpted human hand + curled digits & thumb in natural skin tone
  form(forearm,[[0,-.22,-.034,.029],[0,-.252,-.04,.027]],skinMat,1.18)
  part(forearm,0,-.286,-.052,.028,.058,.058,skinMat,.011)
  form(forearm,[[-s*.01,-.262,-.044,.012],[-s*.022,-.285,-.062,.011],[-s*.024,-.306,-.074,.008]],skinMat)
  form(forearm,[[s*.005,-.306,-.054,.018],[s*.002,-.33,-.066,.014],[-s*.008,-.342,-.064,.009]],skinMat,1.35)

  const thigh=new T.Group(),shin=new T.Group(),foot=new T.Group()
  root.add(thigh,shin,foot)
  form(thigh,[[0,.045,0,.092],[0,-.1,0,.103],[0,-.27,0,.087],[0,-.411,0,.072],[0,-.455,0,.058]],fabric,1.1,.045)
  part(thigh,s*.081,-.215,0,.042,.15,.134,fabric,.02)
  part(thigh,s*.098,-.175,0,.016,.042,.13,pad,.006)
  form(shin,[[0,.055,0,.058],[0,0,0,.075],[0,-.138,.012,.08],[0,-.254,0,.059],[0,-.353,0,.051]],fabric,1.05,.055)
  form(shin,[[0,.048,-.052,.042],[0,-.012,-.062,.058],[0,-.08,-.048,.04]],pad,.48)
  // Leather lace-up tactical combat boot
  form(foot,[[0,.152,0,.064],[0,.075,0,.065],[0,0,-.022,.072],[s*.008,-.018,-.11,.074],[s*.02,-.034,-.182,.062],[s*.022,-.039,-.215,.003]],rubber,.86)
  form(foot,[[0,-.073,.068,.012],[0,-.073,.028,.069],[s*.009,-.073,-.11,.076],[s*.019,-.073,-.18,.062],[s*.02,-.073,-.216,.008]],pad,.22)
  for(let j=0;j<6;j++)for(const a of [-1,1])part(foot,.004,.118-j*.012,-.062-j*.013,.076,.006,.007,pad).rotation.z=a*.22
  legs.push({thigh,shin,foot,s,upperArm,forearm})
 }
 if(firstPerson)upperTorso.traverse(o=>o.layers.set(2))

 root.walk=gait(torso,legs)
 root.walk(0,0,0)
 return fuse(root)
}

export function hands(camera){
 const rig=new T.Group(),arms=[]
 const dirtSkin=canvas(512,512,c=>{
  c.drawImage(skinMap.image,0,0)
  for(let i=0;i<90;i++){
   const x=Math.random()*512,y=Math.random()*512,r=6+Math.random()*48
   const stain=c.createRadialGradient(x,y,0,x,y,r)
   stain.addColorStop(0,i%3?'rgba(32,18,12,.58)':'rgba(116,42,26,.42)');stain.addColorStop(1,'rgba(0,0,0,0)')
   c.fillStyle=stain;c.fillRect(x-r,y-r,r*2,r*2)
  }
 })
 dirtSkin.colorSpace=T.SRGBColorSpace
 const stained=new T.MeshStandardMaterial({map:dirtSkin,bumpMap:skinBump,bumpScale:.0026,roughness:.76})
 const skinParts=[]
 camera.add(rig)

 for(const [idx,s] of [-1,1].entries()){
  const arm=new T.Group(),sleeve=new T.Group(),upper=new T.Group()
  rig.add(arm,sleeve,upper);arms.push(arm)
  arm.userData.sleeve=sleeve;arm.userData.upper=upper
  // Forearm sleeve overlaps cleanly over wrist pivot (z=-.012) and arm wrist terminates at z=+.016
  // so no wrist cap can poke through the sleeve side under steep flashlight angles.
  form(sleeve,[[0,0,-.012,.042],[0,0,.018,.051],[0,0,.06,.054],[0,0,.14,.062],[0,0,.24,.066],[0,0,.304,.06]],sleeveCloth,1.02,.048)
  form(upper,[[0,0,0,.022],[0,0,.075,.066],[0,0,.21,.071],[0,0,.345,.058]],sleeveCloth,1.04,.04)
  form(sleeve,[[0,0,-.002,.053],[0,0,.014,.054]],sleeveCloth)
  form(sleeve,[[0,0,-.018,.036],[0,0,0,.041]],shirt,1.05)

  // Single seamless wrist-to-knuckles palm mesh tucked cleanly inside sleeve cuff
  form(arm,[[0,-.002,.016,.019,1.06],[0,-.002,.004,.027,1.2],[0,0,-.012,.031,1.38],[0,.002,-.042,.031,1.44],[0,0,-.071,.025,1.36],[0,0,-.084,.018,1.32]],skinMat)

  const fMat=fingerMats[idx]
  for(let i=0;i<4;i++){
   const y=.034-i*.022,z=-.078+i*.003,reach=(i===3?.057:.079)
   const digit=new T.Group();digit.position.set(s*.014,y,-.036);arm.add(digit)
   form(arm,[[s*.014,y,-.036,.0125],[s*.014,y,z,.0115],[s*.009,y,z-.026,.0102],[-s*.002,y,z-.037,.011],[-s*reach*.48,y,z-.044,.0098],[-s*reach*.72,y,z-.032,.0092],[-s*reach*.81,y,z-.014,.0082],[-s*reach*.81,y,z-.008,.0025]],fMat)
   const finger=arm.children.at(-1);digit.add(finger);finger.position.copy(digit.position).negate()
   const length=[.079,.086,.081,.066][i]
   const relaxed=form(digit,[[0,0,0,.0125],[0,0,z+.036,.0115],[0,0,z+.014,.0102],[-s*.003,0,z+.006,.011],[-s*.009,0,z-.004,.0098],[-s*.016,0,z-.013,.0092],[-s*.023,0,z-.019,.0082],[-s*.03,0,z-.023,.0025]].map(([x,y,f,r])=>[x,y,f*length/.101,r]),fMat)
   finger.geometry.morphAttributes.position=[relaxed.geometry.attributes.position]
   finger.geometry.morphAttributes.normal=[relaxed.geometry.attributes.normal]
   finger.updateMorphTargets();digit.remove(relaxed);digit.userData.mesh=finger
   ;(arm.userData.digits??=[]).push(digit)
  }
  // Anatomical sculpted human thumb with thumbnail-tip taper
  form(arm,[[-s*.009,.008,.002,.017],[-s*.024,.029,-.018,.019],[-s*.041,.044,-.045,.0145],[-s*.054,.04,-.065,.0125],[-s*.059,.024,-.083,.0105],[-s*.06,.017,-.087,.003]],fMat)
 }

 for(const arm of arms)arm.traverse(o=>{if(o.isMesh&&(o.material===skinMat||fingerMats.includes(o.material)))skinParts.push(o)})
 let dirty=false
 const dial=watch(arms[0])

 // Anodized machined duty flashlight with knurled handle & warm parabolic reflector bezel
 const beam=new T.Group();arms[1].add(beam);beam.position.set(-.034,.081,-.079)
 for(let j=0;j<15;j++){
  const gripRing=new T.Mesh(new T.CylinderGeometry(.0245,.0245,.013,28),j%2?gunmetal:rubber)
  gripRing.position.y=-.012*j;beam.add(gripRing)
 }
 for(let i=0;i<14;i++){
  const radius=i>9?.036:i%2?.028:.03
  const tube=new T.Mesh(new T.CylinderGeometry(radius,radius,.009,32),i===10?brass:i%2?rubber:gunmetal)
  tube.rotation.x=Math.PI/2;tube.position.z=.035-i*.009;beam.add(tube)
 }
 const glass=new T.Mesh(new T.CircleGeometry(.03,32),lens)
 glass.rotation.y=Math.PI;glass.position.z=-.087;beam.add(glass)
 part(beam,0,.03,-.003,.024,.009,.018,brass,.003)

 // Printed SCP Site 08 laminated staff badge
 const card=part(arms[0],.035,.056,-.105,.11,.074,.004,trim,.002)
 part(card,0,.018,.0035,.108,.014,.002,rubber,.001)

 let swipe=0,showCard=false,breath=0,raise=0,previousYaw=0,previousPitch=0,yaw=0,pitch=0,pace=0,extension=0
 const rest=new T.Vector3(),target=new T.Vector3(),shoulder=new T.Vector3(),elbow=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
 const lateral=new T.Vector3(1,0,0),along=new T.Vector3(0,0,1)
 const restQ=new T.Quaternion(),actionQ=new T.Quaternion(),turn=new T.Euler()
 let check=0
 return {visible(value){rig.visible=value},reach(cardSwipe=true){swipe=extension>.5?.32:.64;showCard=cardSwipe},update(dt,phase,speed,fear,on,side,low,torch,time,checking){
  dial(time)
  if(shift.missing&&!dirty){for(const part of skinParts)part.material=stained;dirty=true}
  check=T.MathUtils.damp(check,checking?1:0,13,dt)
  extension=T.MathUtils.damp(extension,grip.amount,14,dt)
  swipe=Math.max(0,swipe-dt);card.visible=swipe>0&&showCard||extension>.2&&grip.card;beam.visible=on||raise>.26
  const damp=T.MathUtils.damp,limit=T.MathUtils.clamp
  breath+=dt*(1.75+speed*2.4+fear*1.5)
  raise=damp(raise,on?1:0,10,dt)
  pace=damp(pace,speed,13,dt)
  yaw=limit(yaw*Math.exp(-11*dt)+(camera.rotation.y-previousYaw)*.38,-.105,.105)
  pitch=limit(pitch*Math.exp(-13*dt)+(camera.rotation.x-previousPitch)*.4,-.09,.09)
  previousYaw=camera.rotation.y;previousPitch=camera.rotation.x
  const run=T.MathUtils.smoothstep(pace,.55,1),inhale=Math.sin(breath)
  torch.target.position.set(4*yaw+.055*Math.cos(phase)*pace,-4*pitch+.038*inhale-.25*run,-6)
  const view=Math.tan(camera.fov*Math.PI/360)/.675
  const look=-camera.rotation.x
  arms.forEach((a,i)=>{
   const s=i?1:-1,k=i?0:Math.max(extension,Math.sin(swipe/.64*Math.PI)),hold=i*raise
   const swing=s*Math.cos(phase-.38)*pace*(1-.72*hold),bob=Math.sin(2*phase-.6)*pace
   const read=i?0:check
   const lift=Math.max(hold,k,read),down=T.MathUtils.smoothstep(look,.55,1.45)
   const running=run*(1-.58*down),pump=running*Math.max(0,swing)
   const stride=swing*(1-.66*low)*(1-.38*down)
   // Empty wrists hang alongside the hips in body space, independent of view pitch.
   shoulder.set(s*.226,-.19,.107).applyAxisAngle(lateral,look)
   rest.set(s*(.275+.029*low-.045*pump),-.777+.24*low+.075*stride*stride+.226*running+.166*pump+.008*s,
   .046+.032*s-.287*stride-.205*low-.156*running+.006*Math.sin(breath+s)).applyAxisAngle(lateral,look)
   target.set(s*(i?.218:.098),view*(i?-.205-.047*run:-.092),i?-.348:-.477)
   if(read>.01)target.set(.025,-.054,-.34)
   // Keep an overhead aim within reach of the shoulder.
   axis.subVectors(target,shoulder).clampLength(0,.627)
   target.copy(shoulder).add(axis)
   a.position.copy(rest).lerp(target,lift)
   a.position.x+=yaw*.19-side*pace*.021+.008*swing
   a.position.y+=.008*bob+.003*inhale+fear*.002*Math.sin(performance.now()/23)-.14*pitch
   a.position.z-=.025*swing
   restQ.setFromEuler(turn.set(look-1.42+.42*stride+.74*running+.32*low+.045*s,-s*(.07+.39*running),s*(.06+.32*running)))
   actionQ.setFromEuler(turn.set(-.08-pitch+.04*swing+.012*inhale,-s*(i?.28:.14)-yaw,s*(i?.17:.74)+.046*swing))
   if(read>.01)actionQ.setFromEuler(turn.set(.05,-1.32,-.08))
   a.quaternion.copy(restQ).slerp(actionQ,lift)
   // Two-link arm solve, with the elbow biased down and out.
   const {sleeve,upper}=a.userData
   axis.subVectors(a.position,shoulder)
   const d=Math.max(.04,axis.length()),offset=(.346**2-.296**2+d*d)/(2*d)
   axis.normalize()
   pole.set(s*.47,-1,.6).applyAxisAngle(lateral,look)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   elbow.copy(shoulder).addScaledVector(axis,offset).addScaledVector(pole,Math.sqrt(Math.max(0,.346**2-offset**2)))
   sleeve.position.copy(a.position)
   sleeve.quaternion.setFromUnitVectors(along,axis.subVectors(elbow,a.position).normalize())
   upper.position.copy(shoulder)
   upper.quaternion.setFromUnitVectors(along,axis.subVectors(elbow,shoulder).normalize())
   a.userData.digits.forEach((digit,j)=>{
    const grasp=showCard?.7:Math.max(0,Math.sin((.42-swipe)*Math.PI*2.25))
    const relaxed=(1-hold)*(1-.79*run)*(1-grasp*k)
    digit.userData.mesh.morphTargetInfluences[0]=relaxed
    digit.rotation.y=s*relaxed*(.03+.075*j+.032*Math.sin(breath+j*.37)-k*.12)
    digit.rotation.x=relaxed*(1.5-j)*.038
   })
  })
 }}
}
