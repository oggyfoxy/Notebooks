import { PI, sin, cos, mix } from '../math.js'
import { enamel, gold, lit, pane, ribbon } from '../geometry.js'
import { tiles } from '../atlas.js'

const iron=0x875047, steel=0x643e42, brace=0xb36a48, edge=0xd98b52
const brass=gold(0xffbf4b), light=lit(0xffcc6b)
const limestone=0xffdfae
// Heights in the model's construction grid. Each row specifies the outer
// and inner half-width of the four independent legs at that elevation.
const base=[
  [4,61,37.5],[16,55.6,33],[29,49,28.5],[42,42.5,23.5],[56,36.5,19],
  [63,34,17.8],[76,29.9,15.2],[90,25.9,12.7],[103,22.9,10.6],[116,20,8.5]
]
const spire=[
  [121,18.3],[134,15.9],[148,13.8],[161,12.0],[174,10.6],[187,9.5],
  [199,8.6],[211,7.8],[222,7.25],[233,6.8],[243,6.5],[253,6.3],[263,6.1],[273,5.9]
]
function flag(b,x,y,z,s) {
  b.at(x,y,z,0,()=>{
    b.cyl(0,4,0,.135,.17,8,brass,8)
    b.sphere(0,8.2,0,.37,brass)
    const colors=[ribbon(0x1657bd),ribbon(0xfff9df),ribbon(0xff3131)]
    for(let i=0;i<12;i++){
      const v=(j,t)=>[j*.7,7.9-t*4.8+.51*sin(j*.64),.8*sin(j*.59)]
      b.face([v(i,1),v(i+1,1),v(i+1,0),v(i,0)],colors[Math.floor(i/4)])
    }
  },s)
}
function foot(b,detail) {
  for(const s of [-1,1]) {
    if(!detail) {
      b.bar([48*s,5,48],[14*s,116,14],1.45,0x552f37,1.45)
      for(let i=1;i<base.length;i++) {
        const [y0,o0,i0]=base[i-1],[y1,o1,i1]=base[i]
        const width=mix(2.5,1.4,y0/116)
        for(const [a,d] of [[o0,o1],[i0,i1]]) {
          b.bar([a*s,y0,o0],[d*s,y1,o1],width,iron,width)
          b.bar([a*s,y0,i0],[d*s,y1,i1],width*.72,steel,width*.72)
        }
        for(const inner of [0,1]) {
          const from=inner?i0:o0,to=inner?i1:o1
          const color=inner?iron:brace
          b.bar([i0*s,y0,from],[o1*s,y1,to],width*.43,color)
          b.bar([o0*s,y0,from],[i1*s,y1,to],width*.43,color)
          b.bar([i1*s,y1,to],[o1*s,y1,to],width*.51,iron)
        }
        b.bar([o0*s,y0,o0+.91],[o1*s,y1,o1+.65],.47,edge)
        b.bar([i0*s,y0,o0+.91],[i1*s,y1,o1+.65],.44,edge)
      }
    } else {
      for(let i=1;i<base.length;i++) {
        const [y0,o0,i0]=base[i-1],[y1,o1,i1]=base[i]
        const middle=[(i0+o0+i1+o1)*.25*s,(y0+y1)/2,(o0+o1)/2]
        for(const [y,o,t] of [base[i-1],base[i]]) {
          b.bar([(t+o)*.5*s,y,o],middle,.57,edge)
          b.bar([(t+o)*.5*s,y,o],[i0*s,middle[1],middle[2]],.34,iron)
          b.bar([(t+o)*.5*s,y,o],[o1*s,middle[1],middle[2]],.34,iron)
        }
        b.sphere(middle[0],middle[1],middle[2]+.35,.61,light,6)
      }
    }
  }
  if(!detail) {
    b.taper(49,0,49,27.5,27.5,24,24,5.1,limestone)
    b.box(49,5,49,26,1.4,26,0xf7c785)
    b.box(49,6.2,49,24.5,1.1,24.5,steel)
    b.bar([49,6,48],[28,59,27],2.65,0x4c4145)
    b.bar([46,6,46],[25,59,25],1.2,edge)
    b.soft(35.3,36.1,35.3,6.8,5.7,6.8,1,0xdf4232)
    b.box(35.3,36.2,35.3,7,2.4,7,0x372b36)
  }
}
function arch(b,detail) {
  const count=36
  function archPoint(i,off) {
    const t=(i/count-.5)*PI*.932
    const h=7.6+(37.5+off)*cos(t)
    return [(42+off*.9)*sin(t),h,62.2-h*.445]
  }
  for(let i=0;i<count;i++){
    const a=archPoint(i,0), c=archPoint(i+1,0), d=archPoint(i,4), e=archPoint(i+1,4)
    if(!detail) {
      b.bar(a,c,1.87,iron,3.8)
      b.bar(d,e,1.26,brace,3.5)
      b.bar(a,e,.94,brace,1.9)
      b.bar(a,d,.71,iron)
      b.bar([a[0],a[1]-.1,a[2]+1.9],[c[0],c[1]-.1,c[2]+1.9],.54,edge)
      if(Math.abs(d[0])<27) {
        b.bar(d,[d[0],55,37],.77,iron)
        b.bar(d,[e[0],55,37],.48,brace)
      }
    } else {
      b.bar([a[0],a[1]-.83,a[2]+2.1],[c[0],c[1]-.83,c[2]+2.1],.26,brass)
      if(i%2===0)b.sphere(a[0],a[1]-.81,a[2]+2.35,.43,light,6)
    }
  }
}
function upper(b,detail) {
  for(let i=1;i<spire.length;i++) {
    const [y0,r0]=spire[i-1],[y1,r1]=spire[i]
    const w=mix(1.47,.85,(y1-120)/154)
    if(!detail) {
      b.bar([-r0,y0,r0],[-r1,y1,r1],w*1.35,iron)
      b.bar([-r0+.2,y0,r0+.5],[-r1+.2,y1,r1+.49],w*.68,edge)
      b.bar([-r0,y0,r0],[r1,y1,r1],w*.7,brace)
      b.bar([r0,y0,r0],[-r1,y1,r1],w*.7,brace)
      b.bar([-r1,y1,r1],[r1,y1,r1],w*.93,iron)
      for(const s of [-1,1]){
        b.bar([s*r0*.6,y0,r0],[s*r1*.56,y1,r1],w*.43,iron)
      }
    } else {
      const rm=(r0+r1)*.5, ym=(y0+y1)*.5
      for(const s of [-1,1]) {
        b.bar([0,y0,r0],[rm*s,ym,rm],w*.36,steel)
        b.bar([0,y1,r1],[rm*s,ym,rm],w*.36,steel)
      }
      b.sphere(0,ym,rm+.5,.67,light,6)
    }
  }
}
function deck(b,y,r,first) {
  const w=r*2
  b.box(0,y-.8,0,w,2.5,w,steel)
  b.box(0,y+.04,0,w+1,.65,w+1,edge)
  b.box(0,y+1.68,0,w-1.6,2.95,w-1.6,pane(0x35425a))
  b.box(0,y+3.46,0,w+1.35,1.1,w+1.35,iron)
  b.box(0,y+4.12,0,w+1.5,.51,w+1.5,brass)
  for(let f=0;f<4;f++) b.at(0,y,0,f*PI/2,()=>{
    for(let i=-r+1;i<=r-1;i+=first?3.5:3){
      b.box(i,1.75,r-.52,.67,3.4,.74,brace)
      b.box(i,-.85,r+.1,1.14,.86,.27,light)
    }
    for(const s of [-1,1]){
      b.box((r-5)*s,4.7,0,4,1.8,w-5,0xa84c35)
    }
    b.box(0,5.35,r-.7,w,.35,.4,iron)
    for(let i=-r;i<=r;i+=4)b.box(i,4.86,r-.7,.27,1.23,.37,steel)
  })
}
export const EIFFEL_SCALE=.144
export function eiffel(w) {
  const scale=EIFFEL_SCALE
  const b=w.tile(0,0), fine=w.tile(0,0,108)
  for(const [part,detail] of [[b,false],[fine,true]]) part.at(0,0,0,0,()=>{
    for(let f=0;f<4;f++) part.at(0,0,0,f*PI/2,()=>{
      foot(part,detail)
      arch(part,detail)
      upper(part,detail)
    })
  },scale)
  b.at(0,0,0,0,()=>{
    deck(b,56.5,37,true)
    deck(b,116.5,21,false)
    b.box(0,197,0,3.75,154,3.75,steel)
    b.taper(0,268,0,12,12,17.4,17.4,6,brace)
    b.box(0,274,0,19.5,2.65,19.5,steel)
    b.box(0,276,0,19.7,1.58,19.7,edge)
    b.box(0,278,0,16.3,3.3,16.3,pane(0x393e5b))
    b.box(0,280,0,17.5,1.3,17.5,brass)
    b.cyl(0,284,0,6.6,8.8,7.7,iron,12)
    b.cyl(0,288,0,7.5,7.5,1.57,light,12)
    b.cyl(0,292,0,3.1,5.75,7.6,brace,12)
    b.cyl(0,306,0,.88,1.86,23,steel,8)
    b.cyl(0,298,0,3.45,3.45,1.43,edge,10)
    b.cyl(0,303,0,2.58,2.58,1.25,edge,10)
    b.sphere(0,317,0,1.42,light)
    flag(b,0,313,0,1.94)
  },scale)
  w.floor(0,0,26,25,tiles,.023)
  for(const a of [-1,1])for(const c of [-1,1]) {
    w.solid(a*7,1.22,c*7,3.94,2.42,3.94)
    w.solid(a*5,5.15,c*5,2.5,5.52,2.5)
  }
  for(const [y,r] of [[56.5,37],[116.5,21],[275,10]]) {
    w.solid(0,(y+1)*scale,0,r*2*scale,6*scale,r*2*scale,0,'deck')
  }
}
export { flag }
