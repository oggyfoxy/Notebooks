import { PI, TAU, random, sin, cos, tint, mix } from './math.js'
import { leaf, enamel, gold, lit } from './geometry.js'

const greens=[0x238b57,0x24ad52,0x57c944,0x92df45]
const rose=[0xcc3970,0xff6497,0xff8ba3,0xffb5c5]
const linden=[0x198b52,0x55ab35,0x88d532,0xceeb49]
const pine=[0x136362,0x228961,0x38ae60,0x68d64e]
const palettes=[greens,linden,rose,pine]

function canopy(b,style,detail) {
  const r=random(801+style*19), colors=palettes[style]
  const wood=style===2?0x834340:0x9d5731
  if(!detail) {
    b.cyl(0,1.93,0,.156,.327,3.83,wood,9,0,.18)
    b.ball(0,4.76,0,1.948,1.682,1.99,leaf(colors[1]),9,0,.3)
    b.ball(0,5.63,0,1.62,1.55,1.66,leaf(colors[2]),9,0,.18)
  } else {
    for(let i=0;i<5;i++){
      const a=i/5*TAU
      b.at(0,0,0,a,()=>{
        b.bar([0,2.1,0],[.96,3.44,0],.234,tint(wood,1.05),.29,7)
        b.bar([.84,3.32,0],[1.53,3.56,0],.143,wood,.18,7)
        b.bar([0,.66,0],[.52,.04,0],.215,tint(wood,.91),.22,7)
      })
    }
    for(let i=0;i<16;i++){
      const low=i<9
      const a=i/9*TAU+(low?0:i*.21)
      const dist=low?r(1.31,1.72):r(.88,1.45)
      const y=low?r(3.84,4.83):r(5.17,6.12)
      const s=low?r(.81,1.21):r(.88,1.24)
      const x=sin(a)*dist,z=cos(a)*dist
      const col=colors[low?i%2:1+(i%2)]
      b.ball(x,y,z,s,s*r(.84,1.12),s,leaf(col),8,0,.23)
      if(i%3===0) {
        b.ball(x*.98,y+s*.61,z*.98,s*.821,s*.68,s*.78,leaf(colors[low?2:3]),8,0,.21)
      }
      if(i%2===0) {
        b.ball(x*1.35,y-.19,z*1.35,.446,.411,.403,leaf(col),7,0,.15)
      }
      for(let j=0;j<3;j++){
        const d=dist+s*r(.83,1.05)
        const xx=sin(a+j*.083)*d, zz=cos(a+j*.083)*d
        b.ball(xx,y+r(-.06,.53),zz,.13,.066,.116,leaf(colors[2+j%2]),5,[.16,a,.66-j*.41])
      }
    }
    b.ball(-.33,6.43,.19,1.16,.83,1.14,leaf(colors[3]),9,0,.21)
  }
}
export function tree(w,x,z,scale=1,style=0,y=0) {
  const a=w.r(0,TAU)
  w.put('tree'+style,b=>canopy(b,style,false),x,y,z,a,scale,175)
  w.put('leaves'+style,b=>canopy(b,style,true),x,y,z,a,scale,62)
  w.solid(x,y+1.93*scale,z,.51*scale,3.86*scale,.51*scale,0,'trunk')
  if(style===2)w.decor.push({x,y:y+4.4*scale,z,kind:'petals'})
}

