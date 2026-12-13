import test from 'node:test'
import assert from 'node:assert/strict'
import {db, survey, createStreets} from './survey.js'
import {playerAt} from '../src/physics.js'
import {districtPlaces, streetView, inArea, closest} from '../src/passy/data.js'
import {arrival} from '../src/passy/map.js'

const ph=createStreets()

function walk(line,reverse) {
  const waypoints=[]
  for(let i=0;i<line.length;i+=2)waypoints.push([line[i]*.01,line[i+1]*.01])
  if(reverse)waypoints.reverse()
  let [x,z]=waypoints[0]
  const p=playerAt(x,z,0,ph.terrain(x,z))
  let total=0
  for(const [u,v] of waypoints.slice(1)){
    const d=Math.hypot(u-x,v-z)
    total+=d
    // Allow time to accelerate, but fail if the player is stuck.
    for(let i=0;i<(d+3)*11;i++){
      const dx=u-p.x,dz=v-p.z,l=Math.hypot(dx,dz)
      if(l<.27)break
      ph.step(p,{x:dx/l,z:dz/l},0,1/60,e=>assert.fail(e))
      assert.ok(p.grounded&&!p.swimming,'Left the ground at '+[p.x,p.z])
    }
    assert.ok(Math.hypot(u-p.x,v-p.z)<.27,'Blocked at '+[p.x,p.z])
    x=u;z=v
  }
  return total
}

for(const [i,name] of ['Rue de l’Assomption','Avenue Mozart','Rue de Passy','Chaussée de la Muette'].entries()){
  test('Full route on foot in both directions · '+name,()=>{
    const [label,lines]=db.axes[i]
    assert.equal(label,name)
    const expected=db.counts[name.replace('’',"'")+' (cm)']*.01
    assert.ok(expected>[875,1220,717,444][i])
    for(const reverse of [false,true]){
      const total=lines.reduce((acc,line)=>acc+walk(line,reverse),0)
      assert.ok(Math.abs(total-expected)<.05)
    }
  })
}

test('All destinations have clear ground and project into western Paris',()=>{
  for(const {x,z,tag} of districtPlaces) {
    assert.equal(ph.below(x,z,Infinity,.52),ph.terrain(x,z),tag)
    const url=new URL(streetView(db,x,z,0,0))
    const [lat,lon]=url.searchParams.get('viewpoint').split(',').map(Number)
    const eastern=tag==='Tour Eiffel'||tag==='Palais de Chaillot'
    assert.ok(lat>48.846&&lat<(eastern?48.865:48.862)&&lon>2.26&&lon<(eastern?2.301:2.291),tag)
    assert.ok(Number(url.searchParams.get('heading'))>359)
    const east=new URL(streetView(db,x,z,-Math.PI/2,0))
    assert.ok(Math.abs(east.searchParams.get('heading')-89.5)<.2)
  }
})
test('Every address and numbered plate on the three routes has a clear arrival point',()=>{
  const counts=[0,0,0]
  for(const [x,z,i,num] of [...db.numbers,...db.addresses]){
    if(i>2)continue
    counts[i]++
    const p=arrival(ph,x*.01,z*.01,num,i,true)
    assert.ok(p,num+' '+db.axes[i][0])
    assert.equal(ph.below(p.x,p.z),ph.terrain(p.x,p.z))
    assert.ok(Math.hypot(p.x-x*.01,p.z-z*.01)<=(/ [A-Z]$/.test(num)?69:22),num+' '+db.axes[i][0])
  }
  assert.ok(counts.every(n=>n>150))
})
test('The survey preserves courtyards and centimetre units',()=>{
  const rings=[[0,0,0,500,500,500,500,0],[100,100,400,100,400,400,100,400]]
  assert.equal(inArea(2,2,rings),false)
  assert.equal(inArea(.53,2,rings),true)
  assert.equal(inArea(30,40,rings),false)
  const q=closest(5,3,[100,100,700,100])
  assert.equal(q.d,2)
  assert.equal(q.x,5)
  assert.equal(q.z,1)
  assert.ok(survey.base(-705,-220)>survey.base(40,90)+14)
})
