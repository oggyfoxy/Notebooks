import { PI, TAU, random, sin, cos, tint, mix } from './math.js'
import { enamel, gold, lit, pane, ribbon, leaf } from './geometry.js'
import { lamp, lantern, bench, planter, table, pennants } from './furniture.js'
import { tiles } from './atlas.js'
import { flag } from './landmarks/eiffel.js'

const brass=gold(0xffbf4f), zinc=0x30486b
export const shops=[
  ['CAFÉ DE PARIS',0x114541,0xff293a],
  ['BOULANGERIE',0x9a3e2a,0xffa51e],
  ['FLEURISTE',0x106559,0x13bfa7],
  ['LA LIBRAIRIE',0x264372,0x275cad],
  ['BISTROT',0x9e2735,0xe3382d],
  ['PÂTISSERIE',0x9e4463,0xfd6682],
  ['CHEZ LÉON',0x155051,0x26ab5b],
  ['LE PETIT PAIN',0x8e4727,0xf57d0e],
  ['GLACES',0x99546e,0xff73a4]
]
const cream=0xffefcd
export function awning(b,width,height,z,accent,depth=1.114,count=15) {
  const d=depth,h=d*.502
  for(let i=0;i<count;i++) {
    const x=width*((i+.5)/count-.5),w=width/count
    const c=i%2?cream:accent
    b.box(x,height-h*.5,z+d*.5,w+.002,.075,Math.hypot(d,h),c,[Math.atan2(h,d),0,0])
    b.box(x,height-h-.059,z+d,w+.002,.197,.054,c)
    b.ball(x,height-h-.153,z+d,w*.501,.149,.032,c,10)
  }
  b.box(0,height+.046,z,width+.121,.092,.14,brass)
  for(const a of [-1,1]) {
    const x=a*(width*.5-.051)
    b.rod([x,height-h-1,z],[x,height-h-.083,z+d-.052],.03,brass,6)
  }
}
function counter(b,w,id,r) {
  for(const s of [-1,1]) {
    const ww=w*.5-1.023
    const x=s*(w*.25+.41)
    b.box(x,1.22,.13,ww,.102,.41,0xcc8554)
    for(let i=0;i<5;i++){
      const xx=x+ww*((i+.5)/5-.5)
      if(id===1||id===7) {
        b.ball(xx,1.513,.27,.112,.391,.113,0xf8a027,10,[-.14,0,.2])
        for(let j=0;j<3;j++) b.ball(xx+.034-j*.022,1.398+j*.103,.374,.076,.018,.022,0xffdc83,6,[0,0,-.38])
      } else if(id===3){
        b.box(xx,1.414,.22,.232,r(.222,.506),.18,r.pick([0xff6044,0xe39034,0x47ac8e]))
      } else {
        b.cyl(xx,1.377,.215,.132,.096,.244,0xc3572f,9)
        b.ball(xx,1.54,.21,.139,.147,.162,leaf(0x35b554),7)
        b.ball(xx+.062,1.627,.293,.086,.093,.092,i%2?0xff5539:0xffae24,7)
      }
    }
  }
}
export function storefront(w,b,x,y,z,yaw,width,id,tall=false) {
  const [name,paint,stripe]=shops[id], height=tall?4.22:3.72
  const label=w.atlas.text(name,null,'#fff1c8','Georgia,serif',448,80)
  b.at(x,y,z,yaw,()=>{
    b.box(0,height/2,-.048,width,height,.174,paint)
    const glass=pane(0x214256)
    for(const a of [-1,1]) {
      const area=width*.5-1.033
      const center=a*(width*.25+.368)
      b.box(center,1.48,.04,area,2.13,.052,glass)
      b.box(center,.375,.104,area+.178,.191,.132,tint(paint,1.32))
      b.box(center,1.9,.108,area,.069,.087,paint)
      b.box(center,1.257,.092,.067,1.8,.079,paint)
      b.box(a*(width*.5-.14),1.468,.105,.295,2.94,.258,tint(paint,1.22))
      b.box(a*(width*.5-.14),.257,.108,.352,.497,.299,paint)
      b.box(a*(width*.5-.14),.537,.108,.364,.077,.309,brass)
      b.box(a*.702,1.331,.11,.131,2.664,.196,tint(paint,1.24))
      b.box(a*.328,1.292,.063,.563,2.427,.103,tint(paint,1.18))
      b.box(a*.328,1.536,.131,.454,1.681,.033,glass)
      b.box(a*.328,.406,.149,.367,.319,.032,paint)
      b.cyl(a*.107,1.174,.196,.028,.028,.44,brass,8)
      for(let j=0;j<2;j++) {
        const xx=center+(j-.5)*area*.44
        b.cyl(xx,2.051,.083,.012,.014,.456,brass,6)
        b.ball(xx,1.77,.102,.092,.101,.065,lit(0xffd484),9)
      }
    }
    const signH=tall?.839:.681
    b.box(0,height-signH/2,.143,width+.09,signH,.242,paint)
    b.box(0,height+.013,.142,width+.197,.112,.296,tint(paint,1.36))
    for(const yy of [height-.061,height-signH+.07]) b.box(0,yy,.274,width-.074,.029,.03,brass)
    b.panel(0,height-signH*.503,.272,Math.min(width-.59,tall?5.12:4.89),tall?.759:.604,lit(0xffffff),label)
    awning(b,width+.172,height-signH-.064,.231,stripe,tall?1.654:1.021,Math.ceil(width/.917)*2+1)
    if(tall)counter(b,width,id,random(27))
  })
}
export function cafe(w) {
  const x=11.5,z=69.985, yaw=-.574
  const b=w.tile(x,z),front=w.tile(x,z,76)
  const dx=sin(yaw),dz=cos(yaw)
  const frame=(a,q)=>[x+a*dz+q*dx,z+q*dz-a*dx]
  // Standalone zinc-roofed garden pavilion with two service windows.
  w.floor(11.45,72.823,13.68,9.615,tiles,.025)
  b.at(x,0,z,yaw,()=>{
    b.box(0,2.162,0,6.63,4.32,4.77,0x176056)
    b.soft(0,.202,0,6.82,.398,4.896,.053,0x0d4041)
    b.box(0,4.176,0,6.992,.414,5.057,0x157663)
    b.box(0,4.339,0,7.043,.089,5.153,brass)
    b.soft(0,4.504,0,7.212,.213,5.292,.097,0x123947)
    b.taper(0,4.59,0,7.13,5.251,4.977,2.822,1.313,zinc)
    b.taper(0,5.9,0,4.987,2.87,.037,.023,.829,0x42618b)
    b.box(0,5.899,0,5.041,.103,2.924,0x192f4c)
    for(const a of [-1,1]) {
      for(let i=-3;i<=3;i++) {
        b.bar([i*1.169,4.61,a*2.634],[i*.819,5.91,a*1.425],.062,0x587491)
      }
      for(let i=-2;i<=2;i++){
        b.bar([a*3.59,4.61,i*1.301],[a*2.499,5.91,i*.708],.063,0x54718f)
      }
      b.at(a*3.328,0,0,a*PI/2,()=>{
        b.box(0,1.98,.024,4.14,3.126,.165,0x144849)
        b.box(0,1.91,.121,3.409,2.134,.115,pane(0x245169))
        b.box(0,1.195,.214,3.373,.094,.084,0x29725a)
        for(let i=-1;i<=1;i++)b.box(i*.901,1.91,.192,.094,2.129,.071,0x2a6959)
        awning(b,4.42,3.32,.16,0xe22638,1.23,11)
      })
    }
    b.cyl(0,6.751,0,.169,.241,.287,brass,10)
    flag(b,0,6.81,0,.267)
    b.sphere(0,6.95,0,.223,brass)
  })
  const [fx,fz]=frame(0,2.407)
  storefront(w,front,fx,0,fz,yaw,6.69,0,true)
  w.solid(x,2.275,z,6.81,4.55,4.98,yaw)
  w.solid(x,5.26,z,5.7,1.4,3.82,yaw,'roof')
  w.solid(...[fx+dx,2.508,fz+dz,6.77,.247,1.834,yaw,'awning'])
  for(const a of [-1,1]){
    const [px,pz]=frame(a*3.28,3.33)
    planter(w,px,pz,.042,.86)
    front.at(px,0,pz,yaw,()=>{
      front.cyl(0,2.043,0,.048,.086,3.495,0x1b5749,8)
      lantern(front,0,3.69,0,.831)
    })
  }
  for(const [a,d] of [[-2.154,4.761],[.577,5.025],[2.978,4.957]]) {
    const [px,pz]=frame(a,d)
    table(w,px,pz,.043,0xde2a31,yaw-.096)
  }
  const [mx,mz]=frame(.819,3.471)
  menu(w,mx,mz,yaw)
  const [px,pz]=frame(-2.87,2.5)
  pennants(w,[4.756,4.128,72.1],[px,4.627,pz],.476,.43)
}
function menu(w,x,z,yaw) {
  const b=w.tile(x,z,39)
  const uv=w.atlas.draw('menu',144,181,(c,w,h)=>{
    c.fillStyle='#153735';c.fillRect(0,0,w,h)
    c.strokeStyle='#ffebb3';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8)
    c.textAlign='center';c.font='italic 900 29px Georgia,serif';c.fillStyle='#fff4bc'
    c.fillText('Menu',72,44)
    c.font='900 16px Georgia,serif'
    c.fillText('Café crème',72,78)
    c.fillText('Tarte Tatin',72,107)
    c.fillText('Chocolat',72,136)
    c.fillStyle='#fc7776';c.fillText('♥',72,160)
  })
  b.at(x,0,z,yaw,()=>{
    for(const s of [-1,1]){
      b.box(0,.652,.15*s,.783,1.032,.094,0xbf6638,[s*-.246,0,0])
      for(const a of [-1,1])b.box(a*.356,.596,.184*s,.079,1.212,.107,0x86412a,[-.246*s,0,0])
    }
    b.panel(0,.654,.208,.669,.947,0xffffff,uv,[-.246,0,0])
  })
  w.solid(x,.6,z,.759,1.189,.591,yaw,'post')
}