export function topiary(w,x,z,s=1,y=0) {
  w.put('topiary',b=>{
    b.cyl(0,.69,0,.109,.162,1.4,0x894731,8)
    b.lathe(0,.74,0,[[.25,0],[.61,.14],[.74,.35],[.732,.66],[.63,1.04],[.18,2.58],[.09,2.69],[0,2.73]],leaf(0x33b755),12)
    b.ball(.18,1.39,.33,.31,.32,.32,leaf(0x5bc746),7)
    b.ball(-.296,1.75,-.24,.27,.39,.27,leaf(0x86d649),7)
  },x,y,z,w.r(0,TAU),s,80)
  w.solid(x,y+1.23*s,z,.54*s,2.43*s,.54*s,0,'trunk')
}
export function shrub(w,x,z,s=1,y=0,style=0) {
  w.put('bush'+style,b=>{
    const col=palettes[style]
    const r=random(55+style)
    b.ball(0,.39,0,.9,.637,.876,leaf(col[0]),9,0,.21)
    for(let i=0;i<7;i++){
      const a=i*TAU/7
      b.ball(sin(a)*.58,.433+r(-.1,.19),cos(a)*.58,.45,.484,.443,leaf(col[1+i%2]),7,0,.18)
    }
    b.ball(.04,.788,-.08,.63,.528,.621,leaf(col[2]),9)
    for(let i=0;i<7;i++) b.ball(r(-.38,.38),r(1.14,1.28),r(-.31,.31),.117,.055,.076,leaf(col[3]),6,[0,i,.21])
  },x,y,z,w.r(0,TAU),s,59)
}
export function hedge(w,x,z,width,depth,h=.85,y=0) {
  const b=w.tile(x,z,96)
  b.soft(x,y+h/2,z,width,h,depth,Math.min(.31,h*.4),leaf(0x39b740),0,.23,2)
  w.solid(x,y+h*.45,z,width*.985,h*.98,depth*.985,0,'garden')
  const long=width>depth
  const n=Math.ceil(Math.max(width,depth)/.87)
  for(let i=0;i<n;i++) {
    const off=((i+.5)/n-.5)
    w.put('hedge-leaf',m=>{
      m.ball(0,0,0,.51,.18,.45,leaf(0x67ce38),6)
      m.ball(.208,.11,.08,.23,.123,.241,leaf(0x81d538),6)
    },x+(long?width*off:w.r(-.12,.12)),y+h-.14,z+(long?w.r(-.12,.12):depth*off),w.r(0,TAU),w.r(.81,1.2),42)
  }
}
export function tuft(b,x,y,z,s=1,angle=0,col=0x65bd35) {
  b.at(x,y,z,angle,()=>{
    b.face([[-.056,0,0],[.027,0,0],[-.182,.225,.02]],leaf(col),null,[.74,.71,1])
    b.face([[-.022,0,-.015],[.061,0,.02],[.052,.31,-.081]],leaf(tint(col,1.17)))
    b.face([[.033,0,.003],[.057,0,.057],[.211,.176,.022]],leaf(tint(col,1.06)))
  },s)
}
export function meadow(w,x,z,width,depth,count,y=.022) {
  for(let i=0;i<count;i++) {
    const xx=x+w.r(-.5,.5)*width,zz=z+w.r(-.5,.5)*depth
    const b=w.tile(xx,zz,35,w.material,false)
    tuft(b,xx,y,zz,w.r(.42,1.31),w.r(0,TAU),w.r.pick([0x4ca632,0xa9d639,0x74b934]))
    if(i%9===0) w.put('clover',c=>{
      const r=random(75)
      for(let j=0;j<4;j++) {
        const a=r(-.42,.42),f=r(-.33,.33)
        c.ball(a,.113,f,.076,.045,.072,0xfff8d7,6)
        c.ball(a,.159,f,.032,.019,.032,0xffcb16,5)
      }
    },xx,y,zz,i,1,26,false)
  }
}

export const petals=[0xff1e3b,0xffba04,0xffffff,0xff4192,0xa96bff,0xff5a12]
export function blossom(b,col,type=0) {
  const stem=leaf(0x208c3f)
  b.cyl(0,.172,0,.018,.024,.332,stem,5)
  b.ball(-.066,.146,0,.057,.134,.042,leaf(0x30b238),6,[.1,0,.77])
  b.ball(.063,.093,0,.054,.116,.058,leaf(0x69c429),6,[0,0,-.79])
  if(type===0) {
    b.ball(0,.352,0,.124,.12,.118,col,8)
    for(let j=0;j<3;j++)b.at(0,0,0,TAU*j/3,()=>{
      b.ball(.054,.39,0,.076,.121,.092,col,6,[0,0,-.26])
    })
  } else {
    b.at(0,.379,0,[.933,0,.14],()=>{
      for(let j=0;j<6;j++){
        const a=TAU*j/6
        b.ball(.096*cos(a),0,.096*sin(a),.088,.041,.061,col,6,[0,-a,0])
      }
      b.ball(0,.036,0,.084,.06,.084,0xffae00,7)
    })
  }
}
export function flowers(w,x,z,width,depth,count,y=.06,mix=[0,1,2,0,3]) {
  const nx=Math.ceil(Math.sqrt(count*width/depth)),nz=Math.ceil(count/nx)
  for(let i=0;i<count;i++) {
    const xx=x+((i%nx+w.r(.25,.75))/nx-.5)*width
    const zz=z+((Math.floor(i/nx)+w.r(.25,.75))/nz-.5)*depth
    const id=w.r.pick(mix)
    const s=w.r(.79,1.24)
    w.put('bloom'+id,b=>blossom(b,petals[id],id===2||id===4?1:0),xx,y,zz,w.r(-1.3,1.3),s,30,false)
    w.tile(xx,zz,57).ball(xx,y+.095*s,zz,.206*s,.171*s,.197*s,leaf(i%2?0x158737:0x43b82b),6)
  }
}
export function boxwood(w,x,z,width,depth,y=0,colors) {
  const b=w.tile(x,z,75)
  const h=.29
  b.soft(x,y+h*.5,z,width,h,depth,.073,0xf5c38b)
  b.soft(x,y+h,z,width+.046,.11,depth+.046,.047,0xffe6aa)
  b.soft(x,y+h+.056,z,width-.14,.13,depth-.14,.057,leaf(0x268230))
  w.solid(x,y+.21,z,width,.43,depth,0,'garden')
  flowers(w,x,z,width-.24,depth-.24,Math.ceil(width*depth*5.87),y+.38,colors)
}
