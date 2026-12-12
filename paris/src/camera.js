import * as T from 'three'
import { clamp, cos, sin, atan2, damp, mix, PI, hypot, min, max, turn } from './math.js'

const pos=new T.Vector3(), arm=new T.Vector3()
export class CameraRig {
  constructor(renderer,physics) {
    this.renderer=renderer
    this.cam=renderer.camera
    this.physics=physics
    this.targetYaw=this.yaw=0
    this.pitch=0
    this.targetPitch=0
    this.first=false
    this.eyeFov=68
    this.desiredDist=this.dist=7.15
    this.actual=7.15
    this.followY=0
    this.fly=false
  }
  place(place,p) {
    const [tx,tz]=place.aim
    this.targetYaw=this.yaw=atan2(place.x-tx,place.z-tz)
    this.targetPitch=this.pitch=place.pitch
    this.followY=p.y
    this.desiredDist=this.dist=7.15
    this.actual=this.dist
    this.fly=false
    this.snap=true
    this.update(p,{},0)
  }
  center(p) {
    this.targetYaw=this.yaw=p.facing+PI
    this.targetPitch=this.first?0:.218
    this.eyeFov=68
    this.desiredDist=this.dist=7.15
  }
  setFirst(yes) {
    if(this.fly)this.setFly(false)
    this.first=yes
    this.eyeFov=68
    this.pitch=this.targetPitch=clamp(this.pitch,-.39,.75)
    this.snap=true
  }
  setFly(yes) {
    if(yes===this.fly)return
    this.fly=yes
    if(yes) {
      this.saved={yaw:this.yaw,targetYaw:this.targetYaw,targetPitch:this.targetPitch,pitch:this.pitch,dist:this.dist,desiredDist:this.desiredDist}
      this.fov=this.cam.fov
    } else {
      Object.assign(this,this.saved)
      this.snap=true
    }
  }
  input(input,dt) {
    this.targetYaw+=input.turn
    this.yaw=damp(this.yaw,this.targetYaw,32,dt)
    if(Math.abs(this.targetYaw-this.yaw)<.00015)this.yaw=this.targetYaw
    this.targetPitch=clamp(this.targetPitch+input.tilt,this.fly||this.first?-1.48:-.419,this.fly||this.first?1.54:1.04)
    this.pitch=damp(this.pitch,this.targetPitch,32,dt)
    if(Math.abs(this.targetPitch-this.pitch)<.00015)this.pitch=this.targetPitch
    if(this.fly) {
      this.fov=clamp(this.fov+input.zoom*3.1,18,99)
    }else if(this.first){
      this.eyeFov=clamp(this.eyeFov+input.zoom*3.1,34,90)
    }else{
      this.desiredDist=clamp(this.desiredDist+input.zoom,.74,13.4)
      this.dist=damp(this.dist,this.desiredDist,15,dt)
      if(Math.abs(this.dist-this.desiredDist)<.001)this.dist=this.desiredDist
    }
  }
  update(p,input,dt) {
    const cam=this.cam,yaw=this.yaw
    const {bounds,terrain}=this.physics
    const narrow=clamp(1.05-cam.aspect,0,.57)
    const targetFov=this.fly?this.fov:this.first?this.eyeFov+narrow*16:64+narrow*27+(input.fast&&hypot(p.vx,p.vz)>7?3:0)
    if(this.snap||Math.abs(cam.fov-targetFov)>.02) {
      cam.fov=this.snap?targetFov:damp(cam.fov,targetFov,8,dt)
      cam.updateProjectionMatrix()
    }
    const avatar=this.renderer.uniforms.uAvatar.value
    avatar.set(p.x,p.y+1.153,p.z,this.fly||this.first?0:1)
    if(this.fly) {
      const speed=(input.fast?35:10.45)*dt
      cam.position.x=clamp(cam.position.x+speed*(input.x*cos(yaw)+input.z*sin(yaw)),bounds.west-11,bounds.east+11)
      cam.position.z=clamp(cam.position.z+speed*(input.z*cos(yaw)-input.x*sin(yaw)),bounds.north-11,bounds.south+11)
      const minY=Math.max(-2.411,terrain(cam.position.x,cam.position.z)+.37)
      cam.position.y=clamp(cam.position.y+speed*input.lift,minY,this.physics.survey?275:158)
      cam.rotation.set(-this.pitch,yaw,0,'YXZ')
      return
    }
    this.followY=this.snap?p.y:damp(this.followY,p.y,p.grounded?17:10,dt)
    this.followY=clamp(this.followY,p.y-.767,p.y+.966)
    if(Math.abs(this.followY-p.y)<.0002)this.followY=p.y
    if(this.first){
      const eye=p.swimming?1.47:1.665
      cam.position.set(p.x,this.followY+eye,p.z)
      cam.rotation.set(-this.pitch,yaw,0,'YXZ')
      this.snap=false
      return
    }
    const portrait=clamp((3.45-this.dist)/2.71,0,1)
    const angle=this.pitch+mix(.311+narrow*.175,.086,portrait)
    arm.set(sin(yaw)*cos(angle),sin(angle),cos(yaw)*cos(angle))
    pos.set(p.x,this.followY+1.235+.699*portrait,p.z)
    const d=this.dist+narrow*.56*(1-portrait)
    const maxDistance=this.physics.cameraDistance(pos,arm,d)
    this.actual=this.snap?maxDistance:min(maxDistance,damp(this.actual,maxDistance,7.36,dt))
    if(Math.abs(this.actual-maxDistance)<.001)this.actual=maxDistance
    cam.position.copy(pos).addScaledVector(arm,this.actual)
    const yLimit=Math.max(-2.435,terrain(cam.position.x,cam.position.z)+.311)
    const bottom=max(yLimit,cam.position.y)
    let pitch=this.pitch
    if(bottom>cam.position.y){
      pitch+=atan2(bottom-pos.y,hypot(cam.position.x-p.x,cam.position.z-p.z))-angle
      cam.position.y=bottom
    }
    const closer=clamp((4-this.actual)/3,0,1)
    cam.rotation.set(-pitch-.233*closer+.147*portrait,yaw,0,'YXZ')
    this.snap=false
  }
}
