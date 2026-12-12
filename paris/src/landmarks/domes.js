import { PI, TAU, sin, cos, tint } from '../math.js'
import { gold, enamel, pane, lit } from '../geometry.js'
import { lawn, road, tiles, sand, pathStone, wallStone } from '../atlas.js'
import { tree, topiary, shrub, hedge, meadow, boxwood } from '../gardens.js'
import { lamp, bench, fence, streetSign } from '../furniture.js'
import { house,row } from '../houses.js'
import { arch, archWindow, chalk, marble, butter, brass, wrought, column, cross, slate, steps, pediment, fountain } from './common.js'

const white=0xfff8e6, ivory=0xf5ebd7, goldPlate=gold(0xffb923), dark=pane(0x283753)
function dome(b,x,y,z,r,h,paint,edge,ribs=12) {
  const shape=[[1,0],[.985,.157],[.934,.332],[.821,.535],[.64,.742],[.41,.907],[.19,.982],[.016,1]]
  const path=shape.map(([w,v])=>[w*r,v*h])
  b.lathe(x,y,z,path,paint,ribs*2)
  b.cyl(x,y,z,r*1.042,r*1.063,.138*r,edge,ribs*2)
  for(let i=0;i<ribs;i++){
    const a=TAU*i/ribs
    b.tube(path.slice(0,-1).map(([v,f])=>[x+sin(a)*v,y+f,z+cos(a)*v]),r*.029,edge,5,12)
  }
  b.cyl(x,y+h*.99,z,.206*r,.263*r,.101*h,edge,12)
}
function drum(b,x,y,z,r,h,paint,edge,n=12) {
  b.cyl(x,y+h*.5,z,r,r*1.013,h,paint,n*2)
  b.cyl(x,y+.046*h,z,r*1.094,r*1.126,.091*h,edge,n*2)
  b.cyl(x,y+h-.041*h,z,1.076*r,1.057*r,.082*h,edge,n*2)
  const width=Math.min(.59,r*1.732/n)
  for(let i=0;i<n;i++) b.at(x,y,z,i*TAU/n,()=>{
    b.box(0,h*.504,r*1.01,width*1.507,h*.554,.132,dark)
    b.cyl(0,h*.781,r*1.01,width*.758,width*.751,.145,dark,10,[PI/2,0,0])
    for(const a of [-1,1]) {
      b.cyl(a*1.032*width,h*.487,r*1.009,width*.197,width*.238,h*.764,edge,8)
    }
  })
}
export function invalides(w) {
  const x=102,z=38
  const b=w.tile(x,z)
  w.floor(x,9.643,50.938,51.761,sand,.018)
  w.floor(x,9.64,8.113,51.777,pathStone,.023)
  b.at(x,0,z,PI,()=>{
    b.box(0,6.108,0,24.179,12.213,18.164,0xffddb4)
    b.taper(0,12.148,0,24.781,18.279,19.667,14.496,2.053,slate)
    b.box(0,11.83,0,24.979,.473,18.761,marble)
    drum(b,0,13.416,0,6.058,4.52,chalk,marble,16)
    drum(b,0,17.844,0,5.571,2.884,slate,goldPlate,16)
    dome(b,0,20.8,0,5.939,6.876,goldPlate,gold(0xffe270),16)
    drum(b,0,27.319,0,1.112,2.316,goldPlate,brass,8)
    dome(b,0,29.748,0,1.207,1.252,goldPlate,gold(0xffd139),8)
    b.ball(0,31.351,0,.316,.617,.316,gold(0xfff17e),12)
    cross(b,0,31.831,0,1.133)
    for(const a of [-1,1]) {
      const px=9.146*a
      b.box(px,5.74,9.531,5.712,11.473,3.126,0xffdcad)
      b.box(px,11.611,9.613,6.153,.4,3.539,marble)
      b.taper(px,11.799,9.728,6.265,4.311,4.271,3.117,2.704,slate)
      b.box(px,14.579,9.646,4.448,.283,3.443,brass)
      for(let j=0;j<2;j++) {
        const yy=1.106+j*5.313
        archWindow(b,px,yy,11.161,1.218,2.713,dark)
        for(const q of [-1,1])column(b,px+2.227*q,yy-.369,11.399,4.71,.32,marble)
        b.box(px,yy+4.486,11.349,5.766,.317,1.239,chalk)
      }
      b.box(px,1.046,11.592,4.047,2.034,1.576,chalk)
      b.box(px,2.218,11.592,4.285,.363,1.891,marble)
      b.cyl(px,3.222,11.631,.435,.671,1.928,butter,9)
      b.sphere(px,4.386,11.631,.394,marble)
    }
    b.box(0,5.781,10.134,12.969,10.891,2.234,0xf6cb98)
    archWindow(b,0,.611,11.288,1.38,3.056,0x522d36)
    archWindow(b,0,6.414,11.299,1.127,2.675,dark,marble)
    for(const level of [0,1]){
      const yy=level*5.549+.718
      b.box(0,yy-.156,11.7,13.471,.484,2.576,chalk)
      for(const q of [-1,1])for(const offset of [2.043,3.866,5.644]) {
        column(b,offset*q,yy,12.201,5.051,.406,marble,true)
      }
      b.box(0,yy+5.109,11.811,13.62,.341,2.556,marble)
    }
    pediment(b,0,11.919,11.845,14.242,3.485,2.511)
  })
  steps(w,102,22.399,PI,13.83,4,.536,.154)
  w.solid(x,6.231,z,24.276,12.463,18.352)
  w.solid(x,6.016,z-10.676,24.101,12.032,3.941)
  w.solid(x,16.584,z,10.545,8.311,10.545)
  w.solid(x,24.244,z,7.372,7.345,7.372)
  w.blocks.push({x,z,w:24.11,d:20.55,yaw:0,h:27.913})
  for(const a of [-1,1]) {
    const xx=x+18.041*a
    w.floor(xx,3.731,21.285,33.639,lawn,.023)
    for(let i=0;i<5;i++){
      const zz=-11.09+i*7.45
      tree(w,x+26.103*a,zz,w.r(.928,1.218),i%2)
      topiary(w,x+9.117*a,zz,1.163)
      if(i!==4){
        hedge(w,x+9.117*a,zz+3.762,.988,5.433,.93)
        hedge(w,x+23.47*a,zz+3.773,.921,6.17,1.002)
        lamp(w,x+6.075*a,zz+3.941,0,false,.937)
        bench(w,x+7.61*a,zz+3.774,-a*PI/2)
      }
    }
    for(const zz of [-10.864,18.915])hedge(w,x+16.18*a,zz,12.87,1.112,.934)
    for(const zz of [-7.336,14.039])boxwood(w,x+16.143*a,zz,6.527,2.118,.077,[0,3,2,2])
    fountain(w,x+16.158*a,3.762,3.665)
    meadow(w,xx,3.638,19.994,32.104,205,.035)
    for(let i=0;i<3;i++) {
      const sx=x+a*24.865,sz=z-9.83+i*11.927
      house(w,sx,sz,11.926,13.572,2,-a*PI/2,null,{color:0xffe0b0,variant:57,faces:[0,1,2,3]})
    }
  }
  streetSign(w,95.319,-11.682,PI,'LES INVALIDES','7')
}
function cupola(b,x,y,z,s) {
  b.at(x,y,z,0,()=>{
    drum(b,0,0,0,1.551,2.062,white,ivory,9)
    dome(b,0,2.137,0,1.728,2.584,white,ivory,12)
    b.cyl(0,4.86,0,.254,.413,.373,white,10)
    cross(b,0,5.016,0,.714,0xe9ac59)
  },s)
}
function basilica(b) {
  b.box(0,4.669,0,18.621,9.337,13.991,white)
  b.box(0,9.421,0,18.961,.286,14.267,ivory)
  b.box(0,9.733,0,14.299,.401,12.047,white)
  drum(b,0,8.447,.672,4.612,9.361,white,ivory,16)
  dome(b,0,17.955,.672,4.964,8.749,white,ivory,18)
  drum(b,0,26.646,.672,.819,1.523,white,ivory,8)
  dome(b,0,28.226,.672,.924,.945,white,ivory,8)
  cross(b,0,29.191,.672,.941)
  // Campanile, set well behind the central dome.
  b.box(7.167,8.141,-5.725,3.243,16.273,3.671,ivory)
  b.box(7.167,16.542,-5.725,3.975,.609,3.938,white)
  cupola(b,7.167,16.836,-5.725,1.276)
  for(const a of [-1,1]) {
    b.cyl(a*7.076,5.524,5.248,2.674,2.743,11.034,ivory,20)
    b.cyl(a*7.076,10.931,5.248,2.847,2.879,.469,white,20)
    cupola(b,a*7.076,11.244,5.248,1.545)
    cupola(b,a*7.38,9.616,-4.341,1.129)
    b.cyl(a*8.227,4.862,-.689,2.276,2.319,9.734,ivory,18)
    cupola(b,a*8.227,9.736,-.689,1.333)
    for(let i=0;i<4;i++)archWindow(b,a*(5.016+i*.993),6.715,7.748,.221,1.447,dark,white)
  }
  b.box(0,6.328,7.399,10.697,12.648,1.164,ivory)
  b.cyl(0,10.721,7.397,5.388,5.388,1.155,white,24,[PI/2,0,0])
  archWindow(b,0,5.858,8.043,3.476,4.515,0x9e8e78,white)
  for(let j=-2;j<=2;j++) {
    archWindow(b,j*1.231,6.897,8.154,.484,3.354-Math.abs(j)*.34,dark,ivory)
    column(b,j*1.232+.576,6.657,8.362,4.421-Math.abs(j)*.403,.101,marble)
  }
  for(const r of [3.721,3.933,4.462,4.879])b.ring(0,10.386,8.191,r,.096,ivory,[0,0,0],32,6,PI)
  b.cyl(0,12.095,8.402,.677,.677,.274,gold(0xeba443),24,[PI/2,0,0])
  b.sphere(0,12.095,8.539,.469,marble,14)
  b.box(0,5.614,8.277,12.07,.818,3.068,white)
  b.box(0,5.073,8.351,12.477,.246,3.167,ivory)
  for(let i=-1;i<=1;i++) {
    arch(b,i*3.955,.218,8.512,3.952,4.93,2.91,1.331,2.899,white,ivory,14)
    archWindow(b,i*3.955,.264,8.059,1.416,3.031,0x58312e,ivory)
    b.box(i*3.955,1.679,8.194,.126,2.811,.148,brass)
    for(const a of [-1,1])column(b,i*3.955+a*1.606,.171,10.066,3.245,.194,white)
  }
  for(const a of [-1,1]){
    b.box(a*5.449,6.233,8.884,1.107,1.516,1.773,ivory)
    b.ball(a*5.453,7.529,8.886,.789,.268,.243,0x277674)
    b.ball(a*5.996,7.761,8.908,.259,.487,.224,0x277674)
    b.cyl(a*5.377,7.968,8.932,.161,.274,.829,0x287171,8)
    b.sphere(a*5.4,8.51,8.91,.198,0x267d76,8)
    for(const q of [-1,1]) b.rod([a*5.443+q*.434,7.339,8.744],[a*5.425+q*.494,6.95,8.744],.071,0x206866)
    b.box(a*7.733,2.746,7.761,3.682,5.472,2.907,white)
    for(let j=0;j<3;j++)archWindow(b,a*(6.863+j*.831),1.308,9.268,.275,2.747,dark,ivory)
  }
}
export function montmartre(w) {
  const x=217,z=-188,run=.497,rise=.245,n=11
  const dy=n*rise,top=dy*3
  const b=w.tile(x,z)
  b.box(x,top/2,-191.404,59.547,top,41.413,wallStone)
  w.floor(x,-191.39,59.52,41.404,pathStone,top+.018)
  w.solid(x,top/2,-191.404,59.547,top,41.413)
  b.at(x,top,z,0,()=>basilica(b))
  w.solid(x,top+5.091,z,18.714,10.178,14.411)
  w.solid(x,top+5.132,z+7.372,11.713,10.276,1.418)
  w.solid(x,top+2.78,z+9.18,12.248,5.547,1.87,0,'deck')
  w.solid(x,top+17.788,z+.672,7.614,16.041,8.083)
  w.blocks.push({x,z,w:19.116,d:17.65,yaw:0,h:top+21})
  for(let i=0;i<3;i++){
    const front=-149.574-7.071*i,yy=i*dy
    steps(w,x,front,0,10.791,n,run,rise,yy,ivory)
    b.box(x,yy+dy*.5,front-n*run-.817,10.831,dy,1.646,chalk)
    w.solid(x,yy+dy*.5,front-n*run-.817,10.831,dy,1.646)
    for(const a of [-1,1]) {
      const width=15.516+i*4.391
      const xx=x+a*(5.424+width/2),zz=front-3.538
      b.box(xx,(yy+dy)/2,zz,width,yy+dy,7.09,wallStone)
      b.box(xx,yy+dy-.082,zz,width+.1,.179,7.107,marble)
      w.floor(xx,zz,width-.14,6.77,lawn,yy+dy+.019)
      w.solid(xx,(yy+dy)/2,zz,width,yy+dy,7.082)
      lamp(w,x+a*6.328,zz-1.964,yy+dy, false,.916)
      hedge(w,x+a*(7.04+width*.497),zz+2.825,width-4.492,1.043,.752,yy+dy)
      boxwood(w,x+a*9.234,zz-.352,3.351,1.949,yy+dy,[0,3,4,0])
      tree(w,x+a*15.026,zz,w.r(.908,1.122),i===2?2:0,yy+dy)
      if(i>0)tree(w,xx+a*(width*.342),zz+.162,.99,1,yy+dy)
      b.bar([x+a*5.332,yy+.561,front],[x+a*5.332,yy+dy+.564,front-n*run],.356,marble)
    }
  }
  steps(w,x,-175.841,0,13.025,4,.461,.099,top)
  streetSign(w,210.875,-147.863,.284,'MONTMARTRE','18')
  for(const a of [-1,1]){
    row(w,x+23.288*a,-192.033,-a*PI/2,29.417,9.924,{levels:[2,2,3],terrace:true,y:top})
    for(const zz of [-173.038,-182.196,-192.477,-202.546]){
      lamp(w,x+13.231*a,zz,top,true)
      bench(w,x+a*15.075,zz+1.149,-a*PI/2,top)
    }
    tree(w,x+a*13.601,-176.861,1.11,2,top)
    row(w,x+a*32.431,-154.489,-a*PI/2,29.289,10.35,{levels:[2,3],terrace:true})
    row(w,x+a*20.267,-121.495,PI,26.541,12.198,{levels:[2,3]})
  }
}
