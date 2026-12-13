import {PI, sin, cos} from '../math.js'
import {gold,enamel,lit} from '../geometry.js'

const iron=enamel(0x496570),dark=0x284255,turquoise=enamel(0x709195)
const stone=0xe6d2b3,ivory=0xffefd7,brass=gold(0xd7a052)
const sides=[-1,1]
export const gauge=1.644
export const frame=p=>[p.pitch,p.yaw,0,'YXZ']

function roadbed(b) {
  b.box(0,-.725,0,7.287,.752,8.086,dark)
  b.box(0,-.376,0,7.45,.318,8.053,0x64636a)
  for(const a of sides){
    const u=a*3.679
    b.box(u,-.607,0,.285,1.058,8.097,iron)
    for(const y of [-1.112,-.098])b.box(u,y,0,.41,.122,8.102,turquoise)
    // Narrow maintenance walk and continuous guard rail.
    b.box(3.229*a,.012,0,.81,.11,8.077,0xb7b4a9)
    b.box(u,1.004,0,.062,.086,8.09,turquoise)
    b.box(u,.53,0,.052,.049,8.079,iron)
    for(let i=0;i<5;i++){
      const z=1.6*i-4
      b.box(u,.471,z,.098,1.079,.081,iron)
      b.box(u+a*.159,-.621,z,.102,.976,.11,turquoise)
    }
  }
}

function way(b) {
  for(const s of sides){
    const x=s*gauge
    for(const t of sides){
      b.box(x+t*.717,-.036,0,.074,.091,8.061,0xb7b9b9)
      b.box(x+t*1.013,-.012,0,.269,.051,8.055,0x85848a)
    }
    for(let i=0;i<12;i++)
      b.box(x,-.162,(i-5.5)*2/3,2.541,.132,.247,0x4c4950)
  }
}

function capital(b){
  b.cyl(0,-.977,0,.316,.311,1.581,iron,14)
  b.cyl(0,-.423,0,.485,.308,.541,turquoise,14)
  b.cyl(0,-.761,0,.373,.373,.103,brass,12)
  b.cyl(0,-.194,0,.552,.552,.211,turquoise,14)
  b.box(0,-.063,0,1.404,.289,1.375,iron)
  for(const a of sides){
    b.bar([0,-1.68,0],[0,-.146,2.023*a],.217,iron)
    b.bar([0,-.49,1.441*a],[0,-.031,1.429*a],.131,turquoise)
    b.box(0,-.083,a*2.514,.421,.177,4.118,turquoise)
    b.box(0,-.104,a*2.499,.294,.375,4.112,iron)
  }
}

function pier(w,path,d,offset,r=1) {
  const {x,y,z,yaw}=path.at(d,offset,-1.18)
  const base=w.survey.terrain(x,z)-.1
  const h=y-base
  if(h<1.6)return
  const b=w.tile(x,z,626)
  b.at(x,base,z,yaw,()=>{
    b.box(0,.35,0,1.105*r,.7,1.116*r,stone)
    b.cyl(0,h*.5,0,.258*r,.373*r,h,iron,12)
    b.cyl(0,.897,0,.379*r,.548*r,.649,turquoise,12)
    b.cyl(0,1.247,0,.382*r,.386*r,.108,brass,12)
  })
  w.put('viaductCapital',capital,x,y,z,yaw,[r,1,1],253)
  w.solid(x,base+h*.5,z,1.035*r,h,1.035*r,yaw,'post')
}

function bay(w,path,d){
  const onBridge=d>900&&d<1160
  const inStation=path.stops.some(s=>Math.abs(s.d-d)<52)
  const u=inStation?5.585:onBridge?3.334:2.79
  for(const a of sides) pier(w,path,d,u*a,inStation?1.13:1)
  const {x,y,z,yaw}=path.at(d,0,-1.158)
  const b=w.tile(x,z,461)
  b.at(x,y,z,yaw,()=>{
    b.box(0,-.186,0,u*2+.575,.37,.584,iron)
    for(const a of sides){
      const arc=t=>[a*(u-.295)*t,-.335-1.433*t*t,0]
      for(let j=0;j<7;j++){
        b.bar(arc(j/7),arc((j+1)/7),.173,turquoise,.224)
        if(j>2)b.bar(arc(j/7),[arc(j/7)[0],-.229,0],.086,iron)
      }
    }
    if(!onBridge&&d%24<12)return
    b.cyl(0,-.508,0,.058,.081,.53,dark,7)
    b.cyl(0,-.773,0,.106,.355,.223,turquoise,10)
    b.ball(0,-.941,0,.219,.213,.219,lit(0xffdf96),8)
  })
}

// The railway changes from rows of metal columns to a short stone portico
// above the tip of the Île aux Cygnes.
function portico(w,path) {
  const d=1036.88
  const {x,y,z,yaw}=path.at(d,0,-1.156)
  const base=w.survey.terrain(x,z),h=y-base
  const b=w.tile(x,z,647)
  b.at(x,y,z,yaw,()=>{
    for(const s of sides){
      b.box(s*3.531,-h*.5,0,1.427,h+.14,15.151,stone)
      b.box(s*3.531,-h+.44,0,1.603,.96,15.361,ivory)
      b.box(s*3.531,-.78,0,1.724,.284,15.369,ivory)
      b.box(s*3.531,.438,0,1.481,2.316,15.216,stone)
      b.box(s*3.531,1.548,0,1.656,.328,15.429,ivory)
      for(let i=0;i<=6;i++){
        const xx=s*4.289
        b.box(xx,-h*.5,(i-3)*2.33,.183,h-.446,.197,ivory)
      }
      if(s>0)for(const end of sides){
        // Block voussoirs around the opening over the central promenade.
        const p=(a,r)=>[r*cos(a),-3.52+r*sin(a),end*7.611]
        for(let i=0;i<17;i++){
          const a=PI*i/17,k=PI*(i+1)/17
          b.face([p(a,2.785),p(k,2.785),p(k,3.349),p(a,3.349)],i%2?ivory:0xefe2ca)
          b.face([p(a,3.329),p(k,3.329),[3.329*cos(k),-.02,end*7.61],[3.329*cos(a),-.02,end*7.61]],stone)
          b.face([p(a,2.785),p(k,2.785),[2.785*cos(k),-3.52+2.785*sin(k),0],[2.785*cos(a),-3.52+2.785*sin(a),0]],0xb19778)
        }
      }
      const q=path.at(d,s*3.531)
      w.solid(q.x,y-h/2,q.z,1.44,h,15.141,yaw)
    }
  })
}

export function viaduct(w,path) {
  for(let d=796;d<path.length;d+=8) {
    const p=path.chord(d,8),tilt=frame(p),scale=[1,1,p.size/8]
    w.put('line6Deck',roadbed,p.x,p.y,p.z,tilt,scale,681)
    w.solid(p.x,p.y-.566,p.z,7.422,1.086,p.size+.102,p.yaw,'deck')
  }
  for(let d=748;d<path.length;d+=8){
    const p=path.chord(d,8)
    w.put('line6Rails',way,p.x,p.y,p.z,frame(p),[1,1,p.size/8],137,false)
  }
  for(let d=802;d<path.length;d+=12){
    if(d>1024&&d<1050)continue
    bay(w,path,d)
  }
  portico(w,path)
}
