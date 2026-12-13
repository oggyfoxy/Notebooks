import * as T from 'three'
import { Model, pane, lit, gold, leaf } from '../geometry.js'
import { frenchWindow,archDoor } from '../houses.js'
import { min,max,tint,clamp,sin,cos,hypot,PI,random } from '../math.js'
import { forEdges,triangulate,boxOf } from './data.js'
import { Lettering } from './signs.js'
import { displayAtlas } from './displays.js'

const stone=[0xf7deba,0xffefcf,0xffe6bc,0xfce6cd,0xecc3a0,0xf8d9a5,0xf3ddcc,0xfff1de]
const brick=[0xdb9075,0xd99069,0xe2a467,0xe3aa8b,0xe5bb90]
const modern=[0xececeb,0xdde0da,0xe8cdbf,0xeae3d5]
const slates=[0x495e7f,0x455475,0x3c5177,0x5c7091,0x7d8ba1,0x4c5d76]
const plaster=0xffedcd, trim=0xf5debd, iron=0x20344b, copper=0xb35c47
const brass=gold(0xffc244)
const shopColors=[0x104f4b,0xaa353e,0x174567,0x252b47,0x93424a,0x693936,0x354037,0x393e51,0x934057]
const buildingPaint=(mat,id)=>{
  const palette=mat===4?brick:mat===3?modern:stone
  return palette[id%palette.length]
}
function storefront(b,w,name,type,width,h,seed) {
  const cafe=['bar','cafe','restaurant','pub','bakery','fast_food','ice_cream'].includes(type)
  const pharmacy=type==='pharmacy'
  const color=pharmacy?0x167554:shopColors[seed%shopColors.length]
  const boards=h-.348
  b.box(0,h*.5-.16,.061,width,h+.32,.173,color)
  const bays=Math.max(2,Math.round((width-.36)/2.07))
  const span=(width-.281)/bays
  const door=seed%bays
  for(let i=0;i<bays;i++) {
    const x=(i+.5-bays*.5)*span
    b.box(x,boards*.474,.147,span-.126,boards*.875,.096,pane(i===door?0x19364b:0x244962))
    b.panel(x,boards*.474,.201,span-.136,boards*.864,0x23ffffff,w.display(type,i+seed,i===door))
    if(i===door) {
      b.box(x,boards*.445,.217,.054,boards*.84,.064,brass)
      for(const a of [-1,1])b.box(x+a*.113,1.143,.244,.04,.68,.054,brass)
    }else{
      b.box(x,boards*.166,.216,span-.152,.037,.074,brass)
      b.box(x,.33,.182,span-.108,.34,.16,color)
    }
    b.box(x,boards*.815,.217,span-.088,.051,.056,brass)
  }
  b.box(0,boards,.178,width+.012,.571,.214,color)
  b.box(0,boards+.301,.196,width+.067,.061,.302,brass)
  b.box(0,boards-.297,.194,width+.054,.046,.262,brass)
  w.letters.write(b,name,0,boards,.312,width-.368,.403,0xfff3d9,.121)
  if(cafe||type==='florist'||type==='hotel'){
    const n=max(5,Math.round(width/.44)|1)
    for(let i=0;i<n;i++){
      const x=width*((i+.5)/n-.5)
      const fabric=i%2?0xffecc6:seed%2?0xe0443d:0x1d7b6e
      b.box(x,boards-.514,.842,width/n+.005,.066,1.395,fabric,[.307,0,0])
      b.box(x,boards-.801,1.503,width/n+.008,.181,.044,fabric)
      b.ball(x,boards-.882,1.503,width/n*.499,.112,.027,fabric,7)
    }
  }
  if(pharmacy){
    b.box(.362*width,boards-.061,.68,.082,.097,1,iron)
    b.box(.362*width,boards-.4,1.102,.15,.887,.293,lit(0x20d274))
    b.box(.362*width,boards-.4,1.102,.158,.288,.88,lit(0x1cea83))
  }
}

