import * as T from 'three'
import { sin, cos, TAU, PI, mix, clamp, min, max, abs, random } from './math.js'
import { Model, model, enamel, gold, lit, pane, ribbon } from './geometry.js'
import { lawn, road, tiles, pathStone, wallStone, sand } from './atlas.js'
import { sample, river, cite, crossings, waterLevel, bounds } from './layout.js'
import { lamp, bench, fence } from './furniture.js'
import { tree, topiary, shrub } from './gardens.js'
import { Water } from './water.js'
import { flag } from './landmarks/eiffel.js'

const stone=0xffe6bc, cap=0xffedcd, trim=0xe0b57c
const bronze=gold(0xdf8a20), gilt=gold(0xffbe27), teal=enamel(0x107575), black=enamel(0x143948)

function bank(w,banks,side,island=false) {
  const facing=side*(island?-1:1)
  const r=random(1001+side)
  for(let i=1;i<banks.length;i++){
    const [x0,c0,w0]=banks[i-1],[x1,c1,w1]=banks[i]
    const z0=c0+side*w0,z1=c1+side*w1
    const x=(x0+x1)/2,z=(z0+z1)/2
    const b=w.tile(x,z)
    const length=Math.hypot(x1-x0,z1-z0)
    const yaw=Math.atan2(z0-z1,x1-x0)
    const strip=(start,end,y,color)=>{
      b.face([[x0,y,z0+start*facing],[x0,y,z0+end*facing],[x1,y,z1+end*facing],[x1,y,z1+start*facing]],color)
    }
    if(!island) {
      // The rectangular outer edges meet the skyline under distant fog.
      w.tile(x,z,0,w.material,false).face([[x0,0,z0],[x0,0,490*side],[x1,0,490*side],[x1,0,z1]],tiles)
      strip(0,3.966,.018,pathStone)
      strip(4.05,9.04,.013,road)
      strip(3.877,4.096,.025,0xfbe9c8)
      strip(8.92,9.046,.026,0xfbe9c8)
      w.roads.push({x1:x0,z1:z0+6.516*side,x2:x1,z2:z1+6.516*side,width:4.84,col:road})
    }
    b.at(x,-.018,z,yaw,()=>{
      b.box(0,-1.784,.041*facing,length+.11,3.56,.228,wallStone)
      b.box(0,-.139,0,length+.083,.307,.477,cap)
      b.box(0,-.471,0,length+.078,.161,.347,trim)
      b.box(0,-2.899,0,length+.08,.261,.323,0x927c74)
    })
    if(x1<bounds.west||x0>bounds.east)continue
    for(let tx=Math.ceil(x0/3)*3;tx<x1;tx+=3){
      if(tx<bounds.west-2||tx>bounds.east+2)continue
      const tz=mix(z0,z1,(tx-x0)/(x1-x0))
      if(crossings.some(v=>abs(v.x-tx)<v.width/2+1.6))continue
      if(tx%12===0){
        lamp(w,tx,tz+facing*.825,0,false,.827)
        if(!island&&tx%24===0&&abs(tx)>7 && abs(tx-102)>10 && abs(tx-138)>9 && !((tx>190&&tx<231)&&side===-1)) {
          tree(w,tx+1.573,tz+facing*3.1,r(.635,.928),r.pick([0,1,1]),0)
        }
      } else {
        const d=tz+facing*.178
        b.box(tx,.228,d,2.38,.438,.38,stone,yaw)
        b.box(tx,.472,d,2.477,.121,.471,cap,yaw)
        w.solid(tx,.248,d,2.426,.501,.363,yaw,'rail')
        if(tx%15===0&&!island)bench(w,tx,tz+facing*2.589,yaw+(side>0?PI:0))
      }
      b.box(tx,-1.535,tz-.107*facing,.678,3.052,.399,0xfbcf9c,yaw)
    }
  }
}

