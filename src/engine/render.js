import * as T from 'three'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {SMAAPass} from 'three/examples/jsm/postprocessing/SMAAPass.js'
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

export const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.04,42),r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
document.body.append(r.domElement)
// AgX rolls bright lights off gently, the way a camera does.
r.localClippingEnabled=true
r.toneMapping=T.AgXToneMapping
r.toneMappingExposure=1.3
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
r.info.autoReset=false
scene.fog=new T.FogExp2(0x20262a,.014)

// Custom underground facility IBL environment (painted walls, white ceiling strips, warm accent bounce).
{
 const pm=new T.PMREMGenerator(r),env=new T.Scene()
 env.background=new T.Color(0x6a7276)
 const ceil=new T.Mesh(new T.BoxGeometry(10,.2,16),new T.MeshBasicMaterial({color:0x8d9599}))
 ceil.position.y=4;env.add(ceil)
 const stripMat=new T.MeshBasicMaterial({color:new T.Color(3,3.1,3.2)})
 for(const z of [-4,0,4]){
  const strip=new T.Mesh(new T.BoxGeometry(1.4,.1,1.6),stripMat)
  strip.position.set(0,3.85,z);env.add(strip)
 }
 const warm=new T.Mesh(new T.BoxGeometry(.4,.5,1.2),new T.MeshBasicMaterial({color:0x5e3418}))
 warm.position.set(4.5,1.4,-2);env.add(warm)
 scene.environment=pm.fromScene(env,.04).texture
 scene.environmentIntensity=.2
 pm.dispose()
}

cam.rotation.order='YXZ';scene.add(cam)

function gobo(){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')
 const rad=g.createRadialGradient(128,128,0,128,128,126)
 rad.addColorStop(0,'rgba(255,250,238,1)')
 rad.addColorStop(.14,'rgba(255,244,225,.78)')
 rad.addColorStop(.32,'rgba(238,236,235,.40)')
 rad.addColorStop(.54,'rgba(202,212,224,.15)')
 rad.addColorStop(.76,'rgba(176,196,216,.04)')
 rad.addColorStop(.96,'rgba(0,0,0,0)')
 g.fillStyle=rad;g.fillRect(0,0,256,256)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}

export const torch=new T.SpotLight(0xfff1d6,26,22,.58,1.,1.38)
torch.map=gobo()
torch.shadow.mapSize.set(1024,1024)
torch.shadow.bias=-.00045
torch.shadow.normalBias=.024
torch.shadow.camera.near=.12
torch.shadow.camera.far=20
cam.add(torch,torch.target);torch.target.position.z=-1;torch.position.set(.17,-.17,0);torch.visible=false

// Soft Fresnel-faded volumetric shaft attached to the flashlight.
const beamGeo=new T.CylinderGeometry(.045,1.85,9.5,24,1,true)
beamGeo.translate(0,-4.75,0);beamGeo.rotateX(-Math.PI/2)
const beamMat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 uniforms:{uPower:{value:0}},
 vertexShader:`varying vec2 vUv;varying vec3 vNorm,vView;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vNorm=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec2 vUv;varying vec3 vNorm,vView;uniform float uPower;void main(){float along=smoothstep(1.,.86,vUv.y)*pow(vUv.y,1.35);float rim=pow(abs(dot(normalize(vNorm),normalize(vView))),2.1);float a=along*rim*uPower*.11;gl_FragColor=vec4(.98,.94,.86,a);}`
})
const beam=new T.Mesh(beamGeo,beamMat)
beam.position.copy(torch.position);beam.visible=false
cam.add(beam)

