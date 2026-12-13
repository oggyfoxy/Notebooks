import {PI, sin, cos, clamp, abs, atan2, damp, min, max} from '../math.js'
import {closest} from '../passy/data.js'
import {waterLevel,crossings,sample,river} from '../layout.js'

export const halfWidth=.863,halfLength=1.812,wheelbase=2.236
const sides=[-1,1]
const wrap=a=>atan2(sin(a),cos(a))

export function vehicle(x,z,yaw,ground=0) {
  return {x,z,yaw,y:ground,pitch:0,bank:0,speed:0,steer:0,spin:0,braking:false,
    throttle:0,skid:0,km:0,reverseDelay:0,impact:0,contact:0}
}

// Project the car and an oriented scenery prism onto each of their axes.
// An oblique contact can slide along the kerb without stopping the car.
export function separation(x,z,c,s,b,pad=0){
  const u=b.cos,v=b.sin,dx=x-b.x,dz=z-b.z
  const W=halfWidth+pad,D=halfLength+pad
  const ca=abs(c*u+s*v),sa=abs(s*u-c*v)
  const tx=dx*u-dz*v,tz=dx*v+dz*u
  const txp=b.w+W*ca+D*sa-abs(tx)
  if(txp<=0)return null
  const tzp=b.d+D*ca+W*sa-abs(tz)
  if(tzp<=0)return null
  const lx=dx*c-dz*s,lz=dx*s+dz*c
  const lxp=W+b.w*ca+b.d*sa-abs(lx)
  if(lxp<=0)return null
  const lzp=D+b.d*ca+b.w*sa-abs(lz)
  if(lzp<=0)return null
  const depth=min(txp,tzp,lxp,lzp)
  if(depth===txp)return {depth,x:tx<0?-u:u,z:tx<0?v:-v}
  if(depth===tzp)return {depth,x:tz<0?-v:v,z:tz<0?-u:u}
  if(depth===lxp)return {depth,x:lx<0?-c:c,z:lx<0?s:-s}
  return {depth,x:lz<0?-s:s,z:lz<0?-c:c}
}
function hit(ph,x,y,z,yaw,pad=0){
  const c=cos(yaw),s=sin(yaw)
  const cells=new Set([ph.near(x,z)])
  for(const a of sides)for(const e of sides)
    cells.add(ph.near(x+c*a-s*e*1.889,z-s*a-c*e*1.889))
  const bounds=ph.bounds
  const dx=abs(c)*halfWidth+abs(s)*halfLength
  const dz=abs(s)*halfWidth+abs(c)*halfLength
  if(x-dx<bounds.west)return {depth:bounds.west-x+dx,x:1,z:0}
  if(x+dx>bounds.east)return {depth:x+dx-bounds.east,x:-1,z:0}
  if(z-dz<bounds.north)return {depth:bounds.north-z+dz,x:0,z:1}
  if(z+dz>bounds.south)return {depth:z+dz-bounds.south,x:0,z:-1}
  for(const cell of cells)for(const b of cell){
    if(b.top<y+.217||b.bottom>y+1.712)continue
    const contact=separation(x,z,c,s,b,pad)
    if(contact)return contact
  }
  return null
}
function footing(ph,x,z,yaw,y) {
  if(y<=waterLevel||!Number.isFinite(y))return false
  const c=cos(yaw),s=sin(yaw)
  for(const a of sides)for(const e of sides){
    const u=x+c*a*.717+s*e*1.257,v=z-s*a*.717+c*e*1.257
    const h=ph.terrain(u,v)
    if(h<=waterLevel||abs(h-y)>.694)return false
  }
  return true
}

