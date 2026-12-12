import * as T from 'three'
import { PI, TAU, sin, cos, min, max, abs, mix } from './math.js'

// The low three bytes hold the paint swatch. The high byte selects a surface
// response, so a single chunk can include stone, glass, gilding and foliage.
export const enamel = c => c | 0x1000000
export const gold = c => c | 0x2000000
export const lit = c => c | 0x3000000
export const glow = c => c | 0x4000000
export const leaf = c => c | 0x5000000
export const pane = c => c | 0x6000000
export const skyPaint = c => c | 0x7000000
export const noShade = c => c | 0x8000000
export const ribbon = c => c | 0x9000000
export const cloth = c => c | 0xa000000
let lowDetail=false
export function optimizeGeometry(yes) {lowDetail=yes}
const cache = new Map()
const mat = new T.Matrix4(), rotQ = new T.Quaternion(), euler = new T.Euler()
const normalMat = new T.Matrix3(), norm = new T.Vector3(), vec = new T.Vector3()
const axis = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3()
function shape(key, make) {
  let g = cache.get(key)
  if (!g) { g = make(); cache.set(key, g) }
  return g
}
function transform(x, y, z, w, h, d, rot) {
  if (!rot) rotQ.identity()
  else if (typeof rot === 'number') rotQ.setFromAxisAngle(axis, rot)
  else if (rot.isQuaternion) rotQ.copy(rot)
  else rotQ.setFromEuler(euler.set(...rot))
  return mat.makeRotationFromQuaternion(rotQ).scale(vec.set(w,h,d)).setPosition(x,y,z)
}

