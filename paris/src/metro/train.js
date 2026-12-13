import * as T from 'three'
import {model, glow, noShade, enamel, gold, lit} from '../geometry.js'
import {PI, sin, cos, clamp} from '../math.js'
import {gauge} from './viaduct.js'
import {destination,diagram} from './signs.js'

const sides=[-1,1]
const indigo=enamel(0x233145), pearl=enamel(0xeeeef1), rail=enamel(0xb9c9d2)
const rubber=0x232737, bogie=0x364155, navy=0x223146, glass=enamel(0x25445d)
const inside=c=>c|0x26000000, light=glow(0xfff1d4)
const pole=gold(0xe4aa37), silk=inside(0xe1e5e3),blue=inside(0x265374),peach=inside(0xeb774a)
const windowCentres=[-5.937,-2.253,2.253,5.937]
const doorCentres=[-4.505,0,4.505]
const carLength=14.651

function underframe(b,id) {
  b.box(0,.623,0,1.966,.385,13.511,navy)
  b.box(0,.916,0,2.383,.214,14.379,indigo)
  for(const a of sides){
    b.box(a*.885,.491,0,.264,.51,5.191,bogie)
    for(const z of [-5.721,-4.159,4.159,5.721]){
      const x=id===6?1.019:.716
      b.cyl(a*x,.371,z,.371,.371,.243,rubber,12,[0,0,PI/2])
      b.cyl(a*(x+.13),.371,z,.219,.219,.053,bogie,10,[0,0,PI/2])
      b.cyl(a*(x+.165),.371,z,.095,.095,.033,rail,8,[0,0,PI/2])
    }
  }
  b.box(0,3.519,0,2.233,.232,14.108,0x939fa9)
  for(const z of [-4.33,4.33]){
    b.box(0,3.668,z,1.813,.167,2.49,0xaab8c2)
    for(let i=0;i<6;i++)b.box(0,3.762,z+(i-2.5)*.352,1.396,.033,.149,0x667581)
  }
}
function front(b,w,id,dir,head) {
  const jade=id===6?0x38baa9:0x50abd3
  const screen=destination(w,id,dir)
  b.soft(0,1.324,6.835,2.416,1.062,.687,.176,indigo)
  b.box(0,1.307,7.166,2.296,.246,.102,enamel(jade))
  b.box(0,.867,7.184,2.08,.133,.099,bogie)
  b.box(0,.511,7.212,.571,.262,.241,rubber)
  b.soft(0,2.497,6.83,2.436,1.965,.542,.168,indigo,[.14,0,0])
  b.soft(0,2.501,7.041,2.176,1.674,.143,.065,glass,[-.14,0,0])
  b.panel(0,3.068,7.051,1.561,.283,noShade(0xffffff),screen,[-.137,0,0])
  b.box(0,3.461,6.831,2.284,.155,.323,rail)
  b.box(0,1.375,7.23,1.326,.322,.12,indigo)
  for(const s of sides){
    b.soft(s*.866,1.347,7.252,.314,.181,.091,.044,head?light:glow(0xef3d39))
    b.box(s*.873,1.864,7.201,.446,.09,.08,head?glow(0xffdc83):indigo)
    b.rod([s*.61,1.765,7.238],[s*.28,2.516,7.131],.027,rubber,6)
    b.rod([s*.672,2.217,7.18],[s*.171,2.787,7.094],.036,rubber,6)
  }
  b.cyl(0,1.375,7.302,.137,.137,.027,lit(jade),18,[PI/2,0,0])
  b.panel(0,1.375,7.319,.219,.219,noShade(0xffffff),number(w,id))
}
function number(w,id){
  return w.atlas.draw('rond'+id,82,82,c=>{
    c.fillStyle=id===6?'#86ddc8':'#c6da22'
    c.beginPath();c.arc(41,41,40,0,2*PI);c.fill()
    c.font='900 65px Arial,sans-serif';c.textAlign='center'
    c.fillStyle='#192d44';c.fillText(id,41,64)
  })
}
function join(b) {
  b.box(0,2.156,7.229,1.865,2.427,.341,rubber)
  for(let i=0;i<3;i++){
    b.box(0,2.214,7.153+i*.094,1.942,2.44,.032,0x475063)
  }
}
function exterior(w,id,dir,end) {
  return model(b=>{
    const band=id===6?enamel(0x42c5b4):enamel(0x4ab6ce)
    underframe(b,id)
    b.soft(0,2.187,0,2.456,2.599,14.191,.175,pearl)
    for(const a of sides){
      const x=a*1.231
      b.box(x,2.465,0,.026,1.527,13.879,band)
      b.box(x,1.008,0,.021,.157,13.889,rail)
      b.box(x,3.267,0,.034,.064,13.784,indigo)
      for(const z of windowCentres){
        const width=Math.abs(z)<3?2.621:.95
        b.soft(x,2.509,z,.099,1.236,width,.047,rubber)
        b.soft(x+a*.04,2.518,z,.077,1.104,width-.113,.035,glass)
        b.box(x+a*.085,2.109,z,.015,.045,width-.171,0x49627a)
        if(width>1){
          b.box(x+a*.084,2.513,z,.02,1.135,.038,0x182b3c)
          b.panel(x+a*.033,1.41,z,.371,.371,noShade(0xffffff),number(w,id),a*PI*.5)
        }
      }
      for(const d of doorCentres){
        b.box(x,2.09,d,.091,2.164,1.731,indigo)
        for(const s of sides){
          const z=d+s*.414
          b.box(x+a*.059,1.52,z,.033,.91,.783,pearl)
          b.box(x+a*.059,2.486,z,.033,1.268,.783,band)
          b.soft(x+a*.086,2.53,z,.041,.927,.617,.019,glass)
          b.box(x+a*.119,1.914,z,.04,.074,.11,rail)
        }
        b.box(x+a*.107,1.039,d,.051,.041,1.724,rail)
        b.box(x+a*.062,3.188,d,.042,.101,.287,lit(0xf4af4a))
      }
      b.at(0,0,0,a===1?0:PI,()=>end===a?front(b,w,id,dir,end>0):join(b))
    }
  })
}