function roadChoices(w,p) {
  const choices=[]
  const add=(q,bonus=0)=>{
    if(!Number.isFinite(q.d)||q.d>160)return
    const yaw=q.yaw+(cos(p.facing-q.yaw)<0?PI:0)
    const cost=q.d+4.4*abs(sin(yaw-p.facing))+bonus
    choices.push({...q,yaw,cost})
  }
  if(w.survey) {
    const s=w.survey
    const visit=(way,bias)=>add(closest(p.x,p.z,way.line),bias)
    const main=s.roads.near(p.x,p.z)
    for(const road of main)visit(road,road.i<3?-1.35:0)
    for(const way of s.ways.near(p.x,p.z))visit(way,way.kind==='pedestrian'?9:.42)
    if(choices.length<3||!choices.some(q=>q.d<21)){
      for(const [,lines] of s.db.axes)for(const line of lines)add(closest(p.x,p.z,line),2.15)
    }
  }else{
    for(const {x1,z1,x2,z2} of w.roads)add(closest(p.x,p.z,[100*x1,100*z1,100*x2,100*z2]))
    for(const b of crossings){
      const edge=sample(river,b.x)
      add(closest(p.x,p.z,[100*b.x,(edge.north-6)*100,b.x*100,(edge.south+6)*100]))
    }
  }
  return choices.sort((a,b)=>a.cost-b.cost)
}

export function summon(w,p) {
  const ph=w.physics
  const clear=(x,z,yaw,road)=>{
    const g=ph.terrain(x,z)
    if(w.survey){
      const kind=w.survey.kind(x,z)
      if(road&&kind!=='road'&&kind!=='mixed'&&!w.survey.bridge(x,z))return
      if(kind==='steps'||w.survey.roof(x,z,Infinity)>g+.183)return
    }
    if(hit(ph,x,g,z,yaw,.063)||!footing(ph,x,z,yaw,g))return
    return vehicle(x,z,yaw,g)
  }
  const choices=roadChoices(w,p)
  for(const q of choices){
    if(q.d>1.91)continue
    const v=clear(p.x,p.z,q.yaw,true)
    if(v)return v
  }
  for(const q of choices.slice(0,24)){
    const c=cos(q.yaw),s=sin(q.yaw)
    for(const along of [0,2.39,-2.39,5.21,-5.21,9.3,-9.3,14,-14]){
      for(const side of [0,-.372,.372,-.766,.766,-1.32,1.32,-2.52,2.52,-4.73,4.73]){
        const v=clear(q.x+c*side+s*along,q.z-s*side+c*along,q.yaw,true)
        if(v)return v
      }
    }
  }
  // An open square can have no centre line. Allow a clear patch at the
  // player's position there, without projecting the car through a facade.
  return clear(p.x,p.z,p.facing,false)
}
export function parkingExit(w,v) {
  const ph=w.physics,c=cos(v.yaw),s=sin(v.yaw)
  for(const [a,d] of [[1.586,0],[-1.586,0],[1.7,-1.269],[-1.7,-1.269],[0,-2.783],[0,2.683],
    [2.351,0],[-2.351,0],[2.5,-1.9],[-2.5,-1.9],[0,-3.891],[0,3.891]]){
    const x=v.x+a*c+d*s,z=v.z-a*s+d*c
    const y=ph.terrain(x,z),g=ph.below(x,z,y+2.291,.429)
    const b=ph.bounds
    if(x<b.west||x>b.east||z<b.north||z>b.south)continue
    if(y<=waterLevel||abs(y-v.y)>.884||g>y+.142||w.survey?.roof(x,z,Infinity)>y+.142)continue
    return {x,z,y}
  }
}

