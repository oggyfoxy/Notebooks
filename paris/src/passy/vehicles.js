import { PI,cos,sin,clamp,min,max,hypot,random,tint } from '../math.js'
import { enamel, gold, lit, pane } from '../geometry.js'
import { forEdges } from './data.js'
const palette=[0xfff7e9,0x3371b7,0xea5250,0x395064,0x258588,0xf5ae37,0x91acbe,0x4a4664]
const tire=0x232231,steel=0xc9d1da,trim=0x273443,glass=pane(0x244061)

export function compact(b,i,detail) {
  const hatch=i%3!==1,red=i===2
  const paint=enamel(palette[i]),dark=enamel(tint(palette[i],.8))
  if(!detail) {
    b.soft(0,.633,0,1.759,.833,3.911,.231,paint,0,.142)
    b.soft(0,1.072,-.205,1.582,.99,2.52,.279,glass,0,.11)
    b.soft(0,1.498,-.224,1.46,.163,2.06,.083,red?0xfff7e1:paint)
    b.soft(0,.916,1.397,1.638,.334,1.04,.161,paint,0,.121)
    if(hatch)b.soft(0,1.066,-1.34,1.623,.841,.788,.268,paint,0,.137)
    for(const a of [-1,1]) {
      b.soft(a*.554,.768,1.913,.437,.193,.097,.043,lit(0xffedb5))
      b.soft(a*.59,.744,-1.934,.374,.219,.087,.038,lit(0xf7233c))
      for(const q of [-1,1]){
        b.cyl(a*.816,.363,q*1.256,.349,.349,.208,tire,13,[0,0,PI/2])
        b.cyl(a*.934,.363,q*1.256,.217,.217,.048,steel,12,[0,0,PI/2])
      }
    }
  }else{
    b.soft(0,.541,1.979,.927,.294,.028,.021,trim)
    if(hatch)b.soft(0,1.201,-1.737,1.32,.427,.042,.016,glass)
    b.box(0,.878,-1.975,1.33,.038,.03,steel)
    b.box(0,.444,-1.972,1.39,.109,.066,trim)
    for(const a of [-1,1]){
      b.box(0,.513,1.997*a,.446,.14,.026,0xfffcfa)
      b.box(-.197,.512,2.016*a,.052,.147,.011,0x2665aa)
      b.box(0,.513,2.016*a,.259,.033,.011,trim)
      b.bar([a*.794,.945,.083],[a*.733,1.529,.01],.084,trim)
      b.bar([a*.761,.989,1.058],[a*.685,1.489,.769],.095,paint)
      b.bar([a*.776,1.029,-1.336],[a*.688,1.502,-1.14],.087,paint)
      b.soft(a*.902,1.074,.869,.278,.134,.18,.062,dark)
      b.box(a*.827,.967,.01,.088,.045,2.071,steel)
      b.box(a*.889,.606,.013,.024,.591,.027,dark)
      for(const q of [-1,1]) {
        const z=1.256*q
        b.cyl(a*.963,.363,z,.093,.093,.028,trim,10,[0,0,PI/2])
        for(let j=0;j<5;j++){
          const ang=j*PI*.4
          b.cyl(a*.96,.363+.149*sin(ang),z+.149*cos(ang),.036,.036,.021,trim,6,[0,0,PI/2])
        }
        b.soft(a*.889,.823,q===1?.196:-.895,.04,.055,.194,.019,steel)
      }
    }
  }
}

export function bicycle(b,col=0x40b8b2) {
  const tire=0x344348
  for(const a of [-1,1]){
    b.ring(0,.342,a*.575,.309,.039,tire,[0,PI/2,0],14,5)
    b.ring(0,.342,a*.575,.277,.016,steel,[0,PI/2,0],12,4)
    for(let i=0;i<4;i++){
      const d=.277*sin(i*PI/4),z=.277*cos(i*PI/4)
      b.rod([0,.342-d,a*.575-z],[0,.342+d,a*.575+z],.007,steel,4)
    }
  }
  for(const [a,b0] of [
    [[.342,-.575],[.364,-.06]],[[.342,-.575],[.766,-.183]],
    [[.366,-.06],[.788,-.176]],[[.366,-.06],[.822,.411]],
    [[.736,-.15],[.824,.411]],[[.342,.575],[1.028,.359]]
  ])b.rod([0,...a],[0,...b0],.037,col,6)
  b.soft(0,.862,-.214,.196,.093,.259,.044,tire)
  b.rod([-.249,1.018,.361],[.249,1.018,.361],.031,tire,6)
  b.box(0,.899,.672,.279,.225,.21,0x829fa6)
  b.box(0,.987,.672,.294,.036,.236,steel)
  b.box(0,1.013,.672,.238,.019,.174,trim)
}

