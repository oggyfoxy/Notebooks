import { RailPath } from '../metro/path.js'
import { viaduct } from '../metro/viaduct.js'
import { stations } from '../metro/stations.js'
import { Metro } from '../metro/service.js'
import { bridges } from './bridges.js'
import { Model } from '../geometry.js'
import { World } from '../world.js'
import { eiffel,EIFFEL_SCALE } from '../landmarks/eiffel.js'
import { Survey,districtData } from './data.js'
import { ground } from './ground.js'
import { buildings } from './buildings.js'
import { streets } from './streets.js'
import { monuments } from './monuments.js'
import { DistrictTiles } from './stream.js'
import { skyLife } from '../sky.js'
import {sin, cos} from '../math.js'

function skyline(w){
  // A metre per world unit. Align the Champ de Mars axis to Pont d’Iéna.
  const x=1434.627,z=-491.43,y=3.884,yaw=.794,scale=1/EIFFEL_SCALE
  const coarse=new Model(),detail=new Model()
  eiffel({tile:(x,z,range)=>range?detail:coarse,solid(){},floor(){}})
  for(const [name,b,range] of [['tower',coarse,3200],['lace',detail,302]]){
    const g=b.geometry()
    if(b===coarse){
      const colors=g.attributes.paint.array
      for(let i=3;i<colors.length;i+=4)colors[i]=31
    }
    w.prototypes.set(name,g)
    w.put(name,null,x,y,z,yaw,scale,range,true)
  }
  for(const s of [-1,1])for(const a of [-1,1]){
    const xx=x+scale*7*(s*cos(yaw)+a*sin(yaw)),zz=z+scale*7*(a*cos(yaw)-s*sin(yaw))
    const base=w.survey.base(xx,zz)
    w.solid(xx,y+6.6,zz,24.7,17,24.7,yaw)
    if(base<y){
      w.tile(xx,zz,478).box(xx,base-.68,zz,25.9,2*(y-base)+1.4,25.9,0x10fdeacc,yaw)
    }
  }
  for(const [yy,width] of [[56.5,74],[116.5,42],[275,20]]){
    w.solid(x,y+yy,z,width,5.75,width,yaw,'deck')
  }
}

export async function district(renderer,atlas,group,progress) {
  const db=await districtData()
  await progress('Passy')
  const s=new Survey(db)
  const w=new World({scene:group,paint:renderer.paint,software:renderer.software},atlas,s)
  w.chunks=new DistrictTiles(w)
  w.rail={6:new RailPath(db,6),9:new RailPath(db,9)}
  ground(w,renderer)
  bridges(w,w.rail[6])
  viaduct(w,w.rail[6])
  await progress('Passy')
  buildings(w)
  stations(w)
  w.metro=new Metro(w)
  streets(w)
  monuments(w)
  skyline(w)
  skyLife(w)
  w.flush()
  return w
}
