import {clamp,sin,cos,hypot,PI} from '../math.js'
import {places} from '../layout.js'
import {shortcuts} from '../metro/panel.js'
import {RailPath,lines as metroLines} from '../metro/path.js'
import {districtPlaces,closest,streetView} from './data.js'

const colors=['#d04f42','#13855f','#296ba9','#13855f']
const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const labels=[
  ['Rue de l’Assomption',-254,-27,.393,0],
  ['Av. Mozart',-486,83,-1.207,1],
  ['Avenue Mozart',-194,-339,-.756,1],
  ['Rue de Passy',341,-439,.047,2],
  ['Tour Eiffel',1434.627,-491.43,0,-3],
  ['Champ de Mars',1644,-297,.765,-1],
  ['Pont de Bir-Hakeim',974,-262,1,-1],
  ['Jardins du Trocadéro',1083,-814,.79,-1],
  ['Le Ranelagh',-573,-564,.035,-1],
  ['La Seine',616,232,-.766,-2],
  ['Maison de la Radio',233,153,0,-1],
  ['Notre-Dame de l’Assomption',-617,-259,0,-1]
]
export function cartography(s) {
  const img=document.createElement('canvas'),db=s.db
  const [x,z,u,v]=db.extent
  const res=1.08
  img.width=Math.round((u-x)*res);img.height=Math.round((v-z)*res)
  const c=img.getContext('2d',{alpha:false})
  c.fillStyle='#fffbec';c.fillRect(0,0,img.width,img.height)
  c.scale(res,res)
  c.translate(-x,-z)
  function path(rings){
    c.beginPath()
    for(const ring of rings){
      c.moveTo(ring[0]*.01,ring[1]*.01)
      for(let j=2;j<ring.length;j+=2)c.lineTo(ring[j]*.01,ring[j+1]*.01)
    }
  }
  for(const [list,col] of [
    [db.ground.river,'#79d7ee'],[db.ground.park,'#a8d98c'],[db.greens,'#a8d98c'],
    [db.ground.walk,'#f2e7d4'],[db.ground.road,'#fefcf3']
  ]){
    c.fillStyle=col
    for(const poly of list){path(poly);c.fill('evenodd')}
  }
  c.strokeStyle='#c2b19b';c.lineWidth=.72
  for(const [rings,,levels] of db.buildings){
    path(rings);c.fillStyle=levels>4?'#d9c8b2':'#eedbc1';c.fill('evenodd');c.stroke()
  }
  c.fillStyle='#77b871'
  for(const [a,b,h] of db.trees){
    c.beginPath();c.arc(a*.01,b*.01,Math.min(3.927,1.35+h*.137),0,2*PI);c.fill()
  }
  c.lineCap=c.lineJoin='round'
  for(let i=3;i>=0;i--){
    const [,lines]=db.axes[i]
    path(lines)
    c.lineWidth=12.4;c.strokeStyle='#fffef1';c.stroke()
    c.lineWidth=8.91;c.strokeStyle=colors[i];c.stroke()
    c.lineWidth=3.951;c.strokeStyle='#fffbef57';c.stroke()
  }
  const rail=[new RailPath(db,6),new RailPath(db,9)]
  return {img,res,x,z,rail}
}
function drawMap(image,canvas,center,scale,p,yaw,mini=false) {
  const ctx=canvas.getContext('2d')
  const ratio=mini?2:Math.min(devicePixelRatio,2)
  const w=mini?128:canvas.clientWidth,h=mini?128:canvas.clientHeight
  const a=Math.round(w*ratio),b=Math.round(h*ratio)
  if(canvas.width!==a)canvas.width=a
  if(canvas.height!==b)canvas.height=b
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.fillStyle='#e7e5d3'
  ctx.fillRect(0,0,w,h)
  function xy(x,z){return [w*.5+(x-center.x)*scale,h*.5+(z-center.z)*scale]}
  const [u,v]=xy(image.x,image.z)
  ctx.drawImage(image.img,u,v,image.img.width*scale/image.res,image.img.height*scale/image.res)
  const stops=[]
  for(const route of image.rail) {
    ctx.beginPath()
    const {points}=route
    for(let i=0;i<points.length;i+=2){
      const [x,z]=xy(points[i]*.01,points[i+1]*.01)
      if(!i)ctx.moveTo(x,z)
      else ctx.lineTo(x,z)
    }
    const weight=mini?2.45:3.37
    ctx.strokeStyle='#1b3c58a1';ctx.lineWidth=weight+1.53;ctx.stroke()
    ctx.strokeStyle=metroLines[route.id].color;ctx.lineWidth=weight;ctx.stroke()
    for(const stop of route.stops){
      const [x,z]=xy(stop.x,stop.z)
      const radius=mini?4.6:8.127
      if(x<-radius||x>w+radius||z<-radius||z>h+radius)continue
      if(stops.some(s=>s.stop.name===stop.name&&hypot(s.x-x,s.z-z)<12))continue
      stops.push({stop,x,z,radius})
    }
  }
  for(const {stop,x,z,radius} of stops){
    ctx.beginPath();ctx.arc(x,z,radius,0,PI*2)
    ctx.fillStyle=stop.name==='Trocadéro'?'#fffbf2':metroLines[stop.line].color
    ctx.fill();ctx.strokeStyle='#132a4d';ctx.lineWidth=1.96;ctx.stroke()
    if(!mini){
      ctx.font='900 12px Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillStyle='#132a4d';ctx.fillText(stop.name==='Trocadéro'?'M':stop.line,x,z+.472)
    }
  }
  if(!mini) {
    const rects=stops.map(s=>[s.x,s.z,8,8])
    const [px,pz]=xy(p.x,p.z)
    ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
    const names=stops.map(({stop})=>[stop.name,stop.x,stop.z-18.7/scale,0,-3])
    for(const [title,x,z,ang,k] of [...labels,...names]){
      let [a,b]=xy(x,z)
      ctx.font='bold '+(k>=0&&w>440?14:12)+'px Nunito,sans-serif'
      const ww=ctx.measureText(title).width+8
      const rx=(Math.abs(cos(ang))*ww+Math.abs(sin(ang))*14)*.5
      const rz=(Math.abs(sin(ang))*ww+Math.abs(cos(ang))*14)*.5
      if(a+rx<0||a-rx>w||b+rz<0||b-rz>h||k===-1&&scale<.294)continue
      if(k===2&&b-rz<95)a=Math.min(a,w-48-rx)
      if(k>=0&&Math.abs(a-px)<rx+13&&Math.abs(b-pz)<rz+11){
        const d=(px-a)*cos(ang)+(pz-b)*sin(ang)
        const shift=d+(d>0?-1:1)*(ww*.5+17)
        if(a+cos(ang)*shift>rx&&a+cos(ang)*shift<w-rx){
          a+=cos(ang)*shift
          b+=sin(ang)*shift
        }
      }
      if(a+rx>w-44&&b-rz<95||a-rx<0||a+rx>w||b-rz<0||b+rz>h)continue
      if(k<0&&rects.some(([x,z,r,d])=>Math.abs(a-x)<rx+r&&Math.abs(b-z)<rz+d+3))continue
      rects.push([a,b,rx,rz])
      ctx.save();ctx.translate(a,b);ctx.rotate(ang)
      ctx.lineWidth=4.376;ctx.strokeStyle='#fffdef'
      ctx.fillStyle=k>=0?colors[k]:k===-2?'#1481a1':'#46546a'
      ctx.strokeText(title,0,0);ctx.fillText(title,0,0);ctx.restore()
    }
    const metres=scale<.51?100:scale<1.1?50:20
    const width=scale*metres
    ctx.fillStyle='#fffef1e8';ctx.fillRect(8,h-31,width+20,24)
    ctx.fillStyle='#163051';ctx.fillRect(18,h-14,width,2)
    ctx.font='bold 11px Nunito';ctx.fillText(metres+' m',18+width*.5,h-21)
  }
  const [mx,mz]=xy(p.x,p.z)
  ctx.save()
  ctx.translate(mx,mz)
  ctx.rotate(-yaw)
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(9,9);ctx.lineTo(0,5);ctx.lineTo(-9,9);ctx.closePath()
  ctx.lineWidth=7;ctx.strokeStyle='white';ctx.stroke()
  ctx.lineWidth=3;ctx.strokeStyle='#132b4e';ctx.stroke()
  ctx.fillStyle='#ffca25';ctx.fill()
  ctx.restore()
  if(mini) {
    ctx.fillStyle='#173255'
    ctx.beginPath();ctx.arc(w/2,13,9,0,2*PI);ctx.fill()
    ctx.fillStyle='#fff';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText('N',w/2,17)
  }
}

