let ctx,air,ventGain
// Filtered noise for boot scuffs, relay snaps and breath. Short reflections trail the source.
function ensureAir(){
 if(!air){
  air=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const data=air.getChannelData(0)
  let last=0
  for(let i=0;i<data.length;i++){
   const w=Math.random()*2-1
   last=(last+.06*w)/1.06
   data[i]=w*.65+last*1.8
  }
 }
}
export function rustle(freq,duration,pan=0,volume=.065){
 if(!ctx)return
 ensureAir()
 const t=ctx.currentTime
 for(const delay of [0,.084,.177]){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),p=ctx.createStereoPanner()
  source.buffer=air;filter.type='bandpass';filter.Q.value=.85
  filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(freq*.38,t+duration)
  p.pan.value=Math.max(-1,Math.min(1,delay?-pan*.54:pan))
  gain.gain.setValueAtTime(0,t+delay)
  gain.gain.linearRampToValueAtTime(volume*(delay?.17:1),t+delay+duration*.16)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration+delay)
  source.connect(filter).connect(gain).connect(p).connect(ctx.destination)
  source.start(t+delay,Math.random()*.6);source.stop(t+duration+delay)
 }
}
export function sound(hz,duration,volume=.05,pan=0){
 if(!ctx)return
 const osc=ctx.createOscillator(),gain=ctx.createGain(),p=ctx.createStereoPanner(),t=ctx.currentTime
 osc.type='triangle';osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*.55,t+duration)
 p.pan.value=pan;osc.connect(gain).connect(p).connect(ctx.destination)
 gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.start();osc.stop(t+duration)
}
export function footstep(metal,crouch,pan=0,sprint=false){
 if(!ctx)return
 ensureAir()
 const t=ctx.currentTime,vol=crouch?.022:sprint?.082:.05
 const osc=ctx.createOscillator(),g1=ctx.createGain(),p1=ctx.createStereoPanner()
 const baseHz=(metal?78:64)*(1+(Math.random()-.5)*.14)
 osc.type='sine';osc.frequency.setValueAtTime(baseHz*1.4,t);osc.frequency.exponentialRampToValueAtTime(baseHz*.48,t+.11)
 p1.pan.value=pan
 g1.gain.setValueAtTime(vol,t);g1.gain.exponentialRampToValueAtTime(.0001,t+.13)
 osc.connect(g1).connect(p1).connect(ctx.destination);osc.start(t);osc.stop(t+.14)

 const src=ctx.createBufferSource(),flt=ctx.createBiquadFilter(),g2=ctx.createGain(),p2=ctx.createStereoPanner()
 src.buffer=air;flt.type='bandpass';flt.Q.value=metal?2.1:.95
 flt.frequency.setValueAtTime(metal?1450:820,t);flt.frequency.exponentialRampToValueAtTime(metal?540:310,t+.09)
 p2.pan.value=pan
 g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(vol*.75,t+.012);g2.gain.exponentialRampToValueAtTime(.0001,t+.11)
 src.connect(flt).connect(g2).connect(p2).connect(ctx.destination)
 src.start(t,Math.random()*1.5);src.stop(t+.12)
}
export function audio(active){
 if(!ctx&&active){
  ctx=new AudioContext()
  ensureAir()
  for(let hz of [49,50.3,100,151]){
   const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz;g.gain.value=.009;o.connect(g).connect(ctx.destination);o.start()
  }
  const vent=ctx.createBufferSource(),flt=ctx.createBiquadFilter()
  ventGain=ctx.createGain()
  vent.buffer=air;vent.loop=true
  flt.type='lowpass';flt.frequency.value=195;flt.Q.value=1.2
  ventGain.gain.value=.026
  vent.connect(flt).connect(ventGain).connect(ctx.destination);vent.start()
 }
 if(ctx)active?ctx.resume():ctx.suspend()
}
