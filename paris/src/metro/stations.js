import * as T from 'three'
import {Scenery,enamel,gold,glow,noShade,lit} from '../geometry.js'
import {sin,cos,PI,clamp,hypot} from '../math.js'
import {affiche,stationSign} from './signs.js'
import {gauge} from './viaduct.js'

const sides=[-1,1]
const slate=0x304456,steel=enamel(0x56737e),trim=enamel(0x9caeb2)
const milk=0xfff1d8,brass=gold(0xd19c44),ink=0x172b47
const lamp=glow(0xffedc4),inside=c=>c|0x26000000
const enamelTile=0x24f7efdf,brick=0x25354660
const half=38

// Create a continuous ruled surface along the actual curve, including
// the curved platforms on line 9. UVs are measured in metres.
function section(path,d) {
  const {x,y,z,yaw}=path.at(d)
  const c=cos(yaw),s=sin(yaw)
  return (u,h)=>[x+u*c,y+h,z-u*s]
}
function sweep(g,path,a,b,pieces,reach) {
  const n=Math.ceil((b-a)/6)
  let last=section(path,a)
  for(let j=1;j<=n;j++){
    const d=a+(b-a)*j/n,t=a+(b-a)*(j-1)/n
    const next=section(path,d)
    const [x,,z]=next(0,0),m=g.tile(x,z,reach,g.material,false)
    for(const [[u,y],[v,h],col] of pieces){
      const texture=col===enamelTile||col===brick
      m.face([last(u,y),next(u,y),next(v,h),last(v,h)],col,
        texture?[t,y,d,y+hypot(u-v,y-h)]:null)
    }
    last=next
  }
}
function arc(width,base,height,color,n) {
  const pieces=[]
  const q=i=>[width*cos(PI*i/n),base+height*sin(PI*i/n)]
  for(let i=0;i<n;i++)pieces.push([q(i),q(i+1),color])
  return pieces
}

function tunnels(g,path,to) {
  const wall=arc(3.91,2.411,2.743,brick,14)
  wall.push([[-3.91,-.36],[3.91,-.36],inside(0x272b35)])
  const track=[]
  for(const a of sides){
    wall.push([[a*3.91,-.36],[a*3.91,2.411],brick])
    for(const h of [.46,.73,1.04,3.01]){
      const x=a*(h>2.5?3.691:3.853)
      wall.push([[x,h],[x,h+.083],inside(h===1.04?0x6d4852:0x1a232f)])
    }
    for(const s of sides){
      const x=a*gauge+s*.717
      track.push([[x-.042,0],[x+.042,0],inside(0xb3a99b)],
        [[x-.04,0],[x-.04,-.139],inside(0x635e5a)],
        [[x+.04,0],[x+.04,-.139],inside(0x635e5a)])
      if(path.id===6)track.push([[x+s*.2,0],[x+s*.43,0],inside(0x898c92)])
    }
  }
  let start=0
  for(const stop of path.stops){
    if(stop.d-half>to)break
    sweep(g,path,start,stop.d-half+.082,wall,216)
    start=stop.d+half-.082
  }
  if(to>start)sweep(g,path,start,to,wall,216)
  sweep(g,path,0,to,track,132)
  for(let d=0;d<to;d+=8){
    const p=path.at(d)
    g.put('sleeper',b=>{
      for(let j=0;j<12;j++)b.box(0,-.254,(j-5.5)*2/3,6.127,.181,.254,inside(0x473b3f))
    },p.x,p.y,p.z,[p.pitch,p.yaw,0,'YXZ'],1,69,false)
    if(d%16||path.stops.some(s=>Math.abs(s.d-d)<half))continue
    g.put('tunnelLamp',b=>{
      for(const a of sides){
        b.box(a*3.767,2.6,0,.17,.248,1.853,slate)
        b.box(a*3.656,2.589,0,.099,.138,1.741,lamp)
        b.box(a*3.821,1.743,.429,.073,.408,.286,inside(0x8697a1))
        b.box(a*3.716,1.71,.42,.154,.172,.158,glow(0x4eedbd))
      }
    },p.x,p.y,p.z,p.yaw,1,145,false)
  }
  for(const d of [0,to]) {
    if(path.id===6&&d===to)continue
    const p=path.at(d)
    g.tile(p.x,p.z,225,g.material,false).box(p.x,p.y+2.416,p.z,8.07,5.725,.451,noShade(0x0d1523),p.yaw)
  }
}

