import { PI, TAU, sin, cos } from './math.js'
import { lawn, road, pathStone, tiles, sand } from './atlas.js'
import { tree, topiary, shrub, hedge, meadow, flowers, boxwood } from './gardens.js'
import { lamp, bench, fence, planter, table, streetSign, pennants } from './furniture.js'
import { row,house } from './houses.js'
import { cafe } from './shops.js'
import { eiffel } from './landmarks/eiffel.js'

function simplify(side,z){ return side===1&&z===71.5 }
function garden(w,side,z0,z1) {
  const d=z1-z0,zc=(z1+z0)/2,x=11.46*side
  const b=w.tile(x,zc,112)
  w.floor(x,zc,14.46,d,lawn,.016)
  b.soft(4.278*side,.093,zc,.241,.179,d,.064,0xffdd9d)
  b.soft(18.63*side,.093,zc,.241,.179,d,.064,0xffdd9d)
  for(const z of [z0,z1])b.soft(x,.069,z,14.39,.148,.221,.057,0xffe6a8)
  for(const z of [z0+1.5,z1-1.5]) {
    if(simplify(side,z))continue
    shrub(w,5.87*side,z,1.116)
    shrub(w,7.23*side,z,.82,0,1)
  }
  for(const z of [z0+1.3,zc,z1-1.8]){
    const f=z===zc?1:0
    tree(w,16.57*side,z,w.r(.862,1.16),f)
    if(d>11||z!==zc)tree(w,23.903*side,z,1.123,1-f)
  }
  for(let i=0;i<5;i++) {
    shrub(w,18.05*side,z0+1+i*.231*d,w.r(.71,1.22),0,i%2)
  }
  for(const z of [z0+.5,z1-.5]) hedge(w,12.41*side,z,7.85,.85,.882)
  if(!(side>0&&z0===70)) meadow(w,x,zc,13.89,d-.26,Math.round(d*10))
}
export function champ(w) {
  eiffel(w)
  cafe(w)
  for(const s of [-1,1]){
    w.strip(27.5*s,-12,27.5*s,107,6)
    for(const [z,len] of [[9.55,32.9],[49.5,32],[86.6,29]]){
      row(w,40*s,z,-PI/2*s,len,14.4,{levels:[3,4,4],terrace:true})
    }
  }
  row(w,0,115,PI,54,12,{levels:[3,4],terrace:true})
  w.floor(0,49,53,119,sand,.004)
  w.floor(0,50,8.52,110,pathStone,.018)
  for(const s of [-1,1]) {
    w.floor(4.066*s,51,.14,107,0xd78f55,.022)
    w.floor(3.84*s,51,.087,107,0xffe18c,.022)
    for(const [z0,z1] of [[15,29],[34,47],[52,65],[70,92]]) garden(w,s,z0,z1)
    for(const z of [16,28,35,46,53,64]) {
      lamp(w,s*4.83,z)
      topiary(w,s*8.46,z,1.01)
    }
    for(const z of [21.5,40.5,57.7]) {
      bench(w,s*5.31,z,-s*PI/2)
      boxwood(w,s*5.04,z-2.733,1.153,2.073)
      boxwood(w,s*5.04,z+2.733,1.153,2.073)
      tree(w,s*10,z,w.r(1.05,1.229),s===1&&z===40.5?2:0)
    }
    for(const z of [-8,1,7]) {
      tree(w,s*17,z,w.r(.962,1.205),z===1?1:0)
      shrub(w,s*16,z+2,.98,0,1)
      lamp(w,s*12,z)
    }
    for(const z of [95.3,100.63])lamp(w,s*5.7,z,0,true)
    for(const z of [72.1,83.7]) {
      lamp(w,s*4.756,s<0?z-1.4:z)
    }
    boxwood(w,s*4.977,80.39,1.286,4.939)
    flowers(w,s*6.28,80.21,1.24,5.466,37,.116,[1,3,2,4,0])
    hedge(w,s*7.303,80.111,1.28,5.694,.84)
    boxwood(w,s*5.057,73.513,1.317,1.74)
    bench(w,s*5.045,76.086,-s*PI/2)
    for(const z of [85.562,90.23]){
      tree(w,9*s,z,w.r(.923,1.23),s===-1?1:0)
      topiary(w,5.3*s,z)
    }
    fence(w,8*s,86.2,8*s,91.64)
  }
  tree(w,-7.577,77.16,1.22,2)
  tree(w,-11.8,73.162,1.417,1)
  tree(w,-8.13,71.77,.948,0)
  shrub(w,-6.62,74.53,.81)
  shrub(w,-6.80,76.32,.721,0,1)
  shrub(w,-6.44,77.28,1.117)
  boxwood(w,-5.27,70.683,1.38,1.63)
  streetSign(w,-5.24,75.16,.515,'CHAMP DE MARS','7')
  for(const s of [-1,1]) {
    w.floor(s*16,31.5,22,4.63,pathStone,.01)
    w.floor(s*16,49.5,22,4.63,pathStone,.01)
    w.floor(s*16,67.5,22,4.63,pathStone,.01)
  }
}
