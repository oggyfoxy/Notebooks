import {savePreferences} from './audio.js'
import {miniMarkup,travelPanel,updateMini} from './passy/map.js'
import {TransitPanel} from './metro/panel.js'
import {locationName} from './layout.js'
const fr=(navigator.language||'').startsWith('fr')
export const tr=(en,french)=>fr?french:en
const icons={
  audio:'<path fill="#fcb835" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  muted:'<path fill="#fcb835" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  map:'<path fill="#87d967" d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3Z"/><path fill="#ffdb76" d="M9 2v17l6 3V5Z"/><path stroke="#fff" d="m4 14 4-5 8 7 4-6"/>',
  camera:'<path fill="#62c9ff" d="M3 7h3l2-3h8l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4.3" fill="white"/><path d="M19 10h.2"/>',
  sun:'<circle cx="12" cy="12" r="5.6" fill="#ffca27"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5M18.3 18.3l1.5 1.5m-15.6 0 1.5-1.5m12.6-12.6 1.5-1.5"/>',
  moon:'<path fill="#ffe064" d="M20 15.8A9.2 9.2 0 0 1 8.2 4 9.3 9.3 0 1 0 20 15.8Z"/><path d="M17 3v6m-3-3h6"/>',
  sunset:'<path d="M2 17h20M6 21h12M12 3v2M3 8l2 1m16-1-2 1"/><path fill="#ff8d35" d="M5 17a7 7 0 0 1 14 0Z"/>',
  help:'<path d="M6.5 8c0-7.5 11-7.5 11-.5 0 5-5.5 4-5.5 8M12 20v.2" stroke-width="3.3"/>',
  close:'<path stroke-width="3" d="m5 5 14 14m0-14L5 19"/>',
  down:'<path stroke-width="3" d="m6 9 6 6 6-6"/>',
  jump:'<path fill="#fff" d="M3 12 12 3l9 9h-5v9H8v-9Z"/>',
  eye:'<path d="M1 12q11-16 22 0-11 16-22 0Z"/><circle cx="12" cy="12" r="3" fill="#47b6ea"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><path stroke-width="1.5" d="M8 8 4 4m12 4 4-4M8 16l-4 4m12-4 4 4"/>',
  shrink:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  mouse:'<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 7v3"/>'
}
export const icon=name=>'<svg width="26" height="26" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+icons[name]+'</svg>'
const btn=(action,title,svg)=>'<button data-cmd="'+action+'" class="bubble" title="'+title+'" aria-label="'+title+'">'+icon(svg)+'</button>'
const keys=(key,label)=>'<span><kbd>'+key+'</kbd>'+label+'</span>'
const movement=keys(tr('WASD','ZQSD'),tr('Move','Bouger'))+keys(tr('Space','Espace'),tr('Jump','Sauter'))+keys(icon('mouse'),tr('Drag to look','Regarder'))
const maps=tr('Travel','Voyager')
const guide=tr('Controls','Commandes')
const look=tr('Time of day','Heure du jour')
export class UI {
  constructor(game){
    Object.assign(this,game)
    const el=this.el=document.querySelector('#ui')
    el.innerHTML=`
    <div class="top left corner">
      <button class="place" data-cmd="map" title="${maps} (M)"><i></i><strong id="here">Champ de Mars</strong>${icon('down')}</button>
    </div>
    <div class="top right corner">
      ${btn('sound',tr('Audio','Son')+' (V)','audio')}
      ${btn('time',look+' (T)','sun')}
      ${btn('photo',tr('Photo mode','Mode photo')+' (P)','camera')}
      ${document.fullscreenEnabled?btn('fullscreen',tr('Full screen','Plein écran')+' (F)','expand'):''}
      ${btn('help',guide+' (H)','help')}
    </div>
    <div class="bottom left corner foot">
      <button data-cmd="map" class="travel">${icon('map')}${tr('Map','Carte')} <kbd>M</kbd></button>
    </div>
    ${miniMarkup}
    <div class="legend bottom right corner">${movement}</div>
    <div id="joystick" class="touch"><i></i></div>
    <div class="touch action"><button data-hold="KeyX">${icon('down')}</button><button data-hold="Space">${icon('jump')}</button></div>
    <div class="camera-tools">${btn('hero',tr('Show or hide Léa','Afficher ou masquer Léa'),'eye')}
    <button class="travel" data-cmd="shutter">${icon('camera')}${tr('Save photo','Enregistrer')}</button>
    ${btn('photo',tr('Exit photo mode','Quitter le mode photo'),'close')}</div>
    <dialog aria-labelledby="modalName">
      <div class="dialogtitle"><h1 id="modalName"></h1>${btn('escape',tr('Close','Fermer'),'close')}</div>
      <section></section>
    </dialog>
    <div id="notice" role="status"></div>`
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement)this.toast(tr('Esc to release the mouse','Échap pour libérer la souris'))
    })
    document.addEventListener('fullscreenchange',()=>{
      const toggle=el.querySelector('[data-cmd=fullscreen]')
      if(toggle)toggle.innerHTML=icon(document.fullscreenElement?'shrink':'expand')
    })
    this.rail=new TransitPanel(this,tr)
    this.dialog=el.querySelector('dialog')
    this.section=el.querySelector('section')
    this.name=el.querySelector('#here')
    this.message=el.querySelector('#notice')
    this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close()})
    el.addEventListener('click',e=>{
      const button=e.target.closest('button')
      if(e.target===this.dialog){
        const r=this.dialog.getBoundingClientRect()
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.close()
      }
      if(!button)return
      if(button.dataset.cmd)this.command(button.dataset.cmd)
      if(button.dataset.go!==undefined){
        this.close()
        this.travel(Number(button.dataset.go))
      }
      button.blur()
    })
  }
  applySettings(){
    const s=this.settings
    this.input.sensitivity=s.sensitivity
    this.input.flipY=s.flipY
    this.el.querySelector('[data-cmd=sound]').innerHTML=icon(s.muted||s.music+s.effects===0?'muted':'audio')
    this.sound.apply()
    savePreferences(s)
  }
  slider(id,label,min,max) {
    return '<label class="volume"><span>'+label+'</span><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step=".01" data-set="'+id+'" value="'+this.settings[id]+'"><output>'+Math.round(this.settings[id]*100)+'%</output></label>'
  }
  settingsPanel(kind){
    const audio=kind==='sound'
    this.panel(kind,audio?tr('Sound','Son'):tr('Settings','Réglages'),
      audio?'<p class="track">♫ Sunshine Boulevard · Purrple Cat</p>'+
        this.slider('music',tr('Music','Musique'),0,1)+this.slider('effects',tr('Effects','Bruitages'),0,1)+
        '<label class="check"><input data-set="muted" type="checkbox" '+(this.settings.muted?'checked':'')+'>'+tr('Mute all','Couper le son')+'</label>'+
        '<div class="credits"><a href="https://freelofi.com/albums/happy-place/" target="_blank" rel="noopener">Music by Purrple Cat</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · '+tr('Trimmed and compressed','Extrait compressé')+'<br>'+tr('Movement sounds','Bruitages')+' · <a href="https://elevenlabs.io/" target="_blank" rel="noopener">elevenlabs.io</a></div>'
      :this.slider('sensitivity',tr('Look speed','Sensibilité'),.3,2.2)+'<label class="check"><input data-set="flipY" type="checkbox" '+(this.settings.flipY?'checked':'')+'>'+tr('Invert vertical look','Inverser la verticale')+'</label><button class="passy-go eye-level" data-cmd="first">'+icon('eye')+(this.rig.first?tr('Follow Léa','Suivre Léa'):tr('First person','Vue piéton'))+' <kbd>B</kbd></button><div class="guide">'+[
        [tr('WASD / ↑ ↓ ← →','ZQSD / ↑ ↓ ← →'),tr('Move','Se déplacer')],['Shift',tr('Sprint','Courir')],[tr('Space ×2','Espace ×2'),tr('Double jump','Double saut')],
        [tr('Hold Space','Espace long'),tr('Glide','Planer')],
        [tr('Drag','Glisser'),tr('Look around','Regarder autour de soi')],['C',tr('Center camera','Recentrer la caméra')],
        [tr('Wheel / pinch','Molette / pincer'),tr('Zoom','Zoom')],['Y',tr('Show Léa in photos','Léa sur la photo')],
        ['L',tr('Lock mouse to look','Souris libre en jeu')],['Esc',tr('Release cursor','Libérer la souris')],
        ['B',tr('First person','Vue piéton')],['M',maps],['T',look],['P',tr('Free camera','Caméra libre')],['R / F',tr('Fly up / down','Voler en hauteur')],
        ['E',tr('Call car or get out','Appeler la voiture ou descendre')],['K / R',tr('Horn / rear view','Klaxon / vue arrière')],
        ['↵',tr('Board or exit the métro','Entrer ou sortir du métro')],['1 / 2 / 3',tr('Train cameras','Vues du métro')],
        ['F',tr('Full screen','Plein écran')],['G',tr('Toggle controls','Masquer les commandes')],['V',tr('Sound','Son')]
      ].map(([k,t])=>keys(k,t)).join('')+'</div>')
    for(const slider of this.section.querySelectorAll('input')){
      const s=this.settings,id=slider.dataset.set
      slider.oninput=()=>{
        s[id]=slider.type==='checkbox'?slider.checked:Number(slider.value)
        if(slider.type!=='checkbox')slider.nextElementSibling.textContent=Math.round(s[id]*100)+'%'
        if(id==='music'||id==='effects'){
          s.muted=false
          this.section.querySelector('[data-set=muted]').checked=false
        }
        this.applySettings()
      }
      if(id==='effects')slider.onchange=()=>this.sound.sample(2,.493)
    }
  }
  toast(text){
    clearTimeout(this.timer)
    this.message.textContent=text
    this.message.classList.add('visible')
    this.timer=setTimeout(()=>this.message.classList.remove('visible'),1900)
  }
  close(){
    this.mapObserver?.disconnect()
    this.dialog.classList.remove('map16')
    this.modal=''
    this.dialog.close()
    this.input?.reset()
    this.el.querySelector('.top.right').focus()
    this.renderer.gl.domElement.focus({preventScroll:true})
  }
  panel(kind,title,html) {
    this.input?.reset()
    this.sound.train(0)
    this.sound.engine(0)
    if(document.pointerLockElement)document.exitPointerLock()
    this.modal=kind
    this.dialog.querySelector('h1').textContent=title
    this.section.innerHTML=html
    this.dialog.showModal()
  }
  command(key) {
    if(this.modal&&(key==='first'||key==='metro'&&this.modal==='map'||key==='map'&&this.modal==='metro'))this.close()
    if(this.modal){
      if(key===this.modal||key==='escape')this.close()
      return
    }
    if(this.rail.command(key))return
    if(this.driver.command(key))return
    const {rig,hero,renderer}=this
    if(key==='fullscreen'||key==='fullKey'&&!rig.fly){
      const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
      action?.catch(()=>this.toast(tr('Try F11','Essaie F11')))
    }
    if(key==='map')travelPanel(this,tr)
    if(key==='help'||(key==='escape'&&!rig.fly))this.settingsPanel('help')
    if(key==='sound')this.settingsPanel('sound')
    if(key==='mouse'){
      const canvas=renderer.gl.domElement
      if(document.pointerLockElement)document.exitPointerLock()
      else if(canvas.requestPointerLock) {
        const failed=()=>this.toast(tr('Drag to look','Glisse pour regarder autour de toi'))
        try{canvas.requestPointerLock()?.catch(failed)}catch{failed()}
      }
    }
    if(key==='center')rig.center(this.player)
    if(key==='first'){
      rig.setFirst(!rig.first)
      this.photoUI()
      this.toast(rig.first?tr('First person · B','Vue piéton · B'):tr('Follow Léa · B','Suivre Léa · B'))
    }
    if(key==='time'){
      renderer.setLook((renderer.look+1)%3)
      this.el.querySelector('[data-cmd=time]').innerHTML=icon(['sun','sunset','moon'][renderer.look])
      this.toast([tr('Daylight','Jour'),tr('Sunset','Coucher du soleil'),tr('Night','Nuit')][renderer.look])
    }
    if(key==='photo'||key==='escape'&&rig.fly){
      rig.setFly(!rig.fly)
      this.photoUI()
    }
    if(key==='hud')this.el.classList.toggle('hidden')
    if(key==='hero'&&rig.fly)hero.root.visible=!hero.root.visible
    if(key==='shutter'&&rig.fly)this.capture=true
  }
  photoUI() {
    this.hero.root.visible=!this.rig.first
    this.el.classList.toggle('photo',this.rig.fly)
    this.el.classList.remove('hidden')
    this.el.querySelector('.legend').innerHTML=this.rig.fly?keys(tr('WASD','ZQSD'),tr('Fly','Voler'))+keys('R / F','↑ ↓')+keys('G',tr('Hide','Masquer')):movement
  }
  update(){
    if(this.capture) {
      this.capture=false
      this.renderer.gl.domElement.toBlob(blob=>{
        if(!blob)return
        const url=URL.createObjectURL(blob)
        const a=document.createElement('a')
        a.href=url;a.download='Petit-Paris-'+Date.now()+'.png';a.click()
        setTimeout(()=>URL.revokeObjectURL(url),20000)
      })
    }
    const p=this.rig.fly?this.rig.cam.position:this.player
    if(this.survey)updateMini(this,p)
    this.rail.update()
    const train=this.rail.active
    const name=train?tr('Line ','Ligne ')+train.id+(train.id===6&&train.d>900&&train.d<1160?' · Bir-Hakeim':''):this.survey?this.survey.streetName(p.x,p.z):locationName(p.x,p.z)
    if(name!==this.name.textContent)this.name.textContent=name
  }
}
