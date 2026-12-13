import * as T from 'three'
import { PI, TAU, sin, cos, atan2, random, min, max, tint, mix } from '../math.js'
import { gold, enamel, pane, lit, ribbon, leaf } from '../geometry.js'
import { pathStone,lawn,road,tiles,sand } from '../atlas.js'
import { lamp, bench, fence, streetSign, pennants } from '../furniture.js'
import { tree, topiary, shrub, meadow, flowers, boxwood, hedge } from '../gardens.js'
import { column, arch, archWindow, chalk, marble, butter, ochre, slate, brass, wrought, poolBlue, jets, fountain, plaza, steps } from './common.js'
import { flag } from './eiffel.js'
import { row } from '../houses.js'

export function trocadero(w) {
  const b=w.tile(0,-71)
  w.floor(0,-70.2,74,37,pathStone,.012)
  b.soft(0,.154,-66.892,9.71,.492,26.06,.231,0xe3b382)
  b.soft(0,.38,-66.892,9.759,.149,26.112,.072,marble)
  b.soft(0,.458,-66.892,9.081,.101,25.387,.047,poolBlue)
  w.solid(0,.241,-66.892,9.57,.501,25.916,0,'garden')
  for(let i=0;i<5;i++){
    const z=-57.045-i*4.942
    jets(w,0,z,2.117,i===2?3.875:1.886,6,.487)
    b.ring(0,.522,z,1.173,.042,0x71e3d8,undefined,18,5)
    b.sphere(0,.513,z,.218,0xd3fffb,10)
  }
  for(const a of [-1,1]){
    w.floor(a*17.964,-65.94,15.714,22.94,lawn,.017)
    hedge(w,a*10.603,-65.94,.873,22.91,.612)
    for(let i=0;i<4;i++){
      const z=-55.16-i*6.949
      lamp(w,a*6.051,z,0,i===0||i===3)
      topiary(w,a*11.57,z,1.228)
      tree(w,a*23.153,z,w.r(.969,1.197),i%2===0?2:0)
      tree(w,a*29.893,z-1.355,w.r(.998,1.168),i%3===0?1:0)
      if(i<3) {
        bench(w,a*9.367,z-3.407,-a*PI/2)
        boxwood(w,a*11.86,z-3.407,1.447,3.073)
      }
    }
    for(let j=0;j<2;j++) {
      const px=a*(j?35.32:20), pz=j?-79.653:-87.352
      const angle=-a*(j?.775:.141)
      b.at(px,0,pz,angle,()=>{
        b.box(0,5.632,0,17.955,11.233,7.011,0xffdfb0)
        b.box(0,.457,0,18.273,.907,7.321,0xf5bd85)
        b.box(0,11.324,0,18.558,.64,7.562,marble)
        b.box(0,11.773,0,18.142,.347,7.149,slate)
        for(let i=-4;i<=4;i++){
          b.box(i*1.939,5.184,3.53,1.349,7.391,.109,pane(0x45607a))
          b.box(i*1.939,5.879,3.638,1.391,.159,.119,chalk)
          b.box(i*1.939,8.231,3.632,1.39,.14,.12,chalk)
          b.box(i*1.939,5.194,-3.532,1.29,6.821,.104,pane(0x60546a))
        }
        for(let i=0;i<10;i++)b.box((i-4.5)*1.944,5.503,3.958,.489,10.99,1.082,chalk)
        b.box(0,10.58,4.156,18.486,1.041,1.544,0xffefcb)
        b.box(0,10.067,4.29,18.523,.115,1.601,brass)
        b.box(0,11.323,4.185,18.672,.576,1.81,marble)
      })
      w.solid(px,5.907,pz,17.896,11.907,7.38,angle)
      w.blocks.push({x:px,z:pz,w:18,d:7.6,yaw:angle,h:11.92})
    }
    if(a<0)row(w,-28.19,-102.81,0,21.724,8.711,{levels:[3,3,4],quiet:true})
    b.at(a*8.227,0,-80.857,0,()=>{
      b.box(0,.513,0,1.935,1.027,1.976,chalk)
      b.box(0,1.124,0,2.112,.259,2.11,marble)
      b.cyl(0,1.777,0,.343,.691,1.179,brass,12)
      b.ball(0,2.794,0,.446,.769,.438,brass)
      b.sphere(0,3.773,0,.358,brass)
      for(const s of [-1,1]) {
        b.rod([s*.311,3.269,0],[s*.771,3.8,.091],.134,brass,8)
        b.rod([s*.71,3.799,.09],[s*.366,4.265,.08],.107,brass,8)
      }
      b.ring(0,4.346,0,.45,.103,brass,[0,0,0],18)
    })
    w.solid(a*8.227,1.045,-80.857,1.901,2.10,1.912)
  }
  streetSign(w,5.93,-79.644,PI+.221,'TROCADÉRO','16')
  w.strip(-108,-95.032,34,-95.032,5.688,road,.023)
}

