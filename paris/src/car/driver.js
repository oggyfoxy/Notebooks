import * as T from 'three'
import {PI, sin, cos, clamp, abs, damp, turn, hypot} from '../math.js'
import {playerAt} from '../physics.js'
import {roadster} from './roadster.js'
import {summon,parkingExit,drive,halfLength,halfWidth} from './physics.js'

const aim=new T.Vector3(),arm=new T.Vector3()
const shape='<svg aria-hidden="true" width="26" height="24" viewBox="0 0 32 26" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path fill="#fe5545" d="M4 10 8 3h16l4 7 2 3v8H2v-8Z"/><path fill="#87e0ff" d="m6 11 3-7h14l3 7Z"/><circle fill="#fff3c8" cx="8" cy="16" r="2"/><circle fill="#fff3c8" cx="24" cy="16" r="2"/><path d="M3 21h5v3H3zM24 21h5v3h-5z"/></svg>'

export class Driver {
  constructor(actors,ui,tr){
    this.ui=ui
    this.tr=tr
    this.actors=actors
    this.button=document.createElement('button')
    this.button.className='travel call-car'
    this.button.dataset.cmd='car'
    ui.el.querySelector('.foot').append(this.button)
    this.speed=document.createElement('div')
    this.speed.className='speedometer corner bottom right'
    this.speed.innerHTML='<i>D</i><b>0</b> km/h'
    ui.el.append(this.speed)
    this.num=this.speed.querySelector('b')
    this.gear=this.speed.querySelector('i')
    this.clear()
  }
  resetLook(){
    this.pan=this.panTarget=0
    this.pitch=this.tiltTarget=0
    this.distance=this.want=7.66
    this.free=0
    this.zoom=0
    this.yaw=this.active?.yaw||0
    this.snap=true
  }
  label(){
    const {ui,tr}=this
    const name=this.active?tr('Get out','Descendre'):tr('Car','Voiture')
    this.button.innerHTML=shape+'<span>'+name+'</span> <kbd>E</kbd>'
    this.button.title=name+' (E)'
    ui.el.classList.toggle('driving',!!this.active)
    if(this.active)ui.el.querySelector('.legend').innerHTML=
      '<span><kbd>'+tr('WASD','ZQSD')+'</kbd>'+tr('Drive','Conduire')+'</span>'+
      '<span><kbd>'+tr('Space','Espace')+'</kbd>'+tr('Brake','Freiner')+'</span>'+
      '<span><kbd>B</kbd>'+tr('View','Vue')+'</span>'
  }
  unpark(){
    if(!this.collider)return
    this.world.physics.removeBox(this.collider)
    this.collider=null
  }
  clear(){
    this.unpark()
    this.active=null
    this.parked=null
    if(this.car)this.car.root.visible=false
    this.ui.renderer.actor=this.ui.hero.root
    this.ui.sound.engine(0)
    this.label()
  }
  enter(){
    const {ui,world:w,tr}=this
    if(!w||ui.rail.active)return
    const p=ui.player
    const parked=this.parked
    this.unpark()
    const nearby=parked&&hypot(parked.x-p.x,parked.z-p.z,parked.y-p.y)<5.2
    const v=nearby?parked:summon(w,p)
    if(!v){
      this.clear()
      return ui.toast(tr('Get closer to a street','Rapproche-toi d’une rue'))
    }
    if(!this.car)this.car=roadster(this.actors)
    this.parked=null
    this.active=v
    ui.rig.setFly(false)
    this.resetLook()
    this.follow=v.y
    ui.input.reset()
    ui.photoUI()
    this.label()
    this.car.place(v)
    this.car.root.visible=true
    ui.renderer.actor=this.car.root
    ui.hero.root.visible=!ui.rig.first
    this.step({x:0,z:0,turn:0,tilt:0,zoom:0},0,0)
    ui.sound.event('ignition')
  }
  leave(){
    const {ui,world:w,active:v,tr}=this
    const exit=parkingExit(w,v)
    if(!exit){ui.toast(tr('Find a wider place to stop','Gare-toi dans un endroit plus large'));return}
    v.speed=v.steer=v.throttle=v.impact=0
    v.braking=false
    this.parked=v
    this.active=null
    this.car.place(v)
    ui.sound.engine(0)
    this.collider=w.solid(v.x,v.y+.702,v.z,halfWidth*2,1.368,halfLength*2,v.yaw,'parked')
    Object.assign(ui.player,playerAt(exit.x,exit.z,v.yaw,exit.y))
    ui.rig.place({...exit,aim:[exit.x+sin(v.yaw)*12,exit.z+cos(v.yaw)*12],pitch:.132},ui.player)
    ui.renderer.actor=ui.hero.root
    ui.hero.pose(ui.player,0,0)
    ui.input.reset()
    ui.photoUI()
    this.label()
    ui.sound.event('park')
  }
  command(key){
    const {ui}=this
    if(key==='car'){
      if(this.active)this.leave()
      else this.enter()
      return true
    }
    if(!this.active)return false
    if(key==='first'){
      ui.rig.setFirst(!ui.rig.first)
      ui.hero.root.visible=!ui.rig.first
      this.resetLook()
    }else if(key==='center')this.resetLook()
    else if(key==='horn')ui.sound.event('horn')
    else if(key==='photo')ui.capture=true
    else return false
    return true
  }
  step(keys,dt,time){
    const {ui,active:v}=this
    drive(v,this.world,keys,dt,amount=>ui.sound.event('contact',{amount}))
    Object.assign(ui.player,{x:v.x,y:v.y,z:v.z,groundY:v.y,facing:v.yaw,vx:0,vy:0,vz:0,
      grounded:true,swimming:false,glide:false,squash:0,bank:0})
    this.car.place(v)
    ui.hero.seated(this.car.root,v,time)
    this.camera(keys,dt)
    const kmh=Math.round(abs(v.speed)*3.6)
    if(this.num.textContent!==String(kmh))this.num.textContent=kmh
    const gear=v.speed<-.1?'R':kmh===0?'P':'D'
    if(this.gear.textContent!==gear)this.gear.textContent=gear
    ui.sound.engine(.32+clamp(abs(v.speed)/35,0,1),v.throttle,v.skid)
  }
  camera(keys,dt){
    const {ui,active:v}=this
    const rig=ui.rig,cam=rig.cam,first=rig.first
    const ph=this.world.physics
    this.panTarget+=keys.turn
    this.tiltTarget=clamp(this.tiltTarget+keys.tilt,first?-.936:-.334,first?.966:1.04)
    if(keys.turn||keys.tilt)this.free=1.38
    else this.free=Math.max(0,this.free-dt)
    if(!this.free&&abs(v.speed)>1.31){
      this.panTarget=turn(this.panTarget,0,4.87,dt)
      this.tiltTarget=damp(this.tiltTarget,0,5.1,dt)
    }
    this.pan=damp(this.pan,this.panTarget,31,dt)
    this.pitch=damp(this.pitch,this.tiltTarget,31,dt)
    this.yaw=this.snap||first?v.yaw:turn(this.yaw,v.yaw,9.79,dt)
    this.follow=damp(this.follow,v.y,16,dt)
    const yaw=this.yaw+PI+this.pan+(keys.lift>0&&!keys.held?PI:0)
    rig.yaw=yaw
    if(first){
      cam.position.set(.379,1.429,-.078).applyQuaternion(this.car.root.quaternion).add(this.car.root.position)
      rig.pitch=this.pitch+.086+v.pitch*.811
      cam.rotation.set(-rig.pitch,yaw,-v.bank*.571,'YXZ')
      this.zoom=clamp(this.zoom+keys.zoom*3,-36,19)
    }else{
      this.want=clamp(this.want+keys.zoom,3.628,14.934)
      this.distance=damp(this.distance,this.want,14,dt)
      const pitch=this.pitch+.369+v.pitch*.526
      const d=this.distance+abs(v.speed)*.038
      aim.set(v.x,this.follow+1.156,v.z)
      arm.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
      const allowed=ph.cameraDistance(aim,arm,d)
      this.actual=this.snap?allowed:Math.min(allowed,damp(this.actual,allowed,8,dt))
      cam.position.copy(aim).addScaledVector(arm,this.actual)
      const floor=ph.terrain(cam.position.x,cam.position.z)+.394
      const adjust=Math.max(0,floor-cam.position.y)
      cam.position.y+=adjust
      rig.pitch=this.pitch+.216+v.pitch*.383+Math.atan2(adjust,this.actual)+.114*clamp((6.82-this.distance)/2.95,0,1)
      cam.rotation.set(-rig.pitch,yaw,0,'YXZ')
    }
    const fov=(first?76+this.zoom:64)+Math.min(8.15,abs(v.speed)*.284)
    if(this.snap||abs(cam.fov-fov)>.02){
      cam.fov=this.snap?fov:damp(cam.fov,fov,6,dt)
      cam.updateProjectionMatrix()
    }
    ui.renderer.uniforms.uAvatar.value.set(v.x,v.y+.922,v.z,first?0:1)
    this.snap=false
  }
}
