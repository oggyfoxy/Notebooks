import { PI, random, min, max, cos, sin } from './math.js'
import { Scenery } from './geometry.js'
import { pathStone, lawn, road, tiles } from './atlas.js'
import { Physics } from './physics.js'

export class World extends Scenery {
  constructor(renderer,atlas,survey=null) {
    super(renderer.scene,renderer.paint)
    this.software=renderer.software
    this.atlas=atlas
    this.survey=survey
    this.physics=new Physics(survey)
    this.r=random(1234)
    this.updates=[]
    this.roads=[]
    this.blocks=[]
    this.coins=[]
    this.cards=[]
    this.pads=[]
    this.decor=[]
  }
  solid(x,y,z,w,h,d,yaw=0,kind='wall') {
    return this.physics.box(x,y,z,w,h,d,yaw,kind)
  }
  floor(x,z,w,d,col=pathStone,y=0,yaw=0) {
    this.tile(x,z,0,this.material,false).panel(x,y,z,w,d,col,null,[-PI/2,yaw,0,'YXZ'])
  }
  strip(x1,z1,x2,z2,width,col=road,y=.008) {
    const dx=x2-x1,dz=z2-z1,yaw=Math.atan2(dx,dz)
    this.floor((x1+x2)/2,(z1+z2)/2,width,Math.hypot(dx,dz),col,y,yaw)
    this.roads.push({x1,z1,x2,z2,width,col})
  }
  coin(x,y,z) {
    this.coins.push({x,y,z,id:this.coins.length})
  }
  line(x,z,xx,zz,n,y=1) {
    for(let i=0;i<n;i++) {
      const t=i/max(1,n-1)
      this.coin(x+(xx-x)*t,y,z+(zz-z)*t)
    }
  }
  update(time,dt,player) { for(const f of this.updates) f(time,dt,player) }
}
