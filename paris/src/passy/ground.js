import * as T from 'three'
import { Model } from '../geometry.js'
import { lawn,tiles,wallStone,sand } from '../atlas.js'
import { Water } from '../water.js'
import { waterLevel } from '../layout.js'
import { sin,cos,min,max,hypot,floor } from '../math.js'
import { forEdges,triangulate } from './data.js'

// All horizontal layers use the same piecewise planar terrain, including
// the white paint. Split along x, z, and the diagonal of each elevation cell.
function distance(poly,i,u,v) {return poly[i]*u+poly[i+1]*v}
function subdivide(poly,u,v,line){
  const before=[],after=[]
  let j=poly.length-2
  for(let i=0;i<poly.length;j=i,i+=2){
    const a=distance(poly,j,u,v)-line,b=distance(poly,i,u,v)-line
    if(a*b<0) {
      const t=a/(a-b)
      const x=poly[j]+t*(poly[i]-poly[j]),z=poly[j+1]+t*(poly[i+1]-poly[j+1])
      before.push(x,z);after.push(x,z)
    }
    if(b<=0)before.push(poly[i],poly[i+1])
    if(b>=0)after.push(poly[i],poly[i+1])
  }
  return [before,after]
}
// Clip out the open end of Passy station where the upper street turns
// into the stairs down to Square Alboni. The retaining walls close this cut.
function carve(w,poly,emit) {
  const frame=w.rail?.[6]
  if(!frame||Math.abs(poly[0]-793)>36||Math.abs(poly[1]+405)>41)return emit(poly)
  const {x,z,yaw}=frame.at(781)
  for(const [u,v,r] of [[cos(yaw),-sin(yaw),6.82],[-cos(yaw),sin(yaw),6.82],
    [sin(yaw),cos(yaw),15],[-sin(yaw),-cos(yaw),16]]){
    const [inside,outside]=subdivide(poly,u,v,x*u+z*v+r)
    if(outside.length>=6)emit(outside)
    if(inside.length<6)return
    poly=inside
  }
}
const axes=[[1,0],[0,1],[1,1]]
function split(poly,step,emit,level=0) {
  if(poly.length<6)return
  for(let k=level;k<3;k++){
    const [u,v]=axes[k]
    let low=Infinity,high=-Infinity
    for(let i=0;i<poly.length;i+=2){
      const d=distance(poly,i,u,v)
      low=min(low,d); high=max(high,d)
    }
    const a=floor((low+.00001)/step)
    const b=floor((high-.00001)/step)
    if(a>=b)continue
    for(const half of subdivide(poly,u,v,Math.ceil((a+b)*.5)*step))split(half,step,emit,k)
    return
  }
  emit(poly)
}

const asphalt=0x0f767b91, pavement=0x0edeebf3, light=0x0effedd2
const colors={yard:0x0fd5c8ae,road:asphalt,cycle:0x0f859e98,walk:pavement,isle:light,mixed:0x0dd7d8df,
  park:lawn,grass:0x0c8bcd5d,steps:0x0ee7dfce,separator:0xf1eddd,zebra:0xfff9ea,gate:0x0dc7c8c0}
const lift={yard:0,park:.028,grass:.023,road:.034,walk:.149,steps:.151,separator:.157,cycle:.05,
  zebra:.078,isle:.151,mixed:.083,gate:.16}
