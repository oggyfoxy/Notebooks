import { PI, TAU, random, sin, cos, tint, mix } from './math.js'
import { enamel, gold, lit, pane, ribbon, leaf } from './geometry.js'
import { blossom,petals } from './gardens.js'

const iron=enamel(0x144949), black=0x143841
const gilt=gold(0xe9a71d), bulb=lit(0xffedac)
export function lantern(b,x,y,z,s=1) {
  b.at(x,y,z,0,()=>{
    b.cyl(0,0,0,.24,.125,.166,black,8)
    b.cyl(0,.095,0,.287,.239,.088,gilt,8)
    b.taper(0,.133,0,.375,.375,.545,.545,.66,bulb)
    for(const a of [-1,1]) for(const q of [-1,1])b.bar([a*.195,.12,q*.195],[a*.274,.815,q*.274],.045,black)
    b.soft(0,.818,0,.641,.108,.641,.034,iron)
    b.taper(0,.87,0,.64,.64,.248,.248,.208,black)
    b.cyl(0,1.116,0,.083,.131,.079,gilt,10)
    b.ball(0,1.228,0,.063,.133,.063,iron,10)
  },s)
}
export function lamp(w,x,z,y=0,double=false,s=1,yaw=0) {
  w.put('lamp'+double,b=>{
    b.lathe(0,0,0,[[.301,0],[.301,.1],[.239,.16],[.208,.19],[.179,.75],[.218,.812],[.223,.922],[.166,.958],
      [.119,1.17],[.083,1.26],[.068,3.54],[.144,3.62],[.15,3.74],[.074,3.836]],iron,10)
    b.ring(0,.204,0,.198,.032,gilt,undefined,10)
    b.ring(0,1.134,0,.13,.033,gilt,undefined,10)
    b.ring(0,3.56,0,.116,.031,gilt,undefined,10)
    b.cyl(0,.882,0,.226,.226,.064,black,10)
    if(double) {
      for(const a of [-1,1]) {
        b.tube([[0,3.16,0],[a*.26,3.49,0],[a*.811,3.68,0],[a*.903,3.9,0]],.069,iron)
        b.ring(a*.53,3.347,0,.224,.036,iron,[0,0,0],16)
        b.ring(a*.3,3.05,0,.134,.031,iron,[0,0,0],12)
        lantern(b,.903*a,3.919,0)
      }
      b.rod([0,3.73,0],[0,4.36,0],.061,iron)
      b.ball(0,4.4,0,.097,.225,.097,gilt)
    } else lantern(b,0,3.84,0,1.16)
  },x,y,z,yaw,s,91)
  w.solid(x,y+2*s,z,.26*s,4*s,.26*s,0,'post')
  w.decor.push({x,y:y+4.34*s,z,kind:'lamp'})
}
export function bench(w,x,z,yaw=0,y=0) {
  w.put('bench',b=>{
    for(const a of [-1,1]) {
      for(const f of [-1,1])b.bar([a*.894,0,.29*f],[a*.894,.54,.217*f],.091,black)
      b.bar([a*.894,.41,-.225],[a*.894,1.147,-.387],.093,black)
      b.tube([[a*.91,.45,.251],[a*.91,.717,.162],[a*.91,.734,-.18],[a*.91,.621,-.273]],.046,iron,7,9)
      b.ring(a*.91,.579,-.003,.14,.026,black,[0,PI/2,0],14,5)
      b.box(a*.894,.427,0,.165,.088,.671,iron)
    }
    for(let i=0;i<4;i++) b.soft(0,.5,-.232+i*.159,2.184,.077,.14,.027,0x218466)
    for(let i=0;i<3;i++){
      b.soft(0,.742+i*.177,-.264-i*.042,2.185,.151,.093,.028,0x209469,[-.195,0,0])
      for(const a of [-1,1])b.sphere(a*.89,.742+i*.177,-.218-i*.042,.023,gilt,6)
    }
  },x,y,z,yaw,1,55)
  w.solid(x,y+.365,z,2.09,.73,.649,yaw,'bench')
}
export function fence(w,x,z,xx,zz,y=0,height=1) {
  const b=w.tile(x,z,82)
  const dist=Math.hypot(xx-x,zz-z),n=Math.ceil(dist/2)
  const a=Math.atan2(x-xx,z-zz)
  for(const yc of [.24,.887])b.bar([x,y+yc*height,z],[xx,y+yc*height,zz],.072,iron)
  for(let i=0;i<=n*5;i++){
    const t=i/(n*5),px=mix(x,xx,t),pz=mix(z,zz,t)
    if(i%5===0) {
      b.cyl(px,y+.54*height,pz,.074,.09,1.08*height,iron,8)
      b.sphere(px,y+1.106*height,pz,.092,gilt,8)
      b.cyl(px,y+.092,pz,.116,.13,.184,black,8)
    } else {
      b.box(px,y+.566*height,pz,.044,.66*height,.044,iron)
    }
  }
  w.solid((x+xx)/2,y+.46*height,(z+zz)/2,.106,.92*height,dist,a,'rail')
}
export function pennants(w,p,q,sag=.66,step=.56) {
  const b=w.tile(p[0],p[2],71,w.material,false)
  const n=Math.ceil(Math.hypot(p[0]-q[0],p[2]-q[2])/step)
  const colors=[0xf3313d,0xffcb16,0x1db9c9,0xfff1c3,0xfb486a,0xff9a18,0x2698ea]
  const at=t=>[mix(p[0],q[0],t),mix(p[1],q[1],t)-sag*4*t*(1-t),mix(p[2],q[2],t)]
  for(let i=0;i<n;i++) {
    b.bar(at(i/n),at((i+1)/n),.019,0x8d5b3e)
    const v=at((i+.5)/n)
    v[1]-=step*.96
    v[2]+=.119
    b.face([at((i+.115)/n),v,at((i+.885)/n)],ribbon(colors[i%colors.length]))
  }
}
export function planter(w,x,z,y=0,s=1) {
  w.put('planter',b=>{
    b.cyl(0,.345,0,.487,.38,.675,0xd9753e,12)
    b.cyl(0,.365,0,.493,.477,.22,0xff9647,12)
    b.cyl(0,.66,0,.554,.528,.163,0xe96634,12)
    b.ring(0,.733,0,.493,.056,0xffbd67,undefined,14)
    b.ball(0,.747,0,.527,.257,.548,leaf(0x3eaf3b),8)
    for(let i=0;i<8;i++){
      b.at(.344*cos(i*PI/4),.813,.344*sin(i*PI/4),PI/2-i*PI/4,()=>{
        blossom(b,petals[i%3],i%3===2?1:0)
      },.705)
    }
  },x,y,z,0,s,39)
  w.solid(x,y+.436*s,z,.861*s,.879*s,.861*s,0,'pot')
}
export function streetSign(w,x,z,yaw,label,arr,y=0) {
  const b=w.tile(x,z,50)
  b.at(x,y,z,yaw,()=>{
    b.cyl(0,1.33,0,.057,.091,2.703,iron,10)
    b.sphere(0,2.73,0,.096,gilt,10)
    b.soft(0,2.173,.037,2.396,1.092,.129,.072,0x144c4a)
    const plate=w.atlas.parisSign(label,arr)
    b.panel(0,2.173,.104,2.38,1.078,0x08ffffff,plate)
    b.panel(0,2.173,-.031,2.38,1.078,0x08ffffff,plate,PI)
  })
  w.solid(x,y+1.1,z,.17,2.22,.17,0,'post')
}
export function table(w,x,z,y=0,paint=0xb32c33,yaw=0) {
  w.put('table'+paint,b=>{
    b.cyl(0,.79,0,.479,.477,.076,0xffeed6,20)
    b.ring(0,.787,0,.477,.031,gilt,undefined,20,5)
    b.cyl(0,.406,0,.061,.092,.777,iron,8)
    b.cyl(0,.091,0,.072,.325,.125,black,12)
    b.cyl(0,.848,0,.126,.112,.031,0xe8c490,12)
    b.cyl(0,.916,0,.079,.053,.101,0xffffff,12)
    b.cyl(0,.975,0,.073,.073,.018,0x5b2320,12)
    b.ring(.086,.924,0,.031,.011,0xffffff,[0,0,0],8)
    b.cyl(-.199,.935,-.165,.046,.071,.253,0x59a1b8,8)
    b.rod([-.199,.94,-.165],[-.18,1.122,-.132],.009,0x436d37,5)
    b.ball(-.18,1.166,-.132,.081,.083,.06,0xff3d3f,7)
    for(const a of [-1,1]){
      b.at(a*.694,0,0,a<0?1.32:-1.273,()=>{
        for(const q of [-1,1])for(const s of [-1,1]){
          b.bar([q*.211,0,s*.188],[q*.165,.467,s*.14],.037,0x9d552b)
        }
        b.cyl(0,.466,0,.283,.271,.068,paint,12)
        b.ring(0,.438,0,.25,.024,0xf5c679,undefined,12)
        b.tube([[-.209,.361,-.114],[-.241,.936,-.181],[0,1.045,-.246],[.241,.936,-.181],[.209,.361,-.114]],.032,0xd38843,6,13)
        b.soft(0,.852,-.222,.454,.26,.061,.029,paint)
        for(let i=-1;i<2;i++) b.box(i*.122,.848,-.224,.035,.231,.072,0xffe6a7)
      })
    }
  },x,y,z,yaw,1,46)
  w.solid(x,y+.424,z,1.78,.85,.888,yaw,'bench')
}
