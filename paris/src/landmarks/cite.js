import * as T from 'three'
import { PI,TAU,sin,cos,tint } from '../math.js'
import { gold, enamel, pane, lit } from '../geometry.js'
import { tiles,lawn,pathStone } from '../atlas.js'
import { lamp, bench, streetSign, fence } from '../furniture.js'
import { hedge, tree, boxwood, topiary } from '../gardens.js'
import { row,house } from '../houses.js'
import { arch, archWindow, chalk, marble, butter, brass, wrought, column, cross, slate, steps } from './common.js'

const stone=0xffe6bc
const shadow=0x9f7158
const deep=0x42343b
const roof=0x334a6a
const glass=pane(0x203757)

function rose(b,x,y,z,r,detail=true) {
  b.at(x,y,z,0,()=>{
    b.cyl(0,0,0,1.116,1.116,.104,0xb27c5c,36,[PI/2,0,0])
    b.cyl(0,0,.085,1.009,1.009,.095,0x203160,36,[PI/2,0,0])
    b.ring(0,0,.111,1.111,.089,stone,[0,0,0],32,6)
    b.ring(0,0,.137,.997,.053,marble,[0,0,0],32,5)
    b.ring(0,0,.146,.535,.033,stone,[0,0,0],28,5)
    for(let i=0;i<16;i++){
      const a=i/16*TAU
      b.at(0,0,0,[0,0,a],()=>{
        b.bar([0,.164,.155],[0,.971,.154],.044,stone,.075)
        if(detail){
          b.ball(.154,.762,.138,.093,.162,.024,i%2?lit(0xc03d76):lit(0x427ec3),8,[0,0,-.196])
          b.ball(.068,.381,.137,.047,.106,.021,i%2?0x66bfe2:0xb34b77,7,[0,0,-.196])
          b.ring(.168,.834,.169,.103,.021,butter,[0,0,0],9,4)
        }
      })
    }
    b.ring(0,0,.155,.224,.061,marble,[0,0,0],16,5)
    b.ball(0,0,.161,.136,.136,.051,lit(0xe25b37),12)
  },r)
}
function pointed(b,x,y,z,width,height,accent,stoneColor) {
  const shape=new T.Shape()
  const r=width*.5,h=height-r*1.387
  shape.moveTo(-r,0)
  shape.lineTo(-r,h)
  shape.quadraticCurveTo(-r,h+r*.8,0,height)
  shape.quadraticCurveTo(r,h+r*.8,r,h)
  shape.lineTo(r,0);shape.closePath()
  b.at(x,y,z,0,()=>{
    b.extrude(shape,0,.087,accent,.014,7)
    for(const a of [-1,1]){
      b.box(a*r,h*.5,.087,.139,h+.05,.139,stoneColor)
      b.tube([[a*r,h,.087],[a*r*.923,h+r*.401,.087],[a*r*.59,h+r*.915,.087],[0,height,.087]],.082,stoneColor,6,9)
    }
  })
}
function portal(b,x,y,z,r,h) {
  for(let i=0;i<4;i++)pointed(b,x,y,z+i*.094,2*r-i*.286,h-.251*i,i===3?deep:tint(shadow,1+.11*i),i%2?butter:stone)
  const half=r-.537
  for(const a of [-1,1]){
    b.box(x+a*(half*.5),y+1.037,z+.409,half-.054,2.079,.101,0x613231)
    for(let j=0;j<3;j++)b.box(x+a*half*.532,y+.526+j*.581,z+.48,half*.77,.053,.066,brass)
    b.box(x+a*(r-.148),y+1.318,z+.261,.176,2.636,.296,marble)
    b.box(x+a*(r-.15),y+2.665,z+.26,.278,.154,.398,butter)
  }
  b.box(x,y+1.081,z+.549,.157,2.161,.17,stone)
  b.box(x,y+2.239,z+.483,2*half+.204,.172,.158,stone)
  b.cyl(x,y+2.692,z+.453,.169,.252,.557,marble,8)
  b.sphere(x,y+3.073,z+.491,.202,marble,9)
  b.ball(x,y+h+.143,z+.039,.181,.261,.193,stone,10)
}
function steeple(b,x,y,z,s=1) {
  b.at(x,y,z,0,()=>{
    b.box(0,.348,0,.441,.693,.441,stone)
    b.box(0,.714,0,.523,.108,.532,marble)
    b.taper(0,.782,0,.431,.431,.028,.028,1.196,chalk)
    b.sphere(0,1.976,0,.082,butter,8)
  },s)
}
function bellTower(b,dx) {
  const w=4.716
  b.at(dx,0,-2.163,0,()=>{
    b.box(0,15.269,0,w,5.844,4.611,stone)
    b.box(0,12.611,0,w+.568,.327,5.107,butter)
    b.box(0,18.097,0,w+.506,.354,5.056,marble)
    b.box(0,18.324,0,w+.162,.166,4.737,shadow)
    for(let i=0;i<4;i++)b.at(0,0,0,i*PI/2,()=>{
      for(const q of [-1,1]) {
        pointed(b,q*.905,13.153,2.396,1.413,4.24,deep,marble)
        b.box(q*.905,14.764,2.508,.09,3.319,.18,stone)
        for(let l=0;l<8;l++)b.box(q*.905,13.374+l*.378,2.465,1.214,.062,.113,0x6a4e42)
        b.box(q*2.013,15.406,2.339,.443,5.096,.494,chalk)
        b.taper(q*2.013,17.832,2.354,.55,.574,.179,.231,.58,marble)
      }
      b.box(0,15.359,2.377,.234,5.112,.248,marble)
      b.box(0,18.472,2.326,4.768,.158,.231,stone)
      b.box(0,18.956,2.326,4.84,.138,.241,chalk)
      for(let j=-5;j<=5;j++)b.box(j*.414,18.72,2.326,.154,.382,.154,stone)
      b.box(-2.307,18.853,2.307,.347,1.029,.365,chalk)
    })
  })
}
function cathedral(b) {
  b.box(0,6.185,-2.21,14.621,12.37,4.326,stone)
  b.box(0,4.669,-13.636,11.115,9.338,19.586,0xf5d3a1)
  b.box(0,10.134,-13.215,7.043,4.362,18.521,stone)
  b.taper(0,11.688,-13.521,7.992,20.281,.282,20.281,4.689,roof)
  b.box(0,16.393,-13.638,.215,.199,20.203,0x1d3853)
  b.box(0,7.26,-12.616,14.575,9.341,6.722,chalk)
  b.taper(0,11.776,-12.616,15.533,7.693,15.533,.189,4.622,roof)
  // The crossing spire is supported by a lead-clad octagon.
  b.cyl(0,16.54,-12.616,1.102,1.961,2.877,slate,8)
  b.cyl(0,18.449,-12.616,.749,1.005,2.883,0x2d3f61,8)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.bar([1.051*cos(a),16.76,-12.616+1.051*sin(a)],[.576*cos(a),20.118,-12.616+.576*sin(a)],.151,0x547b9d)
    b.cyl(1.293*cos(a),17.875,-12.616+1.293*sin(a),.024,.164,2.735,slate,6)
  }
  b.cyl(0,19.787,-12.616,.99,1.122,.38,slate,8)
  b.cyl(0,23.531,-12.616,.026,.841,7.345,0x2d4768,8)
  cross(b,0,27.15,-12.616,.876)
  // Choir and radiating chapels.
  b.cyl(0,5.511,-22.189,5.593,5.593,11.022,stone,18)
  b.cyl(0,13.217,-22.189,.068,5.931,4.444,roof,18)
  for(let i=-5;i<=5;i++){
    const a=i*PI/10
    b.at(sin(a)*5.434,0,-22.189-cos(a)*5.434,PI-a,()=>{
      b.cyl(0,2.817,0,1.221,1.303,5.645,chalk,9)
      b.cyl(0,6.248,0,.073,1.375,1.633,slate,9)
      b.box(0,3.075,1.371,.574,6.151,.658,stone)
      steeple(b,0,6.118,1.398,.727)
      b.bar([0,5.864,1.551],[0,9.887,-.124],.406,marble)
    })
  }
  for(const a of [-1,1]){
    bellTower(b,a*4.727)
    b.at(a*7.328,0,-12.62,a*PI/2,()=>{
      rose(b,0,8.868,.128,2.322)
      portal(b,0,0,.126,1.718,5.171)
      const g=new T.Shape()
      g.moveTo(-3.696,0);g.lineTo(0,4.622);g.lineTo(3.696,0);g.closePath()
      b.at(0,11.724,.26,0,()=>b.extrude(g,0,.319,chalk))
      rose(b,0,13.084,.539,.761,false)
      for(const s of [-1,1]){
        b.bar([s*3.813,11.732,.58],[0,16.488,.58],.214,marble)
        steeple(b,s*3.455,11.864,.273,1.417)
      }
    })
    for(let i=0;i<8;i++){
      const z=-4.774-i*2.456
      if(z<-8.58&&z>-16.59)continue
      b.at(0,0,z,a*PI/2,()=>{
        pointed(b,.712,6.223,5.604,1.101,2.932,glass,chalk)
        b.box(0,3.497,7.142,.594,6.996,.799,stone)
        b.box(0,6.813,7.142,.787,.248,1.037,marble)
        steeple(b,0,6.974,7.153,1.09)
        b.tube([[0,6.065,7.031],[0,7.973,6.154],[0,9.771,4.272],[0,10.733,3.444]],.25,marble,6,9)
        b.bar([0,7.166,7.316],[0,11.058,3.448],.326,chalk)
        b.bar([0,3.614,7.193],[0,6.216,5.004],.344,butter)
        b.box(0,2.483,5.711,2.159,4.968,.962,stone)
        b.taper(0,4.889,5.711,2.372,1.254,.149,1.103,.846,slate)
      })
    }
  }
  // West facade. The three recessed doors, Gallery of Kings and rose are
  // intentionally much deeper than the masonry to read from the far bank.
  portal(b,0,0,.074,2.021,5.427)
  for(const a of [-1,1]){
    portal(b,a*4.749,0,.096,1.815,4.928)
    for(const f of [2.529,6.977]){
      b.box(a*f,5.836,.283,.563,11.633,.772,marble)
      for(const y of [.53,5.297,6.578,10.531,12.213]) b.box(a*f,y,.364,.776,.239,.944,butter)
      b.box(a*f,3.03,.754,.288,4.388,.328,stone)
      steeple(b,a*f,12.375,.306,.755)
    }
    for(const f of [4.041,5.498])pointed(b,a*f,6.711,.072,.941,3.208,glass,marble)
    rose(b,a*4.765,9.969,.16,.512,false)
  }
  b.box(0,5.914,.097,14.598,1.457,.267,shadow)
  b.box(0,5.268,.3,14.651,.21,.892,chalk)
  b.box(0,6.534,.308,14.741,.223,.807,marble)
  for(let i=0;i<25;i++){
    const xx=(i-12)*.563
    b.cyl(xx,5.784,.349,.116,.159,.679,chalk,7)
    b.sphere(xx,6.183,.366,.137,marble,7)
    b.box(xx+.263,5.901,.458,.094,1.077,.144,butter)
  }
  rose(b,0,8.698,.182,1.868)
  b.box(0,10.844,.302,14.695,.212,.736,marble)
  b.box(0,12.266,.309,14.761,.246,.811,marble)
  b.box(0,11.54,.063,14.417,1.294,.126,shadow)
  for(let j=-11;j<=11;j++){
    const xx=j*.604
    b.cyl(xx,11.494,.36,.078,.099,1.084,marble,7)
    b.ring(xx+.295,11.765,.357,.293,.059,chalk,[0,0,0],9,5,PI)
  }
  cross(b,0,12.414,.316,1.053)
}
export function notreDame(w) {
  const x=284.22,z=8.137,a=-PI/2-.138
  const b=w.tile(x,z)
  b.at(x,.222,z,a,()=>cathedral(b),.941)
  steps(w,x+sin(a)*1.77,z+cos(a)*1.77,a,14.282,3,.587,.084)
  const solid=(offset,ww,d,h)=>{
    const xx=x-sin(a)*offset,zz=z-cos(a)*offset
    w.solid(xx,h/2,zz,ww,h,d,a)
    w.blocks.push({x:xx,z:zz,w:ww,d,yaw:a,h})
  }
  solid(1.867,13.874,4.906,11.98)
  solid(13.655,10.717,19.361,11.193)
  solid(22.727,8.333,6.786,9.93)
  solid(12.061,13.874,6.443,11.586)
  for(const s of [-1,1]){
    w.solid(x-sin(a)*2.12+cos(a)*s*4.426,14.307,z-cos(a)*2.12-sin(a)*s*4.426,4.543,7.127,4.541,a)
    for(let i=0;i<3;i++){
      const xx=267.317+i*5.718,zz=6.943+s*(8.542+i*.746)+i*.942
      lamp(w,xx,zz,0,i===0,.949)
      if(i!==2)boxwood(w,xx+2.087,zz,2.449,1.053,.035,[0,2,4,0])
    }
    tree(w,274.144,6.976+s*10.444,.996,s===1?2:0)
    bench(w,274.38,6.783+s*8.599,s===1?PI:0)
    tree(w,298.082,11.171+s*10.548,.865,1)
  }
  streetSign(w,274.677,12.574,-1.933,'NOTRE-DAME','4')
  house(w,262.31,-2.841,6.195,8.578,2,0,3,{variant:25})
  hedge(w,243.175,-3.992,8.072,2.872,.777)
  tree(w,243.981,-4.554,1.03,1)
  lamp(w,239.961,-5.941)
}