export class Model {
  constructor() {
    this.p = []
    this.n = []
    this.c = []
    this.t = []
    this.i = []
    this.frame = new T.Matrix4()
  }
  get count() { return this.p.length / 3 }
  // Local coordinates for a facade, a table setting, a landmark, etc.
  at(x, y, z, rot, build, scale = 1) {
    const previous = this.frame
    this.frame = new T.Matrix4().multiplyMatrices(previous,transform(x,y,z,scale,scale,scale,rot))
    build(this)
    this.frame = previous
    return this
  }
  point(x,y,z) { return new T.Vector3(x,y,z).applyMatrix4(this.frame).toArray() }
  vertex(x, y, z, nx, ny, nz, color, ao, u=-1, v=-1) {
    this.p.push(x,y,z)
    this.n.push(Math.round(nx*127),Math.round(ny*127),Math.round(nz*127))
    this.c.push(min(255,Math.round((color >> 16 & 255) * ao)),
      min(255,Math.round((color >> 8 & 255) * ao)),min(255,Math.round((color & 255) * ao)),color >>> 24)
    this.t.push(u,v)
  }
  add(g,x,y,z,w,h,d,color,rot,gradient=0,uv=null) {
    const m = transform(x,y,z,w,h,d,rot).premultiply(this.frame)
    const nm = normalMat.getNormalMatrix(m)
    const start=this.count, p=g.attributes.position.array, n=g.attributes.normal.array
    const t=uv && g.attributes.uv.array
    for (let k=0, j=0; k<p.length; k+=3,j+=2) {
      vec.fromArray(p,k).applyMatrix4(m)
      norm.fromArray(n,k).applyNormalMatrix(nm)
      const ao = 1 - gradient * (0.5-p[k+1])
      this.vertex(vec.x,vec.y,vec.z,norm.x,norm.y,norm.z,color,ao,
        t ? mix(uv[0],uv[2],t[j]) : -1,t ? mix(uv[1],uv[3],t[j+1]) : -1)
    }
    if (g.index) {
      const idx=g.index.array
      for (let k=0; k<idx.length; k++) this.i.push(start+idx[k])
    } else for(let k=0; k<p.length/3; k++) this.i.push(start+k)
    return this
  }
  box(x,y,z,w,h,d,col,rot,gradient=0.045) {
    return this.add(shape('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,col,rot,gradient)
  }
  // Rounded chamfers, with one continuous normal around each bevel.
  soft(x,y,z,w,h,d,r,col,rot,gradient=0.05,segments=1) {
    if(lowDetail)segments=1
    r = min(w*0.499,h*0.499,d*0.499,r)
    const g=shape('soft'+segments,()=>new T.BoxGeometry(1,1,1,segments*2+1,segments*2+1,segments*2+1))
    const m=transform(x,y,z,1,1,1,rot).premultiply(this.frame)
    const nm=normalMat.getNormalMatrix(m)
    const start=this.count, p=g.attributes.position.array, idx=g.index.array
    const inner=0.5/(segments*2+1)+0.00001
    for (let k=0;k<p.length;k+=3) {
      const sx=Math.sign(p[k]), sy=Math.sign(p[k+1]), sz=Math.sign(p[k+2])
      norm.set(sx*max(0,abs(p[k])-inner),sy*max(0,abs(p[k+1])-inner),sz*max(0,abs(p[k+2])-inner)).normalize()
      vec.set(sx*(w/2-r)+norm.x*r,sy*(h/2-r)+norm.y*r,sz*(d/2-r)+norm.z*r)
      const ao=1-gradient*(0.5-vec.y/h)
      vec.applyMatrix4(m)
      norm.applyNormalMatrix(nm)
      this.vertex(vec.x,vec.y,vec.z,norm.x,norm.y,norm.z,col,ao)
    }
    for (let k=0;k<idx.length;k++) this.i.push(start+idx[k])
    return this
  }
  ball(x,y,z,rx,ry,rz,col,n=10,rot,gradient=0.12) {
    if(lowDetail)n=max(5,Math.round(n*.69))
    return this.add(shape('s'+n+lowDetail,()=>new T.SphereGeometry(0.5,n,max(lowDetail?3:4,Math.round(n*0.62)))),
      x,y,z,rx*2,ry*2,rz*2,col,rot,gradient)
  }
  sphere(x,y,z,r,col,n=10) { return this.ball(x,y,z,r,r,r,col,n) }
  cyl(x,y,z,top,bottom,h,col,n=12,rot,gradient=0.06) {
    if(lowDetail)n=max(5,Math.round(n*.68))
    const g=shape('c'+n+'_'+top+'_'+bottom,()=>new T.CylinderGeometry(top,bottom,1,n))
    return this.add(g,x,y,z,1,h,1,col,rot,gradient)
  }
  // Swept round or rectangular bar between two points.
  bar(a,b,width,col,depth=width,sides=0) {
    v1.fromArray(a)
    v2.fromArray(b).sub(v1)
    const h=v2.length()
    if(h<1e-6) return this
    v1.addScaledVector(v2,0.5)
    rotQ.setFromUnitVectors(axis,v2.normalize())
    if (lowDetail&&sides)sides=5
    if (sides) return this.add(shape('b'+sides,()=>new T.CylinderGeometry(.5,.5,1,sides)),v1.x,v1.y,v1.z,width,h,depth,col,rotQ,0)
    return this.box(v1.x,v1.y,v1.z,width,h,depth,col,rotQ,0)
  }
  rod(a,b,r,col,n=8) { return this.bar(a,b,r*2,col,r*2,n) }
  tube(points,r,col,n=7,steps=0,closed=false) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
    return this.add(new T.TubeGeometry(curve,steps || (points.length-1)*3,r,n,closed),0,0,0,1,1,1,col)
  }
  ring(x,y,z,r,t,col,rot=[-PI/2,0,0],n=24,m=6,arc=TAU) {
    if(lowDetail){n=max(6,Math.round(n*.71));m=4}
    const g=shape('r'+[n,m,arc,t/r],()=>new T.TorusGeometry(1,t/r,m,n,arc))
    return this.add(g,x,y,z,r,r,r,col,rot)
  }
  lathe(x,y,z,profile,col,n=24,rot) {
    const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
    return this.add(g,x,y,z,1,1,1,col,rot)
  }
  face(points,col,uv,ao=1) {
    const start=this.count
    const a=points[0], b=points[1], c=points[2]
    norm.fromArray(b).sub(vec.fromArray(a)).cross(v1.fromArray(c).sub(vec)).normalize().transformDirection(this.frame)
    for (let i=0;i<points.length;i++) {
      vec.fromArray(points[i]).applyMatrix4(this.frame)
      this.vertex(vec.x,vec.y,vec.z,norm.x,norm.y,norm.z,col,Array.isArray(ao)?ao[i]:ao,
        uv ? uv[(i===1 || i===2) ? 2 : 0] : -1,uv ? uv[i>1?3:1] : -1)
    }
    for (let i=1;i<points.length-1;i++) this.i.push(start,start+i,start+i+1)
    return this
  }
  panel(x,y,z,w,h,col,uv,rot) {
    return this.add(shape('panel',()=>new T.PlaneGeometry()),x,y,z,w,h,1,col,rot,0,uv)
  }
  // A rectangular roof or chamfered plinth with four sloping sides.
  taper(x,y,z,bw,bd,tw,td,h,col,top=col) {
    const base=[],cap=[]
    for(const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]]) {
      base.push([x+a*bw/2,y,z+b*bd/2])
      cap.push([x+a*tw/2,y+h,z+b*td/2])
    }
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      this.face([base[i],base[j],cap[j],cap[i]],col,null,[.86,.86,1,1])
    }
    this.face(cap,top)
    this.face(base.reverse(),col,null,.8)
    return this
  }
  extrude(path,z,d,col,bevel=0,curves=14) {
    const opts={depth:d,bevelEnabled:bevel>0,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel,curveSegments:curves}
    return this.add(new T.ExtrudeGeometry(path,opts),0,0,z-d*.5,1,1,1,col)
  }
  // Indices remain 16-bit when possible. A scene uses spatially batched
  // models for unique objects and instancing for the repeated ones.
  geometry() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
    g.setAttribute('paint',new T.Uint8BufferAttribute(this.c,4,true))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.t,2))
    g.setIndex(this.i)
    g.computeBoundingSphere()
    return g
  }
}
export function model(build) {
  const b=new Model()
  build(b)
  return b.geometry()
}

