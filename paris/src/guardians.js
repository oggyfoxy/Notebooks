import * as T from 'three'
import {PI,TAU,sin,cos,hypot,random} from './math.js'
import {bounds,sample,river,lookout} from './layout.js'
import {tree,boxwood,shrub,hedge,topiary} from './gardens.js'
import {lamp,streetSign,bench} from './furniture.js'
import {plaza,fountain} from './landmarks/common.js'
import {lawn,sand,pathStone} from './atlas.js'

// The chain follows four straight sections and four quarter circles. Start
// at the north midpoint, then travel clockwise, with local +Z facing Paris.
const count=48, radius=60, cx=(bounds.east+bounds.west)/2
const west=bounds.west-30,east=bounds.east+30
const side=east-west-2*radius, end=bounds.south-bounds.north+60-2*radius
const quarter=PI*radius/2, step=(side*2+end*2+quarter*4)/count
// Both river crossings fall between neighbours. These two pairs shift
// their stance inland and raise the hem of their cloaks above the boats.
const cz=(sample(river,east).center+sample(river,west).center-4*step)*.5
const north=cz-end/2-radius,south=cz+end/2+radius
const shoulder=12.96
export function chain(){
  const nodes=[]
  for(let i=0;i<count;i++){
    let d=(i*step+side/2)%(step*count)
    let x=0,z=0,a=0
    const flip=d>=step*count/2
    if(flip)d-=step*count/2
    if(d<side){
      x=west+radius+d; z=north
    }else if(d<side+quarter){
      a=(d-side)/radius
      x=east-radius+radius*sin(a);z=north+radius-radius*cos(a)
    }else if(d<side+quarter+end){
      a=PI/2
      x=east;z=north+radius+d-side-quarter
    }else{
      a=PI/2+(d-side-end-quarter)/radius
      x=east-radius+radius*sin(a);z=south-radius-radius*cos(a)
    }
    if(flip){x=2*cx-x;z=2*cz-z;a+=PI}
    const yaw=-a
    const bank=sample(river,x)
    const stance=Math.abs(z-bank.center)<23&&Math.abs(x-cx)>247?Math.sign(z-bank.center)*Math.sign(sin(a)):0
    const joint=s=>[x+s*cos(yaw)*shoulder+.5*sin(yaw),z-s*sin(yaw)*shoulder+.5*cos(yaw)]
    nodes.push({x,z,yaw,stance,previous:joint(-1),next:joint(1)})
  }
  return nodes.map((node,i)=>{
    const [x,z]=node.next,[u,v]=nodes[(i+1)%count].previous
    const join={x:(x+u)/2,z:(z+v)/2,yaw:Math.atan2(z-v,u-x),span:hypot(u-x,v-z)}
    return {...node,join}
  })
}

const red=n=>n|0x1e000000,gilt=n=>n|0x20000000,ember=n=>n|0x21000000
const ruby=red(0xda322c),sunset=red(0xee4938),wine=red(0x951e32),shade=red(0x64172b)
const copper=red(0xb92a2a),dark=red(0x431d30),rock=red(0xf1573c),rose=red(0xfe6546)
const bronze=gilt(0xc1652c),gold=gilt(0xffbd49),light=gilt(0xffde81),flame=ember(0xffe399)
const sides=[-1,1]
const front=[0,0,0]

