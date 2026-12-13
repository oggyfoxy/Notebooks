import * as T from 'three'
import {Train} from './train.js'
import {clamp, mix, sin, cos, smoothstep, damp, PI, hypot} from '../math.js'
import {gauge} from './viaduct.js'

const both=[1,-1]
const eyes=new T.Vector3(),aim=new T.Vector3()
const angle=a=>Math.atan2(sin(a),cos(a))

// Symmetric acceleration and braking with continuous speed at each join.
// Game time is compressed. None of the timings represent a real timetable.
export function leg(start,end,cruise=24) {
  const length=Math.abs(end-start)
  const ramp=Math.min(3.42,length/cruise)
  const span=length/cruise+ramp
  return {start,end,length,ramp,span,cruise}
}
export function sampleLeg(segment,elapsed) {
  const {start,end,length,ramp,span,cruise}=segment
  const t=clamp(elapsed,0,span)
  const direction=end>start?1:-1
  const speed=cruise*Math.min(1,t/ramp,(span-t)/ramp)
  const distance=t<ramp?t*.5*speed:t>span-ramp?length-(span-t)*.5*speed:(t-ramp*.5)*cruise
  return {d:start+distance*direction,speed,t,progress:t/span}
}

function service(path,dir) {
  const visits=[425,...path.stops.slice(1).map(s=>s.d),path.length-36]
  if(dir<0)visits.reverse()
  const trips=[]
  let total=0
  for(let i=1;i<visits.length;i++){
    const run=leg(visits[i-1],visits[i],18.8)
    trips.push({...run,offset:total})
    total+=run.span+(i===visits.length-1?0:5.7)
  }
  return {total,arrive(seconds){
    const t=((seconds%total)+total)%total
    const trip=trips.findLast(e=>e.offset<=t)
    return sampleLeg(trip,t-trip.offset)
  }}
}
function stopLink(name){return name.replaceAll(' – ',' - ')}
export function accessPoints(db,paths) {
  const points=[]
  for(const [a,b,exit,ref,rer] of db.metro){
    if(rer)continue
    const x=a*.01,z=b*.01
    let station=null,closest=Infinity
    for(const [u,v,name] of db.station){
      const d=(a-u)**2+(b-v)**2
      if(d<closest){station=name;closest=d}
    }
    const stops=Object.values(paths).flatMap(path=>path.stops.filter(stop=>stopLink(stop.name)===station))
    if(stops.length)points.push({stops,x,z,exit,ref})
  }
  return points
}

