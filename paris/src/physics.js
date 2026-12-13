import { min, max, cos, sin, abs, clamp, hypot, mix, atan2, damp, turn, PI } from './math.js'
import { terrain, bounds, pavement, waterLevel } from './layout.js'

const CELL=12
const unit=n=>Math.floor(n/CELL)
const radius=.331, height=2.175
const walkableStep=.348

// Signed-axis projection into an oriented, vertical collision prism.
function horizontal(x,z,b,pad=0) {
  const dx=x-b.x,dz=z-b.z
  return abs(dx*b.cos-dz*b.sin)<b.w+pad && abs(dx*b.sin+dz*b.cos)<b.d+pad
}
function rayBox(a,dir,b) {
  const dx=a.x-b.x,dz=a.z-b.z
  const p=[dx*b.cos-dz*b.sin,a.y-b.y,dx*b.sin+dz*b.cos]
  const v=[dir.x*b.cos-dir.z*b.sin,dir.y,dir.x*b.sin+dir.z*b.cos]
  const half=[b.w+.125,(b.top-b.bottom)*.5+.088,b.d+.125]
  let from=-Infinity,to=Infinity
  for(let i=0;i<3;i++) {
    if(abs(v[i])<.0000001) {
      if(abs(p[i])>half[i])return Infinity
    } else {
      const t0=(-half[i]-p[i])/v[i],t1=(half[i]-p[i])/v[i]
      from=max(from,min(t0,t1))
      to=min(to,max(t0,t1))
      if(from>to)return Infinity
    }
  }
  return from>=0?from:Infinity
}
export class Physics {
  constructor(survey=null) {
    this.bounds=survey?.bounds??bounds
    this.terrain=survey?.terrain??terrain
    this.survey=survey
    this.shapes=[]
    this.cells=new Map()
    this.pads=[]
    this.clock=0
  }
  box(x,y,z,w,h,d,yaw=0,kind='wall') {
    const box={x,y,z,w:w*.5,d:d*.5,bottom:y-h*.5,top:y+h*.5,cos:cos(yaw),sin:sin(yaw),kind}
    this.shapes.push(box)
    const rx=abs(box.cos*box.w)+abs(box.sin*box.d)+.58
    const rz=abs(box.sin*box.w)+abs(box.cos*box.d)+.58
    for(let i=unit(x-rx);i<=unit(x+rx);i++)for(let j=unit(z-rz);j<=unit(z+rz);j++) {
      const key=i+j*256
      if(!this.cells.has(key))this.cells.set(key,[])
      this.cells.get(key).push(box)
    }
    return box
  }
  removeBox(box) {
    const i=this.shapes.indexOf(box)
    if(i===-1)return
    this.shapes.splice(i,1)
    const radius=hypot(box.w,box.d)+.58
    for(let i=unit(box.x-radius);i<=unit(box.x+radius);i++){
      for(let j=unit(box.z-radius);j<=unit(box.z+radius);j++){
        const key=i+j*256,cell=this.cells.get(key)
        if(!cell)continue
        const k=cell.indexOf(box)
        if(k!==-1)cell.splice(k,1)
        if(cell.length===0)this.cells.delete(key)
      }
    }
  }
  near(x,z) { return this.cells.get(unit(x)+unit(z)*256)||[] }
  below(x,z,cap=Infinity,pad=.15) {
    let g=this.terrain(x,z)
    if(this.survey)g=max(g,this.survey.roof(x,z,cap+.005))
    for(const b of this.near(x,z)){
      if(b.top>g&&b.top<=cap+.0001&&horizontal(x,z,b,pad))g=b.top
    }
    return g
  }
  cameraDistance(origin,dir,distance) {
    let d=distance
    const tx=origin.x+dir.x*d,tz=origin.z+dir.z*d
    for(let i=unit(min(origin.x,tx));i<=unit(max(origin.x,tx));i++) {
      for(let j=unit(min(origin.z,tz));j<=unit(max(origin.z,tz));j++) {
        const cell=this.cells.get(i+j*256)
        if(!cell)continue
        for(const b of cell){
          if(['post','trunk','rail','garden','pot','bench','awning','stair'].includes(b.kind))continue
          d=min(d,rayBox(origin,dir,b)-.163)
        }
      }
    }
    return clamp(d,.63,distance)
  }
  separate(p,x,z) {
    const margin=p.grounded?walkableStep:0
    for(const b of this.near(x,z)){
      if(b.top<=p.y+margin+.001||b.bottom>=p.y+height-.034)continue
      if(b.kind==='deck'&&p.y<b.bottom+.01)continue
      const dx=x-b.x,dz=z-b.z
      const fx=dx*b.cos-dz*b.sin,fz=dx*b.sin+dz*b.cos
      if(abs(fx)>=b.w+radius||abs(fz)>=b.d+radius)continue
      let nx=fx-clamp(fx,-b.w,b.w),nz=fz-clamp(fz,-b.d,b.d)
      let d=hypot(nx,nz)
      if(d>=radius)continue
      if(d<1e-8){
        if(b.w-abs(fx)<b.d-abs(fz)) {
          nx=fx<0?-1:1;nz=0;d=abs(fx)-b.w
        }else{
          nx=0;nz=fz<0?-1:1;d=abs(fz)-b.d
        }
      } else {nx/=d;nz/=d}
      const ax=nx*b.cos+nz*b.sin,az=-nx*b.sin+nz*b.cos
      x+=ax*(radius-d)
      z+=az*(radius-d)
      const into=min(0,p.vx*ax+p.vz*az)
      p.vx-=into*ax;p.vz-=into*az
    }
    const bounds=this.bounds
    p.x=clamp(x,bounds.west,bounds.east)
    p.z=clamp(z,bounds.north,bounds.south)
  }
  step(p,input,yaw,dt,event) {
    // Limit horizontal and vertical travel per substep, even on a slow GPU.
    const n=max(1,Math.ceil(dt*120)), h=dt/n
    if(input.press)p.buffer=.145
    for(let i=0;i<n;i++)this.advance(p,input,yaw,h,event)
  }
  advance(p,input,yaw,dt,event) {
    this.clock+=dt
    p.cooldown=max(0,p.cooldown-dt)
    p.squash=damp(p.squash,0,14,dt)
    p.hold=input.held?p.hold+dt:0
    const len=hypot(input.x,input.z)
    const scale=1/max(1,len)
    const mx=(input.x*cos(yaw)+input.z*sin(yaw))*scale
    const mz=(input.z*cos(yaw)-input.x*sin(yaw))*scale
    const speed=p.swimming?5.9:p.glide?9.3:input.fast?11.05:6.65
    if(len>.075){
      const look=atan2(mx,mz)
      p.bank=damp(p.bank,-.155*sin(look-p.facing),8,dt)
      p.facing=turn(p.facing,look,18,dt)
    }else p.bank=damp(p.bank,0,11,dt)
    const accel=p.grounded?(len>.075?13.5:21):p.glide?4.7:7.6
    p.vx=damp(p.vx,speed*mx,accel,dt)
    p.vz=damp(p.vz,speed*mz,accel,dt)
    if(p.grounded) {
      p.grace=.107
      p.airJump=true
    }else p.grace=max(0,p.grace-dt)
    if(p.buffer>0&&(p.grace>0||p.airJump)) {
      const air=p.grace<=0
      if(air)p.airJump=false
      p.vy=p.swimming?16.78:air?10.16:11.45
      p.buffer=0;p.grace=0;p.grounded=false;p.swimming=false;p.glide=false
      p.squash=-.134
      event(air?'double':'jump',p)
    }
    p.buffer=max(0,p.buffer-dt)
    p.glide=!p.grounded&&p.hold>.22&&p.vy<=0&&p.y>waterLevel
    p.vy=max(p.glide?-2.43:-29,p.vy-(p.vy>0&&!input.held&&p.cooldown<=0?34:25.85)*dt)
    this.separate(p,p.x+p.vx*dt,p.z+p.vz*dt)
    let yy=p.y+p.vy*dt
    if(p.vy>0){
      for(const b of this.near(p.x,p.z)){
        if(b.bottom<p.y+height-.001||b.bottom>=yy+height||b.kind==='deck')continue
        if(horizontal(p.x,p.z,b,radius*.7)){
          p.vy=0
          yy=b.bottom-height
        }
      }
    }
    const floorHere=this.below(p.x,p.z,p.y+(p.grounded?walkableStep:.005),.213)
    p.groundY=floorHere
    // Keep soles in contact on slopes and when stepping off a kerb.
    // Once a jump starts, only an actual landing can end it.
    if(yy<=floorHere+.001||(p.grounded&&p.vy<=0&&p.y-floorHere<=walkableStep)) {
      if(!p.grounded&&p.vy<-2.2) {
        p.squash=clamp(-p.vy*.012,.082,.226)
        event(floorHere<waterLevel?'splash':'land',p)
      }
      p.y=floorHere
      p.vy=0
      p.grounded=true
      p.glide=false
      p.swimming=floorHere<waterLevel
      if(!p.cooldown)for(const pad of this.pads) {
        if(abs(pad.y-p.y)<.585&&hypot(pad.x-p.x,pad.z-p.z)<pad.r) {
          p.vy=pad.force;p.grounded=false;p.squash=-.22
          p.cooldown=1.84;p.grace=0;p.airJump=true
          event('bounce',p,pad)
          break
        }
      }
    } else {
      p.y=yy
      p.grounded=false
      p.swimming=false
    }
  }
}
export function playerAt(x,z,facing=-.568,y=pavement) {
  return {x,y,z,vx:0,vy:0,vz:0,groundY:y,grounded:true,bank:0,squash:0,buffer:0,airJump:true,
    grace:0,hold:0,glide:false,swimming:false,cooldown:0,facing}
}