const axial=atan2(121,53)
function victory(b,x,y,z,s) {
  // Relief in warm limestone, picked out by the grazing light.
  b.at(x,y,z,0,()=>{
    b.box(0,.491,0,3.949,.894,.732,butter)
    b.box(0,1.019,0,4.05,.243,.931,marble)
    const col=0xffdb9f
    for(const a of [-1,1]){
      b.cyl(1.184*a,2.057,.412,.397,.629,1.955,col,8)
      b.sphere(1.181*a,3.27,.42,.365,col,9)
      b.ball(.933*a,3.941,.154,.641,1.36,.274,marble,10,[0,0,-a*.414])
      for(let j=0;j<5;j++)b.ball(a*(.681+j*.142),4.588+j*.184,.36,.194,1.166,.239,col,9,[0,0,-a*(.937-j*.067)])
      b.rod([a*.231,3.96,.795],[a*1.412,4.51,.7],.135,marble,9)
    }
    b.cyl(0,2.447,.641,.51,.967,2.443,marble,10)
    b.ball(0,3.746,.666,.423,.671,.387,marble,12)
    b.sphere(0,4.64,.627,.372,col,10)
    b.ring(0,5.252,.69,.684,.074,brass,[0,0,0],18)
  },s)
}
export function triumph(w) {
  const x=18,z=-133,yaw=axial
  const b=w.tile(x,z)
  plaza(w,x,z,20.86,road)
  b.cyl(x,.048,z,13.933,14,.077,tiles,56)
  b.ring(x,.073,z,13.89,.089,marble,undefined,56,6)
  b.at(x,.064,z,yaw,()=>{
    // Four massive piers leave both the central passage and side passages open.
    for(const side of [-1,1]){
      arch(b,0,0,side*3.48,17.65,14.689,2.507,3.437,9.356,0xffdea6,marble,25)
      b.at(side*6.121,0,0,side*PI/2,()=>arch(b,0,0,0,4.618,14.669,5.279,1.654,5.046,chalk,marble,13))
      for(const a of [-1,1]){
        const xx=a*6.231
        b.box(xx,.443,side*3.499,5.548,.894,2.89,0xe7b27c)
        b.box(xx,.951,side*3.542,5.64,.17,2.948,marble)
        b.at(xx,1.118,side*4.744,side<0?PI:0,()=>victory(b,0,0,0,1.234))
        b.box(xx,8.632,side*4.776,4.391,.961,.176,0xd6a065)
        for(let i=-3;i<=3;i++)b.box(xx+.582*i,8.632,side*4.903,.346,.735,.109,chalk)
        b.box(xx,9.492,side*4.713,5.584,.305,.486,marble)
        b.box(a*8.577,5.213,side*4.731,.362,8.567,.262,marble)
        b.box(a*3.916,5.269,side*4.756,.237,8.419,.28,marble)
        b.box(xx,11.95,side*4.766,4.11,2.561,.173,0xe3b680)
        b.box(xx,11.949,side*4.867,3.844,2.323,.104,chalk)
        b.ring(xx,11.974,side*4.987,.839,.148,butter,[0,0,0],20)
        b.ball(xx,11.987,side*4.942,.511,.691,.184,0xf6c380,12)
        for(let i=0;i<5;i++)b.ball(xx+a*(.736+.169*i),11.932-.1*i,side*4.975,.171,.63,.162,marble,7,[0,0,a*.669])
      }

      for(let j=-6;j<=6;j++){
        b.box(j*1.318,15.552,side*4.794,.982,1.027,.217,0xe5b67e)
        b.box(j*1.318,15.578,side*4.92,.767,.786,.118,marble)
        b.ring(j*1.322,17.668,side*4.971,.412,.112,0xedc28c,[0,0,0],12,5)
      }
      for(let j=-12;j<=12;j++)b.box(j*.709,16.566,side*4.887,.331,.337,.33,marble)
    }
    b.box(0,13.682,0,17.615,1.699,9.451,0xfbdaab)
    b.box(0,14.681,0,18.152,.456,9.953,marble)
    b.box(0,15.631,0,17.794,1.482,9.44,chalk)
    b.box(0,16.699,0,18.536,.548,10.212,marble)
    b.box(0,17.748,0,17.789,1.582,9.713,0xffe2b4)
    b.box(0,18.571,0,18.171,.374,10.111,marble)
    b.box(0,18.796,0,17.742,.194,9.692,slate)
    for(const a of [-1,1]){
      b.box(0,19.238,4.689*a,17.585,.089,.092,wrought)
      b.box(8.67*a,19.238,0,.092,.089,9.337,wrought)
      for(let i=-9;i<=9;i++)b.box(i*.965,19.031,a*4.687,.046,.541,.052,wrought)
    }
    b.box(0,11.347,0,7.383,.111,.111,brass)
    // A long tricolour suspended in the arch.
    for(let i=0;i<12;i++){
      const xx=-1.426+i*.239
      const v=(u,a)=>[u,a?11.292:5.965+.214*cos(u*3.2),.178*cos(u*4)]
      b.face([v(xx,0),v(xx+.239,0),v(xx+.239,1),v(xx,1)],ribbon([0x1851b9,0xfff9ea,0xf82939][Math.floor(i/4)]))
    }
    b.box(0,.086,1.411,2.723,.173,1.57,0x72473c)
    b.cyl(0,.203,1.411,.862,.812,.181,bronzeColor,16)
    b.ring(0,.311,1.411,.634,.095,brass,undefined,18)
    b.ball(0,.593,1.411,.256,.458,.26,lit(0xff8024),11)
  })
  for(const a of [-1,1])for(const q of [-1,1]){
    const xx=x+6.137*cos(yaw)*a+3.256*sin(yaw)*q
    const zz=z-6.137*sin(yaw)*a+3.256*cos(yaw)*q
    w.solid(xx,9.474,zz,5.466,18.94,3.002,yaw)
  }
  w.solid(x,15.872,z,17.727,6.146,9.715,yaw)
  w.blocks.push({x,z,w:17.65,d:9.63,yaw,h:18.946})
  for(let i=0;i<32;i++){
    const a=TAU*(i+.5)/32+axial
    if(i%4===0||i%4===3)continue
    lamp(w,x+sin(a)*13.316,z+cos(a)*13.316,0,i%3===0,.878,a)
  }
  for(let i=0;i<8;i++){
    const a=axial+i*PI/4
    const d=i===0?124:i===1?52:i===5?74:i===7?41:61
    w.strip(x+sin(a)*16,z+cos(a)*16,x+sin(a)*d,z+cos(a)*d,i===0?10.3:6.14,road,.011)
    for(const q of [-1,1]) {
      for(let j=0;j<(i===0?11:3);j++) {
        const far=22+j*8, side=q*(i===0?8.23:5.442)
        const xx=x+sin(a)*far+cos(a)*side,zz=z+cos(a)*far-sin(a)*side
        if(zz> -63 || (xx>95&&zz> -75))continue
        tree(w,xx,zz,w.r(.73,.97),j%3===0?1:0)
        if(i===0&&j%2===0) {
          const ax=xx-2.161*sin(a),az=zz-2.161*cos(a)
          lamp(w,ax,az,0,true,.959,a)
          w.tile(ax,az,95).at(ax,0,az,a,()=>{
            w.tile(ax,az,95).box(0,3.393,.017,1.438,.067,.077,wrought)
            for(let k=0;k<3;k++) {
              const b0=w.tile(ax,az,95)
              b0.box(-.398+k*.398,2.707,.072,.399,1.336,.036,[0x2353b1,0xfff9d6,0xe92e36][k])
            }
          })
        }
      }
    }
    w.tile(x,z,107,w.material,false).at(x,.028,z,a,m=>{
      for(let j=-3;j<=3;j++)m.box(j*.8,0,21.861,.419,.01,2.223,0xfff5dd)
    })
  }
  for(const q of [-1,1])for(const d of [38.4,65,91.87]){
    if(q>0&&d>75)continue
    const xx=x+sin(yaw)*d+cos(yaw)*17.31*q
    const zz=z+cos(yaw)*d-sin(yaw)*17.31*q
    row(w,xx,zz,yaw-q*PI/2,22.2,11.031,{levels:[3,4,4],terrace:true})
  }
}
const bronzeColor=0xd38c43
