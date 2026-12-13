import {places} from '../layout.js'
import {districtPlaces} from '../passy/data.js'
import {arrival} from '../passy/map.js'
import {lines} from './path.js'

const badge=id=>'<span class="line-badge rail-'+id+'">'+id+'</span>'
const district=places.length
const local=id=>districtPlaces.find(p=>p.id===id)
const ticket=(line,index=1,dir=1,view)=>({journey:{line,index,dir,view}})
const metroHash=(line,index,dir)=>'ligne'+line+(index===1&&dir===1?'':'-'+index+'-'+(dir>0?'a':'r'))
export function railHash(hash) {
  const match=hash.match(/^ligne([69])(?:-([0-6])-([ar]))?$/)
  if(match)return ticket(Number(match[1]),Number(match[2]??1),match[3]==='r'?-1:1)
  const exit=hash.match(/^metro([69])-([0-6])$/)
  if(exit)return {exit:[Number(exit[1]),Number(exit[2])]}
}
export function shortcuts(tr,active) {
  return '<div class="journeys">'+
    '<button class="passy-go" data-ride="6">'+badge(6)+'Passy → Bir-Hakeim</button>'+
    '<button class="passy-go" data-ride="9">'+badge(9)+'Jasmin → Ranelagh</button>'+
    (active?'<button class="passy-go" data-cmd="metro">'+tr('All stops','Toutes les stations')+'</button>':'')+
    '</div>'
}
export function streetExit(metro,id,index) {
  const stop=metro.rail[id]?.stops[index]
  if(!stop)return districtPlaces[0]
  if(stop.name==='Passy')return local('passy6')
  if(stop.name==='Bir-Hakeim')return local('birhakeim')
  const e=metro.exit(stop)
  const target=arrival(metro.w.physics,e.x,e.z,stop.name,-1,true)
  if(!target)return districtPlaces[0]
  target.id='metro'+id+'-'+index
  return target
}
export class TransitPanel {
  constructor(ui,tr){
    this.ui=ui
    this.tr=tr
    const node=this.node=document.createElement('div')
    node.id='rail'
    node.innerHTML='<button data-cmd="metro" class="travel board"></button>'+
      '<div class="onboard"><button class="next-stop" data-cmd="metro" aria-live="polite"></button>'+
      '<div class="trackbar"><i></i></div><div class="train-actions"></div></div>'
    ui.el.append(node)
    this.board=node.querySelector('.board')
    this.meter=node.querySelector('.trackbar i')
    this.info=node.querySelector('.next-stop')
    this.actions=node.querySelector('.train-actions')
    ui.el.addEventListener('click',e=>{
      const button=e.target.closest('button')
      if(!button)return
      const {ride,platform,street}=button.dataset
      if(ride)this.travel(...ride.split(',').map(Number))
      if(platform)this.select(...platform.split(',').map(Number))
      if(street)this.exit(...street.split(',').map(Number))
    })
  }
  get active(){return this.metro?.ride}
  travel(id,index=1,dir=1,view){
    this.ui.travel(district,ticket(id,index,dir,view))
  }
  exit(id,index){
    this.ui.travel(district,{exit:[id,index]})
  }
  clear(){
    this.metro?.stop()
    this.ui.el.classList.remove('aboard')
    this.ui.sound.train(0)
    this.board.hidden=true
    this.near=null
    this.last=null
  }
  begin(request){
    const {line,index,dir,view}=request
    if(!this.metro.depart(line,index,dir,view))return false
    this.ui.rig.renderer.uniforms.uAvatar.value.w=0
    this.ui.hero.root.visible=false
    this.ui.el.classList.add('aboard')
    this.ui.el.classList.remove('hidden','photo')
    this.ui.sound.event('depart')
    return metroHash(line,index,dir)
  }
  step(keys,dt,time){
    const {rig,player,sound}=this.ui
    const was=this.active.arrived
    this.metro.step(keys,dt,time,rig.cam)
    const r=this.active
    if(!was&&r.arrived)sound.event('station')
    sound.train(r.speed/24,this.metro.w.inTunnel)
    const p=r.path.at(r.d)
    player.x=p.x;player.z=p.z;player.y=p.y+1
    rig.yaw=rig.cam.rotation.y
    rig.pitch=-rig.cam.rotation.x
  }
  update(){
    const {tr,ui,metro}=this
    if(!metro){this.board.hidden=true;return}
    const r=this.active
    if(!r){
      ui.sound.train((metro.nearby||0)*.64)
      const p=ui.player
      const spot=!ui.rig.fly&&!ui.driver.active&&metro.nearest(p.x,p.z)
      this.board.hidden=!spot
      if(spot&&spot!==this.near){
        const stop=spot.stops[0]
        this.board.innerHTML=spot.stops.map(s=>badge(s.line)).join('')+
          '<span>'+tr('Ride','Monter')+' · '+stop.name+'</span> <kbd>↵</kbd>'
      }
      this.near=spot
      return
    }
    const {id,from,to,dir,view,arrived}=r
    this.meter.style.transform='scaleX('+r.progress+')'
    const state=[id,from.i,dir,view,arrived].join('/')
    if(this.last===state)return
    this.last=state
    this.node.style.setProperty('--line',lines[id].color)
    const next=r.path.stops[to.i+dir]
    const transfer=to.name==='Trocadéro'
    const other=id===6?9:6
    const label=arrived?tr('Arrived at','Arrivée à'):tr('Next stop','Prochain arrêt')
    const viewName=[tr('Window','Fenêtre'),tr('Front','Avant'),tr('Outside','Extérieur')][view]
    this.info.innerHTML=badge(id)+'<div><small>'+label+'</small><strong>'+to.name+'</strong></div>'+
      (arrived?'':'<span class="travel-from">'+tr('From','Depuis')+' '+from.name+'</span>')+'<span aria-hidden="true">⌄</span>'
    const cmd=(key,label,klass='')=>'<button class="'+klass+'" data-cmd="'+key+'">'+label+'</button>'
    this.actions.innerHTML=arrived?
      cmd('leave',tr('Get off','Descendre'),'primary')+
      (transfer?cmd('change',tr('Transfer','Changer')+' '+badge(other)):'')+
      cmd('forward',next?tr('Continue','Continuer')+' →':tr('Back','Retour')+' ↩')+
      cmd('metro',tr('Stops','Stations')):
      cmd('first','<kbd>B</kbd> '+viewName+' ↻')+cmd('skip',tr('Skip to stop','Aller à l’arrêt')+' »','primary')
  }
  select(id,index) {
    const {tr,ui,metro}=this
    const path=metro.rail[id],stop=path.stops[index]
    const selectedStop=(line,s)=>'<button data-platform="'+[line,s.i]+'" class="stop-chip'+
      (s.name===stop.name?' selected':'')+'">'+s.name+'</button>'
    const list=Object.values(metro.rail).map(path=>'<div class="service"><div>'+badge(path.id)+'</div><div>'+
      path.stops.map(s=>selectedStop(path.id,s)).join('')+'</div></div>').join('')
    const block=Object.values(metro.rail).map(line=>{
      const s=line.stops.find(s=>s.name===stop.name)
      if(!s)return ''
      return [-1,1].map(dir=>{
        const to=line.stops[s.i+dir]
        if(!to)return ''
        return '<button data-ride="'+[s.line,s.i,dir]+'" class="route-option">'+badge(s.line)+
          '<div><small>'+tr('Towards','Direction')+' '+lines[s.line].directions[dir>0?1:0]+'</small><strong>→ '+to.name+'</strong></div></button>'
      }).join('')
    }).join('')
    if(ui.modal)ui.close()
    ui.panel('metro',tr('Paris métro','Métro de Paris'),
      '<div class="pick-station"><h2>'+stop.name+'</h2>'+
      '<button data-street="'+[id,index]+'">'+tr('Street level','Sortie')+' ↗</button></div>'+
      '<div class="departures">'+block+'</div>'+
      '<h3>'+tr('Choose a departure station','Choisis ta station de départ')+'</h3>'+list+
      '<button class="view-btn" data-cmd="map">'+tr('View the city map','Voir le plan de Paris')+'</button>')
  }
  command(key){
    const r=this.active
    if(!this.metro)return false
    if(key==='metro'||!r&&key==='shutter'&&this.near){
      const s=r?(r.arrived?r.to:r.from):this.near?.stops[0]
      this.select(s?.line??6,s?.i??1)
      return true
    }
    if(!r)return false
    const {id,from,to,dir,view,arrived}=r
    if(key==='viewWindow'||key==='viewFront'||key==='viewOutside'){
      this.metro.resetLook(['viewWindow','viewFront','viewOutside'].indexOf(key))
      return true
    }
    if(key==='shutter')key=arrived?'leave':'skip'
    if(key==='help'||key==='escape')this.select(id,arrived?to.i:from.i)
    else if(key==='center')this.metro.resetLook()
    else if(key==='first')this.metro.resetLook((view+1)%3)
    else if(key==='skip'){
      this.metro.advance(r.trip.span+.03)
      this.ui.sound.event('station')
      this.ui.sound.train(0)
    }else if(key==='leave')this.exit(id,to.i)
    else if(key==='forward')this.travel(id,to.i,r.path.stops[to.i+dir]?dir:-dir,view)
    else if(key==='change')this.select(id===6?9:6,id===6?5:0)
    else if(key==='photo')this.ui.capture=true
    else return false
    return true
  }
}
