import * as T from 'three'
import { PI, TAU, random, sin, cos, mix, tint, quadratic } from '../math.js'
import { model, enamel, gold, lit, pane, ribbon } from '../geometry.js'
import { tiles,lawn,pathStone,sand } from '../atlas.js'

export const chalk=0xffebc6, butter=0xf5c990, marble=0xfff3d9, ochre=0xc99061
export const wrought=0x203754, brass=gold(0xffbf32), slate=0x394f74
export const poolBlue=0x1237cddd, jet=0xaffbff
export function column(b,x,y,z,height,r,color=chalk,fluted=false) {
  b.box(x,y+.051*height,z,2.875*r,.102*height,2.875*r,color)
  b.cyl(x,y+.124*height,z,r*1.12,r*1.37,.065*height,color,12)
  b.cyl(x,y+.511*height,z,r*.839,r*.982,.732*height,color,12)
  b.cyl(x,y+.888*height,z,r*1.16,r*.896,.094*height,color,12)
  b.box(x,y+.959*height,z,2.761*r,.087*height,2.766*r,color)
  if(fluted){
    b.cyl(x,y+.843*height,z,r*1.151,r*1.134,.034*height,butter,12)
    for(let i=0;i<8;i++){
      const a=i/8*TAU
      b.bar([x+.954*r*cos(a),y+height*.19,z+.954*r*sin(a)],[x+.814*r*cos(a),y+height*.802,z+.814*r*sin(a)],r*.116,marble)
    }
  }
}
// A true opening, including the soffit, with separate cut-stone voussoirs.
export function arch(b,x,y,z,width,height,depth,r,spring,col=chalk,trim=marble,detail=16) {
  b.at(x,y,z,0,()=>{
    const s=new T.Shape()
    s.moveTo(-width/2,0);s.lineTo(-r,0);s.lineTo(-r,spring)
    s.absarc(0,spring,r,PI,0,true)
    s.lineTo(r,0);s.lineTo(width/2,0);s.lineTo(width/2,height)
    s.lineTo(-width/2,height);s.closePath()
    b.extrude(s,0,depth,col,0,Math.max(7,detail*.5))
    if(detail>0)for(const a of [-1,1]) {
      const wall=depth*.5*a
      for(let j=0;j<detail;j++){
        const angle=(j+.5)/detail*PI
        b.box(cos(angle)*r*1.066,spring+sin(angle)*r*1.066,wall,
          r*.147,PI*r/detail*1.049,.085*r,trim,[0,0,angle])
      }
      for(const q of [-1,1]) {
        b.box(q*r*1.064,spring*.5,wall,r*.147,spring,.085*r,trim)
        b.box(q*(width/2+r)*.5,spring,wall,(width/2-r)*1.12,.154*r,.22*r,trim)
      }
    }
  })
}
export function archWindow(b,x,y,z,r,h,glass,frame=chalk) {
  b.box(x,y+h/2,z,r*2,h,.053,glass)
  b.cyl(x,y+h,z,r,r,.061,glass,14,[PI/2,0,0])
  b.box(x,y+h*.472,z+.042,.066,h*1.023,.053,frame)
  b.box(x,y+h,z+.042,r*2.045,.076,.057,frame)
  b.ring(x,y+h,z+.046,r+.041,.068,frame,[0,0,0],14,5,PI)
  for(const a of [-1,1])b.box(x+a*(r+.048),y+h/2,z+.061,.136,h,.137,frame)
}
export function steps(w,x,z,yaw,width,n,run,rise,y=0,col=chalk) {
  const b=w.tile(x,z)
  for(let i=0;i<n;i++) {
    const d=(i+.5)*run
    const xx=x-sin(yaw)*d, zz=z-cos(yaw)*d, h=(i+1)*rise
    b.box(xx,y+h/2,zz,width,h,run+.009,i%2?col:tint(col,.974),yaw)
    w.solid(xx,y+h/2,zz,width,h,run,yaw,'stair')
  }
}
export function pediment(b,x,y,z,width,h,d,paint=chalk) {
  const shape=new T.Shape()
  shape.moveTo(-width/2,0);shape.lineTo(0,h);shape.lineTo(width/2,0);shape.closePath()
  b.at(x,y,z,0,()=>{
    b.extrude(shape,0,d,paint)
    b.box(0,0,0,width+.144,h*.147,d+.367,marble)
    for(const a of [-1,1])b.bar([a*(width*.5+.231),0,.017],[0,h+.079,.017],h*.124,marble,d+.302)
    b.ring(0,h*.421,d/2+.061,h*.287,h*.048,butter,[0,0,0],22,6)
    b.ball(0,h*.421,d/2+.053,h*.217,h*.217,h*.053,brass,14)
  })
}
export function cross(b,x,y,z,s=1,col=brass) {
  b.cyl(x,y+.724*s,z,.054*s,.073*s,1.446*s,col,8)
  b.box(x,y+1.009*s,z,.864*s,.117*s,.117*s,col)
  b.sphere(x,y+.063*s,z,.187*s,col)
}
export function jets(w,x,z,radius,h,num,y=.42) {
  const group=new T.Group()
  group.position.set(x,y,z)
  const stream=model(b=>{
    for(let j=0;j<num;j++){
      const a=TAU*j/num
      const x=cos(a),z=sin(a)
      const curve=quadratic([x*radius,0,z*radius],[x*radius*.739,h*1.994,z*radius*.739],[x*.097,.14,z*.087],13)
      b.tube(curve,Math.min(.051,radius*.057),jet,6,16)
    }
    b.ball(0,.091,0,radius*.208,.204,radius*.213,0xf1ffff,10)
  })
  const m=new T.Mesh(stream,w.material)
  m.layers.enable(4)
  group.add(m)
  const drops=new T.InstancedMesh(model(b=>b.sphere(0,0,0,1,0xc0fbff,6)),w.material,num*3)
  drops.frustumCulled=false
  group.add(drops)
  const matrix=new T.Matrix4()
  w.scene.add(group)
  w.updates.push((time,dt,p)=>{
    group.visible=Math.hypot(p.x-x,p.z-z)<108
    if(!group.visible)return
    m.scale.y=.891+.13*sin(time*1.62+x)
    for(let i=0;i<num*3;i++){
      const a=TAU*(i%num)/num
      const t=(time*.716+i*.373)%1
      const distance=radius*(1-t*t*.923-t*(1-t)*.574)+.042*sin(time+i)
      const size=.073+.028*sin(time*6.1+i)
      matrix.makeScale(size,size*1.604,size).setPosition(cos(a)*distance,
        4*t*(1-t)*h*m.scale.y+.144*t*t,sin(a)*distance)
      drops.setMatrixAt(i,matrix)
    }
    drops.instanceMatrix.needsUpdate=true
  })
}
export function fountain(w,x,z,r=3.12,ornate=false,y=0) {
  const b=w.tile(x,z)
  const body=ornate?enamel(0x197777):chalk, edge=ornate?brass:marble
  b.at(x,y,z,0,()=>{
    b.cyl(0,.219,0,r,r+.174,.439,body,32)
    b.ring(0,.437,0,r*.979,.137,edge,undefined,36)
    b.cyl(0,.469,0,r-.164,r-.137,.064,poolBlue,32)
    b.lathe(0,.494,0,[[.922,0],[.655,.26],[.422,.311],[.231,1.011],[.426,1.14],
      [1.207,1.373],[1.22,1.544],[.318,1.532],[.203,2.063],[.821,2.281],[.83,2.362],[.196,2.378],[.12,2.673]],body,18)
    b.ring(0,2.022,0,1.184,.086,edge,undefined,24)
    b.ring(0,2.862,0,.792,.054,edge,undefined,24)
    b.sphere(0,3.211,0,.203,brass)
    for(let i=0;i<14;i++) {
      const a=TAU*i/14
      b.tube([[.75*cos(a),2.864,.75*sin(a)],[.977*cos(a),2.764,.977*sin(a)],[1.057*cos(a),2.061,1.057*sin(a)]],.039,jet,6)
    }
  })
  jets(w,x,z,r*.858,2.711,8,y+.518)
  w.solid(x,y+.248,z,r*1.762,.501,r*1.762,0,'garden')
  w.solid(x,y+1.115,z,1.651,2.214,1.611,0,'column')
}
export function plaza(w,x,z,r,material=tiles) {
  const b=w.tile(x,z)
  b.cyl(x,.019,z,r,r,.021,material,64)
  for(const rr of [r*.867,r*.891])b.ring(x,.016,z,rr,.036,0xe9aa5d,undefined,64,5)
}
