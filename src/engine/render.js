import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {SMAAPass} from 'three/examples/jsm/postprocessing/SMAAPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

export const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.04,42),r=new T.WebGLRenderer({antialias:true})
document.body.append(r.domElement)
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure=1.08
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

const pool=Array.from({length:9},()=>new T.PointLight(0xffffff,0,11,1.6))
scene.add(...pool)

const mirror=new Reflector(new T.PlaneGeometry(4.6,23.6),{textureWidth:640,textureHeight:360,multisample:0,color:0x9eb8c4})
mirror.rotation.x=-Math.PI/2;mirror.position.y=.003;mirror.material.transparent=true
mirror.material.vertexShader=mirror.material.vertexShader.replace('void main() {','varying vec3 vWorldPos;\nvoid main() {\nvWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;')
mirror.material.fragmentShader=mirror.material.fragmentShader.replace('varying vec4 vUv;','varying vec4 vUv;\nvarying vec3 vWorldPos;')
mirror.material.fragmentShader=mirror.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
 float pA = sin(vWorldPos.x * 0.92 + vWorldPos.z * 0.48 + 1.1) * cos(vWorldPos.z * 0.39 - vWorldPos.x * 0.71 - 0.5);
 float pB = sin(vWorldPos.x * 1.95 - vWorldPos.z * 1.35 + 2.3) * 0.45 + cos(vWorldPos.z * 2.4 + vWorldPos.x * 0.85) * 0.32;
 float puddle = smoothstep(-0.18, 0.72, pA * 0.65 + pB * 0.35 + 0.12);
 gl_FragColor = vec4( blendOverlay( base.rgb, color ), mix(0.012, 0.046, puddle) );`)
mirror.material.fragmentShader=mirror.material.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 uv = vUv.xy / vUv.w;
 float grain = fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
 vec4 base = vec4(0.);
 for(int j=-3;j<=3;j++){
   float d = (float(j)+grain-.5)*.0065;
   base += texture2D(tDiffuse,uv+vec2((grain-.5)*.0065,d)) / 7.;
 }`)
scene.add(mirror)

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
   float vig=1.-smoothstep(.28,.88,r2*1.45)*.34;
   float grain=(hash(vUv*900.+fract(uTime*.06)*57.3)-.5)*.024;
   gl_FragColor=vec4(clamp(col*vig+grain,0.,1.),1.);
  }`
}

const fx=new EffectComposer(r)
fx.addPass(new RenderPass(scene,cam))
fx.addPass(new UnrealBloomPass(new T.Vector2(512,256),.22,.52,.80))
const filmic=new ShaderPass(FilmicShader)
fx.addPass(filmic)
fx.addPass(new OutputPass())
fx.addPass(new SMAAPass())

let q=2,scale=.85
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 r.setPixelRatio(scale);r.setSize(innerWidth,innerHeight);fx.setPixelRatio(scale);fx.setSize(innerWidth,innerHeight)
 mirror.visible=q>1;torch.castShadow=q>1;mirror.getRenderTarget().setSize(160*q+160,90*q+90)
}
quality.onchange=()=>{q=quality.selectedIndex?quality.selectedIndex-1:2;scale=[.55,.75,1,1.25][q];resize()}
window.onresize=resize;resize()

export function adapt(fps){
 if(quality.selectedIndex)return
 const old=scale
 scale=T.MathUtils.clamp(scale+(fps<42?-.1:fps>57?.05:0),.5,1)
 if(scale!==old){q=scale<.6?0:scale<.8?1:2;resize()}
}

let lastDraw=0
const beamLook=new T.Vector3()
export function draw(lights,time,view=cam){
 const dt=lastDraw?Math.min(.05,(time-lastDraw)*.001):.016
 lastDraw=time
 lights.sort((a,b)=>a.p.distanceToSquared(view.position)-b.p.distanceToSquared(view.position))
 pool.forEach((l,i)=>{const a=lights[i];l.position.copy(a.p);l.color.setHex(a.color);l.intensity=i>=6+q||a.off?0:a.power*(a.p.z===-3&&Math.sin(time*.009)>.96?.54:1)})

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
 r.info.reset();if(q>=2)fx.render();else r.render(scene,cam)
 return pool.filter(l=>l.intensity).length+Number(torch.visible)
}
