import './style.css'
import {Renderer} from './render.js'
import {World} from './world.js'
import {Atlas} from './atlas.js'
import {seine} from './seine.js'
import {trocadero,triumph} from './landmarks/west.js'
import {louvre,concorde} from './landmarks/louvre.js'
import {notreDame} from './landmarks/cite.js'
import {invalides,montmartre} from './landmarks/domes.js'
import {champ} from './champ.js'
import {skyLife} from './sky.js'
import {footShadow} from './contact.js'
import {lea} from './lea.js'
import {playerAt} from './physics.js'
import {Input} from './input.js'
import {CameraRig} from './camera.js'
import {places} from './layout.js'
import {UI} from './ui.js'
import {Sound,preferences} from './audio.js'

const canvas=document.querySelector('#game')
const atlas=new Atlas()
const renderer=new Renderer(canvas,atlas)
const world=new World(renderer,atlas)
const camera=renderer.camera
const player=playerAt(0,79)
seine(world,renderer)
world.flush()
skyLife(world)
for(const build of [champ,trocadero,triumph,louvre,concorde,notreDame,invalides,montmartre]){
  build(world)
  world.flush()
}
const hero=lea(world)
footShadow(world)
renderer.actor=hero.root
hero.root.traverse(n=>n.layers.enable(2))
const rig=new CameraRig(renderer,world.physics)
rig.place(places[0],player)
function go(index) {
  const pl=places[index]
  Object.assign(player,playerAt(pl.x,pl.z))
  rig.place(pl,player)
  if(index!==0)player.facing=rig.yaw+Math.PI
  ui.photoUI()
  ui.toast(pl.tag)
  sound.event("travel")
}
const settings=preferences()
const sound=new Sound(settings)
const ui=new UI({rig,hero,renderer,player,travel:go,sound,settings})
const input=new Input(canvas,key=>ui.command(key),()=>{})
ui.input=input
ui.applySettings()
window.addEventListener('resize',()=>renderer.resize())
const debug={camera,renderer,world,player,hero,rig,go,ui}
if(import.meta.env.DEV)window.__paris=debug
let last=performance.now(),time=0
function frame(now) {
  const dt=Math.max(0,Math.min(.123,(now-last)/1000))
  last=now
  if(!ui.modal) {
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
    world.update(time,dt,player)
    renderer.render(time,world)
    ui.update()
    debug.time=time
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