function portal(g,path,d) {
  const {x,y,z,yaw}=path.at(d)
  const b=g.tile(x,z,191,g.material,false)
  b.at(x,y,z,yaw,()=>{
    b.box(0,5.817,0,9.886,1.413,.369,inside(0xccc6bc))
    for(const a of sides){
      b.box(a*5.59,2.334,0,3.36,5.263,.421,inside(0xd3cbbd))
      b.box(a*4.307,4.619,0,1.496,1.006,.431,inside(0xd3cbbd))
      b.box(a*5.236,5.338,0,1.544,.869,.382,inside(0xd3cbbd))
      b.box(a*3.95,1.251,0,.156,2.61,.732,inside(0x967965))
      b.box(a*5.438,2.516,0,1.587,2.915,.521,inside(0x344354))
      b.box(a*5.438,3.684,0,1.513,.403,.549,inside(0x285588))
    }
    const p=(j,ex=0,z=0)=>[(3.91+ex)*cos(j*PI/16),2.411+(2.743+ex)*sin(j*PI/16),z]
    for(let i=0;i<16;i++){
      const a=p(i),v=p(i+1)
      b.face([a,v,[v[0],5.69,0],[a[0],5.69,0]],inside(0xd3cbbd))
      for(const s of sides)b.face([p(i,0,s*.269),p(i+1,0,s*.269),p(i+1,.231,s*.269),p(i,.231,s*.269)],inside(i%2?0xa58068:0xc2a083))
    }
  })
}

function platform(g,path,stop,sky) {
  const pieces=[[[-3.107,-.293],[3.107,-.293],inside(0x46454a)]]
  for(const s of sides){
    const bands=[[3.037,3.243,0xf9f3da],[3.243,3.5,0x848286],[3.5,3.87,0xead8a8],[3.87,6.88,0x98989b]]
    for(const [u,v,c] of bands)
      pieces.push([[u*s,1.05],[v*s,1.05],inside(c)])
    pieces.push([[s*3.037,.941],[s*3.037,1.05],inside(0xfaf0d2)],
      [[s*3.091,.454],[s*3.091,.946],inside(0x655a55)],
      [[s*3.185,-.341],[s*3.185,.454],inside(0x3e3a40)],
      [[s*6.82,1.042],[s*6.82,sky?5.098:3.995],enamelTile],
      [[s*6.792,1.042],[s*6.792,1.443],inside(0x555867)])
    if(!sky)pieces.push([[s*6.78,3.397],[s*6.78,3.541],inside(0xb58860)])
  }
  if(!sky)pieces.push(...arc(6.822,3.992,2.643,enamelTile,20))
  sweep(g,path,stop.d-half,stop.d+half,pieces,197)
  if(!sky)for(const a of sides)portal(g,path,stop.d+half*a)
}
function furnish(w,g,path,stop,sky) {
  const sign=stationSign(w,stop)
  const chair=[0xf17443,0x57b8bd,0x4c79ad,0xf1ad47][stop.i%4]
  const wide=stop.name.length>15
  const exit=w.atlas.draw('sortie',216,46,(c,W,H)=>{
    c.fillStyle='#175789';c.fillRect(0,0,W,H)
    c.fillStyle='#fffced';c.textAlign='center';c.font='bold 34px sans-serif';c.fillText('↗  Sortie',108,35)
  })
  for(const side of sides){
    for(let i=-4;i<=4;i++){
      const {x,y,z,yaw}=path.at(stop.d+i*8.15,side*6.746)
      const dir=yaw-side*PI/2
      const b=g.tile(x,z,139,g.material,false)
      b.at(x,y,z,dir,()=>{
        if(i%2===0) {
          const width=wide?4.649:3.334
          const height=stop.name==='Bir-Hakeim'?.964:.756
          b.box(0,2.896,.101,width+.039,height+.021,.095,inside(ink))
          b.panel(0,2.896,.155,width,height,noShade(0xffffff),sign)
          const seat=g.tile(x,z,54,g.material,false)
          seat.at(x,y,z,dir,()=>{
            seat.box(0,1.378,.764,3.043,.093,.198,inside(slate))
            for(const a of sides)seat.box(a*1.099,1.241,.771,.133,.375,.264,inside(slate))
            for(let j=-2;j<=2;j++){
              seat.soft(j*.612,1.543,.761,.568,.153,.509,.073,inside(chair))
              seat.soft(j*.612,1.822,.503,.572,.544,.119,.052,inside(chair),[-.182,0,0])
            }
          })
        }else{
          const h=2.444
          const poster=affiche(w,(stop.i+i+5+(side>0?1:0))%4)
          b.box(0,h,.084,1.916,2.352,.109,inside(gold(0xce9b64)))
          b.panel(0,h,.151,1.751,2.218,noShade(0xffffff),poster)
          b.box(-1.589,2.384,.081,.641,.929,.074,inside(ink))
          b.panel(-1.589,2.384,.124,.547,.821,noShade(0xffffff),affiche(w,(stop.i+1)%4))
        }
        if(Math.abs(i)===1||Math.abs(i)===4){
          b.box(0,3.819,1.921,1.606,.35,.103,ink)
          b.panel(0,3.819,1.977,1.548,.322,noShade(0xffffff),exit)
          for(const s of sides)b.box(s*.596,4.481,1.92,.048,1.103,.045,inside(steel))
        }
      })
    }
    for(let j=-6;j<=6;j++){
      const {x,y,z,yaw}=path.at(stop.d+j*5.794,side*4.302)
      g.put('platformLight'+sky,b=>{
        const top=sky?5.114:5.82
        b.box(0,top-.436,0,.359,.147,5.858,inside(0x686b72))
        b.box(0,top-.525,0,.267,.068,5.538,lamp)
        for(const z of [-2,2])b.box(0,top-.172,z,.054,.596,.059,steel)
      },x,y,z,yaw,1,129,false)
    }
  }
}

