import {PI,TAU,sin,cos,min,max,hypot,clamp,random,tint} from '../math.js'
import {enamel,lit,leaf,gold,pane} from '../geometry.js'
import {bench,lamp} from '../furniture.js'
import {parking,bicycle,rectangle} from './vehicles.js'
import {closest,forEdges} from './data.js'

const ink=0x20384a,verde=0x17504b,brass=gold(0xe4aa46)
const palette=[
  [0x176545,0x369844,0x76bc38,0xc0df4b],
  [0x12624b,0x229c60,0x6bb93d,0xb0df46],
  [0xc6456c,0xec6d89,0xffa4ac,0xffced6],
  [0x18505a,0x17836e,0x43a275,0x8bc68a]
]

function crown(b,kind,detail) {
  const colors=palette[kind]
  if(!detail) {
    b.ball(0,0,0,.941,.88,.94,leaf(colors[1]),9,0,.375)
    b.ball(-.137,.51,.015,.714,.493,.753,leaf(colors[2]),9,0,.21)
    return
  }
  const r=random(182+kind)
  for(let i=0;i<16;i++){
    const angle=i*TAU/9
    const scale=r(.272,.421)
    const y=i<9?r(-.484,.072):r(.073,.476)
    const d=.715-y*y*.547
    const x=d*sin(angle),z=d*cos(angle)
    b.ball(x,y,z,scale,scale*r(.827,1.31),scale,leaf(colors[i<9?i%2:1+(i%2)]),7,0,.216)
    if(i%2===0)b.ball(x,y+scale*.594,z,scale*.769,scale*.676,scale*.837,leaf(colors[i<9?1:2]),7)
    for(let k=0;k<2;k++){
      const a=angle+r(-.325,.325)
      b.ball(x+.89*scale*sin(a),y+scale*r(.066,.89),z+.89*scale*cos(a),.103,.054,.088,
        leaf(colors[i<9?2:3]),5,[.29,a,.41])
    }
  }
  b.ball(.164,.734,-.209,.402,.277,.404,leaf(colors[3]),8,0,.111)
}
function trunk(b) {
  const wood=0x916048
  b.cyl(0,.247,0,.779,1.073,.521,wood,9,0,.12)
  b.cyl(0,.015,0,.991,1.44,.032,0x705048,9)
}
function boughs(b){
  const wood=0x92614b
  for(let i=0;i<4;i++) {
    const a=TAU*i/4
    b.rod([0,3.8+.15*i,0],[1.08*sin(a),5.622,1.08*cos(a)],.117,wood,7)
    b.rod([1.066*sin(a),5.61,1.066*cos(a)],[1.46*sin(a),6.4,1.46*cos(a)],.085,wood,6)
  }
}
function treeGrate(b){
  b.cyl(0,.013,0,.779,.799,.036,0x614d44,16)
  for(let i=0;i<4;i++)b.ring(0,.039,0,.309+i*.152,.035,ink,undefined,16,4)
  for(let j=0;j<20;j++){
    const a=TAU*j/20
    b.box(.551*sin(a),.046,.551*cos(a),.047,.062,.514,verde,a)
  }
}
function plantings(w) {
  const s=w.survey,r=random(5234)
  for(const [px,pz,height,girth,kind] of s.db.trees) {
    const x=px*.01,z=pz*.01
    const h=clamp(height||6.1,3.8,31)
    const yaw=r(0,TAU)
    const width=clamp(girth/628||.173,.076,.585)
    const y=s.terrain(x,z)-.018
    const r1=clamp(h*.264,1.16,4.831)
    if(w.rail&&x>760&&z>-466&&h>4){
      const onRail=w.rail[6].stops.some(st=>{
        const u=(x-st.x)*cos(st.yaw)-(z-st.z)*sin(st.yaw)
        const v=(x-st.x)*sin(st.yaw)+(z-st.z)*cos(st.yaw)
        return Math.abs(v)<47&&Math.abs(u)<7.69+r1
      })
      if(onRail)continue
    }
    const r2=min(h*.284,6.83)
    w.put('parisTrunk',trunk,x,y,z,yaw,[width,h,width],180)
    w.put('boughs',boughs,x,y,z,yaw,[r1/2.83,h/10,r1/2.83],116)
    w.put('crown'+kind,b=>crown(b,kind,false),x,y+h-r2,z,yaw,[r1,r2,r1],226)
    w.put('twigs'+kind,b=>crown(b,kind,true),x,y+h-r2,z,yaw,[r1,r2,r1],63)
    if(s.kind(x,z)==='walk')w.put('grate',treeGrate,x,y+.01,z,yaw,1,39,false)
    w.solid(x,y+h*.229,z,width*1.832,h*.456,width*1.832,0,'trunk')
  }
  for(const [px,pz,dm] of s.db.lamps){
    const x=px*.01,z=pz*.01,scale=clamp(dm/54,.796,1.91)
    lamp(w,x,z,s.terrain(x,z)-.026,false,scale)
  }
}
function signal(b) {
  b.cyl(0,1.918,0,.05,.083,3.86,ink,9)
  b.cyl(0,.173,0,.126,.159,.372,ink,9)
  b.soft(0,3.438,.094,.418,1.171,.37,.11,0x1a303e)
  for(const q of [-1,0,1]) {
    const y=3.411+q*.339
    b.cyl(0,y,.311,.146,.146,.158,0x162631,12,[PI/2,0,0])
    b.cyl(0,y,.406,.116,.116,.039,q===1?lit(0xff443b):q===0?0xc8803c:0x1f7152,12,[PI/2,0,0])
    b.soft(0,y+.142,.361,.34,.043,.367,.019,ink)
  }
  b.box(-.12,2.24,0,.184,.539,.283,ink)
  b.box(-.22,2.146,0,.047,.18,.064,lit(0x5dffc1))
  b.box(-.22,2.171,0,.062,.054,.166,lit(0x5dffc1))
  b.box(0,1.2,.106,.133,.28,.126,0xffbd34)
}
function fountain(b) {
  const turquoise=0x2d846a
  b.lathe(0,0,0,[[.51,0],[.51,.114],[.388,.175],[.28,.627],[.462,.751],[.46,.863],[.2,.927]],verde,16)
  for(let i=0;i<4;i++){
    b.at(0,0,0,i*PI*.5,()=>{
      b.cyl(.259,1.391,.232,.057,.086,1.078,turquoise,8)
      b.cyl(.259,1.844,.232,.139,.068,.207,verde,8)
      b.ball(.259,1.124,.232,.106,.217,.092,turquoise,8)
    })
  }
  b.cyl(0,1.95,0,.561,.491,.154,verde,16)
  b.ball(0,2.041,0,.558,.256,.564,turquoise,14)
  b.cyl(0,2.299,0,.113,.178,.14,verde,8)
  b.sphere(0,2.408,0,.082,brass,8)
  b.cyl(0,1.351,0,.018,.019,1.041,lit(0x81dffa),6)
}
function streetObjects(w){
  const s=w.survey
  for(const [px,pz,kind,text] of s.db.props) {
    let x=px*.01,z=pz*.01
    const near=s.nearStreet(x,z,true)
    const face=near?Math.atan2(near.x-x,near.z-z):0
    const y=s.terrain(x,z)
    if(kind==='bench')bench(w,x,z,face,y)
    if(kind==='bin'){
      w.put('rubbish',b=>{
        b.cyl(0,.467,0,.29,.211,.812,verde,10)
        b.ring(0,.862,0,.274,.035,ink,undefined,10)
        b.cyl(0,.88,0,.232,.224,.015,0x22302f,10)
        for(let i=0;i<12;i++){
          const a=TAU*i/12
          b.bar([.207*sin(a),.086,.207*cos(a)],[.298*sin(a),.849,.298*cos(a)],.035,0x4e8872)
        }
      },x,y,z,0,1,54)
    }
    if(kind==='post'){
      w.put('postbox',b=>{
        b.cyl(0,.466,0,.086,.132,.943,ink,8)
        b.soft(0,1.17,0,.644,.759,.47,.12,0xffbc2c,0,.113,2)
        b.box(0,1.303,.232,.436,.089,.056,ink)
        b.box(0,1.13,.242,.356,.169,.041,0xffedde)
      },x,y,z,face,1,69)
    }
    if(kind==='bike'){
      w.chunks.put(x,z,73,b=>b.at(x,y,z,face,()=>{
        b.soft(-2.635,1.025,0,.487,2.05,.293,.059,0x336d78)
        b.box(-2.635,1.516,.185,.338,.432,.046,lit(0x91e485))
        for(let i=0;i<6;i++)b.at((i-2.5)*.696,0,0,.217,()=>{
          if(i!==3)bicycle(b,i===0?0x4ca3fa:0x69be4f)
          b.cyl(0,.29,.58,.104,.138,.584,0x33536a,8)
        })
      }),3)
    }
    if(kind==='bus'){
      w.chunks.put(x,z,91,b=>b.at(x,y,z,face,()=>{
        for(const a of [-1,1])b.box(a*1.724,1.262,-.398,.083,2.532,.096,ink)
        b.soft(0,2.548,0,4.157,.143,1.578,.063,0xdde4e4)
        b.box(.333,.541,-.116,2.143,.126,.548,0xa69878)
        b.box(.333,.28,-.189,1.136,.484,.113,ink)
        b.box(-1.718,1.148,.074,.081,2.049,.996,0x2a7086)
        b.box(0,2.552,.813,3.872,.351,.069,ink)
        w.letters.write(b,text||'BUS',0,2.556,.862,3.62,.24)
        b.cyl(1.621,2.669,.827,.241,.241,.08,0x268e76,12,[PI/2,0,0])
      }),3)
    }
    if(kind==='fountain'){
      w.put('wallace',fountain,x,y,z,0,1,96)
      w.solid(x,y+.907,z,.721,1.779,.721,0,'post')
    }
    if(kind==='signal'&&near){
      // An OSM traffic light often identifies the road centre. Put its
      // physical post on the adjoining curb instead of in the traffic lane.
      const a=near.yaw+(near.oneway===-1?PI:0)
      let found=false
      for(const delta of [0,-PI*.25,PI*.25,PI*.5]){
        for(let t=.68;t<12;t+=.42){
          const xx=x-cos(a+delta)*t,zz=z+sin(a+delta)*t
          const k=s.kind(xx,zz)
          if(k!=='walk'&&k!=='isle')continue
          x=xx;z=zz;found=true;break
        }
        if(found)break
      }
      if(found)w.put('signal',signal,x,s.terrain(x,z),z,a+PI,1,119)
    }
  }
}
function transit(w) {
  const s=w.survey
  for(const [px,pz,exit,ref,rer] of s.db.metro){
    let x=px*.01,z=pz*.01
    const station=s.db.station.reduce((best,[u,v,name])=>{
      const d=hypot(px-u,pz-v)
      return d<best.d?{d,name}:best
    },{d:Infinity,name:rer?'RER':'Métro'})
    // The survey locates the two Passy entrances on the sides of the
    // viaduct. Mount their roundels on the accessible stair landings.
    if(w.rail&&station.name==='Passy'){
      const point=w.rail[6].at(786,ref==='1'?7.328:-7.328)
      x=point.x;z=point.z
    }
    const stairs=s.db.ground.metro.map(rings=>[rings[0],closest(x,z,rings[0]).d]).sort((a,b)=>a[1]-b[1])[0]
    const rect=stairs[1]<2.91?rectangle(stairs[0]):null
    const width=rect?clamp(rect.width,1.533,3.911):2.134
    const length=rect?clamp(rect.length,2.46,8.35):.976
    const yaw=rect?Math.atan2(rect.x-x,rect.z-z):(s.nearStreet(x,z,true)?.yaw||0)
    const mx=rect?rect.x:x,mz=rect?rect.z:z
    const y=s.terrain(mx,mz)
    w.chunks.put(mx,mz,151,b=>b.at(mx,y,mz,yaw,()=>{
      // The stair aperture, handrails and roundel are aligned to the PVP
      // entrance. Unmapped station buildings get a standalone marker.
      const k=width*.5
      const front=-length*.5
      if(rect){
        b.box(0,.044,0,width,.092,length,0x293746)
        for(let i=0;i<7;i++)b.box(0,.103,front+.18+i*.342,width-.202,.027,.207,tint(0xa6a7aa,1-i*.11))
        for(const a of [-1,1]){
          b.box(a*k,.16,0,.225,.369,length,0xd4bea0)
          b.box(a*k,1.115,0,.086,.084,length,verde)
          b.box(a*k,1.169,0,.069,.045,length,brass)
          for(let i=0;i<=Math.floor(length/.243);i++)
            b.box(a*k,.677,front+i*.243,.043,.953,.039,verde)
          b.tube([[a*.24,1.033,front],[a*.24,1.053,front+.315],[a*.24,.071,front+2.01]],.04,steel,6,6)
        }
        b.box(0,.212,length*.5,width+.113,.418,.196,trim)
        b.box(0,1.123,length*.5,width,.084,.084,verde)
        for(let i=0;i<9;i++)b.box(width*(i/8-.5),.72,length*.5,.057,.877,.052,verde)
        b.box(0,1.32,length*.5,width*1.04,.46,.149,0x163663)
        w.letters.write(b,station.name,0,1.331,length*.5+.086,width*.931,.28)
        b.at(0,1.331,length*.5-.087,PI,()=>w.letters.write(b,station.name,0,0,0,width*.931,.28))
      }
      const xx=rect?k:0,zz=rect?front+.15:0
      b.cyl(xx,1.909,zz,.086,.123,3.994,verde,10)
      b.cyl(xx,.391,zz,.162,.209,.781,verde,12)
      b.cyl(xx,3.21,zz,.151,.133,.244,brass,12)
      b.cyl(xx,3.82,zz,.576,.576,.149,ink,32,[PI/2,0,0])
      for(const a of [-1,1])b.panel(xx,3.82,zz+a*.094,1.136,1.136,0x11ffffff,rer?w.letters.rer:w.letters.metro,a>0?0:PI)
      if(!rect){
        b.box(0,2.682,0,2.714,.398,.171,0x1b436b)
        for(const a of [-1,1])b.at(0,2.692,.094*a,a===1?0:PI,()=>w.letters.write(b,station.name,0,0,0,2.586,.254))
      }
    }),5)
    if(rect)w.solid(mx,y+.574,mz,width+.087,1.147,length,yaw,'rail')
  }
}
const steel=0x8ca1ab,trim=0xe7d2af