function horse(b) {
  // A pair of gilded wings crowns each pylon.
  b.ball(-.161,.645,0,.678,.319,.27,gilt,14,[0,0,.317])
  b.ball(.315,.983,0,.236,.53,.215,gilt,12,[0,0,.233])
  b.ball(.547,1.281,0,.361,.194,.177,gilt,12,[0,0,-.42])
  b.cyl(.341,1.501,0,0,.093,.233,gilt,6)
  b.tube([[-.69,.713,0],[-.99,.601,0],[-1.077,.238,0],[-1.331,.102,0]],.081,bronze)
  for(const a of [-1,1]){
    b.tube([[.161,.788,a*.134],[.645,.828,a*.177],[.873,.549+a*.126,a*.177]],.074,bronze)
    b.tube([[-.54,.547,a*.158],[-.65,.304,a*.15],[-.5+.164*a,.018,a*.182]],.093,gilt)
    for(let k=0;k<6;k++){
      b.ball(-.541+k*.082,1.044+k*.044,a*(.364+.065*k),.119,.665-.015*k,.104,k%2?gilt:gold(0xffd350),9,[a*.459,0,.956-k*.124])
    }
  }
}
function pylon(w,x,z,yaw) {
  const b=w.tile(x,z)
  b.at(x,0,z,yaw,()=>{
    b.box(0,.348,0,2.38,.657,2.35,stone)
    b.taper(0,.653,0,2.28,2.28,1.883,1.883,.382,cap)
    b.box(0,1.413,0,1.947,.821,1.951,stone)
    b.box(0,1.871,0,2.068,.26,2.077,cap)
    b.box(0,1.97,0,2.097,.097,2.103,gilt)
    b.taper(0,2.027,0,1.742,1.742,1.5,1.5,3.932,wallStone)
    for(let q=0;q<4;q++) b.at(0,0,0,q*PI/2,()=>{
      b.box(0,3.927,.863,1.281,3.394,.071,0xf4cb92)
      b.box(0,3.909,.913,1.058,3.194,.063,stone)
      b.ring(0,4.636,.949,.344,.067,bronze,[0,0,0],18)
      b.ball(0,4.615,.981,.198,.267,.082,gilt)
      for(const a of [-1,1]){
        b.cyl(.781*a,3.961,.754,.115,.139,3.967,cap,9)
        b.rod([0,3.483,.967],[a*.293,4.106,.958],.042,bronze,6)
      }
    })
    b.box(0,5.992,0,1.84,.216,1.847,gilt)
    b.taper(0,6.087,0,1.81,1.81,2.311,2.31,.397,cap)
    b.box(0,6.507,0,2.426,.183,2.423,stone)
    b.box(0,6.694,0,1.87,.231,1.874,gilt)
    b.at(0,6.829,0,0,()=>horse(b),1.22)
  })
  w.solid(x,3.512,z,2.082,7.08,2.08,yaw)
}
function globeLamp(w,x,z) {
  w.put('globe',b=>{
    b.lathe(0,0,0,[[.27,0],[.251,.214],[.181,.415],[.143,1.18],[.102,1.36],[.076,2.854],[.156,3.009],[.074,3.249]],black,10)
    b.sphere(0,3.449,0,.296,lit(0xfff9d5),12)
    for(let j=0;j<4;j++)b.at(0,0,0,j*PI/2,()=>{
      b.tube([[0,2.056,0],[.328,2.508,0],[.448,2.627,0],[.466,2.766,0]],.064,black,7)
      b.cyl(.466,2.846,0,.131,.086,.164,gilt,9)
      b.sphere(.466,3.071,0,.249,lit(0xfff9da),12)
    })
    for(const y of [.196,1.27,2.26,3.017])b.cyl(0,y,0,y<.5?.24:.167,y<.5?.26:.158,.076,gilt,10)
  },x,.032,z,0,1,121)
  w.solid(x,1.629,z,.311,3.25,.311,0,'post')
  w.decor.push({x,y:3.26,z,kind:'lamp'})
}
function bridgeArch(w,x,low,high,width,style) {
  const z=(low+high)*.5
  const r=(high-low)*.5+.111
  const rock=style==='stone'
  const color=rock?stone:teal
  const b=w.tile(x,z)
  const spring=r-(rock?1.39:1.021)
  b.at(x,0,z,-PI/2,()=>{
    const wall=new T.Shape()
    wall.moveTo(-r,.031);wall.lineTo(r,.031);wall.lineTo(r,-3.277)
    wall.lineTo(spring,-3.277)
    wall.bezierCurveTo(spring*.89,.56,-spring*.89,.56,-spring,-3.277)
    wall.lineTo(-r,-3.277);wall.closePath()
    b.extrude(wall,0,width,color,0,18)
    b.box(0,-.138,0,2*r,.342,width+.125,rock?trim:teal)
    for(const s of [-1,1]){
      const zz=(width*.5+.053)*s
      const a=i=>{
        const t=i/24,f=1-t
        return [spring*(t*t*t-f*f*f+2.67*t*f*(t-f)),-3.244+11.511*t*f,zz]
      }
      for(let j=0;j<24;j++) {
        const p=a(j),q=a(j+1)
        b.bar(p,q,.251,rock?cap:bronze,.297)
        if(!rock) {
          b.bar(p,[q[0],-.239,zz],.095,black)
          b.bar(p,[p[0],-.239,zz],.099,teal)
        }
      }
      b.box(0,.017,zz,2*r,.167,.432,cap)
      if(!rock){
        b.ring(0,-.397,zz+.174*s,.363,.087,bronze,[0,0,0],16)
        b.ball(0,-.386,zz+.18*s,.281,.283,.091,gilt)
      }
    }
  })
}
function bridge(w,{x,width,style},section) {
  const {north,south}=section||sample(river,x)
  const {north:n,south:s,half}=sample(cite,x)
  if(half>1&&!section) {
    bridge(w,{x,width,style},{north,south:n})
    bridge(w,{x,width,style},{north:s,south})
    return
  }
  bridgeArch(w,x,north,south,width,style)
  const z=(north+south)/2,len=south-north
  w.floor(x,z,width,len+5.23,pathStone,.057)
  if(width>7)w.floor(x,z,width-3.934,len+7.932,style==='gold'?tiles:road,.061)
  const b=w.tile(x,z)
  const spacing=style==='gold'?6.89:9.75
  for(const a of [-1,1]){
    const xx=x+a*(width/2-.117)
    if(style==='iron')fence(w,xx,north,xx,south,.052)
    else {
      b.box(xx,.172,z,.377,.244,len,stone)
      b.box(xx,.923,z,.45,.154,len+.081,style==='gold'?gold(0xe4ae46):cap)
      const n=Math.round(len/.431)
      for(let i=0;i<n;i++) {
        const zz=north+(i+.5)*len/n
        b.cyl(xx,.556,zz,.089,.147,.611,style==='gold'?black:stone,7)
        b.cyl(xx,.673,zz,.149,.106,.227,style==='gold'?bronze:cap,7)
      }
      w.solid(xx,.494,z,.367,.991,len,0,'rail')
    }
    for(let i=-1;i<=1;i++) {
      if(style==='gold')globeLamp(w,xx,z+i*spacing)
      else if(i!==0)lamp(w,xx,z+i*min(len*.429,spacing),.041,false,.886)
    }
    if(style==='gold')for(const s of [-1,1]){
      pylon(w,xx+a*.503,z+s*(len/2+.63),a<0?0:PI)
    }
  }
}