function canopy(w,stop) {
  const {x,y,z,yaw}=stop
  const passy=stop.name==='Passy'
  const bir=stop.name==='Bir-Hakeim'
  const m=w.tile(x,z,650)
  const start=passy?-21.54:-half
  const len=half-start,c=(start+half)/2
  const glass=0x27caeff9,cornice=enamel(0x779699)
  const roofCol=passy?0x8c999d:0x70858d
  const sign=stationSign(w,stop)
  m.at(x,y,z,yaw,()=>{
    m.box(0,-.624,c,13.964,.921,len+.11,slate)
    for(const a of sides){
      const u=a*6.949
      m.box(a*5,.262,c,3.865,1.446,len,0xaaa9a1)
      m.box(u+a*.036,2.411,c,.226,5.636,len,passy?0xbd8876:0xeee0ca)
      for(const h of [-.926,-.126,1.046,4.982])m.box(u,h,c,.492,.164,len+.177,cornice)
      // Continuous zinc eaves. Passy has paired platform awnings with an
      // open gap over the tracks. The other stations have a glazed lantern.
      m.box(a*5.172,5.488,c,4.251,.163,len+.348,roofCol,[0,0,-a*.196])
      if(!passy) {
        m.box(a*1.668,6.449,0,3.685,.078,len+.287,glass,[0,0,-a*.331])
        m.box(0,7.049,0,.225,.21,len+.356,trim)
        for(let k=1;k<=4;k++)m.box(a*k*.732,7.058-k*.249,0,.067,.129,len,trim)
      }else m.box(a*3.179,5.897,c,.193,.22,len+.423,cornice)
      for(let k=0;k<=(passy?7:10);k++){
        const d=start+k*len/(passy?7:10)
        m.box(u,2.081,d,.457,6.04,.253,steel)
        m.box(a*6.786,2.982,d,.178,4.024,.247,trim)
        m.bar([a*6.624,3.75,d],[a*5.329,5.3,d],.163,steel)
        m.bar([a*6.967,5.095,d],[a*3.251,5.846,d],.184,steel)
        m.box(a*5.107,5.017,d,3.913,.12,.127,steel)
        if(!passy){
          m.bar([0,6.886,d],[a*3.283,5.772,d],.167,steel)
          m.bar([0,6.147,d],[a*3.283,5.019,d],.1,steel)
          for(let index=0;index<7;index++){
            const t=index*.465,q=t+.465
            const r=index%2?.737:0
            m.bar([a*t,6.826-r-.335*t,d],[a*q,6.089+r-.335*q,d],.072,steel)
          }
        }
        m.box(u,4.736,d,.604,.263,.479,trim)
        m.box(u,.581,d,.51,.464,.465,steel)
      }
      for(const side of sides){
        // Decorative transoms above the ends of the platforms.
        const end=side<0?start:half
        for(let j=0;j<13;j++){
          const xx=(j+.5)*.51
          const h=passy?.734:2.398-.299*xx
          if(passy&&(xx<3.12||side<0))continue
          m.box(a*xx,4.516+h/2,end,.485,h,.104,bir?
            0x27000000|[0x76c4da,0xb3ecf2,0x3791b6,0x7499c8][(j+4+a+side)%4]:glass)
          m.box(a*(xx+.254),4.525+h/2,end,.076,h+.102,.143,steel)
        }
        if(!passy)m.box(0,4.564,end,13.868,.203,.284,steel)
        else m.box(a*5.101,4.564,end,3.877,.187,.241,steel)
        m.box(5.068*a,1.609,end,3.679,.082,.091,steel)
        for(let i=0;i<18;i++)m.box(a*(3.46+.195*i),1.344,end,.047,.618,.061,steel)
      }
      for(let q=0;q<3;q++){
        const d=c+(q-1)*len*.332
        m.panel(a*7.121,2.789,d,stop.name.length>15?6.328:4.926,bir?1.44:1.101,noShade(0xffffff),sign,a*PI*.5)
      }
    }
  })
  for(let j=0;j<=Math.floor(len/1.484);j++){
    const p=w.rail[6].at(stop.d+start+j*1.484)
    w.put('canopy'+passy,b=>{
      for(const a of sides){
        b.bar([a*7.104,5.204,0],[a*3.159,6.012,0],.066,trim)
        if(!passy)b.bar([a*3.317,5.94,0],[0,7.096,0],.073,trim)
        for(let k=0;k<8;k++)b.sphere(a*7.18,k*.621+.159,0,.042,brass,5)
      }
    },p.x,p.y,p.z,yaw,1,112,false)
  }
  for(const a of sides){
    const p=w.rail[6].at(stop.d+c,a*6.965)
    w.solid(p.x,y+2.123,p.z,.356,6.097,len,yaw)
  }
  const p=w.rail[6].at(stop.d+c)
  w.solid(p.x,y-.04,p.z,13.911,2.045,len,yaw,'deck')
  w.solid(p.x,y+5.798,p.z,14.24,1.374,len,yaw,'deck')
}