function seat(b) {
  b.box(0,1.281,0,.341,.415,.696,inside(0x7d8d96))
  for(const s of sides) {
    b.soft(s*.225,1.586,0,.446,.134,.514,.064,blue)
    b.soft(s*.225,1.923,-.236,.449,.671,.138,.059,blue,[-.182,0,0])
    b.soft(s*.225,2.21,-.292,.416,.106,.106,.049,inside(0x38b8b2))
    b.box(s*.225,2.004,-.142,.372,.042,.023,inside(0x43879e),[-.182,0,0])
  }
}

function carriage(w,id){
  return model(b=>{
    underframe(b,id)
    const band=id===6?enamel(0x42c5b4):enamel(0x4ab6ce)
    const plan=diagram(w,id)
    b.box(0,1.018,0,2.432,.139,14.338,inside(0x69757d))
    for(const a of sides){
      b.box(a*1.093,1.091,0,.052,.006,14.098,inside(0xf9bb49))
      b.soft(a*1.091,3.268,0,.286,.448,14.291,.092,silk)
      b.box(a*.768,3.308,0,.227,.072,14.13,light)
      b.box(a*.929,3.348,0,.042,.051,14.172,inside(0x8e9ba8))
      b.box(a*.925,1.093,0,.014,.006,14.003,inside(0xa6b7b3))
      for(const z of windowCentres){
        const span=Math.abs(z)<3?2.916:1.689
        const center=Math.abs(z)<3?z:6.183*Math.sign(z)
        const x=1.179*a
        b.box(x,1.529,center,.114,.965,span,silk)
        b.box(x+a*.059,1.377,center,.079,.757,span,pearl)
        b.box(x+a*.053,1.816,center,.056,.222,span,band)
        for(const t of sides){
          b.box(x,2.482,center+t*(span*.5-.101),.135,1.224,.208,silk)
          b.box(x+a*.074,2.482,center+t*(span*.5-.087),.038,1.225,.17,band)
          b.box(x-a*.026,2.542,center+t*(span*.5-.216),.079,1.162,.069,inside(0x293d4a))
          b.box(x-a*.084,2.537+t*.58,center,.108,.083,span-.319,inside(0x273c48))
        }
        b.box(x,1.889,center,.211,.106,span,inside(0xafbbb6))
        if(Math.abs(z)<3){
          b.panel(x+a*.104,1.403,z,.359,.359,noShade(0xffffff),number(w,id),a*PI*.5)
          for(const t of sides){
            b.at(a*.687,0,z+t*.934,t>0?PI:0,()=>seat(b))
            b.rod([a*.195,1.119,z+t*1.147],[a*.195,3.368,z+t*1.147],.022,pole)
            b.rod([a*.195,1.745,z+t*1.147],[a*.195,1.745,z+t*.734],.028,rail)
          }
        }
      }
      for(const d of doorCentres){
        b.box(a*1.16,1.123,d,.181,.082,1.602,inside(0xe5a945))
        b.panel(a*.938,3.213,d,1.686,.257,noShade(0xffffff),plan,[0,-a*PI/2,0,'YXZ'])
        for(const t of sides){
          b.box(a*1.153,2.149,d+t*.793,.114,2.079,.066,inside(0x475659))
          b.rod([a*.946,1.114,d+t*.874],[a*.946,3.288,d+t*.874],.026,pole)
        }
        const u=.447*a
        b.rod([u,3.087,d-.579],[u,3.087,d+.579],.024,rail)
        for(const t of sides){
          b.rod([u,3.091,d+.496*t],[u,3.381,d+.496*t],.023,rail)
          b.ring(u,2.942,d+.261*t,.093,.017,pole,[0,PI/2,0],14,6)
        }
      }
      b.box(0,2.227,a*7.102,2.372,2.361,.12,silk)
      b.box(0,2.073,a*7.034,1.141,2.028,.116,inside(0x273b4d))
      b.box(0,2.502,a*6.96,.894,.791,.076,glass)
      b.box(0,3.221,a*7.029,.789,.147,.216,lit(0xffdd87))
    }
    b.box(0,3.426,0,2.306,.099,14.294,silk)
  })
}
function pairedDoors(id,side,dir){
  return model(b=>{
    const x=1.206*side
    for(const d of doorCentres){
      const z=d+dir*.387
      b.box(x,1.471,z,.099,.847,.761,silk)
      b.box(x+side*.053,1.452,z,.037,.811,.761,pearl)
      b.box(x,3.032,z,.093,.196,.756,silk)
      for(const e of sides)b.box(x,2.429,z+e*.339,.107,1.181,.083,silk)
      for(const s of sides){
        b.box(x-side*.026,2.403+s*.548,z,.139,.054,.629,inside(0x233c4d))
        b.box(x-side*.039,2.403,z+s*.302,.078,1.134,.05,inside(0x233c4d))
      }
      b.box(x+side*.053,3.021,z,.039,.159,.759,id===6?0x42c5b4:0x4ab6ce)
      b.box(x-side*.029,2.092,z-dir*.373,.095,2.118,.043,inside(rubber))
      b.box(x-side*.069,1.719,z-dir*.224,.091,.193,.041,rail)
      b.box(x-side*.052,1.245,z,.017,.041,.692,inside(0xf5bd4b))
    }
  })
}