// Airborne dust motes drifting through the corridor air.
const DUST=260,dustPos=new Float32Array(DUST*3),dustVel=new Float32Array(DUST*3)
for(let i=0;i<DUST;i++){
 dustPos[i*3]=(Math.random()-.5)*16
 dustPos[i*3+1]=Math.random()*3.2+.15
 dustPos[i*3+2]=(Math.random()-.5)*16
 dustVel[i*3]=(Math.random()-.5)*.06
 dustVel[i*3+1]=(Math.random()-.3)*.035
 dustVel[i*3+2]=(Math.random()-.5)*.06
}
const dustGeo=new T.BufferGeometry()
dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3))
const moteTex=(()=>{
 const c=document.createElement('canvas');c.width=c.height=32
 const g=c.getContext('2d'),rad=g.createRadialGradient(16,16,0,16,16,16)
 rad.addColorStop(0,'rgba(255,250,240,.9)');rad.addColorStop(.45,'rgba(220,232,238,.35)');rad.addColorStop(1,'rgba(0,0,0,0)')
 g.fillStyle=rad;g.fillRect(0,0,32,32);return new T.CanvasTexture(c)
})()
const dustMat=new T.PointsMaterial({map:moteTex,size:.028,transparent:true,opacity:.26,depthWrite:false,blending:T.AdditiveBlending,color:0xd8e2e6})
const dust=new T.Points(dustGeo,dustMat)
dust.frustumCulled=false;scene.add(dust)

const pool=Array.from({length:6},()=>new T.PointLight(0xffffff,0,14,1.5))
scene.add(...pool)

// The two closest ceiling lights also shine down through a shadow-casting cone.
// Each one fades out before it moves to another fitting, so shadows never pop.
const keys=[0,1].map(()=>{
 const s=new T.SpotLight(0xffffff,0,12,1.24,.75,1.6)
 s.shadow.mapSize.set(1024,1024);s.shadow.bias=-.0006;s.shadow.normalBias=.03;s.shadow.radius=5
 s.shadow.camera.near=.12;s.shadow.camera.far=9;s.shadow.autoUpdate=false
 scene.add(s,s.target);return {s,light:null,mix:0}
})
let shadowTurn=0,movingUntil=0
// Call when a door or person moves. Otherwise the ceiling shadows are left as drawn.
export function stir(){movingUntil=performance.now()+250}
const brightness=(a,time)=>a.off?0:a.power*(a.p.z===-3&&Math.sin(time*.009)>.96?.54:1)
function castKeys(lights,time,dt){
 const near=q>1?lights.filter(a=>brightness(a,time)>.05).slice(0,2):[]
 for(const k of keys){
  const keep=near.includes(k.light)
  k.mix=T.MathUtils.clamp(k.mix+(keep?dt:-dt)*4,0,1)
  if(!keep&&!k.mix){
   k.light=near.find(a=>!keys.some(o=>o.light===a))??null
   if(k.light){k.s.position.copy(k.light.p);k.s.target.position.copy(k.light.p).setY(0);k.s.shadow.needsUpdate=true}
  }
  k.s.castShadow=q>1
  if(k.light)k.s.color.setHex(k.light.color)
  k.s.intensity=k.light?brightness(k.light,time)*k.mix*1.5:0
 }
 // Doors and people move, but refreshing one map every other frame is plenty.
 shadowTurn=(shadowTurn+1)%4
 const turn=keys[shadowTurn/2]
 if(turn?.s.intensity&&performance.now()<movingUntil)turn.s.shadow.needsUpdate=true
}