// Major and minor axes of the minimum-area enclosing rectangle.
export function rectangle(ring){
  let best=null
  forEdges(ring,(x,z,xx,zz,len)=>{
    if(len<.056)return
    const u=(xx-x)/len,v=(zz-z)/len
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
    for(let i=0;i<ring.length;i+=2){
      const along=(u*ring[i]+v*ring[i+1])*.01,across=(-v*ring[i]+u*ring[i+1])*.01
      a=min(a,along);c=max(c,along);b=min(b,across);d=max(d,across)
    }
    const span=c-a,width=d-b,area=span*width
    if(best&&area>=best.area) return
    best={x:(u*(a+c)-v*(b+d))*.5,z:(v*(a+c)+u*(b+d))*.5,area,
      length:max(span,width),width:min(span,width),yaw:Math.atan2(u,v)-(width>span?PI/2:0)}
  })
  return best
}
export function parking(w) {
  const s=w.survey,r=random(9413)
  for(const [poly,capacity,kind,arrangement] of s.db.ground.parking){
    const rect=rectangle(poly[0])
    if(!rect)continue
    const {x,z,length,width,yaw}=rect
    const nx=sin(yaw),nz=cos(yaw)
    if(width>10||width<.622||length>98)continue
    const bike=kind===1
    const pitch=bike?.973:arrangement===0?4.56:2.41
    const slots=Math.min(Math.floor(length/pitch+.144),max(1,capacity),14)
    if(!slots)continue
    const step=length/slots
    const near=s.nearStreet(x,z,true)
    const reverse=near&&near.oneway!==0?(cos(near.yaw-yaw)*near.oneway<0):r.chance(.46)
    const angle=yaw+(reverse?PI:0)+(bike?1.13:arrangement===1?PI/2:arrangement===2?.831:0)
    w.chunks.put(x,z,82,b=>{
      const ink=kind===2?0xffd469:kind===3?0x769afd:0xfffbe0
      for(const a of [-1,1]){
        const side=width*.48*a
        const nx1=x+side*nz,nz1=z-side*nx
        const count=Math.ceil(length/.935)
        for(let i=0;i<count;i++){
          const t=((i+.5)/count-.5)*length
          const px=nx1+nx*t,pz=nz1+nz*t
          b.box(px,s.base(px,pz)+.068,pz,.085,.014,kind===0?.493:.917,ink,yaw)
        }
      }
      for(let i=0;i<=slots;i++) {
        const px=x+nx*(i-slots*.5)*step,pz=z+nz*(i-slots*.5)*step
        b.box(px,s.base(px,pz)+.068,pz,i===0?width:min(width,1.883),.014,.078,ink,yaw)
      }
    },length*.5,false)
    if(!bike&&(width<1.38||arrangement&&width<3.73||kind===2&&r.chance(.83)))continue
    for(let j=0;j<slots;j++){
      if(r.chance(bike?.65:kind===3?.62:.315))continue
      const t=(j+.5-slots*.5)*step
      const a=angle+r(-.026,.026)
      const px=x+nx*t,pz=z+nz*t,dx=sin(a),dz=cos(a)
      if(s.kind(px,pz)==='walk'||s.roof(px,pz,Infinity)>-10)continue
      const y=s.base(px,pz)+.058
      if(bike) {
        w.put('bike',b=>bicycle(b),px,y,pz,a,1,55)
        w.solid(px,y+.54,pz,.438,1.08,1.633,a,'rail')
        continue
      }
      const col=Math.floor(r(0,palette.length))
      const scale=r(.914,1.063)
      const gradient=(s.base(px+dx,pz+dz)-s.base(px-dx,pz-dz))*.5
      const rot=[-gradient,a,0,'YXZ']
      w.put('auto'+col,b=>compact(b,col,false),px,y,pz,rot,scale,142)
      w.put('autoTrim'+col,b=>compact(b,col,true),px,y,pz,rot,scale,42)
      w.solid(px,y+.747*scale,pz,1.768*scale,1.513*scale,3.945*scale,a,'bench')
    }
  }
}
