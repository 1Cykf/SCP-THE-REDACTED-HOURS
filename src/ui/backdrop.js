const obsUrl=new URL('../assets/observation.png',import.meta.url).href

export function createBackdrop(menu){
 const canvas=document.createElement('canvas')
 canvas.id='liveFeed'
 canvas.setAttribute('aria-hidden','true')
 menu.prepend(canvas)

 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'})
 if(!gl)return()=>{}

 const vs=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
 const fs=`precision highp float;
 varying vec2 v;
 uniform sampler2D uBg,uHand;
 uniform vec2 uView,uTexSize,uPan,uAlign;
 uniform float uTime;

 float hash(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
 }
 float fbm(vec2 p){
  float a=.5,s=0.;
  for(int i=0;i<3;i++){s+=a*noise(p);p=p*2.03+vec2(13.1,7.7);a*=.5;}
  return s;
 }
 vec3 rain(vec2 uv,float scale,float speed,float t){
  vec2 st=uv*vec2(scale*1.8,scale*.35);
  float id=hash(vec2(floor(st.x),scale));
  st.y+=t*speed*(.7+.6*id)+id*19.;
  vec2 cell=vec2(fract(st.x)-.5,fract(st.y)-.5);
  float row=floor(st.y);
  float h=hash(vec2(floor(st.x),row));
  float active=step(.62,h);
  float wobble=sin(st.y*3.2+h*6.28)*.14;
  float dropY=mix(.38,-.38,fract(st.y*.35+h));
  vec2 d=vec2(cell.x-wobble,(cell.y-dropY)*2.4);
  float r=length(d);
  float bead=smoothstep(.20,.03,r)*active;
  float trail=smoothstep(.09,.01,abs(cell.x-wobble))*smoothstep(-.35,.32,cell.y-dropY)*smoothstep(.45,.05,cell.y-dropY)*active*.5;
  vec2 n=-d*bead*1.5+vec2(-(cell.x-wobble),-.08)*trail*.35;
  return vec3(n,clamp(bead+trail*.45,0.,1.));
 }
 vec2 rot2(vec2 p,vec2 pivot,float a){
  p-=pivot;
  float c=cos(a),s=sin(a);
  return vec2(p.x*c-p.y*s,p.x*s+p.y*c)+pivot;
 }
 // Organic condensation claw track: subtle natural curve + broken wet texture along the gouge.
 vec3 scratchTrack(vec2 uv,vec2 p0,vec2 delta,float prog){
  float len=length(delta);
  vec2 dir=delta/max(.0001,len);
  vec2 perp=vec2(-dir.y,dir.x);
  vec2 rel=uv-p0;
  float proj=dot(rel,dir);
  float along=clamp(proj/max(.0001,len),0.,1.);
  float seg=smoothstep(0.,.005,proj)*smoothstep(prog*len+.003,prog*len-.004,proj)*step(.01,prog);
  float sway=(noise(vec2(along*4.5,p0.x*31.))-.5)*.0018;
  float dx=dot(rel,perp)-sway;
  float dist=abs(dx);
  float grit=mix(.62,1.,noise(vec2(along*28.,p0.x*43.)));
  float taper=smoothstep(0.,.18,along)*mix(1.,.35,smoothstep(.75,1.,along));
  float w=.0016*taper;
  float score=smoothstep(w*1.6,w*.22,dist)*seg*grit;
  float glint=smoothstep(w*2.4,w*.7,abs(dx-w*.9))*(1.-score)*seg*grit;
  return vec3(score,glint,sign(dx)*score);
 }
 vec2 coverUv(vec2 uv){
  float va=uView.x/max(1.,uView.y);
  float ia=uTexSize.x/max(1.,uTexSize.y);
  if(va>ia){
   float vh=ia/va;
   return vec2(uv.x,(1.-uAlign.y)*(1.-vh)+uv.y*vh);
  }
  float vw=va/ia;
  return vec2(uAlign.x*(1.-vw)+uv.x*vw,uv.y);
 }
 void main(){
  float t=uTime;
  vec2 base=coverUv(v);
  vec2 drift=vec2(sin(t*.23),cos(t*.29))*.0014;
  vec2 uv=(base-.5)*.984+.5+uPan*.006+drift;

  // Subtle head sway & posture breathing.
  float headMask=smoothstep(.45,.60,uv.x)*smoothstep(.76,.62,uv.x)*smoothstep(.26,.48,uv.y)*smoothstep(.92,.72,uv.y);
  float headAngle=sin(t*.78)*.015+sin(t*1.9)*.004;
  vec2 bgUv=mix(uv,rot2(uv,vec2(.60,.52),headAngle),headMask);
  bgUv.y+=sin(t*1.12)*.002*smoothstep(.35,.55,uv.x)*smoothstep(.78,.64,uv.x)*smoothstep(.04,.35,uv.y);

  // Scratch cycle (8.2s): tense press -> heavy rake down -> hold lowered exposing claw marks -> slowly creep back up.
  float activeT=max(0.,t-.65);
  float hasScr=step(.65,t);
  float st=mod(activeT,8.2);
  float reachUp=smoothstep(0.,.38,st)*(1.-smoothstep(.38,.62,st))*hasScr;
  float rake=smoothstep(.38,1.42,st)*(1.-smoothstep(4.50,5.85,st))*hasScr;
  float dragging=smoothstep(.38,1.42,st)*(1.-smoothstep(1.36,1.50,st))*hasScr;
  float chatter=sin(st*68.)*.0008*dragging;

  vec2 handDelta=vec2(-.006*rake,reachUp*.008-rake*.098-chatter);

  vec3 r1=rain(base,15.,.16,t);
  vec3 r2=rain(base+vec2(.37,.19),24.,.24,t+4.1);
  vec2 dropN=r1.xy+r2.xy*.65;
  float wetness=clamp(r1.z+r2.z*.7,0.,1.);

  // Five claw gouges carved straight down from the talon tips.
  float trackProg=hasScr*smoothstep(.38,1.42,min(st,1.42));
  float persist=hasScr*(1.-smoothstep(4.9,7.8,st));
  vec2 fullDrag=vec2(-.006,-.106);
  vec3 s0=scratchTrack(uv,vec2(.764,.604),fullDrag,trackProg);
  vec3 s1=scratchTrack(uv,vec2(.806,.759),fullDrag,trackProg);
  vec3 s2=scratchTrack(uv,vec2(.849,.797),fullDrag,trackProg);
  vec3 s3=scratchTrack(uv,vec2(.882,.765),fullDrag,trackProg);
  vec3 s4=scratchTrack(uv,vec2(.924,.688),fullDrag,trackProg);
  float score=clamp(s0.x+s1.x+s2.x+s3.x+s4.x,0.,1.)*persist;
  float glint=clamp(s0.y+s1.y+s2.y+s3.y+s4.y,0.,1.)*persist;
  float scrN=(s0.z+s1.z+s2.z+s3.z+s4.z)*persist;

  vec2 bgSample=clamp(bgUv+dropN*.016+vec2(scrN*.002,0.),0.002,0.998);
  vec3 col=texture2D(uBg,bgSample).rgb;

  // Etched condensation gouges: realistic dark score + subtle wet crimson catchlight.
  col*=1.-score*.54;
  col+=vec3(.30,.06,.045)*glint*.58;

  // Composite hand sprite along exact matched displacement.
  vec2 handUv=uv-handDelta;
  vec2 handSample=clamp(handUv+dropN*.010,0.002,0.998);
  vec4 hand=texture2D(uHand,handSample);
  col=mix(col,hand.rgb,hand.a);

  // Flickering emergency light & drifting mist.
  float sputter=1.-.30*pow(max(0.,sin(t*6.4)*sin(t*15.1+1.1)*sin(t*2.7)),3.);
  float pulse=(.90+.10*sin(t*1.35)+.04*sin(t*3.6))*sputter;
  float beaconZone=smoothstep(.26,.76,v.x)*smoothstep(.04,.94,v.y);
  float redLight=smoothstep(.15,.75,col.r-col.b*.65);
  col.r*=mix(1.,pulse*1.12,beaconZone*(.45+.55*redLight));
  col.gb*=mix(1.,.96+.04*pulse,beaconZone);

  float mist=fbm(vec2(base.x*2.2+t*.015,base.y*2.6-t*.020));
  float mist2=fbm(vec2(base.x*3.9-t*.010,base.y*3.5-t*.032));
  float fog=smoothstep(.40,.84,mist*.6+mist2*.4)*beaconZone;
  col+=vec3(.075,.009,.007)*fog*(.75+.40*pulse);
  col+=vec3(.18,.04,.03)*wetness*redLight*(.6+.4*pulse);

  float scan=.972+.028*sin(v.y*uView.y*1.15-t*22.);
  float grain=(hash(v*uView+fract(t*59.3))-.5)*.032;
  col=col*scan+grain;

  float bottomShade=smoothstep(0.,.29,v.y);
  float topShade=smoothstep(1.,.80,v.y);
  col*=mix(.13,1.,bottomShade)*mix(.48,1.,topShade);
  float leftContrast=smoothstep(0.,.38,v.x);
  col=mix(col*vec3(.32,.34,.36),col,.35+.65*leftContrast);

  gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }
 `

 function compile(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null}
  return s
 }
 const s1=compile(gl.VERTEX_SHADER,vs),s2=compile(gl.FRAGMENT_SHADER,fs)
 if(!s1||!s2)return()=>{}
 const prog=gl.createProgram()
 gl.attachShader(prog,s1);gl.attachShader(prog,s2);gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(prog));return()=>{}}
 gl.useProgram(prog)

 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW)
 const loc=gl.getAttribLocation(prog,'p')
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)

 const uBg=gl.getUniformLocation(prog,'uBg')
 const uHand=gl.getUniformLocation(prog,'uHand')
 const uView=gl.getUniformLocation(prog,'uView')
 const uTexSize=gl.getUniformLocation(prog,'uTexSize')
 const uPan=gl.getUniformLocation(prog,'uPan')
 const uAlign=gl.getUniformLocation(prog,'uAlign')
 const uTime=gl.getUniformLocation(prog,'uTime')

 function makeTex(){
  const t=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  return t
 }
 const bgTex=makeTex(),handTex=makeTex()

 function prepareLayers(image){
  const w=image.naturalWidth||1672,h=image.naturalHeight||941
  const c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
  const orig=ctx.getImageData(0,0,w,h).data
  const bgData=new Uint8ClampedArray(orig)
  const handData=new Uint8ClampedArray(w*h*4)

  const x0=Math.floor(w*.740),x1=Math.floor(w*.938)
  const y0=Math.floor(h*.185),y1=Math.floor(h*.935)
  const yInpaint=Math.floor(h*.76)

  // Step 1: Raw dark silhouette pixels inside glass pane.
  const raw=new Float32Array(w*h)
  for(let y=y0;y<y1;y++){
   const rowGlass=Math.max(70,orig[(y*w+Math.floor(w*.940))*4])
   for(let x=x0;x<x1;x++){
    const i=(y*w+x)*4
    if(orig[i]<rowGlass*.58&&orig[i+1]<44)raw[y*w+x]=1
   }
  }

  // Step 2: Morphological closing (dilate 6px, erode 6px) seals wet knuckle highlights cleanly.
  const tmp=new Float32Array(w*h)
  for(let y=y0;y<y1;y++){
   for(let x=x0;x<x1;x++){
    let m=0
    for(let dy=-6;dy<=6&&!m;dy++)for(let dx=-6;dx<=6;dx++){
     if(raw[(y+dy)*w+(x+dx)]){m=1;break}
    }
    tmp[y*w+x]=m
   }
  }
  const mask=new Float32Array(w*h)
  for(let y=y0;y<y1;y++){
   for(let x=x0;x<x1;x++){
    let all=1
    for(let dy=-6;dy<=6&&all;dy++)for(let dx=-6;dx<=6;dx++){
     if(!tmp[(y+dy)*w+(x+dx)]){all=0;break}
    }
    mask[y*w+x]=all
   }
  }

  // Step 3: Dilate closed mask by 4px for clean glass inpainting behind fingers & palm.
  const dil=new Float32Array(w*h)
  for(let y=y0;y<yInpaint;y++){
   for(let x=x0;x<x1;x++){
    let m=0
    for(let dy=-3;dy<=3&&!m;dy++)for(let dx=-4;dx<=4;dx++){
     if(mask[(y+dy)*w+(x+dx)]){m=1;break}
    }
    dil[y*w+x]=m
   }
  }

  // Step 4: Initialize dilated hand footprint from outer glass edge, then run 36-pass Laplace diffusion for seamless glass fill.
  const bufR=new Float32Array(w*h),bufG=new Float32Array(w*h),bufB=new Float32Array(w*h)
  for(let i=0;i<w*h;i++){bufR[i]=orig[i*4];bufG[i]=orig[i*4+1];bufB[i]=orig[i*4+2]}
  for(let y=y0;y<yInpaint;y++){
   for(let x=x0;x<x1;x++){
    if(!dil[y*w+x])continue
    let lx=x,rx=x
    while(lx>x0-6&&dil[y*w+lx])lx--
    while(rx<x1+4&&dil[y*w+rx])rx++
    const li=(y*w+lx)*4,ri=(y*w+rx)*4
    const f=(x-lx+1)/(rx-lx+2)
    const leftOk=orig[li]>=orig[ri]*.45
    const idx=y*w+x
    bufR[idx]=(leftOk?orig[li]:orig[ri]*.7)*(1-f)+orig[ri]*f
    bufG[idx]=(leftOk?orig[li+1]:orig[ri+1]*.55)*(1-f)+orig[ri+1]*f
    bufB[idx]=(leftOk?orig[li+2]:orig[ri+2]*.55)*(1-f)+orig[ri+2]*f
   }
  }
  for(let pass=0;pass<36;pass++){
   for(let y=y0+1;y<yInpaint-1;y++){
    for(let x=x0;x<x1;x++){
     const idx=y*w+x
     if(!dil[idx])continue
     bufR[idx]=(bufR[idx-1]+bufR[idx+1]+bufR[idx-w]+bufR[idx+w])*.25
     bufG[idx]=(bufG[idx-1]+bufG[idx+1]+bufG[idx-w]+bufG[idx+w])*.25
     bufB[idx]=(bufB[idx-1]+bufB[idx+1]+bufB[idx-w]+bufB[idx+w])*.25
    }
   }
  }
  for(let y=y0;y<yInpaint;y++){
   const yFade=y<Math.floor(h*.62)?1:1-(y-Math.floor(h*.62))/(yInpaint-Math.floor(h*.62))
   for(let x=x0;x<x1;x++){
    const idx=y*w+x
    if(!dil[idx])continue
    const i=idx*4
    // Subtle vertical rain streak modulation matching foggy glass texture.
    const streak=Math.sin(x*.42+Math.sin(y*.05)*1.7)*3.5+Math.sin(x*1.15)*2.0
    bgData[i]=Math.max(0,Math.min(255,Math.round(orig[i]*(1-yFade)+(bufR[idx]+streak)*yFade)))
    bgData[i+1]=Math.max(0,Math.min(255,Math.round(orig[i+1]*(1-yFade)+(bufG[idx]+streak*.18)*yFade)))
    bgData[i+2]=Math.max(0,Math.min(255,Math.round(orig[i+2]*(1-yFade)+(bufB[idx]+streak*.15)*yFade)))
   }
  }

  // Step 6: Anti-aliased 3x3 feather on mask -> clean RGBA hand sprite.
  let cur=mask,next=new Float32Array(w*h)
  for(let pass=0;pass<2;pass++){
   for(let y=y0+1;y<y1-1;y++){
    for(let x=x0+1;x<x1-1;x++){
     let sum=0
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)sum+=cur[(y+dy)*w+(x+dx)]
     next[y*w+x]=sum/9
    }
   }
   cur=next;next=new Float32Array(w*h)
  }

  for(let y=y0;y<y1;y++){
   const rowV=y<y0+12?(y-y0)/12:y>y1-36?(y1-y)/36:1
   for(let x=x0;x<x1;x++){
    const i=(y*w+x)*4
    const edgeX=x<x0+12?(x-x0)/12:x>x1-12?(x1-x)/12:1
    handData[i]=orig[i];handData[i+1]=orig[i+1];handData[i+2]=orig[i+2]
    handData[i+3]=Math.round(cur[y*w+x]*rowV*edgeX*255)
   }
  }

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D,bgTex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,bgData)

  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,handTex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,handData)
  return {w,h}
 }

 let ready=false,texW=1672,texH=941,startMs=0
 const img=new Image()
 img.onload=()=>{
  const size=prepareLayers(img)
  texW=size.w;texH=size.h;ready=true
 }
 img.src=obsUrl

 let targetX=0,targetY=0,panX=0,panY=0,lastT=0
 window.addEventListener('pointermove',e=>{
  if(menu.hidden)return
  targetX=(e.clientX/Math.max(1,innerWidth)-.5)*2
  targetY=(.5-e.clientY/Math.max(1,innerHeight))*2
 })

 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 return timeMs=>{
  if(!ready||menu.hidden||menu.classList.contains('terminal'))return
  if(!startMs)startMs=timeMs
  const w=menu.clientWidth||innerWidth,h=menu.clientHeight||innerHeight
  const dpr=Math.min(1.5,devicePixelRatio||1)
  const cw=Math.round(w*dpr),ch=Math.round(h*dpr)
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  gl.viewport(0,0,canvas.width,canvas.height)
  const dt=lastT?Math.min(.1,(timeMs-lastT)/1000):.016;lastT=timeMs
  const k=1-Math.exp(-5*dt)
  panX+=(targetX-panX)*k;panY+=(targetY-panY)*k
  const narrow=w<=660
  gl.uniform1i(uBg,0)
  gl.uniform1i(uHand,1)
  gl.uniform2f(uView,w,h)
  gl.uniform2f(uTexSize,texW,texH)
  gl.uniform2f(uPan,reduced.matches?0:panX,reduced.matches?0:panY)
  gl.uniform2f(uAlign,narrow?.75:.68,narrow?.5:.36)
  gl.uniform1f(uTime,reduced.matches?0:(timeMs-startMs)*.001)
  gl.drawArrays(gl.TRIANGLES,0,6)
 }
}