// A clicked house or an address points to the wall. Choose clear public
// ground nearby, looking back towards it, instead of spawning indoors.
export function arrival(physics,x,z,tag,street=-1,face=false) {
  const s=physics.survey,{west,east,north,south}=s.bounds
  function ready(u,v){
    if(u<west+1||u>east-1||v<north+1||v>south-1)return false
    const k=s.kind(u,v)
    if(!['walk','road','mixed','park','isle','grass','steps'].includes(k)&&!s.bridge(u,v))return false
    const g=s.terrain(u,v)
    // Only the viaduct and high landmark decks can sit above a spawn.
    const overhead=physics.near(u,v).some(box=>box.kind==='deck'&&box.bottom>g+2.55)
    return s.roof(u,v,Infinity)<g+.14&&physics.below(u,v,overhead?g+2.55:Infinity,.582)<g+.14
  }
  if(!face&&ready(x,z)){
    const q=s.nearStreet(x,z)
    const a=q?.yaw||0
    return {x,z,aim:[x+10*sin(a),z+10*cos(a)],tag:tag||s.streetName(x,z),pitch:.096}
  }
  const onStreet=street>=0?s.db.axes[street][1].map(line=>closest(x,z,line)).sort((a,b)=>a.d-b.d)[0]:s.nearStreet(x,z)
  const az=onStreet?Math.atan2(onStreet.x-x,onStreet.z-z):0
  // Prefer 5–8 m of viewing distance. Try both sides of each obstacle
  // before looking on a more distant street or behind the building.
  for(const side of [[0,.34,-.34,.66,-.66,1,-1],[1.41,-1.41,1.926,-1.926,2.4,-2.4,PI]]){
    for(const r of [5.7,7.3,4.63,3.376,2.61,8.456,10.18,13.43,16.3,19.36,25,32,40,52,68]){
      for(const offset of side){
        const u=x+r*sin(az+offset),v=z+r*cos(az+offset)
        if(!ready(u,v))continue
        return {x:u,z:v,aim:[x,z],pitch:-.062,tag:tag||s.streetName(u,v)}
      }
    }
  }
  return null
}

