import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
import {World} from '../src/world.js'
import {Survey} from '../src/passy/data.js'
import {buildings} from '../src/passy/buildings.js'
import {DistrictTiles} from '../src/passy/stream.js'
import {monuments} from '../src/passy/monuments.js'
import {streets} from '../src/passy/streets.js'

export const db=JSON.parse(inflateSync(fs.readFileSync(new URL('../public/data/passy.bin',import.meta.url))))
export const survey=new Survey(db)

export function createStreets() {
  const renderer={scene:{add(){}},paint:{id:5}}
  const w=new World(renderer,{draw:()=>[0,0,1,1]},survey)
  w.chunks=new DistrictTiles(w)
  buildings(w)
  streets(w)
  monuments(w)
  return w.physics
}