function railing(b,x,y,width,deep,ornament) {
  const front=deep+.076
  b.box(x,y,deep*.5,width,.143,deep+.094,trim)
  b.box(x,y+.879,front,width,.082,.075,iron)
  b.box(x,y+.181,front,width,.079,.062,iron)
  const bars=Math.ceil(width/.259)
  for(let j=0;j<=bars;j++)b.box(x+(j/bars-.5)*width,y+.544,front,.029,.681,.034,iron)
  for(const a of [-1,1]) {
    const xx=x+a*width*.5
    b.box(xx,y+.86,front*.5,.05,.058,front,iron)
    b.box(xx,y+.533,front,.075,.832,.079,iron)
    if(ornament)b.sphere(xx,y+.944,front,.073,brass,6)
  }
}
function gable(b,x,y,span) {
  const r=min(.787,span*.39)
  b.box(x,y+.733,.15,r*1.73,1.52,.62,plaster)
  b.box(x,y+.787,.489,r*1.235,1.131,.079,pane(0x283e57))
  b.box(x,y+.78,.531,.067,1.08,.054,trim)
  for(const a of [-1,1])b.bar([x+a*r,y+1.463,.194],[x,y+1.932,.194],.169,trim,.853)
}
function outlineFacade(w,b,info,mode) {
  const {x,z,y,yaw,span,cols,step,seed,eave,floors,shopIds,nums,style,roof,base,color}=info
  const upper=eave-y
  if(upper<1.38)return
  const cut=floors>1?clamp(upper-(floors-1)*3.19,3.16,4.111):min(3.76,upper-.25)
  const storey=(upper-cut)/max(1,floors-1)
  const door=nums.length?clamp(Math.floor(nums[0][1]/step),0,cols-1):seed%cols
  const bands=style===3
  const chalet=style===4
  b.at(x,y,z,yaw,()=>{
    if(mode===0) {
      b.box(0,.256,.025,span,.548,.123,tint(color,.73))
      b.box(0,cut-.07,.051,span,.243,.211,tint(color,.917))
      b.box(0,cut+.088,.081,span,.101,.348,plaster)
      b.box(0,upper-.056,.029,span,.36,.359,trim)
      for(let j=0;j<floors-1;j++){
        const cy=cut+(j+.459)*storey
        const ww=min(step*.74,bands?2.16:chalet?1.31:1.518)
        if(storey<1.65)continue
        if(j===1||j===floors-2||bands)b.box(0,cut+j*storey+.08,.098,span,.153,.361,plaster)
        for(let i=0;i<cols;i++){
          const xx=(i+.5-cols*.5)*step
          const v=(i*17+j*31+seed)
          b.panel(xx,cy,.063,ww,storey*(bands?.661:.779),0x11ffffff,w.windows[v%7===2?4+v%3:seed%4])
        }
      }
      if(shopIds.length===0&&cut>1.8){
        for(let i=0;i<cols;i++){
          const xx=(i+.5-cols*.5)*step
          if(i===door&&span>2.91)b.panel(xx,cut*.481,.115,min(2.851,step*.989),cut*.957,0xffffff,w.doors[seed%4])
          else b.panel(xx,cut*.527,.081,min(step*.799,1.756),cut*.673,0x11ffffff,w.windows[(seed+i)%4])
        }
      } else if(shopIds.length&&cut>2.58) {
        const selected=shopIds.slice(0,max(1,Math.floor(span/2.884))).sort((a,b)=>a[1]-b[1])
        for(let i=0;i<selected.length;i++){
          const [id,pos]=selected[i]
          const a=i===0?0:(pos+selected[i-1][1])*.5
          const c=i===selected.length-1?span:(pos+selected[i+1][1])*.5
          const [,,name,type]=w.survey.db.shops[id]
          const width=Math.max(1.72,c-a-.105)
          b.at((a+c-span)*.5,0,.108,0,()=>storefront(b,w,name,type,width,cut,seed+i))
        }
      }
    }else if(mode===1){
      // Solid cornices, balcony slabs and rainwater pipes.
      for(let j=0;j<floors-1;j++){
        if(storey<1.65)continue
        const cy=cut+j*storey
        const continuous=j===1||(j===floors-2&&floors>4)||bands
        if(continuous){
          b.box(0,cy+.031,.274,span-.063,.177,.721,plaster)
          b.box(0,cy+.906,.624,span-.111,.077,.081,iron)
        }
        for(let i=0;i<cols;i++){
          const xx=(i+.5-cols*.5)*step
          const ww=min(step*.747,bands?2.16:1.61)
          if(!continuous)b.box(xx,cy+storey*.082,.159,ww,.127,.352,plaster)
          if(!bands)b.box(xx,cy+storey*.875,.102,ww,.133,.213,plaster)
          if(roof&&j===floors-2&&step>2.17)gable(b,xx,upper,step)
        }
      }
      b.box(span*.5-.111,upper*.491,.146,.11,upper,.11,0x716964)
      b.box(0,upper+.154,.124,span+.052,.112,.546,plaster)
      if(nums.length)for(const [id,d] of nums){
        const number=w.survey.db.numbers[id][3]
        w.letters.number(b,number,clamp(d-span*.5,-span*.5+.296,span*.5-.296),2.416,shopIds.length?.42:.155)
      }
      if(info.plaque&&span>2.37)w.letters.plaque(b,info.plaque,-span*.5+.94,shopIds.length?2.459:2.936,shopIds.length?.423:.184,1.352)
    }else{
      for(let j=0;j<floors-1;j++){
        const cy=cut+j*storey
        if(storey<1.65)continue
        const main=j===1||(j===floors-2&&floors>4)||bands
        if(main)railing(b,0,cy+.041,span-.16,.543,true)
        for(let i=0;i<cols;i++){
          const xx=(i+.5-cols*.5)*step
          const ww=min(step*.734,bands?2.16:1.51)
          if(!main&&!bands&&(j===0||seed%3===0))railing(b,xx,cy+.186,ww,.282,false)
          if(!bands){
            for(const a of [-1,1])b.box(xx+a*ww*.495,cy+.462*storey,.087,.095,storey*.752,.158,plaster)
            if(!chalet&&seed%3===2)b.box(xx,cy+.884*storey,.154,.28,.266,.17,plaster)
          }
          if((i*3+j*13+seed)%11===0){
            const d=main?.683:.359
            b.box(xx,cy+.666,d,1.033,.23,.278,0xa75534)
            b.box(xx,cy+.833,d,1.106,.151,.311,leaf(0x369447))
            for(let f=0;f<4;f++)b.ball(xx+(f-1.5)*.242,cy+.944+(f%2)*.049,d+.12,.146,.116,.099,
              [0xff605d,0xff9461,0xf8427e,0xffde6c][(i+j+seed)%4],6)
          }
        }
      }
      if(span>4)for(const a of [-1,1]){
        const xx=(span*.5-.24)*a
        for(let j=0;j<Math.ceil(cut/.467);j++)b.box(xx,.166+j*.467,.064,.412,.402,.162,trim)
      }
    }
  })
}
function shell(w,b,row) {
  const [rings,top,floors,style,material,seed,edges,special]=row
  const [a,c,d,e]=boxOf(rings[0]),cx=(a+d)*.5,cz=(c+e)*.5
  const church=Math.hypot(cx+620,cz+206)<27&&special
  const radio=seed===750047115%997&&Math.hypot(cx-236,cz-143)<128
  const eave=church?w.survey.base(cx,cz)+8.725:radio&&floors===16?w.survey.base(cx,cz)+68:top*.01
  if(church||radio)row[1]=Math.round(eave*100)
  const roof=!special&&!radio&&floors>=3&&floors<11&&style!==3&&material!==4
  const color=church?0xffe6c5:radio?0xc1cfdd:buildingPaint(style,seed),cover=material===1?0xad6042:slates[seed%slates.length]
  const rise=roof?min(3.043,1.687+floors*.192):.375
  const {flat,tri}=triangulate(rings)
  const first=b.count
  // Recess the crown by up to a metre on broad buildings.
  const inset=roof?1-min(.15,2.1/max(d-a,e-c)):1
  const ix=x=>cx+(x-cx)*inset,iz=z=>cz+(z-cz)*inset
  for(let k=0;k<flat.length;k+=2)b.vertex(ix(flat[k]*.01),eave+rise,iz(flat[k+1]*.01),0,1,0,cover,1)
  for(let i=0;i<tri.length;i+=3)b.i.push(first+tri[i],first+tri[i+2],first+tri[i+1])
  for(const ring of rings)forEdges(ring,(x,z,xx,zz,len,yaw,index)=>{
    const y=w.survey.base(x,z),yy=w.survey.base(xx,zz)
    const mx=(x+xx)*.5,mz=(z+zz)*.5
    const base=w.survey.base(mx,mz)
    const details=ring===rings[0]&&edges.find(edge=>edge[0]===index)
    const decorated=details&&len>=1.55&&eave-base>2.44
    const paint=church||radio||decorated||len<2.1||floors<2?color:color|0x1d000000
    b.face([[x,y-.62,z],[xx,yy-.62,zz],[xx,eave,zz],[x,eave,z]],paint,
      paint===color?null:[0,-.17,max(1,Math.round(len/2.83)),floors],[.764,.764,1,1])
    b.face([[x,eave,z],[xx,eave,zz],[ix(xx),eave+rise,iz(zz)],[ix(x),eave+rise,iz(z)]],cover,null,[.86,.86,1,1])
    if(len>.1&&ring===rings[0]){
      const bottom=min(base,yy,y)-.736
      if(eave>bottom+.12)w.solid(mx,(eave+bottom)*.5,mz,len+.02,eave-bottom,.128,yaw,'facade')
    }
    if(radio&&len>1.17&&eave-base>8){
      const high=eave-base
      const outer=floors===11
      const tower=floors===16
      const n=tower?20:floors
      const spacing=high/n
      for(let j=0;j<n;j++){
        const h=base+(j+.53)*spacing
        b.box(mx+sin(yaw)*.111,h,mz+cos(yaw)*.111,len+.049,spacing*.81,.264,pane(outer?0x365977:0x385479),yaw)
      }
      w.chunks.put(mx,mz,227,b=>b.at(mx,base,mz,yaw,()=>{
        const count=Math.ceil(len/(tower?.889:1.425))
        for(let i=0;i<count;i++)b.box(len*(i/count-.5),high*.5,.249,.119,high+.236,.291,0xe3e4da)
        b.box(0,high+.113,.21,len+.063,.363,.512,0xf6f7ee)
      }),len*.5,false)
    }
    if(!decorated||church||radio) return
    const cols=max(1,Math.round(len/(style===3?3.356:2.796)))
    const shopIds=[],nums=[]
    for(let i=1;i<details.length;i+=2){
      const id=details[i],t=details[i+1]*.01
      if(id<0)nums.push([-id-1,t])
      else shopIds.push([id-1,t])
    }
    const route=w.survey.nearStreet(mx,mz,false,true)
    const plate=route&&(route.i<4||seed%4===0||nums.length&&shopIds.length===0)&&route.d<17.5&&len>3.1
    const info={x:mx,z:mz,y:base+.133,yaw,span:len,step:len/cols,cols,eave,
      floors,seed,style,roof,base,color,shopIds,nums,plaque:plate?route.name:null}
    for(const [mode,reach] of [[0,164],[1,74],[2,34]]) {
      w.chunks.put(mx,mz,reach,b=>outlineFacade(w,b,info,mode),len*.5,mode!==0)
    }
  })
}
export function buildings(w) {
  w.display=displayAtlas(w.atlas)
  w.letters=new Lettering(w.atlas,w.survey.db)
  w.windows=Array.from({length:7},(_,i)=>frenchWindow(w.atlas,i))
  w.doors=Array.from({length:4},(_,i)=>archDoor(w.atlas,i))
  const batches=new Map()
  for(const row of w.survey.db.buildings){
    if(w.survey.stationBuildings.has(row))continue
    const [x,z,u,v]=boxOf(row[0][0])
    const key=Math.floor((x+u)/144)+64*Math.floor((z+v)/144)
    if(!batches.has(key))batches.set(key,[])
    batches.get(key).push(row)
  }
  for(const rows of batches.values()){
    const b=new Model()
    for(const row of rows)shell(w,b,row)
    if(b.count)w.attach(new T.Mesh(b.geometry(),w.material),436,true)
  }
}
