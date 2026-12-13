import {clamp,cos,sin,PI,hypot,mix} from '../math.js'
import {gold,lit,enamel} from '../geometry.js'
import {pathStone,tiles} from '../atlas.js'
import {level} from '../metro/path.js'

const iron=enamel(0x44656d),teal=enamel(0x658383),shadow=0x284653
const stone=0xe3cfb2,chalk=0xffedd2,bronze=gold(0xd69239),asphalt=0x0f667589
const sides=[-1,1]

function span(w,a,b,width,profile,name){
  const yaw=Math.atan2(b.x-a.x,b.z-a.z)
  const length=hypot(b.x-a.x,b.z-a.z)
  const dx=sin(yaw),dz=cos(yaw)
  const at=(d,u=0,v=0)=>[a.x+dx*d+dz*u,level(profile,d)+v,a.z+dz*d-dx*u]
  const half=width*.5
  const road=name==='Pont de Bir-Hakeim'
  const ramp=(u)=>road?(Math.abs(u)<4.03||Math.abs(u)>9.85?.147:0):Math.abs(u)>width*.317?.136:0
  w.survey.decks.push((x,z)=>{
    const d=(x-a.x)*dx+(z-a.z)*dz,u=(x-a.x)*dz-(z-a.z)*dx
    if(d<0||d>length||Math.abs(u)>half)return
    return {y:level(profile,d)+ramp(u),name}
  })
  const bands=road?[
    [-half,-9.85,.147,tiles],[-9.85,-4.03,0,asphalt],[-4.03,-1.49,.147,tiles],
    [-1.49,1.49,.147,0x0f83ae9c],[1.49,4.03,.147,tiles],[4.03,9.85,0,asphalt],[9.85,half,.147,tiles]
  ]:[[-half,-width*.317,.136,pathStone],[-width*.317,width*.317,0,name==='Pont d’Iéna'?tiles:asphalt],
    [width*.317,half,.136,pathStone]]
  const n=Math.ceil(length/5.7)
  const railKey=road?'parisIronRail':'parisStoneRail'
  for(let i=0;i<n;i++) {
    const d0=length*i/n,d1=length*(i+1)/n,d=(d0+d1)*.5
    const [x,y,z]=at(d)
    const m=w.tile(x,z,650,w.material,false)
    const dy=level(profile,d1)-level(profile,d0)
    const tilt=[-Math.atan2(dy,d1-d0),yaw,0,'YXZ']
    m.at(x,y,z,tilt,()=>{
      m.box(0,-.483,0,width,.847,d1-d0+.077,road?shadow:stone)
      for(const [u,v,h,col] of bands)m.box((u+v)*.5,h-.092,0,v-u,.19,d1-d0+.023,col)
      for(const s of sides){
        m.box(s*half,-.241,0,.341,.534,d1-d0+.033,road?teal:chalk)
        m.box(s*half,.064,0,.442,.166,d1-d0+.036,stone)
      }
    })
    for(const s of sides){
      const [rx,ry,rz]=at(d,s*(half-.124))
      w.put(railKey,m=>{
        for(const y of [.283,1.126])m.box(0,y,0,.219,.164,5.752,road?iron:chalk)
        m.box(0,.728,-2.826,.258,1.178,.196,road?teal:stone)
        for(let j=0;j<16;j++)m.box(0,.719,(j/16-.5)*5.75,road?.065:.146,.812,road?.051:.156,road?iron:stone)
        if(road)for(let j=0;j<4;j++)m.ring(0,.751,(j/4-.375)*5.75,.338,.036,teal,[0,PI/2,0],12,5)
      },rx,ry,rz,tilt,[1,1,(d1-d0)/5.75],182)
      w.solid(rx,ry+.603,rz,.221,1.213,d1-d0+.046,yaw,'rail')
      if(i%4===0)w.put('seineLamp',m=>{
        m.cyl(0,2.074,0,.071,.165,4.15,shadow,10)
        m.cyl(0,1.285,0,.159,.246,.531,iron,10)
        m.cyl(0,4.164,0,.32,.094,.344,bronze,10)
        m.ball(0,4.637,0,.429,.552,.429,lit(0xffedb5),12)
        m.cyl(0,5.123,0,.144,.358,.185,iron,9)
      },rx,ry,rz,yaw,1,266)
    }
  }
  return {at,yaw,length,half,road}
}

function archways(w,bridge,sections){
  const {at,yaw,half,road}=bridge
  for(const d of sections){
    const [x,y,z]=at(d)
    const b=w.tile(x,z,668)
    b.at(x,y,z,yaw,()=>{
      b.box(0,-6.271,0,2*half+1.348,10.57,3.051,stone)
      b.box(0,-1.51,0,2*half+1.962,.444,3.811,chalk)
      for(const s of sides){
        b.cyl(s*(half+.554),-6.548,0,1.569,2.134,10.113,stone,10)
        b.cyl(s*(half+.554),-1.602,0,1.923,1.899,.551,chalk,10)
        b.cyl(s*(half+.554),-1.046,0,1.758,1.836,.841,road?iron:stone,10)
      }
    })
  }
  for(let j=1;j<sections.length;j++){
    const d0=sections[j-1],len=sections[j]-d0
    const [x,,z]=at(d0+len/2)
    const b=w.tile(x,z,661)
    for(const u of [-half+.13,0,half-.13]){
      const arc=(t,h=0)=>at(d0+len*t,u,-1.01-4.477*(2*t-1)**2+h)
      for(let k=0;k<16;k++){
        const a=k/16,q=(k+1)/16
        b.bar(arc(a),arc(q),.474,road?iron:stone,.378)
        if(road){
          b.bar(arc(a),at(d0+len*a,u,-.74),.167,teal)
          b.bar(arc(a),at(d0+len*q,u,-.74),.123,iron)
        }else b.face([arc(a),arc(q),at(d0+len*q,u,-.645),at(d0+len*a,u,-.645)],stone)
      }
      if(u!==0)b.ball(...at(d0+len/2,u,-1.071),.614,.746,.687,road?bronze:chalk,9)
    }
  }
}
export function bridges(w,rail){
  const bir=span(w,rail.at(900),rail.at(1160),24.38,
    [[0,4.383],[15,4.728],[31,5.626],[75,5.818],[129,6.038],[188,6.334],[235,6.971],[260,6.796]],'Pont de Bir-Hakeim')
  archways(w,bir,[20.9,51.1,92.6,123,148.72,173.92,203.5,229.9])
  const iena=span(w,{x:1204,z:-709.96},{x:1317.31,z:-597.98},34.54,
    [[0,6.55],[36,6.764],[109,6.764],[159,6.55]],'Pont d’Iéna')
  archways(w,iena,[3,33.5,64,94.5,125,155.5])
  const grenelle=span(w,{x:291.6,z:320.3},{x:452.76,z:476.41},20.029,
    [[0,4.773],[15,5.616],[40,7.003],[108,7.19],[164,7.043],[202,6.63],[225,5.311]],'Pont de Grenelle')
  archways(w,grenelle,[13.61,52.61,93.44,123.51,166.87,205.56])
}
