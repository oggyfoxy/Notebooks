import * as T from 'three'
import { PI, TAU, random, sin, cos, mix, tint } from './math.js'
import { model, skyPaint, enamel, gold, lit } from './geometry.js'

function balloon(b,red,trim,base) {
  const shape=[[.44,1.22],[.48,1.44],[1.16,2.18],[1.78,3.05],[2.12,3.88],[2.16,4.52],[2,5.08],[1.66,5.59],[1.14,6.03],[.58,6.28],[0,6.37]]
  const step=TAU/16
  const p=(a,r,y)=>[sin(a)*r,y,cos(a)*r]
  for(let i=0;i<16;i++){
    const a=step*i
    for(let j=1;j<shape.length;j++) {
      const [r,h]=shape[j-1],[r2,h2]=shape[j]
      const color=j===1?trim:i%2?red:base
      for(let f=0;f<3;f++){
        const a0=a+step*f/3,a1=a0+step/3
        const s0=f===0?1:1.027,s1=f===2?1:1.027
        b.face([p(a0,r*s0,h),p(a1,r*s1,h),p(a1,r2*s1,h2),p(a0,r2*s0,h2)],color,null,[.89,.89,1,1])
      }
    }
    const ends=[p(a,2.14,3.94),p(a+step/2,2.16,3.69),p(a+step,2.14,3.94)]
    b.tube(ends,.033,trim,5,4)
    if(i%2===0)b.sphere(...ends[0],.081,trim,6)
  }
  b.cyl(0,.01,0,.47,.4,.55,0xd78b3f,10)
  b.ring(0,.29,0,.45,.06,0x85443a,undefined,12)
  b.ring(0,1.24,0,.45,.049,trim,undefined,14)
  for(const a of [-1,1])for(const s of [-1,1]) b.rod([a*.28,.23,s*.28],[a*.33,1.25,s*.33],.027,0x724341,5)
  b.ball(0,.92,0,.13,.32,.13,lit(0xffc248),8)
}
export function skyLife(w) {
  const r=random(8814)
  const clouds=new T.Group()
  w.scene.add(clouds)
  const shapes=[]
  for(let s=0;s<5;s++) shapes.push(model(b=>{
    const col=skyPaint(0xfffeff)
    b.ball(0,0,0,1,.255,.43,col,22,0,.055)
    b.ball(-.12,.166,0,.42,r(.28,.52),.4,col,20,0,.04)
    for(const a of [-1,1]){
      b.ball(a*.47,.11,0,.36,r(.19,.42),.34,col,18,0,.03)
      b.ball(a*.78,.02,0,.28,r(.14,.28),.3,col,16,0,.03)
      for(let q=0;q<3;q++)b.ball(a*(1.15+.13*q),r(-.06,.02),.09,.21-q*.03,r(.063,.13),.11,col,10)
    }
  }))
  for(let i=0;i<38;i++){
    const a=i/38*TAU
    const radius=r(387,487), elev=i%3===0?r(.43,.88):i%3===1?r(.18,.37):r(.035,.145)
    const cloud=new T.Mesh(r.pick(shapes),w.material)
    cloud.rotation.y=-a
    cloud.position.set(sin(a)*radius,radius*elev,-cos(a)*radius)
    const scale=r(32,93)
    cloud.scale.set(scale,scale*r(.65,1.21),scale)
    if(w.software)cloud.layers.set(3)
    cloud.layers.enable(4)
    clouds.add(cloud)
  }
  // The full-scale Eiffel Tower should sit in front of the skyline.
  if(w.survey)clouds.scale.setScalar(4.44)
  const balloons=[]
  for(const [x,y,z,scale,c,k,base] of w.survey?[]:[
    [-34,24,-14,1.68,0xff4846,0xffba24,0xfff1bf],
    [32,28,-52,1.18,0xffb429,0xd32766,0xfff6de],
    [92,32,12,1.58,0xff6984,0xffe235,0xffeecd],
    [285,28,-20,1.56,0xff5541,0xffb323,0xfff3d9],
    [108,38,-173,1.83,0x1bbdb9,0x19699a,0xfffbdf],
    [-70,28,-132,1.35,0x1fb7d2,0xfcd125,0xfffde3],
    [222,25,100,1.26,0xff8a29,0xf94d34,0xffe9ba]
  ]) {
    const m=new T.Mesh(model(b=>balloon(b,c,k,base)),w.material)
    m.position.set(x,y,z);m.scale.setScalar(scale)
    if(w.software)m.layers.set(3)
    m.layers.enable(4)
    w.scene.add(m)
    balloons.push({m,x,y,z})
  }
  w.updates.push((time,dt,player)=>{
    clouds.position.set(player.x,w.survey?26:-5,player.z)
    clouds.rotation.y=time*.0015+.281
    for(const {m,x,y,z} of balloons){
      m.position.y=y+.94*sin(time*.45+x)
      m.position.x=x+3*sin(time*.12+z)
      m.rotation.z=.046*sin(time*.67+y)
      m.rotation.y=time*.1
    }
  })
}