const FilmicShader={
 uniforms:{tDiffuse:{value:null},uTime:{value:0}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
  uniform sampler2D tDiffuse;
  uniform float uTime;
  varying vec2 vUv;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  void main(){
   vec2 d=vUv-.5;
   float r2=dot(d,d);
   vec2 ca=d*(r2*.0045);
   vec3 col;
   col.r=texture2D(tDiffuse,vUv+ca).r;
   col.g=texture2D(tDiffuse,vUv).g;
   col.b=texture2D(tDiffuse,vUv-ca).b;
   float vig=1.-smoothstep(.28,.88,r2*1.45)*.28;
   float grain=(hash(vUv*900.+fract(uTime*.06)*57.3)-.5)*.006;
   gl_FragColor=vec4(clamp(col*vig+grain,0.,1.),1.);
  }`
}

const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)})
const fx=new EffectComposer(r,target)
fx.addPass(new RenderPass(scene,cam))
// Contact shading, worked out from the depth already drawn instead of a second scene pass.
const contact=new GTAOPass(scene,cam,1,1)
contact.setGBuffer(target.depthTexture,undefined)
contact.updateGtaoMaterial({radius:.55,distanceExponent:1.4,thickness:1,scale:1.25,samples:8})
contact.updatePdMaterial({radius:4,samples:8})
{
 // Shading is soft, so half size is indistinguishable and costs a quarter.
 const size=contact.setSize.bind(contact),shade=contact.render.bind(contact)
 contact.setSize=(w,h)=>size(Math.ceil(w/2),Math.ceil(h/2))
 contact.render=(gl,write,read,...rest)=>{
  for(const m of [contact.gtaoMaterial,contact.pdMaterial]){
   m.uniforms.tDepth.value=read.depthTexture
   m.uniforms.cameraProjectionMatrixInverse.value.copy(cam.projectionMatrixInverse)
  }
  contact.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(cam.projectionMatrix)
  shade(gl,write,read,...rest)
 }
}
fx.addPass(contact)
const bloom=new UnrealBloomPass(new T.Vector2(512,256),.22,.52,.80),bloomSize=bloom.setSize.bind(bloom)
bloom.setSize=(w,h)=>bloomSize(Math.ceil(w/2),Math.ceil(h/2))
fx.addPass(bloom)
const filmic=new ShaderPass(FilmicShader)
fx.addPass(filmic)
fx.addPass(new OutputPass())
fx.addPass(new SMAAPass())

// Draw at the screen's own sharpness where the machine can keep up.
const SHARP=Math.min(devicePixelRatio,1.5)
let q=2,scale=1
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 r.setPixelRatio(scale);r.setSize(innerWidth,innerHeight);fx.setPixelRatio(scale);fx.setSize(innerWidth,innerHeight)
 torch.castShadow=contact.enabled=q>1;bloom.enabled=q>0
}
quality.onchange=()=>{q=quality.selectedIndex?quality.selectedIndex-1:2;scale=[.55,.8,1,SHARP][q];resize()}
window.onresize=resize;resize()

export function adapt(fps){
 if(quality.selectedIndex)return
 const old=scale
 scale=T.MathUtils.clamp(scale+(fps<42?-.1:fps>57?.05:0),.5,Math.min(SHARP,1.25))
 if(scale!==old){q=scale<.6?0:scale<.7?1:2;resize()}
}

const chamberAt=p=>p.z<-12?'annex':Math.abs(p.x)>2.4&&p.x<30?Math.sign(p.x)+'/'+Math.sign(p.z):'hall'
let lastDraw=0
const beamLook=new T.Vector3()
export function draw(lights,time,view=cam){
 const dt=lastDraw?Math.min(.05,(time-lastDraw)*.001):.016
 lastDraw=time
 // Light the space the viewer is in before anything behind a wall.
 const here=chamberAt(view.position)
 for(const a of lights)a.rank=a.p.distanceTo(view.position)+(chamberAt(a.p)===here?0:10.5)
 lights.sort((a,b)=>a.rank-b.rank)
 pool.forEach((l,i)=>{const a=lights[i];l.position.copy(a.p);l.color.setHex(a.color);l.intensity=brightness(a,time)*(1-.68*keys.reduce((m,k)=>k.light===a?k.mix:m,0))})
 castKeys(lights,time,dt)

 beam.visible=torch.visible&&q>0
 if(beam.visible){
  beam.position.set(torch.position.x,torch.position.y,-.18)
  beamLook.copy(torch.target.position)
  beam.lookAt(cam.localToWorld(beamLook.clone()))
  beamMat.uniforms.uPower.value=Math.min(1.2,torch.intensity/26)
 }

 dust.visible=q>0
 if(dust.visible){
  const cx=view.position.x,cz=view.position.z
  for(let i=0;i<DUST;i++){
   const j=i*3
   dustPos[j]+=dustVel[j]*dt;dustPos[j+1]+=dustVel[j+1]*dt;dustPos[j+2]+=dustVel[j+2]*dt
   if(dustPos[j]-cx>8)dustPos[j]-=16;else if(dustPos[j]-cx<-8)dustPos[j]+=16
   if(dustPos[j+2]-cz>8)dustPos[j+2]-=16;else if(dustPos[j+2]-cz<-8)dustPos[j+2]+=16
   if(dustPos[j+1]>3.35)dustPos[j+1]=.15;else if(dustPos[j+1]<.15)dustPos[j+1]=3.35
  }
  dustGeo.attributes.position.needsUpdate=true
  dustMat.opacity=torch.visible?.28:.14
 }

 filmic.uniforms.uTime.value=time
 r.info.reset();fx.render()
 return pool.filter(l=>l.intensity).length+Number(torch.visible)
}