// A sequence of elliptical cross-sections. Rings may move laterally and
// change colour, allowing a carved jaw, a raised cheek and a curved shin.
function carve(b,rows,col,n=14,power=1) {
  const shape=x=>Math.sign(x)*Math.abs(x)**power
  let previous
  for(const [y,rx,rz,d=0,x=0,paint] of rows){
    const row=Array.from({length:n},(_,i)=>[x+shape(sin(i*TAU/n))*rx,y,d+shape(cos(i*TAU/n))*rz])
    if(previous){
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        b.face([previous[i],previous[j],row[j],row[i]],paint||col,null,[.897,.897,1,1])
      }
    }
    previous=row
  }
}
// A raised lozenge with four independently lit facets.
function jewel(b,x,y,z,w,h,d,col) {
  const corners=[[x,y+h,z],[x-w,y,z],[x,y-h,z],[x+w,y,z]]
  for(let i=0;i<4;i++)b.face([corners[i],corners[(i+1)%4],[x,y,z+d]],col,null,[.9,.87,1])
}
function mantle(b,stance) {
  // Deep pleats spread from the shoulders and overlap the next cloak.
  // This is the back of the garment, visible between the two greaves.
  const wave=i=>i%2?.2:-1.32
  const n=20
  for(let i=0;i<n;i++){
    const pleat=(k,y,r,d)=>[(k/n*2-1)*r,y,d+wave(k)+.007*k]
    const hem=k=>pleat(k,stance?Math.max(-1.81,10.44-1.42*stance*(k-10)):-1.81,21.968,-7.12)
    const a=pleat(i,34,21.113,-4.76),c=pleat(i+1,34,21.113,-4.76)
    const color=i%4<2?wine:shade
    b.face([hem(i),hem(i+1),c,a],color,null,[.69,.69,.97,.97])
    b.face([a,c,pleat(i+1,66,19.253,-2.61),pleat(i,66,19.253,-2.61)],color)
  }
}
function legs(b,stance,detail) {
  for(const s of sides){
    const x=6.89*s+9.284*stance
    if(!detail) {
      // Massive boot, calf and thigh in a planted stance.
      carve(b,[
        [-.54,5.08,7.23,1.9,x,shade],[.9,5.16,7.23,1.94,x,dark],[1.37,5.1,7.26,1.9,x,bronze],
        [3.27,5.06,6.91,1.89,x,copper],[5.41,3.8,4.73,.51,x],[7.75,3.39,3.84,0,x],
        [13.8,4.12,4.02,-.26,x-.377*s],[18.6,4.54,4.56,-.1,x-.54*s],
        [21.64,4.38,4.46,.11,x-.62*s,shade],[23.52,4.43,4.741,.25,x-.68*s,wine],
        [28.8,5.269,5.38,.26,5.76*s+4.779*stance,copper],
        [38,5.73,5.92,.17,5.13*s,wine]
      ],ruby,12,.765)
      b.ball(x-.58*s,22.72,3.281,4.31,4.47,2.738,ruby,10)
      jewel(b,x-.58*s,22.42,5.84,2.36,3.56,1.004,bronze)
      for(const y of [6.8,18.965])b.cyl(x-(y>9?.51*s:0),y,0,y>9?4.897:4.296,y>9?4.886:4.47,.786,gold,12)
      jewel(b,x-.371*s,13.43,4.382,2.043,5.124,.942,sunset)
    }else{
      for(const a of sides)b.bar([x+a*1.54,7.06,3.67],[x-.41*s+2.04*a,18.45,3.79],.33,bronze)
      for(const y of [2.26,3.15])b.box(x,y,8.927,6.18,.214,.19,bronze)
      jewel(b,x-.58*s,22.77,6.569,1.284,1.975,.736,light)
    }
  }
}