const BLOCK=84
export class Painter {
  constructor(w){
    this.w=w
    this.s=w.survey
    this.batches=new Map()
    this.count=0
  }
  batch(x,z){
    if(this.buffer)return this.buffer
    const key=floor(x/BLOCK)+floor(z/BLOCK)*64
    let m=this.batches.get(key)
    if(!m){m=new Model();this.batches.set(key,m)}
    return m
  }
  flush(range=0){
    for(const [,m] of this.batches){
      if(m.count)this.w.attach(new T.Mesh(m.geometry(),this.w.material),range,false)
    }
    this.batches.clear()
    this.count=0
  }
  polygon(poly,color,height){
    carve(this.w,poly,q=>this.surface(q,color,height))
  }
  surface(poly,color,height){
    const s=this.s,m=this.batch(poly[0],poly[1]),first=m.count
    const n=poly.length>>1
    for(let i=0;i<n;i++){
      const x=poly[2*i],z=poly[2*i+1]
      m.vertex(x,s.base(x,z)+height,z,0,1,0,color,1)
      if(i>=2)m.i.push(first,first+i,first+i-1)
    }
    this.count+=n
  }
  fill(rings,k,col=colors[k],h=lift[k]){
    const {flat,tri}=triangulate(rings)
    const step=this.s.db.step
    const emit=poly=>this.polygon(poly,col,h)
    for(let i=0;i<tri.length;i+=3){
      const a=tri[i]*2,b=tri[i+1]*2,c=tri[i+2]*2
      const poly=[flat[a]*.01,flat[a+1]*.01,flat[b]*.01,flat[b+1]*.01,flat[c]*.01,flat[c+1]*.01]
      split(poly,step,emit)
    }
  }
  curb(rings,river=false){
    for(const ring of rings)forEdges(ring,(x,z,xx,zz,len,yaw)=>{
      const m=this.batch(x,z)
      let last
      const count=Math.ceil(len/(river?1.4:2.33))
      for(let j=0;j<=count;j++) {
        const a=x+(xx-x)*(j/count),b=z+(zz-z)*(j/count)
        const y=this.s.base(a,b)+(river?.013:.15)
        const from=river?-5:y-.27
        if(last){
          const [px,py,pz,pl]=last
          m.face([[px,pl,pz],[a,from,b],[a,y,b],[px,py,pz]],river?wallStone:0xa2a1a1)
          if(!river){
            const dx=sin(yaw)*.173,dz=cos(yaw)*.173
            m.face([[px+dx,py+.017,pz+dz],[a+dx,y+.017,b+dz],[a,y+.017,b],[px,py+.017,pz]],0xede4d1)
          }
        }
        last=[a,y,b,from]
      }
    })
  }
  stripe(rings) {
    // Stripe perpendicular to the long axis, clipped to the actual surveyed
    // polygon. Some crossings are tapered or split by a refuge island.
    const ring=rings[0]
    let best=-1,nx=1,nz=0,width=0,from=0
    forEdges(ring,(x,z,xx,zz,len)=>{
      if(len<.1)return
      const u=(xx-x)/len,v=(zz-z)/len
      let l=Infinity,r=-Infinity,a=Infinity,b=-Infinity
      for(let i=0;i<ring.length;i+=2){
        const d=(ring[i]*u+ring[i+1]*v)*.01,e=(ring[i]*v-ring[i+1]*u)*.01
        l=min(l,d);r=max(r,d);a=min(a,e);b=max(b,e)
      }
      const score=(r-l)/(b-a+.01)
      if(score>best){best=score;nx=u;nz=v;from=l;width=r-l}
    })
    const count=max(1,Math.round(width/1.065))
    const {flat,tri}=triangulate(rings)
    for(let j=0;j<count;j++){
      const mid=from+width*(j+.5)/count
      for(let i=0;i<tri.length;i+=3){
        const a=tri[i]*2,b=tri[i+1]*2,c=tri[i+2]*2
        let p=[flat[a]*.01,flat[a+1]*.01,flat[b]*.01,flat[b+1]*.01,flat[c]*.01,flat[c+1]*.01]
        p=subdivide(p,nx,nz,mid-.257)[1]
        if(p.length<6)continue
        p=subdivide(p,nx,nz,mid+.257)[0]
        if(p.length>=6)split(p,this.s.db.step,q=>this.polygon(q,colors.zebra,lift.zebra))
      }
    }
  }
  strip(x,z,xx,zz,width,color,h){
    const l=hypot(xx-x,zz-z)
    if(l<.015)return
    const u=(zz-z)/l*width*.5,v=(x-xx)/l*width*.5
    split([x+u,z+v,xx+u,zz+v,xx-u,zz-v,x-u,z-v],this.s.db.step,p=>this.polygon(p,color,h))
  }
}