function stairs(w,path,stop,side) {
  const {x,y,z,yaw}=path.at(stop.d+side*half)
  const outside=path.at(stop.d+side*(half+10.51))
  const ground=w.survey.terrain(outside.x,outside.z)
  const h=y-1.248-ground
  const m=w.tile(x,z,316),uv=stationSign(w,stop)
  const angle=yaw+(side===1?0:PI),span=10.545
  m.at(x,y-2.26,z,angle,()=>{
    m.box(0,1.06-h*.5,-2.445,5.694,h+.643,7.013,0x10f6dfc3)
    m.box(0,1.042-h+.25,-2.489,6.021,.535,7.379,0xa59988)
    const n=Math.ceil(h/.239)
    for(let i=0;i<n;i++){
      const u=(i+.5)/n
      m.box(0,1.02-h*u-.173,span*u,3.987,.335,span/n+.025,0xb9bec2)
      m.box(0,1.02-h*u+.004,span*(i+1)/n,3.971,.05,.083,0xffe6a8)
    }
    for(const a of sides) {
      const x=a*2.087
      m.bar([x,.72,0],[x,.72-h,span],.219,steel,.475)
      m.bar([x,2.089,0],[x,2.089-h,span],.1,steel)
      for(let i=0;i<=7;i++){
        const u=i/7
        m.box(x,1.451-h*u,span*u,.12,1.533,.134,steel)
      }
      m.box(a*2.247,2.739-h,span+.559,.216,5.647,.217,steel)
      m.box(a*2.247,1.741-h,span+.559,.359,1.491,.346,trim)
      m.box(a*2.247,4.893-h,span+.484,.6,.259,.63,brass)
      m.box(a*2.247,4.182-h,span+.484,.101,.916,.088,steel)
      m.box(a*2.247,3.642-h,span+.484,.161,.265,.189,steel)
      m.ball(a*2.247,5.639-h,span+.559,.32,.373,.32,lit(0xffedc2),12)
    }
    m.box(0,4.521-h,span+.551,4.712,1.246,.221,ink)
    m.panel(0,4.528-h,span+.672,4.621,stop.name==='Bir-Hakeim'?1.191:1.013,noShade(0xffffff),uv)
    m.box(0,5.202-h,span+.451,5.031,.179,.632,steel)
    m.box(0,3.825-h,span+.475,4.542,.099,.46,lamp)
  })
  const a=path.at(stop.d+side*(half-2.445))
  w.solid(a.x,ground+h/2,a.z,5.717,h,7.12,yaw)
  const p=path.at(stop.d+side*(half+5.03))
  w.solid(p.x,ground+h/2,p.z,4.218,h,10.647,yaw,'stair')
}