export const miniMarkup='<button class="radar" data-cmd="map" aria-label="Passy"><canvas width="256" height="256"></canvas></button>'+
  '<div class="geo-credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · Ville de Paris · IGN</div>'
export function updateMini(ui,p) {
  const map=ui.survey
  if(!map)return
  if(!map.image)map.image=cartography(map)
  const yaw=ui.rig.yaw,old=ui.previousMap
  if(old&&Math.abs(old.x-p.x)+Math.abs(old.z-p.z)<.47&&Math.abs(old.yaw-yaw)<.022)return
  if(!ui.mini)ui.mini=ui.el.querySelector('.radar canvas')
  drawMap(map.image,ui.mini,p,1.007,p,yaw,true)
  ui.previousMap={x:p.x,z:p.z,yaw}
}
function searchIndex(db) {
  const rows=[]
  for(const [x,z,i,n] of db.addresses||db.numbers)rows.push({x:x*.01,z:z*.01,i,label:n+' '+db.axes[i][0]})
  for(const [x,z,name,type] of db.shops)rows.push({x:x*.01,z:z*.01,i:-1,label:name})
  for(const route of [new RailPath(db,6),new RailPath(db,9)]){
    for(const stop of route.stops)rows.push({...stop,label:'Métro '+route.id+' · '+stop.name})
  }
  for(const row of rows)row.key=normalize(row.label)
  rows.sort((a,b)=>a.label.localeCompare(b.label,'fr',{numeric:true}))
  return rows
}

