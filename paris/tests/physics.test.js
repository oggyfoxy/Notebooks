import test from 'node:test'
import assert from 'node:assert/strict'
import {Physics,playerAt} from '../src/physics.js'
import {inChannel,onBridge,waterLevel} from '../src/layout.js'
const idle={x:0,z:0}

test('Jump, double jump, glide and landing',()=>{
  const events=[],p=playerAt(2,62),ph=new Physics()
  const step=(input,dt=.016)=>ph.step(p,{...idle,...input},0,dt,type=>events.push(type))
  step({press:true,held:true})
  for(let i=0;i<20;i++)step({held:true})
  assert.ok(p.y>2)
  step({press:true,held:true})
  step({press:true,held:true})
  for(let i=0;i<32;i++)step({held:true})
  assert.ok(p.glide&&p.y>3)
  for(let i=0;i<80;i++)step({})
  assert.ok(p.grounded&&!p.glide)
  assert.deepEqual(events,['jump','double','land'])
})

test('Thin collision shapes cannot be skipped at low frame rates',()=>{
  const p=playerAt(0,30),ph=new Physics()
  ph.box(0,5,24,18,10,.12)
  for(let i=0;i<35;i++)ph.step(p,{x:0,z:-1,fast:true},0,.12,()=>{})
  assert.ok(p.z>24.385&&p.z<24.4)
  assert.ok(ph.cameraDistance({x:0,y:1,z:30},{x:0,y:0,z:-1},9)<6)
  assert.equal(ph.cameraDistance({x:0,y:1,z:30},{x:0,y:0,z:1},9),9)
})
test('The water, the bridges and the island use the same banks',()=>{
  const ph=new Physics()
  assert.ok(inChannel(0,-29)&&onBridge(0,-29))
  assert.ok(ph.terrain(0,-29)>waterLevel)
  assert.ok(ph.terrain(13,-29)<waterLevel)
  assert.ok(!inChannel(269,6))
  const p=playerAt(13,-29)
  const ev=[]
  for(let i=0;i<60;i++)ph.step(p,idle,0,1/60,t=>ev.push(t))
  assert.ok(p.swimming)
  assert.deepEqual(ev,['splash'])
})