function breastplate(b,detail) {
  if(!detail){
    carve(b,[
      [29.5,13.48,8.84],[31.02,13.782,8.82,0,0,bronze],[39.24,10.72,7.68,0,0,wine],
      [41.38,10.792,7.81,0,0,shade],[42.08,10.956,7.94,0,0,gold],
      [45.21,10.925,7.85,0,0,dark],[45.84,10.778,7.728,0,0,gold],
      [50.62,10.34,6.88],[56.91,11.67,7.51],[61.61,14.01,8.11],
      [65.78,14.12,7.64],[68.93,9.525,6.45],[70.32,5.86,5.42]
    ],copper,16,.91)
    for(let i=-3;i<=3;i++){
      const a=i*.355
      const x=sin(a)*11.74,z=cos(a)*8.123
      b.at(x,40.93,z,a*.769,()=>{
        const h=i===0?13.5:Math.abs(i)===1?10:9.2
        const base=i===0?shade:i%2?ruby:wine
        const bottom=[0,-h,2.09]
        const l=[-2.37,0,.16],r=[2.37,0,.16],ll=[-2.476,-h+1.57,1.83],rr=[2.476,-h+1.57,1.83]
        b.face([bottom,rr,r,l,ll],base,null,[.83,.82,1,1,.82])
        b.bar(ll,bottom,.31,gold)
        b.bar(bottom,rr,.31,gold)
        jewel(b,0,-h*.67,1.499,.986,2.165,.428,bronze)
      })
    }
    for(const s of sides){
      b.ball(s*5.673,62.94,5.63,7.255,5.437,3.103,ruby,14,[0,s*.14,s*.087])
      b.ball(s*shoulder,65.48,.5,5.377,5.491,6.09,sunset,14,[.1,0,s*.24],.28)
      b.ball(s*6.415,67.488,.15,6.8,3.773,5.466,sunset,12,[0,0,-s*.246])
      for(let j=0;j<3;j++){
        const y=49.21+j*3.646
        b.ball(2.893*s,y,6.256+j*.241,3.668,2.114,1.514,j===2?ruby:copper,9,[0,0,.118*s])
      }
      b.tube([[s*13.97,68.78,4.82],[s*10.8,66.1,7.655],[s*6.95,62.89,8.812],[0,59.731,8.785]],.494,gold,6,6)
      b.tube([[s*6.26,69.425,5.145],[s*4.364,67.468,7.48],[0,66.059,8.526]],.644,shade,7,5)
    }
    b.cyl(0,69,0,4.258,5.95,8.3,ruby,14)
    b.ball(0,43.58,7.902,3.99,2.729,1.054,bronze,12)
    jewel(b,0,43.58,8.84,2.876,2.94,1.04,gold)
    jewel(b,0,59.682,8.874,3.204,5.31,1.071,gold)
    jewel(b,0,59.682,9.983,1.853,3.164,.632,shade)
    jewel(b,0,59.682,10.65,.907,1.935,.492,flame)
  }else{
    for(const s of sides){
      for(let j=0;j<3;j++){
        const x=3.1+j*2.445
        b.sphere(x*s,61+x*.593,8.916-.018*x*x,.268,light,6)
      }
      b.tube([[s*12.98,67.232,5.96],[s*9.94,64.821,8.07],[s*6.42,62.007,8.91],[0,58.32,8.311]],.17,bronze,5,8)
      for(let i=0;i<3;i++){
        const h=49.31+i*3.45
        b.bar([6.089*s,h,6.35],[9.059*s,h+1.437,4.606],.32,bronze)
      }
    }
    jewel(b,0,43.58,9.935,1.452,1.366,.53,shade)
  }
}
function head(b,style,detail) {
  // A sculpted red sandstone face, raised diadem and fluted hair.
  const broad=style===1?.36:style===2?-.178:0
  b.at(0,78.19,1.319,[.174,style===0?-.086:style===1?.104:0,.009],()=>{
    if(!detail) {
      carve(b,[
        [-6.592,1.8,2.185,1.116],[-5.893,3.126+broad,3.416,.662,0,copper],
        [-4.736,4.102+broad,3.932,.308],[-2.462,4.811+broad,4.502,.014],
        [-.719,5.06+broad,4.586,0],[.644,5.08+broad,4.318,-.06],
        [2.614,5.222+broad,4.829,-.128],[4.89,4.616+broad,4.385,-.312],
        [6.207,3.144,3.413,-.541],[6.76,.126,.762,-.541]
      ],rock,16,.791)
      b.ball(0,2.46,-1.803,5.953+broad,5.898,5.017,shade,14)
      // Nose bridge with a flat central plane and shaded underside.
      const tip=[0,-1.909,6.17],l=[-.95,-2.262,4.91],r=[.95,-2.262,4.91]
      b.face([l,r,tip],wine)
      b.face([[-.312,-1.787,5.96],tip,[.312,-1.787,5.96],[.442,1.534,4.628],[-.442,1.534,4.628]],rose)
      for(const s of sides){
        const edge=s<0?l:r
        b.face([edge,tip,[s*.442,1.534,4.628],[s*.883,-.249,4.131]],s===1?sunset:ruby)
        b.ball(5.076*s,-.91,-.454,1.018,1.937,1.235,copper,9,[.22,0,-s*.13])
        b.at(s*2.186,.097,4.268,[0,s*.199,s*.119,'YXZ'],()=>{
          b.ball(0,0,.076,1.789,.79,.422,shade,10)
          b.ball(-s*.041,-.027,.387,1.322,.316,.264,flame,10)
          b.ball(0,.853,.283,2.398,.556,.634,wine,10,[0,0,s*.116])
        })
        b.face([[.863*s,-1.71,4.488],[4.566*s,-.498,3.23],[4.021*s,-2.336,3.951],[2.929*s,-3.599,4.02]],sunset)
        b.ball((4.958+broad)*s,1.976,.86,1.148,3.175,2.113,shade,10,[.21,0,s*.094])
        b.ball((4.847+broad)*s,4.953,-1.277,1.578,3.322,3.541,wine,10,[.53,0,s*.244])
        b.tube([[5.181*s,1.617,1.557],[4.738*s,2.576,3.319],[2.707*s,3.121,4.57],[0,2.342,4.938]],.522,gold,7,5)
        b.ball(5.722*s,.226,.381,.717,1.258,.992,gold,9)
      }
      b.ball(0,-3.567,4.531,1.96,.144,.186,shade,10)
      b.ball(0,-3.886,4.45,1.383,.208,.271,rose,9)
      b.ball(0,-5.253,3.805,1.927,.841,.724,sunset,9)
      const crest=style===0?2:style===1?3:1
      for(let j=-crest;j<=crest;j++){
        const f=j/crest,x=f*3.928
        b.ball(x,6.516-Math.abs(f)*.932,-1.83,1.602,3.684-Math.abs(f),3.49,wine,10,[.572,0,-.394*f])
        b.ball(x*.856,5.154-Math.abs(f)*.328,1.024,1.681,3.298-Math.abs(f)*.86,3.247,copper,9,[.587,0,-.34*f])
      }
      jewel(b,0,3.836,5.101,1.63,2.716,.833,gold)
      jewel(b,0,3.826,5.973,.698,1.327,.529,flame)
      // Three laurel blades on each temple; no separate helmet mesh.
      for(const s of sides)for(let i=0;i<3;i++){
        const x=4.62+i*.508,y=3.63+i*.766,z=3.633-i*1.153
        b.ball(s*x,y,z,.581,1.772,.682,i===1?light:bronze,8,[-.391,0,-s*.429])
      }
    }else{
      for(const s of sides){
        b.ball(.674*s,-2.171,5.439,.27,.12,.17,wine,7)
        b.tube([[s*.82,-3.562,4.619],[s*1.76,-3.599,4.456],[s*2.08,-3.689,4.227]],.108,wine,5,4)
        b.bar([4.315*s,-.768,3.524],[3.669*s,-2.871,4.04],.159,gold)
        b.bar([3.669*s,-2.871,4.04],[2.569*s,-4.712,3.89],.149,gold)
        b.tube([[5.1*s,1.056,1.676],[4.39*s,1.892,3.792],[2.636*s,2.381,4.746],[.162*s,1.837,4.92]],.143,light,6,6)
        b.ring(s*5.373,-2.867,.213,.812,.211,gold,front,10,5)
      }
    }
  })
}
// One shared arm assembly per seam. The upper arm on the left reaches
// over the lower one on the right, with both hands curled round the
// opposite forearm. Each root is placed at its owner's shoulder socket.
function clasp(b,detail) {
  for(const s of sides){
    const high=-s
    const base=52.61+2.406*high
    const x=-s*4.932
    const y=52.61-2.057*high
    const paint=s===1?ruby:sunset
    if(!detail) {
      const elbow=[s*7.51,base-.621*high,7.625]
      b.rod([s*5.003,65.193,0],elbow,3.588,paint,11)
      b.ball(s*6.084,59.592,4.217,4.052,6.573,4.476,paint,12,[-.557,.051,s*.164])
      b.ball(...elbow,3.774,3.4,3.681,copper,11)
      b.rod(elbow,[s*2.186,base,9.882],3.032,paint,11)
      b.ball(s*4.845,base-.253*high,9.087,4.723,2.911,3.183,paint,12,[0,s*.276,-s*.039])
      b.rod([s*3.755,base-.156*high,9.477],[-s*3.92,base+.281*high,11.331],2.401,shade,12)
      for(const q of sides){
        b.cyl(s*1.643*q,base,10.367-q*.42,2.58,2.58,.565,gold,12,[0,s*.262,PI/2,'YXZ'])
      }
      jewel(b,0,base,12.827,1.214,1.842,.53,bronze)
      // Palm in front of the adjacent arm, knuckles over its far edge.
      b.rod([-s*2.087,base,10.96],[x,y+2.119*high,12.096],2.026,rock,11)
      b.ball(x,y+2.553*high,12.15,2.646,3.139,1.669,rock,11,[-.036,0,-.415*s])
      for(let f=0;f<4;f++){
        const xx=x+s*(f-1.5)*1.023
        const rise=.172*(f-1.5)**2
        b.ball(xx,y+(.264+rise)*high,13.053,.609,1.913-rise,.828,sunset,8,[.156*high,0,.063*s])
        b.ball(xx,y-(1.331-rise)*high,12.679,.578,.858,.902,ruby,8,[.614*high,0,0])
      }
      b.ball(x+2.132*s,y+1.068*high,12.856,.873,1.736,1.088,rose,9,[-.329*high,0,-.556])
    }else{
      jewel(b,0,base,13.373,.568,.798,.21,flame)
      for(let f=0;f<4;f++){
        const xx=x+s*(f-1.5)*1.023
        const rise=.172*(f-1.5)**2
        b.ball(xx,y-(1.359-rise)*high,13.451,.431,.384,.115,rose,7,[.335*high,0,0])
      }
      b.tube([[s*3.847,64.173,4.273],[s*5.72,61.135,7.571],[s*8.766,57.859,8.079]],.175,bronze,6,6)
    }
  }
}

