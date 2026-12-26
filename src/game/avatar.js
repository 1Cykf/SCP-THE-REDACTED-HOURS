import * as T from 'three'
import {watch,run as shift} from './shift.js'
import {canvas} from '../engine/materials.js'
import {grip} from '../engine/interaction.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const fabric=new T.MeshStandardMaterial({color:0x414f51}),rubber=new T.MeshStandardMaterial({color:0x222326}),pad=new T.MeshStandardMaterial({color:0x515052}),trim=new T.MeshStandardMaterial({color:0xcc892d}),lens=new T.MeshBasicMaterial({color:0xffefcc})
const pixels=new Uint8Array(256*256*4)
for(let j=0;j<256;j++)for(let i=0;i<256;i++){
 const v=136+Math.random()*85+((i+j)%4<2?30:0)
 pixels.set([v,v,v,255],(j*256+i)*4)
}
const weave=new T.DataTexture(pixels,256,256)
weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.generateMipmaps=true;weave.minFilter=T.LinearMipMapLinearFilter;weave.anisotropy=4;weave.needsUpdate=true
fabric.color.setHex(0x36413c);pad.color.setHex(0x393939);trim.color.setHex(0x80674c)
for(const m of [rubber,pad,fabric]){
 m.map=m.bumpMap=weave;m.bumpScale=.0018;m.roughness=m===fabric?.86:.59
}
// Vary cross section along the path, keeping a continuous frame through each joint.
function form(parent,points,m,flatten=1,fold=0){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const rows=(points.length-1)*6,cols=24,g=new T.BufferGeometry(),pos=[],uv=[],idx=[]
 const axis=new T.Vector3(1,0,0)
 for(let j=0;j<=rows;j++){
 const t=j/rows,c=path.getPoint(t),tan=path.getTangent(t)
 axis.addScaledVector(tan,-axis.dot(tan)).normalize()
 const other=new T.Vector3().crossVectors(tan,axis)
 const k=Math.min(points.length-2,Math.floor(j/6)),radius=T.MathUtils.lerp(points[k][3],points[k+1][3],T.MathUtils.smoothstep(j/6-k,0,1))
 for(let i=0;i<=cols;i++){
 const a=i*Math.PI*2/cols,r=radius*(1+fold*(Math.sin(a*5+t*6)*.35+Math.sin(t*42+3*Math.sin(a+t*4))))
 const p=c.clone().addScaledVector(axis,r*Math.cos(a)).addScaledVector(other,r*flatten*Math.sin(a))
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
const upLeg=new T.Vector3(0,-1,0)
export function suit(firstPerson=false){
 const root=new T.Group(),legs=[],torso=new T.Group()
 root.add(torso)
 form(torso,[[0,-.075,0,.18],[0,.09,0,.176],[0,.33,0,.222],[0,.5,0,.235],[0,.59,0,.128]],fabric,.64,.035)
 part(torso,0,.37,-.1,.37,.35,.14,rubber,.04)
 part(torso,0,.035,0,.407,.076,.295,rubber)
 for(let s of [-1,1]){
 part(torso,s*.12,.21,-.17,.1,.15,.055,pad)
 const arm=new T.Group();torso.add(arm);arm.position.set(s*.235,.505,0)
 form(arm,[[0,.04,0,.058],[s*.02,-.07,0,.08],[s*.028,-.29,.035,.062],[s*.01,-.49,-.094,.046]],fabric,1.04,.055)
 form(arm,[[s*.01,-.47,-.085,.047],[0,-.55,-.14,.045],[0,-.6,-.168,.025]],rubber)
 const thigh=new T.Group(),shin=new T.Group(),foot=new T.Group()
 root.add(thigh,shin,foot)
 form(thigh,[[0,.05,0,.096],[0,-.1,0,.106],[0,-.27,0,.092],[0,-.411,0,.077],[0,-.455,0,.061]],fabric,1.15,.049)
 part(thigh,s*.083,-.21,0,.055,.163,.141,fabric,.024)
 part(thigh,s*.101,-.164,0,.025,.051,.15,pad)
 form(shin,[[0,.057,0,.06],[0,0,0,.08],[0,-.138,.012,.086],[0,-.254,0,.063],[0,-.353,0,.055]],fabric,1.07,.065)
 form(shin,[[0,.052,-.056,.05],[0,-.012,-.068,.073],[0,-.09,-.053,.052]],pad,.49)
 form(foot,[[0,.159,0,.071],[0,.078,0,.069],[0,0,-.021,.075],[s*.01,-.017,-.111,.078],[s*.023,-.033,-.182,.067],[s*.025,-.038,-.215,.002]],rubber,.88)
 form(foot,[[0,-.073,.071,.012],[0,-.073,.03,.072],[s*.01,-.073,-.11,.079],[s*.02,-.073,-.18,.065],[s*.022,-.073,-.216,.008]],pad,.24)
 for(let j=0;j<6;j++)for(let a of [-1,1])part(foot,.005,.121-j*.012,-.063-j*.013,.086,.007,.008,pad).rotation.z=a*.21
 legs.push({thigh,shin,foot,s,arm})
 }
 part(torso,0,.725,0,.235,.29,.245,rubber,.105)
 part(torso,0,.76,-.11,.216,.089,.058,pad,.035)
 part(torso,0,.85,0,.27,.13,.29,fabric,.06)
 if(firstPerson)torso.traverse(o=>o.layers.set(2))
 const axis=new T.Vector3(),bend=new T.Vector3(),bone=new T.Vector3()
 root.walk=(phase,speed,low,side=0,forward=1,down=0)=>{
 const weight=Math.min(1,speed*2.25),run=T.MathUtils.smoothstep(speed,.58,1)
 const sway=Math.sin(phase)*weight*.033
 const hip=.904-low*.338-weight*(.023+.04*run+.025*Math.cos(phase*2))
 torso.position.set(sway,hip,low*.08)
 torso.rotation.set(-low*.39-run*.19,.105*weight*Math.cos(phase),-sway)
 for(const {thigh,shin,foot,s,arm} of legs){
 const t=(phase/Math.PI+(s>0?1:0))%2
 const swing=Math.max(0,t-1)
 const reach=(t<1?.5-t:T.MathUtils.smoothstep(swing,0,1)-.5)*weight*(.59+run*.21-low*.21)
 const lift=Math.sin(swing*Math.PI)*weight
 arm.rotation.x=s*Math.cos(phase)*weight*(.43+run*.35)+.2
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
 }}
 root.walk(0,0,0)
 return root
}
export function hands(camera){
 const rig=new T.Group(),arms=[]
 const dirt=canvas(512,512,c=>{
 c.fillStyle='#242528';c.fillRect(0,0,512,512)
 for(let i=0;i<120;i++){
 const x=Math.random()*512,y=Math.random()*512
 const stain=c.createRadialGradient(x,y,0,x,y,6+Math.random()*54)
 stain.addColorStop(0,i%2?'#896246bc':'#170d08ed');stain.addColorStop(1,'#44240c00')
 c.fillStyle=stain;c.fillRect(x-60,y-60,120,120)
 }
 for(let i=0;i<3900;i++){
 c.fillStyle=i%4?'#24160d55':'#b8976f7d'
 c.fillRect(Math.random()*512,Math.random()*512,Math.random()*3,Math.random()*6)
 }
 })
 const stained=new T.MeshStandardMaterial({map:dirt,bumpMap:weave,bumpScale:.003,roughness:.87})
 const gloveParts=[]
 camera.add(rig)
 for(const s of [-1,1]){
 const arm=new T.Group(),sleeve=new T.Group(),upper=new T.Group()
 rig.add(arm,sleeve,upper);arms.push(arm)
 arm.userData.sleeve=sleeve;arm.userData.upper=upper
 form(sleeve,[[0,0,.029,.043],[0,0,.055,.054],[0,0,.078,.051],[0,0,.145,.065],[0,0,.24,.072],[0,0,.304,.068]],fabric,1.02,.053)
 form(upper,[[0,0,0,.07],[0,0,.08,.083],[0,0,.22,.079],[0,0,.35,.065]],fabric,1.04,.048)
 for(const z of [.083,.089,.104])form(sleeve,[[0,0,z,.061],[0,0,z+.004,.061]],pad)
 part(sleeve,0,.061,.094,.046,.009,.035,rubber,.004)
 form(arm,[[0,0,.007,.036],[0,-.004,.02,.044],[s*.007,-.017,.058,.047],[s*.01,-.02,.069,.043]],rubber,1.08)
 for(const z of [.023,.052])form(arm,[[0,-z*.29,z,.046],[0,-z*.29,z+.003,.046]],pad,1.08)
 form(arm,[[0,-.006,.04,.033],[0,0,0,.034],[0,.002,-.035,.034],[0,0,-.072,.029],[0,0,-.088,.022]],rubber,1.46)
 for(let i=0;i<4;i++){
 const y=.034-i*.022,z=-.078+i*.003,reach=(i===3?.057:.079)
 const digit=new T.Group();digit.position.set(s*.016,y,-.046);arm.add(digit)
 form(arm,[[s*.016,y,-.046,.013],[s*.014,y,z,.012],[s*.009,y,z-.026,.0105],[-s*.002,y,z-.037,.0115],[-s*reach*.48,y,z-.044,.0105],[-s*reach*.72,y,z-.032,.01],[-s*reach*.81,y,z-.014,.009],[-s*reach*.81,y,z-.008,.001]],rubber)
 const finger=arm.children.at(-1);digit.add(finger);finger.position.copy(digit.position).negate()
 const length=[.079,.086,.081,.066][i]
 const relaxed=form(digit,[[0,0,0,.013],[0,0,z+.046,.012],[0,0,z+.02,.0105],[-s*.003,0,z+.011,.0115],[-s*.009,0,z,.0105],[-s*.016,0,z-.01,.01],[-s*.023,0,z-.017,.009],[-s*.03,0,z-.021,.001]].map(([x,y,f,r])=>[x,y,f*length/.101,r]),rubber)
 finger.geometry.morphAttributes.position=[relaxed.geometry.attributes.position]
 finger.geometry.morphAttributes.normal=[relaxed.geometry.attributes.normal]
 finger.updateMorphTargets();digit.remove(relaxed);digit.userData.mesh=finger
 ;(arm.userData.digits??=[]).push(digit)
 form(arm,[[s*.026,y,-.023,.004],[s*.026,y,z+.01,.009],[s*.023,y,z-.009,.005]],pad)
 }
 form(arm,[[-s*.009,.008,.002,.018],[-s*.024,.029,-.018,.021],[-s*.041,.045,-.045,.016],[-s*.054,.041,-.065,.014],[-s*.059,.025,-.083,.012],[-s*.06,.018,-.087,.002]],rubber)
 }
 // Right-angle duty light: the fingers wrap around the vertical knurled grip.
 for(const arm of arms)arm.traverse(o=>{if(o.isMesh&&(o.material===rubber||o.material===pad))gloveParts.push(o)})
 let dirty=false
 const dial=watch(arms[0])
 const beam=new T.Group();arms[1].add(beam);beam.position.set(-.034,.081,-.079)
 for(let j=0;j<15;j++){
 const grip=new T.Mesh(new T.CylinderGeometry(.026,.026,.013,28),j%2?pad:rubber)
 grip.position.y=-.012*j;beam.add(grip)}
 for(let i=0;i<14;i++){
 const radius=i>9?.037:i%2?.029:.031
 const tube=new T.Mesh(new T.CylinderGeometry(radius,radius,.009,32),i===10?trim:i%2?rubber:pad)
 tube.rotation.x=Math.PI/2;tube.position.z=.035-i*.009;beam.add(tube)}
 const glass=new T.Mesh(new T.CircleGeometry(.031,32),lens)
 glass.rotation.y=Math.PI;glass.position.z=-.087;beam.add(glass)
 part(beam,0,.03,-.003,.025,.009,.019,trim)
 const card=part(arms[0],.035,.056,-.105,.11,.074,.005,trim)
 part(card,0,.018,.004,.108,.014,.002,rubber)
 let swipe=0,showCard=false,breath=0,raise=0,previousYaw=0,previousPitch=0,yaw=0,pitch=0,pace=0,extension=0
 const rest=new T.Vector3(),target=new T.Vector3(),shoulder=new T.Vector3(),elbow=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
 const lateral=new T.Vector3(1,0,0),along=new T.Vector3(0,0,1)
 const restQ=new T.Quaternion(),actionQ=new T.Quaternion(),turn=new T.Euler()
 let check=0
 return {visible(value){rig.visible=value},reach(cardSwipe=true){swipe=extension>.5?.32:.64;showCard=cardSwipe},update(dt,phase,speed,fear,on,side,low,torch,time,checking){
 dial(time)
 if(shift.missing&&!dirty){for(const part of gloveParts)part.material=stained;dirty=true}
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