function boat(b,accent) {
  // A bateau-mouche with two open side decks and a glazed passenger cabin.
  const length=8.6
  b.soft(0,.147,0,length,.581,2.341,.278,0xfffcde,0,.1,2)
  b.soft(0,.093,0,length+.089,.126,2.382,.061,accent)
  b.soft(-.672,.787,0,5.763,.816,1.976,.181,pane(0x2d708b))
  b.soft(-.67,1.237,0,6.093,.138,2.211,.065,0xfcf1dc)
  for(const a of [-1,1]){
    for(let k=0;k<8;k++) b.box(-3.251+k*.73,.82,a*.99,.054,.775,.063,0xffe5b3)
    b.box(-.55,1.01,a*.999,5.741,.054,.048,0xffffff)
    for(const xx of [-3.65,2.7,3.31,3.976])b.cyl(xx,.675,a*1.013,.018,.018,.461,0xf6eaca,6)
    b.bar([-4,.9,a*1.014],[4.02,.9,a*1.014],.046,0xfbf0d1)
    for(const xx of [-2.397,.161]) b.ring(xx,.69,a*1.177,.198,.061,0xff4a20,[0,0,0],14,5)
    b.ball(-3.1,.048,a*1.26,1.313,.05,.106,0xc0fbff,9,[0,a*.095,0])
    b.ball(-4.83,.023,a*1.49,1.841,.037,.139,0xb7e6f4,8,[0,a*.177,0])
  }
  b.soft(-1.183,1.367,0,2.61,.12,1.811,.043,accent)
  b.soft(3,.688,0,.819,.556,1.295,.118,0xf7cb99)
  b.soft(3,1.115,0,.854,.383,1.307,.09,pane(0x245d7a))
  b.soft(3,1.356,0,1.01,.12,1.48,.058,accent)
  b.at(-3.661,.447,0,PI,()=>flag(b,0,0,0,.144))
}
function boats(w) {
  for(let i=0;i<6;i++) {
    const s=i%2?1:-1
    const obj=new T.Mesh(model(b=>boat(b,[0xd4292d,0x2479cc,0xf28128][i%3])),w.material)
    obj.layers.enable(4)
    w.scene.add(obj)
    const lane=(x)=>{
      const bank=sample(river,x),island=sample(cite,x)
      const edge=s===1?bank.south:bank.north
      const inner=s===1?island.south:island.north
      const mid=(edge+inner)*.5
      const t=clamp((bank.half-14)/6,0,1)
      return mix(bank.center+s*2.83,mid,t)
    }
    w.updates.push(t=>{
      const x=-137+((i*88+139+s*t*2.857)%527+527)%527
      obj.position.set(x,waterLevel+.009+.037*sin(t*2.26+i),lane(x))
      obj.rotation.set(.016*sin(t*2+i),(s===1?0:PI)-Math.atan2(lane(x+4)-lane(x-4),8),.006*cos(t*2.61+i),'YXZ')
    })
  }
}
export function seine(w,renderer) {
  const water=new Model()
  for(let i=1;i<river.length;i++) {
    const [x,z,r]=river[i-1],[xx,zz,rr]=river[i]
    water.face([[x,waterLevel,z-r-.76],[x,waterLevel,z+r+.76],
      [xx,waterLevel,zz+rr+.76],[xx,waterLevel,zz-rr-.76]],0xffffff)
  }
  renderer.water=new Water(renderer,water.geometry(),w.scene)
  for(let i=1;i<cite.length;i++) {
    const [x,z,r]=cite[i-1],[xx,zz,rr]=cite[i]
    w.tile(x,z,0,w.material,false).face([[x,.013,z-r],[x,.013,z+r],[xx,.013,zz+rr],[xx,.013,zz-rr]],pathStone)
  }
  for(const side of [-1,1]){
    bank(w,river,side)
    bank(w,cite,side,true)
  }
  for(const crossing of crossings)bridge(w,crossing)
  boats(w)
}