function alboni(w,path,stop) {
  const {x,y,z,yaw}=path.at(765)
  const m=w.tile(x,z,245)
  const sign=stationSign(w,stop)
  m.at(x,y,z,yaw,()=>{
    m.box(0,5.727,-9.489,13.878,.553,19.108,inside(0xebe4d6))
    m.box(0,5.954,.088,14.206,1.606,.654,0x10e2cab0)
    m.box(0,6.742,.098,14.527,.283,.784,milk)
    m.box(0,5.817,.452,4.582,1.073,.161,steel)
    m.panel(0,5.817,.551,4.466,.992,noShade(0xffffff),sign)
    for(const s of sides){
      m.box(s*7.079,.073,15.612,.313,13.021,31.378,0x10f6dfc3)
      m.box(s*6.978,6.648,15.691,.593,.382,31.474,milk)
      m.box(s*6.859,-3.197,33.461,.826,6.435,4.369,0x10dfc5a5)
      m.box(s*6.748,2.008,.003,.55,6.734,.588,steel)
    }
    for(let i=0;i<34;i++){
      const a=i/33*13.8-6.9
      m.box(a,7.355,.024,.044,1.262,.044,slate)
      m.ball(a,7.988,.024,.054,.096,.054,brass,6)
    }
    for(let h of [6.91,7.721])m.box(0,h,.024,13.93,.079,.081,slate)
  })
  const p=path.at(780.5)
  w.solid(p.x,y+3,p.z,13.6,8.856,31,yaw)
  const dx=sin(yaw),dz=cos(yaw)
  for(const a of sides){
    // Use the levels at the two landings for the three flights, and match
    // the collision surface to every tread.
    const u=a*9.814
    const sx=765,ex=805.05
    const top=path.at(sx,u),bottom=path.at(ex,u)
    const low=w.survey.base(bottom.x,bottom.z)+.221
    const n=75
    const at=i=>{
      const t=clamp(i/n,0,1)
      const d=t*(ex-sx-2.38)+Math.min(2,Math.floor(t*3))*1.19
      let level=-Infinity
      for(const lateral of [-2.4,-1,0,1,2.4]){
        const v=path.at(sx+d,u+lateral)
        level=Math.max(level,w.survey.base(v.x,v.z))
      }
      return [level+.219,d]
    }
    const heights=[]
    const b=w.tile(top.x,top.z,221)
    b.at(top.x,0,top.z,yaw,()=>{
      for(let j=0;j<n;j++){
        const [h,d]=at(j),[,k]=at(j+1)
        b.box(0,h-.388,(k+d)*.5,4.91,.773,k-d+.042,0xd4c4ae)
        b.box(0,h-.024,k-.057,4.896,.047,.13,0xffefd5)
        heights.push([h,k])
        if(j%4===0){
          for(const s of sides)b.box(s*2.293,h+.408,d,.083,1.352,.083,slate)
        }
      }
      for(const s of sides)for(let i=0;i<15;i++){
        const [y0,beg]=at(i*n/15),[y1,end]=at((i+1)*n/15)
        b.rod([s*2.293,y0+1.079,beg],[s*2.293,y1+1.079,end],.064,steel)
        b.bar([s*2.344,y0-.102,beg],[s*2.344,y1-.102,end],.343,0xb4a38d,.124)
      }
    })
    w.survey.decks.push((xx,zz)=>{
      const v=(xx-top.x)*dx+(zz-top.z)*dz
      if(v<0||v>ex-sx||Math.abs((xx-top.x)*dz-(zz-top.z)*dx)>2.481)return
      const step=heights.find(row=>v<=row[1])
      return {y:step?step[0]:low,name:'Rue Marietta Alboni'}
    })
  }
}

// The underground set can be culled as a whole when walking on the surface.
export function stations(w) {
  const root=new T.Group()
  w.scene.add(root)
  const g=new Scenery(root,w.material)
  g.survey=w.survey
  g.software=w.software
  for(const path of Object.values(w.rail)){
    const six=path.id===6
    tunnels(g,path,six?path.stops[1].d-half:path.length)
    for(const stop of path.stops){
      const sky=six&&stop.i>0
      const target=sky?w:g
      platform(target,path,stop,sky)
      furnish(w,target,path,stop,sky)
      if(!sky)continue
      canopy(w,stop)
      if(stop.name==='Passy'){
        portal(g,path,stop.d-half)
        alboni(w,path,stop)
      }else {
        stairs(w,path,stop,-1)
        if(stop.name!=='Dupleix')stairs(w,path,stop,1)
      }
    }
  }
  g.flush()
  w.underground=g
  root.visible=false
  w.updates.push((time,dt,eye)=>{
    root.visible=!!w.inTunnel||hypot(eye.x-795,eye.z+401)<185
    if(root.visible)g.cull(new T.Vector3(eye.x,eye.y,eye.z))
  })
}
