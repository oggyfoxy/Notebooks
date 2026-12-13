import test from 'node:test'
import assert from 'node:assert/strict'
import {db,survey,createStreets} from './survey.js'
import {summon,drive,parkingExit,vehicle,separation} from '../src/car/physics.js'
import {districtPlaces} from '../src/passy/data.js'
import {sample,river} from '../src/layout.js'
import {Physics} from '../src/physics.js'
const w={survey,physics:createStreets()}
const start=(index=0)=>{
  const p=districtPlaces[index]
  return summon(w,{...p,facing:Math.atan2(p.aim[0]-p.x,p.aim[1]-p.z)})
}
const advance=(v,frames,keys={z:-1,x:0},world=w)=>{
  for(let i=0;i<frames;i++)drive(v,world,keys,1/60)
}
test('A car can be called and parked near every street destination',()=>{
  for(let i=0;i<districtPlaces.length;i++){
    const v=start(i)
    assert.ok(v,districtPlaces[i].tag)
    assert.ok(parkingExit(w,v),districtPlaces[i].tag)
  }
})
test('Straight keys follow the gentle bends on all three original streets',()=>{
  for(let i=0;i<3;i++){
    const v=start(i)
    advance(v,600)
    assert.ok(v.km>.217,districtPlaces[i].tag)
    assert.ok(v.speed>24)
    assert.equal(survey.nearStreet(v.x,v.z,false,true).name,districtPlaces[i].tag)
    advance(v,63,{x:0,z:0,held:true})
    assert.equal(Math.abs(v.speed),0)
    assert.ok(parkingExit(w,v))
    advance(v,30,{x:0,z:1})
    assert.ok(v.speed<0)
  }
})
test('A single drive connects Assomption, Mozart, La Muette and Rue de Passy',()=>{
  const v=start()
  const points=l=>Array.from({length:l.length/2},(_,i)=>[l[i*2]/100,l[i*2+1]/100])
  const route=[...points(db.axes[1][1][2]).slice(0,8).reverse(),[-29.29,-484.18],...points(db.axes[2][1][0]).reverse()]
  for(const [x,z] of route){
    const dist=()=>Math.hypot(x-v.x,z-v.z)
    // A simple steering test. Slow for the turns at the two junctions.
    for(let i=0;i<2000&&dist()>5.24;i++){
      const delta=Math.atan2(x-v.x,z-v.z)-v.yaw
      drive(v,w,{x:-Math.max(-1,Math.min(1,Math.sin(delta)*2.7)),z:v.speed>7.5?.18:-1},1/60,
        ()=>assert.fail('Impact at '+[v.x,v.z]))
    }
    assert.ok(dist()<=5.24,'Could not reach '+[x,z])
  }
  assert.ok(v.km>1.3)
})
test('A fast car stops at a thin wall, also at low frame rates',()=>{
  const physics=new Physics()
  const v=vehicle(0,47,0,physics.terrain(0,47))
  const wall=physics.box(0,1,55,18,2,.087)
  v.speed=20
  for(let i=0;i<9;i++)drive(v,{physics},{x:0,z:-1},.119)
  assert.ok(v.z<53.2)
  assert.equal(separation(v.x,v.z,1,0,wall),null)
  physics.removeBox(wall)
  assert.ok(!physics.near(0,55).includes(wall))
  advance(v,60,{x:0,z:-1},{physics})
  assert.ok(v.z>55)
})
test('The car cannot drive into the Seine',()=>{
  const physics=new Physics()
  const v=vehicle(20,-54,0,physics.terrain(20,-54))
  advance(v,180,{x:0,z:-1},{physics})
  const bank=sample(river,v.x).north
  assert.ok(v.z+1.118<bank&&v.z>bank-2.1)
  assert.ok(v.y>=0)
})