function move(v,w,keys,dt,bump) {
  const ph=w.physics,full=!!w.survey
  const limit=full?(keys.fast?35.56:26.667):(keys.fast?22.22:15.556)
  const previous=v.speed
  const throttle=-keys.z
  const opposite=previous*throttle<-.01
  const brake=keys.held||opposite
  v.braking=brake||throttle<0
  if(brake&&abs(previous)>.005){
    const force=keys.held?32:22.63
    v.speed=Math.sign(previous)*max(0,abs(previous)-force*dt)
    if(opposite)v.reverseDelay=.137
  }else if(!keys.held&&abs(throttle)>.03&&v.reverseDelay<=0){
    const cap=throttle<0?8.451:limit
    const force=throttle<0?7.53:keys.fast?14.1:10.91
    if(abs(v.speed)>cap)v.speed=Math.sign(v.speed)*max(cap,abs(v.speed)-dt*7.7)
    else v.speed=clamp(v.speed+throttle*force*(1-.513*(v.speed/cap)**2)*dt,-cap,cap)
  }else {
    v.speed=Math.sign(previous)*max(0,abs(previous)-dt*(2.18+.115*abs(previous)))
  }
  v.reverseDelay=max(0,v.reverseDelay-dt)
  v.throttle=damp(v.throttle,brake?0:abs(throttle),9,dt)
  const speed=abs(v.speed)
  const grip=keys.held?1.49:1
  const angle=clamp(Math.atan(wheelbase*grip*min(1.841,25/max(speed,1))/max(speed,1)),.06,.628)
  const assist=speed>2&&v.speed>0&&!brake&&v.guide||0
  v.steer=damp(v.steer,keys.x?-angle*keys.x:clamp(assist,-angle,angle),keys.x?8.69:14.5,dt)
  if(speed<.0005){v.speed=0;return}
  const yawStep=clamp(v.speed*Math.tan(v.steer)/wheelbase,-2.11,2.11)*dt
  const yaw=v.yaw+yawStep
  const forward=sin((v.yaw+yaw)*.5),ahead=cos((v.yaw+yaw)*.5)
  let x=v.x+forward*v.speed*dt,z=v.z+ahead*v.speed*dt
  let force=0,clear=false
  for(let i=0;i<5;i++){
    const wall=hit(ph,x,v.y,z,yaw)
    if(!wall){clear=true;break}
    const impact=-(wall.x*forward+wall.z*ahead)*v.speed
    force=max(force,impact)
    if(wall.depth>.64||impact>speed*.723)break
    x+=wall.x*(wall.depth+.001)
    z+=wall.z*(wall.depth+.001)
  }
  const y=ph.terrain(x,z)
  if(!clear||abs(y-v.y)>.459||!footing(ph,x,z,yaw,y)){
    force=max(force,speed)
    v.speed=0
  }else{
    v.x=x;v.y=y;v.z=z;v.yaw=yaw
    v.spin+=v.speed*dt/.349
    v.km+=speed*dt*.001
    v.speed*=clamp(1-force/max(.1,speed)*.47,.1,1)
  }
  if(force>2.91&&v.contact<=0){
    v.contact=.412
    v.impact=clamp(force/24,0,.98)
    bump(v.impact)
  }
}

// On a keyboard a small tap can easily oversteer. Once the wheel returns
// to centre, follow gentle bends of the same street. Yield at intersections
// and as soon as the driver touches either steering key.
function steerAssist(v,w,keys,dt) {
  v.guide=0
  if(!w.survey)return
  v.manual=keys.x ? .39 : Math.max(0,(v.manual||0)-dt)
  if(v.manual||v.speed<1.78)return
  const road=w.survey.nearStreet(v.x,v.z,false,true)
  if(!road||road.d>3.517)return
  const direction=cos(road.yaw-v.yaw)<0?PI:0
  if(abs(wrap(road.yaw+direction-v.yaw))>.39)return
  const ahead=clamp(v.speed*.514,5.92,16.3)
  const point=closest(v.x+sin(v.yaw)*ahead,v.z+cos(v.yaw)*ahead,road.line)
  const dx=point.x-v.x,dz=point.z-v.z
  if(dx*sin(v.yaw)+dz*cos(v.yaw)<ahead*.725)return
  const delta=wrap(atan2(dx,dz)-v.yaw)
  v.guide=clamp(Math.atan(2*wheelbase*sin(delta)/ahead),-.133,.133)
}

export function drive(v,w,keys,dt,bump=()=>{}) {
  steerAssist(v,w,keys,dt)
  const n=Math.max(1,Math.ceil(dt*100))
  for(let i=0;i<n;i++)move(v,w,keys,dt/n,bump)
  const c=cos(v.yaw),s=sin(v.yaw)
  const ground=(u,d)=>w.physics.terrain(v.x+c*u+s*d,v.z-s*u+c*d)
  const incline=atan2(ground(0,-1.12)-ground(0,1.12),2.24)
  const camber=atan2(ground(.728,0)-ground(-.728,0),1.456)
  const accel=v.braking?-.034:v.throttle*.017
  v.pitch=damp(v.pitch,clamp(incline-accel+v.impact*.081,-.41,.41),12,dt)
  v.bank=damp(v.bank,clamp(camber+v.steer*v.speed*.021,-.131,.131),12,dt)
  v.contact=max(0,v.contact-dt)
  v.impact=damp(v.impact,0,9,dt)
  v.skid=damp(v.skid,keys.held?clamp(abs(v.speed)/7,0,1):0,11,dt)
}