function gardenWalls(w) {
  const s=w.survey
  for(const [line,k] of s.db.fences)forEdges(line,(x,z,xx,zz,len,a)=>{
    if(len<.39||len>90)return
    const x0=(x+xx)*.5,z0=(z+zz)*.5
    // Replaced by the retaining walls and canopies of Passy station.
    if(k===3&&w.rail&&hypot(x0-790,z0+409)<21)return
    if(s.kind(x0,z0)==='road')return
    const h=k===0?1.69:k===1?1.06:1.524
    w.chunks.put(x0,z0,104,b=>{
      const n=Math.ceil(len/2.366)
      for(let j=0;j<n;j++){
        const mx=x+(xx-x)*(j+.5)/n,mz=z+(zz-z)*(j+.5)/n
        const base=s.base(mx,mz)
        const pitch=Math.atan2(s.base(xx,zz)-s.base(x,z),len)
        b.at(mx,base,mz,[0,a,pitch,'YXZ'],()=>{
          const d=len/n
          if(k===1){
            b.soft(0,.489,0,d+.066,1.08,.693,.179,leaf(0x34994a))
            b.soft(0,1.014,0,d+.144,.25,.742,.138,leaf(0x67bb42))
          }else if(k===0) {
            b.box(0,.286,0,d+.011,.734,.352,0xd6c4a8)
            b.box(0,.68,0,d+.028,.098,.413,0xf6e2c6)
            for(const yy of [.82,h-.132])b.box(0,yy,0,d+.018,.062,.083,verde)
            for(let i=0;i<10;i++)b.box(d*(i/10-.5),1.134,0,.046,1.152,.049,ink)
            b.box(d*.5,h*.5,0,.106,h,.104,verde)
          }else {
            b.box(0,h*.467,0,d+.055,h,.314,0x10fde2c4)
            b.box(0,h,0,d+.063,.154,.463,0xffe6c1)
          }
        })
      }
    },len*.5)
    const y=s.base(x0,z0)
    w.solid(x0,y+h*.5,z0,len,h,.236,a,'rail')
  },true)
}

export function streets(w) {
  plantings(w)
  streetObjects(w)
  transit(w)
  parking(w)
  gardenWalls(w)
}
