import { PI, TAU, random, sin, cos, clamp, min, max, tint, floor } from './math.js'
import { enamel, gold, lit, pane, ribbon, leaf } from './geometry.js'
import { lawn, road, pathStone, tiles, sand, wallStone } from './atlas.js'
import { shops, storefront } from './shops.js'
import { lamp, bench, planter, table, streetSign } from './furniture.js'
import { tree, topiary } from './gardens.js'

const limestone=[0xffe6bc,0xffdb9e,0xffdeb3,0xfff0d7,0xf5c196,0xffebc5,0xf1d1b6,0xffede1,0xf7a786,0xeecc9e,0xffeca7]
const slates=[0x3e5273,0x33466b,0x4f6997,0x556c87,0x324974,0x506293]
const cornice=0xffefcf, iron=0x20344c, copper=0xbf6048
const goldLeaf=gold(0xe9a33b)
export function frenchWindow(atlas,style) {
  return atlas.draw('french'+style,124,186,(c,w,h)=>{
    const trim=['#fff2c9','#44435c','#ffead4','#c9eee1'][style%4]
    const right=style%2===0
    const tall=style>3
    c.fillStyle='#be926e';c.fillRect(0,0,w,h)
    c.fillStyle='#ffeccc';c.fillRect(2,2,w-4,h-4)
    c.fillStyle='#905851';c.fillRect(8,7,w-16,h-12)
    c.fillStyle=trim;c.fillRect(12,13,w-24,h-22)
    const sky=c.createLinearGradient(0,0,w,h)
    sky.addColorStop(0,'#1b3853')
    sky.addColorStop(.24,'#245175')
    sky.addColorStop(.61,'#5081aa')
    sky.addColorStop(1,'#213761')
    c.fillStyle=sky;c.fillRect(17,17,w-34,h-31)
    if(tall){
      c.fillStyle='#e5905b';c.fillRect(19,h-84,w-38,67)
      c.fillStyle='#ffc777';c.fillRect(28,h-77,w-56,60)
    }
    for(const a of [-1,1]){
      const x=w*.5+a*43
      c.fillStyle=style===3?'#b0424e':'#ffdd9b'
      c.beginPath();c.moveTo(x,18)
      c.quadraticCurveTo(x-a*18,53,x-a*4,107);c.lineTo(x-a*11,h-15);c.lineTo(x,h-15);c.closePath();c.fill()
    }
    c.fillStyle='#fcfcff25'
    c.beginPath();c.moveTo(24,128);c.lineTo(85,28);c.lineTo(103,28);c.lineTo(103,59);c.lineTo(50,149);c.lineTo(24,149);c.fill()
    c.fillStyle=trim;c.fillRect(w/2-2,14,4,h-26)
    for(const f of [.33,.648])c.fillRect(16,f*h,w-32,4)
    c.fillStyle='#70483e5a';c.fillRect(10,6,w-20,14)
    if(right) {
      c.lineWidth=2;c.strokeStyle='#1f3047'
      c.fillStyle='#1f3047'
      for(const y of [134,140,175])c.fillRect(6,y,w-12,3)
      for(let i=0;i<5;i++){
        c.beginPath();c.ellipse(20+21*i,157,7,16,0,0,TAU);c.stroke()
        c.fillRect(8+21*i,138,2,38)
      }
    }
  })
}
export function archDoor(atlas,style) {
  return atlas.draw('door'+style,202,273,(c,w,h)=>{
    const trim=['#254563','#116152','#934032','#294854'][style]
    function arch(x,y,color) {
      c.fillStyle=color;c.beginPath();c.moveTo(x,h);c.lineTo(x,99+y)
      c.arc(101,99+y,101-x,PI,TAU)
      c.lineTo(w-x,h);c.closePath();c.fill()
    }
    arch(2,6,'#a07658');arch(3,3,'#fce5b5');arch(16,6,'#ae7251');arch(20,10,trim)
    c.strokeStyle='#be8840';c.lineWidth=3
    c.beginPath();c.arc(101,95,71,PI,TAU);c.stroke()
    for(let i=0;i<9;i++){
      const a=i/8*PI
      c.beginPath();c.moveTo(101,96);c.lineTo(101+cos(a)*72,95-sin(a)*72);c.stroke()
    }
    c.fillStyle='#101e2b';c.fillRect(100,91,2,h-93)
    for(const x of [30,110]){
      for(const [y,height] of [[105,86],[208,48]]){
        c.strokeStyle='#0c2434';c.strokeRect(x,y,62,height)
        c.strokeStyle='#fde6ac74';c.strokeRect(x+4,y+4,54,height-8)
      }
      c.fillStyle='#f9b031'
      c.beginPath();c.arc(x+31,174,6,0,TAU);c.fill()
    }
  })
}

