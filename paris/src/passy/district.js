import * as T from 'three'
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

function skyline(w){
  // The actual tower is east of this map. Use the same model at full scale.
  const coarse=new Model(),detail=new Model()
  eiffel({tile:(x,z,range)=>range?detail:coarse,solid(){},floor(){}})
  const g=coarse.geometry()
  const colors=g.attributes.paint.array
  for(let i=3;i<colors.length;i+=4)colors[i]=31
  const mesh=new T.Mesh(g,w.material)
  mesh.scale.setScalar(1/EIFFEL_SCALE)
  mesh.position.set(1434.63,3.54,-491.43)
  mesh.rotation.y=.664
  mesh.layers.enable(4)
  if(w.software)mesh.layers.set(3)
  w.scene.add(mesh)
}

export async function district(renderer,atlas,group,progress) {
  const db=await districtData()
  await progress('Passy')
  const s=new Survey(db)
  const w=new World({scene:group,paint:renderer.paint,software:renderer.software},atlas,s)
  w.chunks=new DistrictTiles(w)
  ground(w,renderer)
  await progress('Passy')
  buildings(w)
  streets(w)
  monuments(w)
  skyline(w)
  skyLife(w)
  w.flush()
  return w
}