function contactShadows(w,links){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 offset;
      void main(){
        float d=length(offset);
        gl_FragColor=vec4(.155,.083,.194,.576*(1.-smoothstep(.19,1.,d)));
      }
    `
  })
  const m=new T.InstancedMesh(new T.PlaneGeometry(29,36),mat,links.length*2)
  const pose=new T.Object3D()
  let idx=0
  for(const p of links)for(const s of sides){
    const shift=6.89*s+9.284*p.stance
    pose.position.set(p.x+shift*cos(p.yaw)+sin(p.yaw)*2,.05,p.z-shift*sin(p.yaw)+cos(p.yaw)*2)
    pose.rotation.set(-PI/2,p.yaw,0,'YXZ')
    pose.updateMatrix()
    m.setMatrixAt(idx++,pose.matrix)
  }
  if(w.software)m.layers.set(3)
  m.layers.enable(4)
  w.scene.add(m)
}

function vapor(w,links) {
  // Billboards are advected in world space. Stagger lifetimes and fade
  // both ends of each wisp so the changing wind has no visible reset.
  const g=new T.PlaneGeometry(1,1)
  const r=random(18261),params=[]
  const n=w.software?4:9
  const mesh=new T.InstancedMesh(g,new T.ShaderMaterial({
    uniforms:w.material.uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float uTime;
      varying vec2 vOffset;
      varying float vAmount;
      varying float curl;
      void main(){
        float life=fract(seed.x+uTime*seed.y);
        vec3 center=instanceMatrix[3].xyz;
        float turn=seed.z+life*3.47;
        curl=turn*1.76;
        center.xz+=life*vec2(4.+3.85*sin(turn),4.3*cos(turn));
        center.y+=life*seed.w;
        float d=length(center-cameraPosition);
        vec4 c=modelViewMatrix*vec4(center,1.);
        c.xy+=position.xy*vec2(.779,1.68)*(6.43+life*(11.+4.3*sin(turn*.61)));
        gl_Position=projectionMatrix*c;
        vAmount=smoothstep(.04,.31,life)*(1.-smoothstep(.28,1.,life))*(1.-smoothstep(134.,428.,d));
        vOffset=position.xy*2.+vec2(.085*sin(turn+position.y*4.),0.);
      }
    `,
    fragmentShader:`
      uniform vec3 uHorizon,uFog;
      uniform float uNight;
      varying float vAmount;
      varying float curl;
      varying vec2 vOffset;
      void main(){
        vec2 st=vOffset;
        st.x+=.166*sin(curl+st.y*5.)+.08*sin(.782*curl-st.y*9.);
        st.y+=.087*sin(1.34*curl+st.x*6.);
        float edge=1.-smoothstep(.06,.983,length(st));
        edge*=.812+.188*cos(curl+st.y*8.+sin(7.*st.x+curl));
        vec3 vapor=mix(vec3(1.,.959,.913),uHorizon,.38+.39*uNight);
        gl_FragColor=vec4(vapor,.314*edge*vAmount);
      }
    `
  }),links.length*n)
  const matrix=new T.Matrix4()
  let idx=0
  for(const {join:{x,z,yaw}} of links)for(let k=0;k<n;k++){
    const dx=r(-3.33,3.33),near=k%3===0,d=near?8:5.7
    const px=x+d*sin(yaw)+dx*cos(yaw),pz=z+d*cos(yaw)-dx*sin(yaw)
    mesh.setMatrixAt(idx++,matrix.makeTranslation(px,near?1.67:62.42,pz))
    params.push(r(),r(.081,.182),r(0,TAU),near?r(11,25):r(23,38))
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(params),4))
  mesh.frustumCulled=false
  mesh.layers.enable(4)
  mesh.renderOrder=5
  w.scene.add(mesh)
}

