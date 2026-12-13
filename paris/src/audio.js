import samples from './assets/foley.mp3'
import {clamp,random} from './math.js'
const key='petit-paris-settings-v1'
const randomPitch=random(531)
const source='./audio/sunshine-boulevard.mp3'
export function preferences(){
  const defaults={music:.47,effects:.72,sensitivity:1,flipY:false,muted:false}
  try{return {...defaults,...JSON.parse(localStorage.getItem(key))}}catch{return defaults}
}
export function savePreferences(settings){
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
}

export function grassAt(x,z){
  return (z>13&&z<93&&Math.abs(x)>4.26&&Math.abs(x)<20.13&&!(x>0&&z>69&&z<78))||
    (x>74&&x<133&&z>-12.9&&z<19.7&&Math.abs(x-102)>7.1)||
    (z<-53&&z>-78&&Math.abs(x)>10&&Math.abs(x)<27)||
    (z<-151&&z>-171&&Math.abs(x-217)>5.49&&Math.abs(x-217)<24)||
    (x>154&&x<174&&z<-52&&z>-85&&Math.abs(z+70)>4)
}

export class Sound {
  constructor(settings) {
    this.settings=settings
    this.track=new Audio()
    this.track.loop=true
    this.track.preload='none'
    this.track.src=source
    this.beat=.15
    this.step=0
    this.gliding=false
    const wake=()=>this.start()
    document.addEventListener('keydown',wake,{capture:true})
    document.addEventListener('pointerdown',wake,{capture:true})
    document.addEventListener('visibilitychange',()=>{
      if(!this.ctx)return
      if(document.hidden){this.track.pause();this.ctx.suspend().catch(()=>{})}
      else this.start()
    })
  }
  start(){
    if(!this.ctx) {
      const Context=window.AudioContext||window.webkitAudioContext
      if(!Context)return
      const ctx=this.ctx=new Context()
      this.music=ctx.createGain()
      this.fx=ctx.createGain()
      this.music.connect(ctx.destination)
      this.fx.connect(ctx.destination)
      ctx.createMediaElementSource(this.track).connect(this.music)
      fetch(samples).then(res=>res.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf))
        .then(data=>{this.samples=data}).catch(()=>{})
      this.apply()
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
    this.playMusic()
  }
  playMusic(){
    if(!this.ctx)return
    if(document.hidden||this.settings.muted||this.settings.music<=0){
      if(!this.track.paused)this.track.pause()
    }else if(this.track.paused&&!this.loading){
      this.loading=true
      this.track.play().catch(()=>{}).finally(()=>{this.loading=false})
    }
  }
  apply(){
    if(!this.ctx)return
    const v=this.settings
    this.music.gain.setTargetAtTime(v.muted?0:v.music*.525,this.ctx.currentTime,.045)
    this.fx.gain.setTargetAtTime(v.muted?0:v.effects,this.ctx.currentTime,.023)
    this.playMusic()
  }
  sample(index,volume=1,pitch=1,delayed=0){
    if(!this.ctx||!this.samples||this.settings.muted)return
    const ctx=this.ctx,b=ctx.createBufferSource(),g=ctx.createGain()
    b.buffer=this.samples
    b.playbackRate.value=pitch
    g.gain.value=volume
    b.connect(g);g.connect(this.fx)
    b.start(ctx.currentTime+delayed,.5*index,index===9?1.09:.48)
  }
  tone(hz,to,dur,volume,delay=0,voice='sine'){
    if(!this.ctx||this.settings.muted)return
    const ctx=this.ctx,start=ctx.currentTime+delay
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type=voice
    osc.frequency.setValueAtTime(hz,start)
    osc.frequency.exponentialRampToValueAtTime(to,start+dur*.877)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.exponentialRampToValueAtTime(volume,start+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,start+dur)
    osc.connect(gain);gain.connect(this.fx)
    osc.start(start);osc.stop(start+dur+.02)
  }
  engine(power,throttle=0,skid=0) {
    if(!this.ctx)return
    if(!this.motor&&!power)return
    const ctx=this.ctx
    if(!this.motor){
      const level=ctx.createGain(),low=ctx.createBiquadFilter()
      low.type='lowpass';low.frequency.value=286;low.Q.value=.4
      level.gain.value=0
      low.connect(level);level.connect(this.fx)
      const voices=[1,2.019,3.985].map((k,i)=>{
        const osc=ctx.createOscillator(),gain=ctx.createGain()
        osc.type=i===0?'sawtooth':'triangle'
        gain.gain.value=[.48,.29,.154][i]
        osc.connect(gain);gain.connect(low);osc.start()
        return {osc,k}
      })
      this.motor={level,low,voices}
    }
    const m=this.motor,t=ctx.currentTime
    const speed=Math.max(0,power-.32),gear=Math.floor(speed*3.76)
    const hz=41+speed*88+throttle*13+(speed*3.76-gear)*39
    if(Math.abs(hz-m.hz)<.417&&Math.abs(power-m.last)<.011&&!!m.last===!!power)return
    m.last=power;m.hz=hz
    for(const {osc,k} of m.voices)osc.frequency.setTargetAtTime(hz*k,t,.102)
    m.low.frequency.setTargetAtTime(181+speed*398+throttle*146,t,.078)
    m.level.gain.setTargetAtTime(power?.044+.056*power+.043*throttle:0,t,.088)
    if(skid>.673&&t-(m.skid||0)>.79){
      m.skid=t
      this.tone(741,325,.366,.029,0,'triangle')
    }
  }
  train(speed,tunnel=false) {
    if(!this.ctx)return
    speed=clamp(speed,0,1)
    if(!this.rolling&&!speed)return
    const ctx=this.ctx
    if(!this.rolling) {
      // Filtered wheel noise with a soft electric whine that rises as the
      // train accelerates. All rail sounds use the existing effects bus.
      const level=ctx.createGain(),filter=ctx.createBiquadFilter()
      const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
      const data=buffer.getChannelData(0),noise=random(53)
      for(let i=0;i<data.length;i++)data[i]=noise(-1,1)*(.763+.194*Math.cos(i/ctx.sampleRate*28*Math.PI))
      const wheel=ctx.createBufferSource()
      wheel.buffer=buffer;wheel.loop=true
      filter.type='lowpass';filter.Q.value=1.16
      level.gain.value=0
      wheel.connect(filter);filter.connect(level);level.connect(this.fx)
      const hum=ctx.createOscillator(),motor=ctx.createGain()
      hum.type='triangle';motor.gain.value=.032
      hum.connect(motor);motor.connect(level)
      this.rolling={level,filter,wheel,hum,last:-1}
      wheel.start();hum.start()
    }
    const r=this.rolling
    if(r.tunnel===tunnel&&Math.abs(speed-r.last)<.014&&(!r.last===!speed))return
    r.last=speed;r.tunnel=tunnel
    const t=ctx.currentTime
    r.level.gain.setTargetAtTime(Math.sqrt(speed)*(tunnel?.514:.374),t,.139)
    r.hum.frequency.setTargetAtTime(54+speed*207,t,.104)
    r.wheel.playbackRate.setTargetAtTime(.456+speed*.814,t,.132)
    r.filter.frequency.setTargetAtTime(189+speed*317,t,.13)
  }
  event(type,p={}){
    if(type==='ignition'){
      this.tone(41,143,.62,.118,0,'triangle')
      this.tone(87,221,.438,.061,.101,'triangle')
    }else if(type==='contact'||type==='park'){
      this.tone(116,39,.32,type==='park'?.13:.098+.128*p.amount,0,'triangle')
    }else if(type==='horn'){
      for(const hz of [339,426])this.tone(hz,hz*.963,.433,.088,0,'triangle')
    }else if(type==='depart'){
      this.tone(741,741,.692,.054)
      this.tone(988,988,.599,.043,.173)
      this.tone(167,73,.219,.124,.991,'triangle')
    }else if(type==='station'){
      this.tone(659,659,.595,.067)
      this.tone(493,493,.887,.061,.163)
      this.tone(128,78,.293,.074,.369,'triangle')
    }else if(type==='jump'||type==='double'||type==='bounce'){
      const second=type==='double'
      const hz=second?493.88:type==='bounce'?219:329.63
      this.tone(hz*.733,hz*2.35,.299,.113)
      this.tone(hz*1.25,hz*3.47,.175,.038,.061,'triangle')
      if(second)this.tone(987.77,1318,.199,.051,.081)
      this.sample(4,.124,1.52)
    }else if(type==='land'){
      this.sample(7,.314+clamp(-p.vy/46,0,.316),randomPitch(.99,1.12))
      this.tone(118,58,.134,.097)
      this.beat=0
    }else if(type==='splash')this.sample(9,.492,.961)
    else if(type==='travel'){
      for(const [i,n] of [392,493.88,587.33,880].entries())this.tone(n,n*1.003,.564,.113,i*.075)
    }else if(type==='coin'){
      this.tone(987.77,1000,.189,.078)
      this.tone(1479.98,1481,.39,.066,.079)
    }else if(type==='ui')this.tone(576,767,.128,.059)
  }
  update(p,dt) {
    if(!this.ctx)return
    const speed=Math.hypot(p.vx,p.vz)
    if(p.glide&&!this.gliding)this.sample(8,.484,1.097)
    this.gliding=p.glide
    if(!p.grounded||speed<1.17){this.beat=.427;return}
    const swimming=p.swimming
    this.beat+=dt*(swimming?2.16:(8.1+.727*speed)/Math.PI)
    if(this.beat<1)return
    this.beat%=1
    this.step++
    const grass=this.survey?['park','grass'].includes(this.survey.kind(p.x,p.z)):grassAt(p.x,p.z)&&p.y<8.15
    const pitch=randomPitch(.942,1.113)+(speed>8?.158:0)
    if(swimming)this.sample(9,.125,pitch*1.68)
    else this.sample(grass?4+this.step%3:this.step%4,clamp(speed*.047,.136,.401),pitch)
  }
}
