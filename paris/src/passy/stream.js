import * as T from 'three'
import { Model } from '../geometry.js'
import { boxOf } from './data.js'

// Keep the survey and collision index resident. Only build ornamental
// geometry inside a moving radius around the player or the free camera.
export class DistrictTiles {
  constructor(w){
    this.world=w
    this.tiles=new Map()
    this.previous=new T.Vector3(Infinity,0,0)
    this.pending=[]
    this.active=0
  }
  put(x,z,reach,build,pad=0,shadow=true) {
    const size=reach>151?72:reach>78?48:32
    const ix=Math.floor(x/size),iz=Math.floor(z/size)
    const key=[ix,iz,reach,shadow,Math.floor(pad/55)].join('/')
    let cell=this.tiles.get(key)
    if(!cell){
      const adjusted=this.world.software?reach*.61:reach
      cell={x:(ix+.5)*size,z:(iz+.5)*size,reach:adjusted,margin:size*.71,shadow,draw:[],mesh:null}
      this.tiles.set(key,cell)
    }
    cell.draw.push(build)
    cell.margin=Math.max(cell.margin,Math.hypot(cell.x-x,cell.z-z)+pad)
  }
  shape(poly,reach,build) {
    const [x,z,u,v]=boxOf(poly[0])
    this.put((x+u)*.5,(z+v)*.5,reach,build,Math.hypot(u-x,v-z)*.5,false)
  }
  build(cell) {
    const b=new Model()
    for(const fn of cell.draw)fn(b)
    if(!b.count){cell.empty=true;return}
    const mesh=cell.mesh=new T.Mesh(b.geometry(),this.world.material)
    if(this.world.software)mesh.layers.set(3)
    if(cell.shadow)mesh.layers.enable(1)
    if(cell.reach>65)mesh.layers.enable(4)
    this.world.scene.add(mesh)
    this.active++
  }
  update(eye) {
    const d2=this.previous.distanceToSquared(eye)
    if(d2>25){
      this.pending.length=0
      this.previous.copy(eye)
      for(const cell of this.tiles.values()){
        if(cell.empty)continue
        const reach=cell.reach+cell.margin
        const d=(eye.x-cell.x)**2+(eye.z-cell.z)**2
        if(cell.mesh){
          if(d>(reach+78)**2){
            cell.mesh.removeFromParent()
            cell.mesh.geometry.dispose()
            cell.mesh=null
            this.active--
          }else cell.mesh.visible=d<(reach+12)**2
        }else if(d<(reach+5)**2){
          cell.priority=Math.sqrt(d)-reach
          this.pending.push(cell)
        }
      }
      this.pending.sort((a,b)=>b.priority-a.priority)
    }
    // Teleports can load several blocks at once. Walking never has to wait
    // for the whole ring to be constructed on a single frame.
    const end=d2>1600?Infinity:performance.now()+4
    while(this.pending.length&&performance.now()<end)this.build(this.pending.pop())
  }
}
