import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {SMAAPass} from 'three/examples/jsm/postprocessing/SMAAPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(74,1,.04,42),r=new T.WebGLRenderer({antialias:true})
document.body.append(r.domElement)
r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.info.autoReset=false
scene.fog=new T.FogExp2(0x383336,.024)
const pm=new T.PMREMGenerator(r),room=new RoomEnvironment()
scene.environment=pm.fromScene(room).texture;scene.environmentIntensity=.17;pm.dispose();room.dispose()
cam.rotation.order='YXZ';scene.add(cam)
export const torch=new T.SpotLight(0xfff5dc,42,17,.47,.72)
cam.add(torch,torch.target);torch.target.position.z=-1;torch.position.set(.17,-.17,0);torch.visible=false
const pool=Array.from({length:9},()=>new T.PointLight(0xffffff,0,7))
scene.add(...pool)
const mirror=new Reflector(new T.PlaneGeometry(4.6,23.6),{textureWidth:640,textureHeight:360,multisample:0,color:0xbadcea})
mirror.rotation.x=-Math.PI/2;mirror.position.y=.003;mirror.material.transparent=true
mirror.material.fragmentShader=mirror.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );','gl_FragColor = vec4( blendOverlay( base.rgb, color ), 0.025 );')
mirror.material.fragmentShader=mirror.material.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 uv = vUv.xy / vUv.w;
 float grain = fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
 vec4 base = vec4(0.);
 for(int j=-3;j<=3;j++){
   float d = (float(j)+grain-.5)*.007;
   base += texture2D(tDiffuse,uv+vec2((grain-.5)*.007,d)) / 7.;
 }`)
scene.add(mirror)
const fx=new EffectComposer(r)
fx.addPass(new RenderPass(scene,cam));fx.addPass(new UnrealBloomPass(new T.Vector2(512,256),.15,.4,.8));fx.addPass(new OutputPass())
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
export function draw(lights,time,view=cam){
 lights.sort((a,b)=>a.p.distanceToSquared(view.position)-b.p.distanceToSquared(view.position))
 pool.forEach((l,i)=>{const a=lights[i];l.position.copy(a.p);l.color.setHex(a.color);l.intensity=i>=5+q||a.off?0:a.power*(a.p.z===-3&&Math.sin(time*.009)>.96?.54:1)})
 r.info.reset();if(q>=2)fx.render();else r.render(scene,cam)
 return pool.filter(l=>l.intensity).length+Number(torch.visible)
}