function sentinelGarden(w) {
  const x=lookout.x
  w.floor(x,-184.5,59,57,sand,.012)
  w.floor(x,-184,9.52,57,pathStone,.023)
  w.floor(x,-187,58.4,6.51,pathStone,.02)
  plaza(w,x,-186.5,7.043)
  // Eight enamel rays in the paving repeat the guardians' copper emblem.
  const b=w.tile(x,-186,92,w.material,false)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.at(x,.041,-186.5,a,()=>{
      const point=[0,0,i%2?3.769:5.476]
      b.face([[0,0,0],[-.908,0,1.365],point],0xde923b)
      b.face([[0,0,0],point,[.908,0,1.365]],0xffc451)
    })
  }
  for(const s of sides) {
    for(const z of [-167.5,-202.25]){
      const u=x+s*16.36
      w.floor(u,z,18.57,17.886,lawn,.023)
      hedge(w,u+s*8.6,z,.738,17.356,.774)
      for(const q of sides){
        hedge(w,u,z+q*8.577,17.445,.781,.878)
        tree(w,u+s*5.98,z+q*4.68,1.25,z> -180?0:1)
        tree(w,u-s*4.715,z+q*5.202,1.115,q>0?2:0)
        shrub(w,u-s*6.061,z+q*5.569,1.123,.013,1)
        boxwood(w,u-s*6.629,z+q*2.569,1.54,4.228,.013,[0,3,1])
      }
      topiary(w,u-s*6.692,z,1.18)
    }
    for(const z of [-176.934,-195.259])lamp(w,x+s*6.243,z,.034,true,1.137)
    for(const z of [-180.388,-192.612])bench(w,x+s*13.727,z,z> -185?PI:0)
    fountain(w,x+s*10.88,-186.5,3.349,true)
    for(const z of [-180.127,-192.855]){
      boxwood(w,x+s*6.64,z,3.428,1.572,.019,[0,1,2])
      shrub(w,x+s*9.047,z,1.014)
    }
  }
  streetSign(w,x-5.019,-179.663,.323,'LES GARDIENS','8')
}
export function guardians(w) {
  sentinelGarden(w)
  const links=chain()
  vapor(w,links)
  contactShadows(w,links)
  for(const [i,p] of links.entries()){
    const {x,z,yaw,stance,join}=p
    const style=(i*17+Math.floor(i/5))%3
    w.put('sentinel'+stance,b=>{
      mantle(b,stance)
      legs(b,stance,false)
      breastplate(b,false)
    },x,0,z,yaw,1,710,false)
    w.put('guardianHead'+style,b=>head(b,style,false),x,0,z,yaw,1,710,false)
    w.put('guardianDetails'+stance+'-'+style,b=>{
      legs(b,stance,true)
      breastplate(b,true)
      head(b,style,true)
    },x,0,z,yaw,1,112,false)
    for(const detail of [false,true])w.put('grip'+detail,b=>clasp(b,detail),join.x,0,join.z,join.yaw,[join.span/10,1,1],detail?110:710,false)
  }
}
