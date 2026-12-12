import test from 'node:test'
import assert from 'node:assert/strict'
import {chain} from '../src/guardians.js'
import {bounds,sample,river} from '../src/layout.js'
const nodes=chain()

test('All 48 guardians face the city, with two matching shoulder sockets per link',()=>{
  assert.equal(nodes.length,48)
  const {east,west,north,south}=bounds
  for(const [i,p] of nodes.entries()){
    const neighbor=nodes[(i+1)%nodes.length]
    const {x,z,yaw,span}=p.join
    assert.ok(span>9&&span<10.7)
    assert.ok((.5*(west+east)-p.x)*Math.sin(p.yaw)+(.5*(north+south)-p.z)*Math.cos(p.yaw)>182)
    for(const [s,[a,b]] of [[-1,p.next],[1,neighbor.previous]]){
      const dx=x+s*Math.cos(yaw)*span*.5-a
      const dz=z-s*Math.sin(yaw)*span*.5-b
      assert.ok(Math.hypot(dx,dz)<1.e-5)
    }
  }
})

test('There is a clear river passage through the west and east links',()=>{
  const waterside=nodes.filter(n=>n.stance!==0)
  assert.equal(waterside.length,4)
  for(const p of waterside){
    const bank=sample(river,p.x)
    const stanceShift=9.284*p.stance
    for(const s of [-1,1]){
      const footZ=p.z-(6.89*s+stanceShift)*Math.sin(p.yaw)
      assert.ok(Math.abs(footZ-bank.center)>bank.half+5.1)
    }
  }
})
