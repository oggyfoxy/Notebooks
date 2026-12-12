import {PI,TAU,sin,cos} from '../math.js'
import {lit,gold,pane} from '../geometry.js'

const stone=0xffe9c7,white=0xfff0d7,beige=0xe6c79e,cornice=0xd4ae84,slate=0x7787a7
const dark=0x25394b,brass=gold(0xe4b048)

function arched(b,x,y,z,r,h,wall,trim) {
  b.box(x,y+h*.5,z,r*2,h,.21,wall)
  b.cyl(x,y+h,z,r,r,.204,wall,20,[PI/2,0,0])
  b.ring(x,y+h,z+.069,r+.049,.094,trim,[0,0,0],18,6,PI)
  for(const a of [-1,1]) {
    b.box(x+a*(r+.048),y+h*.5,z+.075,.159,h,.183,trim)
    b.box(x+a*(r+.053),y+h,z+.151,.247,.143,.249,trim)
  }
  b.box(x,y-.054,z+.136,r*2+.462,.138,.336,trim)
}
function column(b,x,y,z,h,r) {
  b.box(x,y+.589,z,r*2.85,1.178,r*2.85,beige)
  b.cyl(x,y+1.251,z,r*1.14,r*1.26,.227,white,16)
  b.cyl(x,y+(1+h)*.5,z,r*.946,r,h-1.024,white,16)
  b.cyl(x,y+h-.213,z,r*1.341,r,.408,beige,16)
  b.box(x,y+h,z,r*2.81,.194,r*2.81,white)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.ball(x+r*1.1*sin(a),y+h-.292,z+r*1.1*cos(a),r*.295,r*.517,r*.275,cornice,8)
  }
}
function portal(b) {
  b.box(0,4.641,.047,12.754,9.432,.61,stone)
  for(let i=0;i<3;i++)b.box(0,.067+i*.12,.868-i*.111,5.061-i*.16,.144,1.631-i*.231,beige)
  for(let i=0;i<17;i++)b.box(0,.74+i*.497,.355,12.722,.022,.035,cornice)
  for(const a of [-1,1]){
    column(b,a*2.133,0,.778,8.249,.407)
    arched(b,a*4.136,2.073,.461,.77,2.141,beige,white)
    b.cyl(a*4.136,6.724,.476,.82,.82,.142,beige,20,[PI/2,0,0])
    b.cyl(a*4.136,6.724,.573,.693,.693,.113,white,20,[PI/2,0,0])
    b.box(a*5.887,4.35,.395,.409,8.691,.408,beige)
  }
  b.box(0,3.013,.418,3.346,5.338,.319,beige)
  b.box(0,2.835,.589,2.881,5.118,.227,dark)
  for(const a of [-1,1])for(let i=0;i<4;i++){
    b.box(a*.697,.996+1.189*i,.742,1.16,.997,.137,0x3e3a3b)
    b.box(a*.697,.996+1.189*i,.827,.937,.812,.093,0x293339)
    b.sphere(a*.173,2.036,.93,.094,brass,9)
  }
  b.box(0,5.638,.642,3.816,.293,.502,white)
  b.box(0,6.917,.426,3.113,1.898,.273,dark)
  b.box(0,6.917,.578,2.712,1.629,.118,pane(0x304355))
  b.box(0,8.42,.649,12.968,.437,.965,white)
  b.box(0,8.984,.512,13.053,.529,.821,stone)
  b.box(0,9.29,.497,13.345,.226,1.163,white)
  b.face([[-3.072,9.33,1.114],[3.072,9.33,1.114],[0,10.725,1.114]],beige)
  for(const a of [-1,1])b.bar([0,10.731,1.081],[a*3.179,9.34,1.081],.226,white,.466)
  b.box(0,10.161,.013,7.99,2.042,.7,stone)
  b.face([[-4.02,11.169,.336],[4.02,11.169,.336],[0,13.166,.336]],stone)
  for(const a of [-1,1]){
    b.bar([0,13.166,.241],[a*4.079,11.169,.241],.231,white,.68)
    b.ring(4.197*a,10.078,.167,.771,.231,stone,[0,0,0],16,6)
  }
  b.cyl(0,13.469,.153,.571,.722,.608,white,9)
  b.cyl(0,14.22,.14,.319,.526,1.328,stone,10)
  b.sphere(0,15.137,.138,.283,white,10)
}