export const TILE=32
export const cellID=(x,z)=>Math.floor(x/TILE)+Math.floor(z/TILE)*128
export class Scenery {
  constructor(scene,material) {
    this.scene=scene
    this.material=material
    this.batches=new Map()
    this.prototypes=new Map()
    this.instances=new Map()
    this.items=[]
  }
  tile(x,z,range=0,material=this.material,shadow=true) {
    const key=[cellID(x,z),range,material.id,+shadow].join(':')
    let batch=this.batches.get(key)
    if(!batch) {
      batch={b:new Model(),range,material,shadow}
      this.batches.set(key,batch)
    }
    return batch.b
  }
  put(key,build,x,y,z,yaw=0,scale=1,range=0,shadow=true,material=this.material) {
    if(!this.prototypes.has(key)) this.prototypes.set(key,model(build))
    const cluster=this.survey?2:1
    const loc=range?cellID(x/cluster,z/cluster):cellID(x/2,z/2)
    const id=[key,loc,range,material.id,+shadow].join(':')
    if(!this.instances.has(id)) this.instances.set(id,{key,range,matrices:[],material,shadow})
    const inst=this.instances.get(id)
    const [w,h,d]=Array.isArray(scale)?scale:[scale,scale,scale]
    inst.matrices.push(transform(x,y,z,w,h,d,yaw).clone())
  }
  attach(mesh,range,shadow=true) {
    if(this.software)mesh.layers.set(3)
    if(shadow)mesh.layers.enable(1)
    if(shadow&&(!range||range>=140))mesh.layers.enable(5)
    if(!range||range>65)mesh.layers.enable(4)
    {
      if(!mesh.boundingSphere && mesh.isInstancedMesh) mesh.computeBoundingSphere()
      const s=mesh.boundingSphere||mesh.geometry.boundingSphere
      this.items.push({mesh,range,center:s.center,radius:s.radius})
    }
    this.scene.add(mesh)
    return mesh
  }
  flush() {
    for(const {b,range,material,shadow} of this.batches.values()) {
      if(b.count) this.attach(new T.Mesh(b.geometry(),material),range,shadow)
    }
    this.batches.clear()
    for(const {key,matrices,material,shadow,range} of this.instances.values()) {
      const g=this.prototypes.get(key)
      const mesh=new T.InstancedMesh(g,material,matrices.length)
      for(let i=0;i<matrices.length;i++) mesh.setMatrixAt(i,matrices[i])
      this.attach(mesh,range,shadow)
    }
    this.instances.clear()
  }
  cull(eye) {
    for (const {mesh,range,center,radius} of this.items) {
      const d=center.distanceToSquared(eye)
      const far=this.software?115:255
      const end=range||far
      const reach=this.software&&range&&range<600?Math.min(far,range*(range<115?.54:.89)):end
      mesh.visible=d<(reach+radius)**2
    }
  }
}
