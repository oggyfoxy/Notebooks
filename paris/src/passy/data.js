import { unzlibSync, strFromU8 } from 'fflate'
import { Earcut } from 'three/src/extras/Earcut.js'
import { clamp, floor, hypot, min, max } from '../math.js'

export const passyURL='./data/passy.bin'
export const districtPlaces=[
  {id:'assomption',tag:'Rue de l’Assomption',x:-389.8,z:-88.2,aim:[-433,-108],pitch:.023,arr:'16ᵉ'},
  {id:'passy',tag:'Rue de Passy',x:200,z:-455,aim:[285,-435],pitch:.015,arr:'16ᵉ'},
  {id:'mozart',tag:'Avenue Mozart',x:-367,z:-165,aim:[-325,-215],pitch:.01,arr:'16ᵉ'},
  {id:'muette',tag:'La Muette',x:-20,z:-485,aim:[-92,-490],pitch:.021,arr:'16ᵉ'},
  {id:'jasmin',tag:'Jasmin',x:-508,z:155,aim:[-472,65],pitch:.013,arr:'16ᵉ'},
  {id:'ranelagh',tag:'Jardin du Ranelagh',x:-485,z:-540,aim:[-322,-508],pitch:.012,arr:'16ᵉ'},
  {id:'radio',tag:'Maison de la Radio',x:78,z:118,aim:[236,137],pitch:-.081,arr:'16ᵉ'},
  {id:'eglise',tag:'Église de l’Assomption',x:-660,z:-198,aim:[-617,-207],pitch:-.232,arr:'16ᵉ'},
  {id:'passy6',tag:'Métro Passy',x:800.64,z:-409.6,aim:[817,-383],pitch:.273,arr:'16ᵉ'},
  {id:'pontbirhakeim',tag:'Pont de Bir-Hakeim',x:922.42,z:-223.98,aim:[1434.627,-491.43],pitch:-.162,arr:'16ᵉ'},
  {id:'birhakeim',tag:'Bir-Hakeim',x:1027.23,z:-55.95,aim:[1034,-31],pitch:-.171,arr:'15ᵉ'},
  {id:'toureiffel',tag:'Tour Eiffel',x:1244.816,z:-690.623,aim:[1434.627,-491.43],pitch:-.377,arr:'7ᵉ'},
  {id:'chaillot',tag:'Palais de Chaillot',x:956,z:-940,aim:[1434.627,-491.43],pitch:-.132,arr:'16ᵉ'}
]
export async function districtData() {
  const res=await fetch(passyURL)
  if(!res.ok)throw new Error('Données géographiques HTTP '+res.status)
  return JSON.parse(strFromU8(unzlibSync(new Uint8Array(await res.arrayBuffer()))))
}
export function longitudeLatitude(data,x,z){
  const u=x*.001,v=z*.001
  const p=[1,u,v,u*v,u*u,v*v]
  return [0,1].map(j=>data.fit.reduce((acc,row,i)=>acc+row[j]*p[i],0))
}
export function streetView(data,x,z,yaw,pitch){
  const [lon,lat]=longitudeLatitude(data,x,z)
  // CC49 grid north is slightly west of true north at this longitude.
  const heading=((360-yaw*180/Math.PI+(lon-3)*.75471)%360+360)%360
  return 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat.toFixed(7)+'%2C'+lon.toFixed(7)+
    '&heading='+heading.toFixed(1)+'&pitch='+clamp(-pitch*180/Math.PI,-60,60).toFixed(1)+'&fov=82'
}
export function triangulate(rings){
  const flat=rings[0].slice(),holes=[]
  for(let i=1;i<rings.length;i++) {
    holes.push(flat.length>>1)
    flat.push(...rings[i])
  }
  return {flat,tri:Earcut.triangulate(flat,holes)}
}
export function boxOf(ring) {
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
  for(let i=0;i<ring.length;i+=2){
    a=min(a,ring[i]); b=min(b,ring[i+1])
    c=max(c,ring[i]); d=max(d,ring[i+1])
  }
  return [a*.01,b*.01,c*.01,d*.01]
}
export function inRing(x,z,ring) {
  let hit=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const zi=ring[i+1],zj=ring[j+1]
    if((zi>z)!==(zj>z) && x<(ring[j]-ring[i])*(z-zi)/(zj-zi)+ring[i])hit=!hit
  }
  return hit
}
export function inArea(x,z,rings) {
  if(!inRing(x*100,z*100,rings[0]))return false
  for(let i=1;i<rings.length;i++)if(inRing(x*100,z*100,rings[i]))return false
  return true
}
export function closest(x,z,line) {
  let best=Infinity,px,pz,yaw
  for(let i=2;i<line.length;i+=2) {
    const a=line[i-2]*.01,b=line[i-1]*.01
    const dx=line[i]*.01-a,dz=line[i+1]*.01-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
    const qx=a+t*dx,qz=b+t*dz
    const d=(qx-x)**2+(qz-z)**2
    if(d<best){best=d;px=qx;pz=qz;yaw=Math.atan2(dx,dz)}
  }
  return {x:px,z:pz,d:Math.sqrt(best),yaw}
}
export function forEdges(ring,fn,open=false){
  const end=ring.length-(open?2:0)
  for(let i=0;i<end;i+=2){
    const x=ring[i]*.01,z=ring[i+1]*.01
    const nx=ring[(i+2)%ring.length]*.01,nz=ring[(i+3)%ring.length]*.01
    const dx=nx-x,dz=nz-z
    fn(x,z,nx,nz,hypot(dx,dz),Math.atan2(-dz,dx),i>>1)
  }
}
export class CellIndex {
  constructor(size=21){
    this.size=size
    this.tiles=new Map()
    this.empty=[]
  }
  key(x,z){return floor(x/this.size)+floor(z/this.size)*1024}
  insert(bounds,v,pad=0){
    const [x,z,u,w]=bounds
    for(let i=floor((x-pad)/this.size);i<=floor((u+pad)/this.size);i++)
      for(let j=floor((z-pad)/this.size);j<=floor((w+pad)/this.size);j++){
        const key=i+1024*j
        if(!this.tiles.has(key))this.tiles.set(key,[])
        this.tiles.get(key).push(v)
      }
  }
  near(x,z){return this.tiles.get(this.key(x,z))||this.empty}
}