function flowerpot(b,x,y,z,n) {
  b.box(x,y,z,.911,.211,.32,n%2?0xc1573d:0x1e534e)
  b.box(x,y+.13,z,.946,.162,.369,leaf(0x3d943c))
  for(let i=0;i<4;i++){
    const dx=x+(i-1.5)*.212,dy=y+.177+(i%2)*.083
    b.ball(dx,dy,z+.135,.14,.118,.121,[0xf42a47,0xf74b98,0xffc526,0xfe3656][n%4],5)
  }
}
function balcony(b,width,y) {
  b.box(0,y,-.012+ .304,width-.038,.17,.662,cornice)
  b.box(0,y+.794,.612,width,.064,.074,iron)
  b.box(0,y+.194,.611,width,.059,.059,iron)
  const n=Math.floor(width/.261)
  for(let i=0;i<=n;i++){
    b.box(width*(i/n-.5),y+.49,.604,.037,.595,.037,iron)
    if(i%4===0)b.box(width*(i/n-.5),y+.74,.605,.083,.061,.084,goldLeaf)
  }
  for(const a of [-1,1]) {
    b.box(a*width*.5,y+.79,.331,.058,.06,.612,iron)
    b.box(a*width*.5,y+.45,.297,.046,.668,.05,iron)
  }
}
function facade(w,x,y,z,yaw,width,h,levels,shop,variant,scale,options) {
  const b=w.tile(x,z,152),detail=w.tile(x,z,33),med=w.tile(x,z,69)
  const cols=max(2,Math.round((width-.285)/2.437))
  const step=(width-.2)/cols
  const story=(h-3.77)/levels
  const top=levels-1
  const shopWidth=min(width-.184,9.95)
  const template=frenchWindow(w.atlas,variant%4)
  const win2=frenchWindow(w.atlas,(variant+3)%4)
  const room=frenchWindow(w.atlas,4+variant%3)
  const door=archDoor(w.atlas,variant%4)
  b.at(x,y,z,yaw,()=>{
    b.box(0,3.669,.053,width,.251,.27,0xd7b490)
    b.box(0,3.89,.083,width,.117,.343,cornice)
    b.box(0,.154,.064,width,.302,.172,0xb69175)
    for(const a of [-1,1]) b.box(a*(width*.5-.236),h*.5,.019,.34,h,.203,0xf7d7ac)
    for(let j=0;j<levels;j++) {
      const cy=3.867+story*(j+.465)
      const hh=story*.764
      if(j===0 || j===top) b.box(0,cy-hh*.547,.162,width,.156,.379,0xffebc7)
      for(let i=0;i<cols;i++) {
        const xx=(i+.5-cols/2)*step
        const hasLight=(i*17+j*7+variant)%6===1
        b.panel(xx,cy,.038,1.396,hh,0x11ffffff,hasLight?room:(i+j)%3===0?win2:template)
      }
    }
    if(shop===null) {
      for(let i=0;i<cols;i++){
        const xx=(i+.5-cols/2)*step
        if(i===Math.floor((cols-1)/2)) {
          b.panel(xx,1.723,.118,Math.min(2.42,step+.071),3.397,0xffffff,door)
        } else b.panel(xx,1.936,.041,1.48,2.426,0x11ffffff,template)
      }
    } else {
      b.box(0,1.832,.036,shopWidth,3.57,.097,shops[shop][1])
      if(width>shopWidth+3.83)for(const a of [-1,1]){
        b.panel(a*(width+shopWidth)/4,1.683,.109,1.951,3.285,0xffffff,door)
      }
    }
  })
  if(shop!==null) {
    storefront(w,med,x+sin(yaw)*.161,y,z+cos(yaw)*.161,yaw,shopWidth,shop)
    w.solid(x+sin(yaw)*.852,y+2.56,z+cos(yaw)*.852,shopWidth+.15,.315,1.439,yaw,'awning')
  }
  med.at(x,y,z,yaw,()=>{
    for(let i=0;i<cols;i++){
      const xx=(i+.5-cols/2)*step
      bDormer(med,xx,h,variant,options.mansard)
      for(let j=0;j<levels;j++) {
        const cy=3.867+story*(j+.465)
        med.box(xx,cy+story*.408,.119,1.583,.133,.252,cornice)
        if(j>0&&j!==top)med.box(xx,cy-story*.384,.122,1.474,.102,.198,0xffefcf)
      }
    }
    if(width-shopWidth>1.3&&shop!==null){
      for(const a of [-1,1])for(let i=0;i<7;i++){
        med.box(a*width*.46,.464+i*.461,.127,width*.068,.423,.127,0xffe6c1)
      }
    }
  })
  detail.at(x,y,z,yaw,()=>{
    for(let j=0;j<levels;j++) {
      const cy=3.867+story*(j+.465)
      const base=cy-story*.383
      if(j===0||j===top)balcony(detail,width-.298,base)
      for(let i=0;i<cols;i++) {
        const xx=(i+.5-cols/2)*step
        if((j===0||j===top)&&(i+variant+j)%3===0)flowerpot(detail,xx,base+.676,.668,i+variant+j)
        if(j>0 && j<top && step>2.117 && variant%3===0) {
          for(const a of [-1,1])detail.box(xx+a*.874,cy,.1,.325,story*.75,.083,variant%2?0x348e86:0x647797)
        }
        if(j===0) {
          detail.box(xx,cy+story*.382,.184,.237,.271,.155,0xffe4ae)
          for(const a of [-1,1]) detail.box(xx+a*.677,cy,.069,.119,story*.829,.114,cornice)
        }
      }
    }
    for(let i=0;i<cols*2;i++)detail.box((i+.5-cols)*step/2,h-.237,.122,.249,.297,.327,0xffe8c1)
  })
}
function bDormer(b,x,h,v,mansard) {
  if(!mansard)return
  b.box(x,h+.832,-.142,1.241,1.342,.77,0xe9d2ac)
  b.box(x,h+.824,.269,.835,1.014,.078,pane(0x25445d))
  b.box(x,h+.826,.312,.061,1.058,.061,cornice)
  b.box(x,h+.924,.312,.875,.062,.061,cornice)
  b.box(x,h+.274,.176,1.283,.122,.423,0xffe4b7)
  b.taper(x,h+1.482,-.068,1.46,1.231,v%2?.162:1.04,.734,.353,0x425976)
}
export function house(w,x,z,width,depth,levels,yaw=0,shop=null,opts={}) {
  const v=opts.variant??Math.floor(w.r(0,1023))
  const options={mansard:opts.mansard!==false}
  const base=opts.y||0
  const h=3.769+levels*(opts.story??w.r(2.29,2.81))
  const wall=opts.color??limestone[v%limestone.length]
  const roof=opts.roof??slates[Math.floor(v/4)%slates.length]
  const b=w.tile(x,z)
  const height=options.mansard?2.45:1.136
  const tw=width-2.116,td=depth-2.116
  b.at(x,base,z,yaw,()=>{
    b.box(0,h/2,0,width,h,depth,wall,0,.131)
    b.box(0,h-.136,0,width+.379,.27,depth+.391,tint(wall,.963))
    b.box(0,h+.016,0,width+.579,.196,depth+.598,0xffebbe)
    b.box(0,h+.207,0,width+.514,.242,depth+.518,iron)
    b.taper(0,h+.241,0,width+.247,depth+.258,tw,td,height-.241,roof,tint(roof,1.096))
    b.box(0,h+height,0,tw+.16,.135,td+.16,0x56647c)
    const side=v%2?1:-1
    for(let a=0;a<2;a++){
      const xx=((a===0?-.313:.342)*width),zz=(a===0?side:-side)*depth*.235
      const top=h+height+.96+(a===0?.37:0)
      b.box(xx,top-.69,zz,1.379,1.566,.624,0xf3cb9e)
      b.box(xx,top+.024,zz,1.553,.192,.804,0xf8e1c4)
      for(let i=0;i<3;i++)b.cyl(xx+.45*(i-1),top+.35,zz,.135,.156,.639,copper,6)
    }
  })
  for(const side of opts.faces||[0,1,2,3]) {
    const dir=yaw+side*PI/2
    const offset=(side%2?width:depth)*.5
    facade(w,x+sin(dir)*offset,base,z+cos(dir)*offset,dir,side%2?depth:width,h,levels,side===0?shop:null,v+side,1,options)
  }
  w.solid(x,base+h/2,z,width+.157,h+.473,depth+.139,yaw)
  w.solid(x,base+h+height/2,z,width-.757,height+.108,depth-.757,yaw,'roof')
  w.blocks.push({x,z,w:width,d:depth,yaw,h:base+h+height})
  return base+h+height
}
// Custom rows keep streets legible and leave space for landmark silhouettes.
export function row(w,x,z,yaw,length,depth,spec={}) {
  const count=spec.count||Math.max(1,Math.round(length/13.65)), step=length/count
  const r=w.r
  let end=-length/2
  for(let i=0;i<count;i++){
    const start=end
    end=i===count-1?length/2:-length/2+(i+1)*step+r(-.091,.091)*step
    const p=(end+start)*.5
    const xx=x+p*cos(yaw), zz=z-p*sin(yaw)
    const lv=spec.levels?r.pick(spec.levels):r.pick([2,3,3,4])
    const shop=spec.quiet?null:spec.shops?spec.shops[i%spec.shops.length]:r.pick([null,1,null,3,4,5,6,null,7,8,2])
    const faces=[0]
    if(i===0)faces.push(3)
    if(i===count-1)faces.push(1)
    if(!spec.noBack)faces.push(2)
    house(w,xx,zz,end-start-.044,depth,lv,yaw,shop,{faces, y:spec.y, color:spec.color})
    if(spec.terrace&&shop!==null) {
      for(const a of [-1,1]) {
        const d=depth*.5+2.16
        const tx=xx+cos(yaw)*a*2.412+sin(yaw)*d, tz=zz-sin(yaw)*a*2.412+cos(yaw)*d
        if(shop%3===1)table(w,tx,tz,spec.y||.024,shops[shop][2],yaw)
        else planter(w,tx,tz,spec.y||.024,.96)
      }
    }
  }
}