export function travelPanel(ui,tr) {
  const show16=!!ui.survey
  const list=places.map((p,i)=>'<button data-go="'+i+'"><small>'+p.arr+' ARR.</small><strong>'+p.tag+'</strong></button>').join('')
  const lookout='<button class="lookout" data-go="'+(places.length+districtPlaces.length)+'"><span aria-hidden="true">✦</span><strong>'+tr('The Guardians','Les Gardiens')+'</strong><span aria-hidden="true">✦</span></button>'
  const three=districtPlaces.map((p,i)=>'<button class="passy-go" data-go="'+(i+places.length)+'">'+(i<3?'<i style="background:'+colors[[0,2,1][i]]+'"></i>':'')+p.tag+'</button>')
  const title=tr('Passy & Eiffel Tower','Passy et tour Eiffel')
  if(!show16){
    ui.panel('map','Petit Paris','<div class="featured"><div><strong>'+title+'</strong><span>'+tr('1:1 street map','Rues à l’échelle 1:1')+'</span></div><div class="routes">'+three.slice(0,3).join('')+'</div>'+shortcuts(tr,false)+'</div><div class="grid">'+lookout+list+'</div>')
    return
  }
  const {rig,survey,player}=ui,db=survey.db
  const p=rig.fly?rig.cam.position:player
  const street=streetView(db,p.x,p.z,rig.yaw,rig.pitch)
  const source=location.protocol==='file:'?'https://petit-paris-beta.vercel.app/data/':'./data/'
  ui.panel('map',title,
    '<div class="routes">'+three.slice(0,3).join('')+'</div>'+shortcuts(tr,true)+
    '<div class="lookup"><input type="search" autocomplete="off" placeholder="'+tr('Address or shop in Passy','Adresse ou commerce à Passy')+'" aria-label="'+tr('Search','Chercher')+'"><div class="results"></div></div>'+
    '<div class="plan-row"><div class="map-frame"><canvas tabindex="0" aria-label="'+tr('District map','Plan du quartier')+'"></canvas><div class="zoom-row"><button data-zoom="1" aria-label="Zoom +">+</button><button data-zoom="-1" aria-label="Zoom −">−</button></div></div>'+
    '<div class="routes local">'+three.slice(3).join('')+'</div></div>'+
    '<div class="map-short"><span>'+tr('Click the map to travel','Clique sur le plan pour voyager')+'</span><button class="view-btn" data-cmd="first">'+(ui.rail.active?tr('Change view','Changer de vue'):rig.first?tr('Follow Léa','Suivre Léa'):tr('First person','Vue piéton'))+' <kbd>B</kbd></button><a rel="noopener" target="_blank" href="'+street+'">'+tr('Open Street View ↗','Voir dans Street View ↗')+'</a></div>'+
    '<details><summary>'+tr('Back to miniature Paris','Retour au Paris miniature')+'</summary><div class="grid">'+lookout+list+'</div></details>'+
    '<div class="credits geo"><a rel="noopener" target="_blank" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · Ville de Paris · IGN BD TOPO® · <a target="_blank" rel="noopener" href="'+source+'sources.json">'+tr('Sources','Sources')+'</a> · <a href="'+source+'passy.bin" download>'+tr('Data','Données')+' ODbL</a></div>')
  ui.dialog.classList.add('map16')
  const can=ui.section.querySelector('canvas'),input=ui.section.querySelector('input'),hits=ui.section.querySelector('.results')
  if(!survey.image)survey.image=cartography(survey)
  const center={x:p.x,z:p.z}
  const [west,north,east,south]=db.extent
  const minScale=()=>Math.max(can.clientWidth/(east-west),can.clientHeight/(south-north))
  // Include all three routes at first, even on a narrow phone.
  let scale=Math.max(minScale(),Math.min(can.clientWidth/1630,can.clientHeight/1180))
  if(p.x<757&&p.z>=-550&&p.z<558){
    center.x=clamp(center.x,730-can.clientWidth/(2*scale),can.clientWidth/(2*scale)-780)
    center.z=clamp(center.z,570-can.clientHeight/(2*scale),can.clientHeight/(2*scale)-555)
  }
  function draw(){
    const u=can.clientWidth*.5/scale,v=can.clientHeight*.5/scale
    center.x=west+u>=east-u?(west+east)/2:clamp(center.x,west+u,east-u)
    center.z=north+v>=south-v?(north+south)/2:clamp(center.z,north+v,south-v)
    drawMap(survey.image,can,center,scale,p,rig.yaw)
  }
  const zoom=dir=>{
    scale=clamp(scale*(dir>0?1.57:1/1.57),minScale(),2.73)
    draw()
  }
  draw()
  ui.mapObserver=new ResizeObserver(()=>{scale=Math.max(scale,minScale());draw()})
  ui.mapObserver.observe(can)
  function visit(x,z,text,i=-1,face=false){
    const target=arrival(rig.physics,x,z,text,i,face)
    if(!target){
      const hint=ui.section.querySelector('.map-short span')
      hint.textContent=tr('Choose a street nearby','Choisis une rue à proximité')
      hint.style.color='#b82525'
      return
    }
    ui.close();ui.travel(places.length,target)
  }
  for(const z of ui.section.querySelectorAll('[data-zoom]'))z.onclick=()=>zoom(Number(z.dataset.zoom))
  can.onwheel=e=>{e.preventDefault();zoom(-e.deltaY)}
  let drag=null
  can.onpointerdown=e=>{
    drag={x:e.clientX,y:e.clientY,a:center.x,b:center.z}
    can.setPointerCapture(e.pointerId)
  }
  can.onpointermove=e=>{
    if(!drag)return
    center.x=clamp(drag.a-(e.clientX-drag.x)/scale,west,east)
    center.z=clamp(drag.b-(e.clientY-drag.y)/scale,north,south)
    draw()
  }
  can.onpointercancel=()=>{drag=null}
  can.onpointerup=e=>{
    if(drag&&hypot(drag.x-e.clientX,drag.y-e.clientY)<5){
      const box=can.getBoundingClientRect()
      const x=center.x+(e.clientX-box.x-box.width*.5)/scale,z=center.z+(e.clientY-box.y-box.height*.5)/scale
      const station=survey.image.rail.flatMap(r=>r.stops).find(s=>hypot(s.x-x,s.z-z)*scale<12)
      if(station)ui.rail.select(station.line,station.i)
      else visit(x,z)
    }
    drag=null
  }
  input.oninput=()=>{
    hits.replaceChildren()
    const term=normalize(input.value).replace(/^(\d+)([btq]\w*)\b/,'$1 $2')
    if(term.length<2&&!/^\d$/.test(term))return
    if(!survey.lookup)survey.lookup=searchIndex(db)
    const tokens=term.split(' ')
    const results=survey.lookup.filter(r=>tokens.every(t=>r.key.includes(t))&&(!/^\d+$/.test(tokens[0])||r.key.split(' ')[0]===tokens[0]))
      .sort((a,b)=>Number(b.key.startsWith(term))-Number(a.key.startsWith(term))).slice(0,6)
    if(!results.length)hits.textContent=tr('No result here','Aucun résultat ici')
    for(const row of results){
      const b=document.createElement('button')
      b.textContent=row.label
      b.onclick=()=>row.line?ui.rail.select(row.line,row.i):visit(row.x,row.z,row.label,row.i,true)
      hits.append(b)
    }
  }
  input.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();hits.querySelector('button')?.click()}
  }
}