export class Survey {
  constructor(db){
    this.db=db
    const [west,north,east,south]=db.bounds
    this.bounds={west,north,east,south}
    this.startX=db.extent[0]
    this.startZ=db.extent[1]
    this.nx=(db.extent[2]-this.startX)/db.step+1
    this.nz=(db.extent[3]-this.startZ)/db.step+1
    this.heights=Int16Array.from(db.heights)
    this.decks=[]
    this.surface=new CellIndex()
    this.roofs=new CellIndex()
    this.roads=new CellIndex(48)
    this.ways=new CellIndex(42)
    for(const k of ['isle','walk','steps','separator','mixed','road','river','park']){
      for(const poly of db.ground[k])this.surface.insert(boxOf(poly[0]),[k,poly])
    }
    for(const polygon of db.greens)this.surface.insert(boxOf(polygon[0]),['grass',polygon])
    // Three ground-floor station entrance volumes are replaced with the
    // detailed access stairs under the line 6 viaduct.
    this.stationBuildings=new Set()
    for(const b of db.buildings) {
      const box=boxOf(b[0][0])
      const [x,z,u,v]=box
      if(db.rail&&b[2]===1&&b[5]===411&&x>1000&&z>-55&&closest((x+u)/2,(z+v)/2,db.rail[6].points).d<1){
        this.stationBuildings.add(b)
      }else this.roofs.insert(box,b)
    }
    for(const [i,[name,lines]] of db.axes.entries())for(const line of lines)
      this.roads.insert(boxOf(line),{line,name,i},76)
    for(const [name,lines,oneway,lanes,bridge,kind] of db.streets)for(const line of lines)
      this.ways.insert(boxOf(line),{line,name,oneway,lanes,bridge,kind},28)
    this.terrain=(x,z)=>{
      const deck=this.bridge(x,z)
      if(deck)return deck.y
      const kind=this.kind(x,z)
      if(kind==='river')return -4.03
      return this.base(x,z)+this.offset(kind)
    }
  }
  bridge(x,z){
    for(const deck of this.decks){
      const point=deck(x,z)
      if(point)return point
    }
  }
  base(x,z) {
    // Match the altitude of the two rendered triangles of every survey cell.
    const a=clamp((x-this.startX)/this.db.step,0,this.nx-1.00001)
    const b=clamp((z-this.startZ)/this.db.step,0,this.nz-1.00001)
    const i=floor(a),j=floor(b),u=a-i,v=b-j
    const k=j*this.nx+i,r=k+this.nx,h=this.heights
    return .01*(u+v<=1?h[k]*(1-u-v)+h[k+1]*u+h[r]*v:
      h[r+1]*(u+v-1)+h[r]*(1-u)+h[k+1]*(1-v))
  }
  kind(x,z) {
    for(const [type,poly] of this.surface.near(x,z)){
      if(inArea(x,z,poly))return type
    }
    return 'yard'
  }
  offset(kind) {
    return kind==='walk'||kind==='isle'||kind==='steps'||kind==='separator'?.161:
      kind==='road'?.038:kind==='mixed'?.092:kind==='grass'||kind==='park'?.051:.008
  }
  roof(x,z,cap) {
    let h=-Infinity
    for(const b of this.roofs.near(x,z))if(b[1]*.01<=cap&&b[1]*.01>h&&inArea(x,z,b[0]))h=b[1]*.01
    return h
  }
  nearStreet(x,z,osm=false,preferMain=false) {
    let best=Infinity,road=null
    for(const way of (osm?this.ways:this.roads).near(x,z)){
      const q=closest(x,z,way.line)
      const score=q.d-((way.i<3&&preferMain&&q.d<12)?3.1:0)
      if(score<best){best=score;road={...way,...q}}
    }
    return road
  }
  streetName(x,z) {
    const deck=this.bridge(x,z)
    if(deck)return deck.name
    if(hypot(x-1434.63,z+491.43)<117)return 'Tour Eiffel'
    if(hypot(x-795,z+401)<14)return 'Métro Passy'
    if(hypot(x-1028,z+40)<21)return 'Bir-Hakeim'
    if(hypot(x-959,z+951)<73)return 'Palais de Chaillot'
    const q=this.nearStreet(x,z,false,true)
    if(q&&q.d<34)return q.name
    if(this.kind(x,z)==='river')return 'La Seine'
    if(x<-330&&z<-415)return 'Jardin du Ranelagh'
    if(x>715&&z< -682)return 'Jardins du Trocadéro'
    if(x>1445&&z< -165)return 'Champ de Mars'
    if(x+z>875)return 'Grenelle'
    if(z>320)return 'Auteuil'
    return 'Passy'
  }
}
