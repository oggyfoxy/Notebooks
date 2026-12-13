import * as T from 'three'
import { PI, TAU, sin, cos, random, min, max, tint, mix } from '../math.js'
import { gold, enamel, pane, lit, ribbon, leaf, model } from '../geometry.js'
import { pathStone,lawn,road,tiles,sand } from '../atlas.js'
import { lamp, bench, fence, streetSign, pennants } from '../furniture.js'
import { tree, topiary, shrub, meadow, flowers, boxwood, hedge } from '../gardens.js'
import { column, arch, archWindow, chalk, marble, butter, ochre, slate, brass, wrought, poolBlue, jets, fountain, plaza, steps, pediment } from './common.js'
import { flag } from './eiffel.js'

function pyramid(b,x,y,z,width,count=12) {
  const h=width*.663
  b.at(x,y,z,0,()=>{
    b.box(0,.122,0,width+.268,.229,width+.268,0xaecbd5)
    b.box(0,.275,0,width+.129,.163,width+.129,0x35668c)
    const p=(u,v)=>[width*.5*(u-v)/count,.292+h*(1-(u+v)/count),width*.5*(u+v)/count]
    for(let i=0;i<4;i++) b.at(0,0,0,i*PI/2,()=>{
      for(let j=0;j<count;j++){
        for(let k=0;k<count-j;k++){
          const color=0x13000000 | [0x45bfd7,0x5dcad8,0x7adce0,0x429fc3,0x3887b8][(j*31+k*23+i)%5]
          // Diamond panes staggered along both diagonals of each face.
          const points=[p(j+1,k),p(j,k),p(j,k+1)]
          if(j+k<count-1)points.push(p(j+1,k+1))
          b.face(points,color)
        }
      }
      for(let k=0;k<=count;k++){
        const f=k/count
        const g=t=>[width*(t-.5),.303,width*.5]
        for(const a of [-1,1]) {
          const base=g(a<0?f:1-f)
          const tip=[a*width*.5*(1-f),.299+h*f,width*.5*(1-f)]
          b.bar(base,tip,.06,0xd2faff)
        }
      }
      b.bar([width*.5,.301,width*.5],[0,h+.281,0],.118,0xf5ffff)
      b.box(0,.418,width/2,width,.154,.118,0xedfeff)
    })
  })
}
function palace(w,x,z,yaw,width,depth,pavilion=false,gate=false) {
  const b=w.tile(x,z)
  const detail=w.tile(x,z,82)
  const hh=pavilion?12.323:9.831
  const bays=Math.round(width/2.329)
  const step=width/bays
  const front=depth/2
  b.at(x,0,z,yaw,()=>{
    if(gate) {
      arch(b,0,0,0,width,hh,depth,1.725,3.239,0xffdb9c,marble,14)
    }else {
      b.box(0,hh*.5,0,width,hh,depth,0xffe0a9)
      b.box(0,.286,0,width+.154,.581,depth+.429,0xdca86b)
    }
    for(const y of [3.458,hh-1.383,hh]){
      b.box(0,y,0,width+.191,.294,depth+.497,marble)
      b.box(0,y-.213,0,width+.158,.127,depth+.231,0xc38d63)
    }
    const mansard=pavilion?4.492:1.923
    b.taper(0,hh+.161,0,width+.303,depth+.672,width-1.811,depth-1.977,mansard,slate)
    b.box(0,hh+mansard+.219,0,width-1.68,.169,depth-1.89,0x65819a)
    if(pavilion) {
      b.taper(0,hh+mansard+.211,0,width-1.52,depth-1.805,width*.626,.913,1.23,0x405372)
      for(const a of [-1,1]){
        b.cyl(a*(width*.5-1.08),hh+mansard+.621,0,.048,.125,1.294,brass,7)
        b.ball(a*(width*.5-1.08),hh+mansard+1.251,0,.122,.287,.122,brass)
      }
      if(gate)flag(b,0,hh+mansard+1.485,0,.446)
    }
    for(const a of [-1,1]) b.at(0,0,a*front,a===1?0:PI,()=>{
      for(let j=0;j<bays;j++){
        const xx=(j+.5-bays*.5)*step
        if(!gate||Math.abs(xx)>2.151) {
          archWindow(b,xx,.508,.049,.671,1.905,pane(0x244557),marble)
          b.box(xx,4.994,.087,1.137,2.073,.092,pane(0x345775))
          b.box(xx,5.055,.15,.062,2.164,.077,marble)
          b.box(xx,5.298,.15,1.189,.085,.081,marble)
          b.box(xx,3.888,.138,1.561,.153,.326,marble)
          b.box(xx,6.189,.127,1.489,.174,.26,marble)
        }
        b.box(xx,hh-2.214,.073,1.017,1.126,.077,pane(0x254557))
        b.box(xx,hh-.711,.137,1.457,.571,.116,0xe6b77c)
        b.box(xx,hh-.717,.216,1.204,.423,.086,chalk)
        if(!pavilion || a===-1){
          b.box(xx,hh+.972,-.039,1.21,1.368,.716,0xf9d9a8)
          b.box(xx,hh+1.001,.344,.846,1.027,.073,pane(0x304866))
          b.taper(xx,hh+1.657,-.066,1.421,1.057,.592,.273,.469,slate)
        }
      }
    })
    if(pavilion){
      for(const s of [-1,1]){
        column(b,s*(width*.5-.617),.45,front+.221,hh-1.59,.396,marble,true)
        column(b,s*(width*.5-1.563),.45,front+.386,hh-1.59,.372,chalk)
      }
      pediment(b,0,hh-.149,front+.461,width+.24,2.991,1.042)
      b.box(0,hh-1.037,front+.413,width,1.549,1.102,chalk)
      b.box(0,hh-1.068,front+1.016,width*.795,.989,.206,butter)
      if(gate) {
        b.panel(0,hh-1.019,front+1.155,width*.716,.859,0xffffff,w.atlas.text('MUSÉE DU LOUVRE',null,'#703f27','Georgia,serif'))
        archWindow(b,0,5.787,front+.226,1.157,2.608,pane(0x275674),marble)
        b.cyl(0,7.36,front+.356,.654,.654,.104,brass,26,[PI/2,0,0])
        b.cyl(0,7.36,front+.429,.554,.554,.088,marble,24,[PI/2,0,0])
        b.bar([0,7.356,front+.485],[.091,7.793,front+.485],.071,wrought)
        b.bar([0,7.356,front+.485],[-.335,7.54,front+.485],.065,wrought)
      }
    }
  })
  detail.at(x,0,z,yaw,()=>{
    for(let i=1;i<bays;i++) {
      const px=(i-bays*.5)*step
      if(gate&&Math.abs(px)<2)continue
      column(detail,px,3.617,front+.118,hh-5.096,.216,marble)
      detail.box(px,1.641,front+.049,.426,3.322,.306,butter)
      for(let j=0;j<6;j++)detail.box(px,.327+j*.524,front+.236,.464,.486,.186,chalk)
      detail.box(px,hh+.23,front+.015,.494,.428,.596,marble)
      if(i%2===0&&!pavilion) {
        detail.cyl(px,hh+.783,front+.058,.213,.312,.879,chalk,8)
        detail.sphere(px,hh+1.315,front+.058,.219,marble,8)
      }
    }
    for(const a of [-1,1]) {
      detail.box(a*(width*.5-.976),hh+2.896,-1.774,.879,2.757,.891,butter)
      detail.box(a*(width*.5-.976),hh+4.351,-1.774,1.041,.213,1.074,chalk)
    }
  })
  const total=hh+(pavilion?5.591:2.214)
  if(gate) {
    for(const a of [-1,1]){
      const offset=a*(width/2+1.79)/2
      w.solid(x+cos(yaw)*offset,total/2,z-sin(yaw)*offset,width/2-1.79,total,depth,yaw)
    }
    w.solid(x,total/2+2.343,z,width,total-4.686,depth,yaw)
  }else w.solid(x,total/2,z,width,total,depth+.368,yaw)
  w.blocks.push({x,z,w:width,d:depth,yaw,h:total})
}
function basin(w,x,z,dx,dz,side) {
  const b=w.tile(x,z)
  const p=[[x,0,z],[x+dx,0,z],[x,0,z+dz]]
  b.face(p.map(([a,_,f])=>[a,.108,f]),poolBlue)
  for(let i=0;i<3;i++){
    const a=p[i],f=p[(i+1)%3]
    b.bar(a,f,.43,marble,.273)
  }
  if(side)jets(w,x+dx*.273,z+dz*.271,1.698,1.568,6,.138)
}
export function louvre(w) {
  const x=205,z=-74.3
  const b=w.tile(x,z)
  w.floor(x,z,56,48,pathStone,.011)
  for(const s of [-1,1]){
    palace(w,202.5,z+s*21.739,s>0?PI:0,32.01,6.491)
    palace(w,181.2,z+s*21.739,s>0?PI:0,10.43,7.88,true)
    palace(w,224,z+s*21.739,s>0?PI:0,10.73,7.865,true)
    palace(w,225.66,z+s*11.88,-PI/2,11.947,6.581)
    basin(w,189.321,z+s*16.211,14.689,-s*13.966,true)
    basin(w,220.625,z+s*16.231,-14.513,-s*13.972,false)
    pyramid(b,211.45,.127,z+s*11.641,4.966,5)
    for(let i=0;i<7;i++)lamp(w,179.6+i*6.491,z+s*16.862,0,false,.844)
    for(let i=0;i<4;i++) {
      tree(w,173.994,z+s*(6.13+i*5.451),.819,i%2)
      topiary(w,176.1,z+s*(6+i*4),1.01)
    }
    bench(w,179.44,z+s*11.177,PI/2)
  }
  palace(w,225.66,z,-PI/2,11.913,7.981,true,true)
  pyramid(b,x,0,z,15.92,13)
  // Receding ledges make the glass slopes climbable from every side.
  for(let i=0;i<8;i++){
    const d=15.61-i*1.95
    w.solid(x,.767+i*1.314,z,d,1.395,d,0,'slope')
  }
  for(const a of [-1,1])w.solid(211.45,1.746,z+a*11.641,3.571,3.255,3.571,0,'slope')
  streetSign(w,181.217,z+5.68,-1.75,'LE LOUVRE','1')
}
export function concorde(w) {
  const x=139,z=-79
  const b=w.tile(x,z)
  plaza(w,x,z,16.625,tiles)
  b.at(x,.046,z,0,()=>{
    b.box(0,.197,0,4.166,.401,4.166,butter)
    b.box(0,.493,0,3.761,.233,3.761,marble)
    b.box(0,1.692,0,3.085,2.437,3.085,0xd9a97b)
    b.box(0,2.99,0,3.381,.23,3.381,0xede0c3)
    b.taper(0,3.024,0,1.682,1.682,1.117,1.117,10.214,0xffc880)
    b.taper(0,13.226,0,1.121,1.121,.026,.026,1.311,brass)
    const r=random(73)
    for(let side=0;side<4;side++)b.at(0,0,0,side*PI/2,()=>{
      b.box(0,1.686,1.575,2.343,1.666,.126,0x595757)
      b.box(0,1.692,1.649,2.169,1.5,.067,0xc39357)
      b.ring(0,1.694,1.713,.396,.063,brass,[0,0,0],14,5)
      for(let i=0;i<16;i++){
        const yy=3.681+i*.588,zz=.87-i*.0161
        b.box(0,yy,zz,r(.137,.518),.087,.031,0xbb6c32)
        b.box(r(-.161,.161),yy+.101,zz,.068,.328,.03,0xad6c37)
      }
    })
  })
  w.solid(x,1.523,z,3.292,3.091,3.292)
  w.solid(x,8.243,z,1.44,10.353,1.44)
  for(const s of [-1,1]) {
    fountain(w,x,z+s*9.791,3.306,true)
    for(let i=0;i<4;i++)lamp(w,x+s*12.69,z-10.43+i*7.019,0,true,.908)
  }
  // Formal gardens between the square and the palace.
  w.floor(165,-74.3,25.9,37.88,sand,.018)
  for(const s of [-1,1]){
    const z0=-74.3+s*8.46
    w.floor(164.638,z0,19.09,9.951,lawn,.024)
    for(const a of [-1,1]){
      hedge(w,164.638,z0+a*4.43,19.153,.947,.747)
      hedge(w,164.638+a*9.151,z0,.814,8.06,.812)
      boxwood(w,164.638+a*4.423,z0,2.964,3.667,.025,[3,2,4,0])
    }
    for(const xx of [156.746,164.179,171.657]){
      topiary(w,xx,z0-3.23)
      topiary(w,xx,z0+3.224)
    }
    bench(w,160.211,z0-s*5.565,s>0?PI:0)
    lamp(w,154.208,z0-s*5.292)
  }
  ferris(w,157.205,-95.112,-.56)
  w.strip(133,-105.01,349,-105.01,6.09)
  streetSign(w,148.518,-74.26,-.463,'CONCORDE','8')
}
function ferris(w,x,z,yaw) {
  const r=12.253,y=14.772
  const b=w.tile(x,z)
  b.at(x,0,z,yaw,()=>{
    b.soft(0,.396,0,14.92,.792,6.001,.263,0xfb5948)
    b.soft(0,.84,0,15.026,.156,6.161,.071,marble)
    for(const s of [-1,1]){
      for(const a of [-1,1]){
        b.bar([0,y,s*1.471],[a*5.892,.538,s*2.444],.497,0xffe7c8)
        b.bar([0,y,s*1.751],[a*5.892,.537,s*2.698],.144,0xdb2c4b)
      }
      b.cyl(0,y,s*1.896,1.115,1.115,.337,brass,24,[PI/2,0,0])
      b.cyl(0,y,s*2.104,.783,.783,.168,0xe43539,24,[PI/2,0,0])
      b.sphere(0,y,s*2.223,.43,lit(0xffdd59),12)
    }
  })
  w.solid(x,.467,z,14.94,.941,6.114,yaw,'garden')
  const assembly=new T.Group()
  assembly.position.set(x,y,z);assembly.rotation.y=yaw
  const rim=new T.Mesh(model(b=>{
    for(const s of [-1,1]){
      b.ring(0,0,s*.827,r,.166,0xf9f6ec,[0,0,0],64,7)
      b.ring(0,0,s*.827,r-1.018,.133,0xffe4b7,[0,0,0],64,6)
      b.ring(0,0,s*.494,r*.497,.067,0xe14844,[0,0,0],48,6)
      for(let j=0;j<32;j++){
        const a=TAU*j/32,d=a+PI/16
        b.rod([0,0,s*1.093],[r*cos(a),r*sin(a),s*.826],.044,0xf0faff,6)
        b.bar([(r-.972)*cos(d),(r-.972)*sin(d),s*.828],[r*cos(a),r*sin(a),s*.819],.096,0xffe7c6)
        b.sphere(r*cos(a),r*sin(a),s*.94,.141,lit(0xffad48),7)
      }
    }
  }),w.material)
  assembly.add(rim)
  const cars=[]
  for(let j=0;j<16;j++){
    const col=[0xf53546,0x0998ca,0xffb120,0x11a771][j%4]
    const car=new T.Mesh(model(b=>{
      b.soft(0,-1.327,0,1.682,.907,1.462,.328,col,0,.13,2)
      b.soft(0,-.655,0,1.58,.878,1.325,.206,pane(0x316288))
      b.soft(0,-.224,0,1.846,.278,1.477,.123,col)
      b.rod([0,0,-1],[0,0,1],.094,brass)
      for(const a of [-1,1]) b.box(0,-.611,a*.671,.061,.651,.036,marble)
    }),w.material)
    cars.push(car)
    assembly.add(car)
  }
  assembly.traverse(n=>n.layers.enable(4))
  w.scene.add(assembly)
  w.updates.push(t=>{
    rim.rotation.z=t*.158
    for(let i=0;i<cars.length;i++){
      const a=i/16*TAU+rim.rotation.z
      cars[i].position.set(r*cos(a),r*sin(a),0)
      cars[i].rotation.z=.053*sin(t*1.742+i)
    }
  })
}