function makeMesh(b,g,material){
  const mesh=new T.Mesh(g,material)
  mesh.layers.enable(4)
  b.add(mesh)
  return mesh
}
export class Train {
  constructor(w,path,dir,boardable=false) {
    this.root=new T.Group()
    this.root.name='Métro '+path.id+' · '+dir
    w.scene.add(this.root)
    this.path=path
    this.dir=dir
    this.cars=[]
    this.doors=[]
    const geometry=(key,bake)=>{
      key='train:'+path.id+':'+key
      if(!w.prototypes.has(key))w.prototypes.set(key,bake())
      return w.prototypes.get(key)
    }
    for(let i=-2;i<=2;i++){
      const group=new T.Group()
      this.root.add(group)
      this.cars.push(group)
      if(i===0&&boardable){
        makeMesh(group,geometry('inside',()=>carriage(w,path.id)),w.material)
        for(const side of sides)for(const e of sides){
          const g=geometry('door'+side+','+e,()=>pairedDoors(path.id,side,e))
          this.doors.push({side,e,mesh:makeMesh(group,g,w.material)})
        }
      }else{
        const end=Math.abs(i)===2?Math.sign(i):0
        const g=geometry('car'+end+':'+(end?dir:0),()=>exterior(w,path.id,dir,end))
        makeMesh(group,g,w.material)
      }
    }
  }
  place(d,open=0) {
    const {dir,path}=this
    for(let i=-2;i<=2;i++){
      const group=this.cars[i+2]
      const a=path.chord(d+dir*i*carLength,12.328,-dir*gauge)
      group.position.set(a.x,a.y,a.z)
      group.rotation.set(a.pitch*dir,a.yaw+(dir<0?PI:0),0,'YXZ')
    }
    // Both lines run on the right, with side platforms.
    for(const {side,e,mesh} of this.doors){
      const amount=side<0?open:0
      mesh.position.z=e*amount*.745
      mesh.position.x=-.113*amount
    }
  }
}