function dome(b) {
  b.cyl(0,10.292,0,6.097,6.581,4.55,stone,16)
  b.cyl(0,12.392,0,6.537,6.082,.783,beige,16)
  b.cyl(0,12.873,0,6.622,6.622,.248,white,16)
  b.cyl(0,15.384,0,5.968,6.131,4.897,stone,16)
  for(let i=0;i<12;i++){
    b.at(0,12.831,0,i*TAU/12,()=>{
      arched(b,0,.897,6.031,.649,1.842,dark,white)
      column(b,1.537,-.697,5.817,5.566,.232)
    })
  }
  b.cyl(0,17.716,0,6.425,6.147,.418,white,24)
  b.cyl(0,18.061,0,6.497,6.457,.301,beige,24)
  const profile=[]
  for(let j=0;j<=12;j++){
    const a=j*1.385/12
    profile.push([6.417*cos(a),5.932*sin(a)])
  }
  b.lathe(0,18.186,0,profile,slate,36)
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    b.tube(profile.map(([r,y])=>[(r+.036)*sin(a),18.224+y,(r+.036)*cos(a)]),.081,0xc0cce2,6,14)
    b.ball(6.357*sin(a),18.471,6.357*cos(a),.205,.467,.205,white,9)
  }
  b.cyl(0,24.045,0,1.506,1.635,.512,dark,12)
  b.cyl(0,25.342,0,.738,.738,2.57,dark,10)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    b.cyl(1.175*sin(a),25.221,1.175*cos(a),.111,.149,2.281,0x455b68,8)
  }
  b.cyl(0,26.421,0,1.519,1.53,.225,dark,12)
  b.ball(0,26.647,0,1.281,.952,1.281,slate,16)
  b.sphere(0,27.761,0,.254,brass,12)
  b.box(0,28.763,0,.162,2.031,.155,brass)
  b.box(0,29.178,0,1.294,.169,.162,brass)
}
// Alignment derived from the walls of cadastral parcel 750046335 in CC49.
// The portico faces the pedestrian square, perpendicular to the street.
export function monuments(w) {
  const x=-617.73,z=-203.34
  const y=w.survey.base(x,z)
  const b=w.tile(x,z,365)
  b.at(x,y,z,-.33772,()=>{
    b.at(-1.944,0,.13,0,()=>dome(b))
    b.box(-14.11,9.27,.1,23.911,1.32,12.213,stone)
    b.at(-25.991,0,.17,-PI*.5,()=>portal(b))
    for(const a of [-1,1]) {
      b.at(-15.776,0,12.625,a<0?0:PI,()=>{
        if(a>0)return
        b.box(0,4.351,0,20.023,8.725,.491,stone)
        for(let i=0;i<5;i++){
          const xx=(i-2)*4.07
          for(const j of [0,1]){
            b.box(xx,2.16+j*4.412,.318,1.689,2.524,.092,dark)
            for(let k=-2;k<=2;k++)b.box(xx+k*.289,2.16+j*4.412,.421,.037,2.524,.051,0x9ca5a5)
          }
          b.box(xx+1.736,4.349,.282,.431,8.64,.173,beige)
        }
        for(const h of [.442,4.762,8.69])b.box(0,h,.391,20.131,.383,.484,white)
        b.box(-5.448,4.387,.683,.101,.766,.907,brass)
        b.box(-5.448,4.893,1.153,.973,.443,.213,brass)
        b.box(-5.448,4.718,1.153,.382,1.631,.208,brass)
      })
    }
  })
}
