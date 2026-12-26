let ctx
let air
// Filtered noise for boot scuffs, relay snaps and breath. Short reflections trail the source.
export function rustle(freq,duration,pan=0,volume=.065){
 if(!ctx)return
 if(!air){
 air=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=air.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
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
export function audio(active){
 if(!ctx&&active){ctx=new AudioContext()
 for(let hz of [49,50.3,100,151]){
 const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz;g.gain.value=.012;o.connect(g).connect(ctx.destination);o.start()}}
 if(ctx)active?ctx.resume():ctx.suspend()
}