export class Metro {
  constructor(w) {
    this.w=w
    this.rail=w.rail
    this.entrances=accessPoints(w.survey.db,w.rail)
    this.fleet=[]
    this.personal=new Map()
    this.clock=0
    this.ride=null
    for(const dir of both){
      const journey=service(w.rail[6],dir)
      for(let j=0;j<3;j++){
        this.fleet.push({
          train:new Train(w,w.rail[6],dir),journey,
          offset:journey.total/3*j+(dir>0?32.8:74.9)
        })
      }
    }
    w.updates.push((time,dt,eye)=>this.flow(dt,eye))
  }
  nearest(x,z,distance=14) {
    let pick=null
    for(const item of this.entrances) {
      const d=hypot(item.x-x,item.z-z)
      if(d<=distance){distance=d;pick=item}
    }
    return pick
  }
  exit(stop){
    const entries=this.entrances.filter(item=>item.stops.includes(stop))
    const preferred=stop.name==='Bir-Hakeim'?'Tour Eiffel':stop.name==='Passy'?'Place du Costa Rica':''
    return entries.find(item=>preferred&&item.exit.startsWith(preferred))||
      entries.find(item=>item.ref==='1')||entries[0]||stop
  }
  flow(dt,eye) {
    this.clock+=dt
    let weight=0
    for(const {train,journey,offset} of this.fleet) {
      const {d,speed}=journey.arrive(this.clock+offset)
      const p=train.path.at(d)
      const distance=hypot(eye.x-p.x,eye.z-p.z,eye.y-p.y)
      // The service visible from the street runs independently of the trip
      // selected by the player. Keep both windows clear during that trip.
      train.root.visible=distance<532&&d>701&&!this.ride
      if(!train.root.visible)continue
      train.place(d)
      if(d>753)weight=Math.max(weight,clamp((92-distance)/74,0,1)*speed/20)
    }
    this.nearby=weight
  }
  depart(id,index,dir,view) {
    const path=this.rail[id]
    const from=path?.stops[index],to=path?.stops[index+dir]
    if(!from||!to||!both.includes(dir))return false
    const previous=this.ride
    if(previous)previous.train.root.visible=false
    const key=id*dir
    if(!this.personal.has(key))this.personal.set(key,new Train(this.w,path,dir,true))
    const train=this.personal.get(key)
    train.root.visible=true
    const trip=leg(from.d,to.d)
    this.ride={id,path,dir,train,from,to,trip,elapsed:-1.44,d:from.d,speed:0,
      progress:0,arrived:false,open:1,view:view??(id===9?1:0),pan:0,tilt:0,yaw:0,pitch:0,zoom:0}
    train.place(from.d,1)
    return true
  }
  stop(){
    if(!this.ride)return
    this.ride.train.root.visible=false
    this.ride=null
    this.w.inTunnel=false
  }
  resetLook(view=this.ride.view) {
    Object.assign(this.ride,{view,pan:0,tilt:0,yaw:0,pitch:0,zoom:0})
  }
  advance(elapsed) {
    const r=this.ride
    const sample=sampleLeg(r.trip,elapsed)
    Object.assign(r,sample)
    r.elapsed=elapsed
    r.arrived=elapsed>=r.trip.span
    r.open=1-smoothstep(-1.22,-.36,elapsed)+smoothstep(r.trip.span+.03,r.trip.span+.885,elapsed)
    r.train.place(r.d,r.open)
    this.w.inTunnel=r.id===9||r.d<823
  }
  step(keys,dt,time,cam) {
    const r=this.ride
    this.advance(r.elapsed+dt)
    r.pan+=keys.turn
    r.tilt=clamp(r.tilt+keys.tilt,-1.232,1.33)
    r.yaw=damp(r.yaw,r.pan,31,dt)
    r.pitch=damp(r.pitch,r.tilt,31,dt)
    r.zoom=clamp(r.zoom+keys.zoom*3,-29,22)
    this.camera(cam,time)
  }
  camera(cam,time){
    const r=this.ride
    const {d,dir,view,id,path,train,speed}=r
    const car=train.cars[2],head=train.cars[4]
    const u=d/8.71
    const shake=clamp(speed/16,0,1)
    const scenery=id===6&&d>849&&d<1214
    const sway=.011*sin(3.26*u)*shake
    let yaw,pitch,fov
    if(view===0){
      // A seated eye beside the broad side window. Track the tower only
      // during the river crossing and preserve any manual look offset.
      const side=id===6?dir:-1
      eyes.set(.227*side,2.509+sway,2.25).applyQuaternion(car.quaternion).add(car.position)
      yaw=car.rotation.y-PI/2*side
      pitch=-.025
      fov=73
      if(scenery) {
        const amount=smoothstep(849,934,d)*(1-smoothstep(1126,1214,d))
        const target=Math.atan2(eyes.x-1434.627,eyes.z+491.43)
        yaw+=angle(target-yaw)*amount
        pitch-=.085*amount
      }
    }else if(view===1){
      eyes.set(0,2.593+sway,7.433).applyQuaternion(head.quaternion).add(head.position)
      const p=path.at(d+dir*56,-dir*gauge,2.344)
      yaw=Math.atan2(eyes.x-p.x,eyes.z-p.z)
      pitch=Math.atan2(eyes.y-p.y,hypot(eyes.x-p.x,eyes.z-p.z))+.045
      fov=74
    }else{
      const amount=id===6?smoothstep(833,939,d)*(1-smoothstep(1121,1218,d)):0
      const p=path.at(d-dir*45.982,0,4.132)
      const q=path.at(d-15,-44.372,6.491)
      eyes.copy(p).lerp(q,amount)
      const center=path.at(d,0,2.662)
      const tail=path.at(d-dir*29,0,2.171)
      aim.copy(tail).lerp(center,amount)
      yaw=Math.atan2(eyes.x-aim.x,eyes.z-aim.z)
      yaw+=angle(Math.atan2(eyes.x-1434.627,eyes.z+491.43)-yaw)*amount*.714
      pitch=mix(.094,-.157,amount)
      fov=mix(64,58,amount)
    }
    cam.position.copy(eyes)
    cam.rotation.set(-clamp(pitch+r.pitch,-1.5,1.51),yaw+r.yaw,sway*.144,'YXZ')
    const vfov=clamp(fov+r.zoom+clamp(1-cam.aspect,0,.62)*21,28,102)
    if(Math.abs(cam.fov-vfov)>.025){cam.fov=vfov;cam.updateProjectionMatrix()}
  }
}
