import './style.css'
import * as T from 'three'
import {Renderer} from './render.js'
import {World} from './world.js'
import {Atlas} from './atlas.js'
import {seine} from './seine.js'
import {trocadero,triumph} from './landmarks/west.js'
import {louvre,concorde} from './landmarks/louvre.js'
import {notreDame} from './landmarks/cite.js'
import {invalides,montmartre} from './landmarks/domes.js'
import {champ} from './champ.js'
import {guardians} from './guardians.js'
import {skyLife} from './sky.js'
import {footShadow} from './contact.js'
import {lea} from './lea.js'
import {playerAt} from './physics.js'
import {Input} from './input.js'
import {CameraRig} from './camera.js'
import {places,lookout} from './layout.js'
import {UI,tr} from './ui.js'
import {Sound,preferences} from './audio.js'
import {district} from './passy/district.js'
import {districtPlaces} from './passy/data.js'

const canvas=document.querySelector('#game')
const destinations=places.concat(districtPlaces,lookout)
const byHash=()=>Math.max(0,destinations.findIndex(p=>p.id===location.hash.slice(1)))
const initial=byHash()
const firstAtlas=new Atlas()
const renderer=new Renderer(canvas,firstAtlas)
const camera=renderer.camera
const player=playerAt(0,79)
const actors=new World(renderer,firstAtlas)
const hero=lea(actors)
footShadow(actors)
renderer.actor=actors.actor=hero.root
hero.root.traverse(n=>{if(n!==hero.outline)n.layers.enable(2)})
const rig=new CameraRig(renderer,actors.physics)
const settings=preferences()
const sound=new Sound(settings)
const ui=new UI({rig,hero,renderer,player,travel:go,sound,settings})
const input=new Input(canvas,key=>ui.command(key),()=>{})
ui.input=input
ui.applySettings()
const cache=[]
let world,busy=false
const debug={camera,renderer,get world(){return world},player,hero,rig,go,ui}
if(import.meta.env.DEV)window.__paris=debug
window.addEventListener('resize',()=>renderer.resize())
window.addEventListener('hashchange',()=>go(byHash()))

function miniature(atlas,scene) {
  const w=new World({scene,paint:renderer.paint,software:renderer.software},atlas)
  seine(w,renderer)
  w.flush()
  skyLife(w)
  for(const build of [champ,trocadero,triumph,louvre,concorde,notreDame,invalides,montmartre,guardians]){
    build(w)
    w.flush()
  }
  return w
}
const cover=document.querySelector('#cover')
function progress(name){
  cover.querySelector('strong').textContent=name
  cover.hidden=false
  return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
}
function activate(next){
  if(world===next)return
  if(world)world.scene.visible=false
  world=next
  world.scene.visible=true
  rig.physics=world.physics
  ui.survey=sound.survey=world.survey
  renderer.uniforms.uAtlas.value=world.atlas.texture
  renderer.water=world.water
  renderer.hasFar=false
  renderer.origin.x=Infinity
  camera.far=world.survey?3120:750
  renderer.contact?.uniforms.limits.value.set(camera.near,camera.far)
  camera.updateProjectionMatrix()
  ui.el.classList.toggle('district',!!world.survey)
}
async function go(index,custom=null,opening=false) {
  if(busy||!destinations[index])return
  const key=Number(districtPlaces.includes(destinations[index]))
  const pl=custom||destinations[index]
  busy=true
  if(ui.modal)ui.close()
  input.reset()
  try {
    if(!cache[key]){
      const group=new T.Group()
      const atlas=world?new Atlas():firstAtlas
      group.name=key?'Passy':'Petit Paris'
      renderer.scene.add(group)
      try{
        if(key||!opening)await progress(group.name)
        const w=key?await district(renderer,atlas,group,progress):miniature(atlas,group)
        w.water=renderer.water
        cache[key]=w
      }catch(error){
        group.removeFromParent()
        if(world)renderer.water=world.water
        throw error
      }
    }
    activate(cache[key])
    const y=world.physics.terrain(pl.x,pl.z)
    Object.assign(player,playerAt(pl.x,pl.z,undefined,y))
    rig.place(pl,player)
    if(index!==0)player.facing=rig.yaw+Math.PI
    ui.photoUI()
    ui.update()
    if(!opening){
      ui.toast(pl.tag)
      sound.event('travel')
    }
    if(!custom&&location.hash!=='#'+pl.id&&(!opening||location.hash)){
      history.replaceState(null,'',index===0?location.href.split('#')[0]:'#'+pl.id)
    }
  }catch(error){
    console.error(error)
    busy=false
    if(!world&&key)await go(0,null,true)
    ui.toast(tr('Could not load this area','Quartier indisponible'))
  }finally{
    busy=false
  }
}

let last=performance.now(),time=0
function frame(now) {
  const dt=Math.max(0,Math.min(.123,(now-last)/1000))
  last=now
  if(world&&!busy&&!ui.modal) {
    time+=dt
    const keys=input.read(dt)
    if(!debug.lock){
      rig.input(keys,dt)
      if(!rig.fly){
        world.physics.step(player,keys,rig.yaw,dt,(type,p)=>sound.event(type,p))
        sound.update(player,dt)
      }
      rig.update(player,keys,dt)
    }
    hero.pose(player,time,dt)
    actors.update(time,dt,player)
    world.chunks?.update(camera.position)
    world.update(time,dt,rig.fly?camera.position:player)
    renderer.render(time,world)
    ui.update()
    debug.time=time
    cover.hidden=true
  }
  requestAnimationFrame(frame)
}
go(initial,null,true)
requestAnimationFrame(frame)