function highways(w,p) {
  const {db}=w.survey
  for(const [,ways,oneway,lanes,bridge,kind] of db.streets)for(const line of ways){
    if(bridge||kind==='service'||kind==='pedestrian')continue
    if(!lanes||lanes<2)continue
    forEdges(line,(x,z,xx,zz,len)=>{
      if(len<5)return
      for(let j=1.5;j<len-2.25;j+=5.82){
        const t=j/len,k=(j+2.274)/len
        const a=x+t*(xx-x),b=z+t*(zz-z)
        if(w.survey.kind(a,b)!=='road')continue
        p.strip(a,b,x+k*(xx-x),z+k*(zz-z),.115,0xeee8da,.059)
      }
    },true)
  }
  for(const [line,k,bridge] of db.paths){
    if(bridge)continue
    forEdges(line,(x,z,xx,zz,len)=>{
      const kind=w.survey.kind((x+xx)*.5,(z+zz)*.5)
      if(kind!=='yard'&&kind!=='grass'&&kind!=='park')return
      p.strip(x,z,xx,zz,k===1?2.45:1.886,k===2?tiles:k===1?0x0f7d8d85:sand,.053)
    },true)
  }
}
export function ground(w,renderer) {
  const p=new Painter(w),db=w.survey.db
  const channel=new Model()
  for(const poly of db.ground.river){
    const {flat,tri}=triangulate(poly)
    const first=channel.count
    for(let i=0;i<flat.length;i+=2)channel.vertex(flat[i]*.01,waterLevel,flat[i+1]*.01,0,1,0,0xffffff,1)
    for(let i=0;i<tri.length;i+=3)channel.i.push(first+tri[i],first+tri[i+2],first+tri[i+1])
    p.curb(poly,true)
  }
  renderer.water=new Water(renderer,channel.geometry(),w.scene,w.survey)
  // A light continuous terrain skin. The survey is cut around the river
  // offline, so ordinary city blocks share a single 13 × 13 vertex grid.
  const [west,north,east,south]=db.extent
  for(let x=west-72;x<east+72;x+=72)for(let z=north-72;z<south+72;z+=72){
    const banks=db.coast[[x,z]]
    if(banks){
      for(const part of banks)p.fill(part,'yard')
      continue
    }
    if(Math.abs(x+36-793)<70&&Math.abs(z+36+405)<70){
      for(let i=0;i<12;i++)for(let j=0;j<12;j++){
        const a=x+j*6,f=z+i*6
        p.polygon([a,f,a+6,f,a,f+6],colors.yard,0)
        p.polygon([a+6,f+6,a,f+6,a+6,f],colors.yard,0)
      }
      continue
    }
    const b=p.batch(x,z),start=b.count
    for(let i=0;i<13;i++)for(let j=0;j<13;j++){
      const a=x+j*6,f=z+i*6
      b.vertex(a,w.survey.base(a,f),f,0,1,0,colors.yard,1)
      const n=start+i*13+j
      if(i<12&&j<12)b.i.push(n,n+13,n+1,n+1,n+13,n+14)
    }
  }
  p.flush()
  for(const kind of ['park','grass','road','mixed','walk','isle','separator','steps','cycle','gate','zebra']){
    for(const poly of kind==='grass'?db.greens:db.ground[kind]){
      const reach=kind==='gate'||kind==='cycle'?99:kind==='zebra'?166:259
      w.chunks.shape(poly,reach,b=>{
        p.buffer=b
        if(kind==='zebra')p.stripe(poly)
        else p.fill(poly,kind)
        if(kind==='walk'||kind==='isle'||kind==='separator')p.curb(poly)
        p.buffer=null
      })
    }
  }
  highways(w,p)
  p.flush(152)
}
