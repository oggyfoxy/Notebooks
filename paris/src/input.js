import { clamp, hypot, min, max } from './math.js'

const playKeys=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'KeyQ','KeyZ','ShiftLeft','ShiftRight','Space','KeyC','KeyR','KeyF','PageUp','PageDown','KeyX'])
const commands={KeyE:'car',KeyK:'horn',KeyM:'map',KeyP:'photo',Escape:'escape',KeyH:'help',KeyV:'sound',KeyT:'time',KeyG:'hud',
  KeyB:'first',Digit1:'viewWindow',Digit2:'viewFront',Digit3:'viewOutside',KeyY:'hero',Enter:'shutter',KeyL:'mouse'}
const zero={x:0,z:0,lift:0,turn:0,tilt:0,fast:false,press:false,held:false}

export class Input {
  constructor(canvas,command,gesture) {
    this.canvas=canvas
    this.command=command
    this.keys=new Set()
    this.stick={x:0,z:0}
    this.drag=null
    this.sensitivity=1
    this.flipY=false
    this.locked=false
    this.reset()
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
      if(this.locked&&e.code==='Escape')return
      if(e.code==='Escape'){
        e.preventDefault()
        if(!e.repeat)command('escape')
        return
      }
      if(e.target.closest?.('input,select') || (e.target.closest?.('button')&&(e.code==='Space'||e.code==='Enter')))return
      if(playKeys.has(e.code)||commands[e.code])e.preventDefault()
      if(e.repeat)return
      if(commands[e.code]){command(commands[e.code]);return}
      if(!playKeys.has(e.code))return
      gesture()
      if(e.code==='Space')this.press=true
      if(e.code==='KeyC')command('center')
      if(e.code==='KeyF')command('fullKey')
      this.keys.add(e.code)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.reset())
    window.addEventListener('contextmenu',e=>{if(e.target===canvas)e.preventDefault()})
    canvas.addEventListener('pointerdown',e=>{
      gesture()
      canvas.focus({preventScroll:true})
      if(this.locked)return
      if(this.drag){
        if(e.pointerType==='touch'&&!this.pinch){
          this.pinch={id:e.pointerId,x:e.clientX,y:e.clientY}
          canvas.setPointerCapture(e.pointerId)
        }
        return
      }
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
      canvas.setPointerCapture(e.pointerId)
      canvas.classList.add('dragging')
    })
    canvas.addEventListener('pointermove',e=>{
      const d=this.drag
      if(d&&this.pinch){
        const p=this.pinch
        const pinch=hypot(d.x-p.x,d.y-p.y)
        const point=e.pointerId===p.id?p:e.pointerId===d.id?d:null
        if(point){
          point.x=e.clientX
          point.y=e.clientY
          this.zoom+=clamp((pinch-hypot(d.x-p.x,d.y-p.y))*.031,-2,2)
        }
        return
      }
      if(!d||e.pointerId!==d.id)return
      const scale=e.pointerType==='touch'?.0056:.00324
      this.aim(e.clientX-d.x,e.clientY-d.y,scale)
      d.x=e.clientX;d.y=e.clientY
    })
    // A drag is enough to orbit. An explicit double-click or L also
    // supports continuous mouse look without running into a screen edge.
    canvas.addEventListener('dblclick',e=>{
      if(!matchMedia('(pointer:coarse)').matches)command('mouse')
    })
    document.addEventListener('pointerlockchange',()=>{
      this.locked=document.pointerLockElement===canvas
      this.drag=null
      this.dx=this.dy=0
    })
    document.addEventListener('mousemove',e=>{
      if(this.locked)this.aim(e.movementX,e.movementY,.00279)
    })
    const release=e=>{
      if(e.pointerId===this.pinch?.id){this.pinch=null;return}
      if(e.pointerId===this.drag?.id&&this.pinch){
        this.drag=this.pinch
        this.pinch=null
        return
      }
      if(e.pointerId===this.drag?.id) {
        this.drag=null
        canvas.classList.remove('dragging')
      }
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release)
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      this.zoom+=clamp(e.deltaY*.008,-2,2)
    },{passive:false})
    this.bindTouch(gesture)
  }
  aim(dx,dy,scale) {
    this.dx-=dx*scale*this.sensitivity
    this.dy+=dy*scale*this.sensitivity*(this.flipY?-.708:.708)
  }
  bindTouch(gesture) {
    const stick=document.getElementById('joystick')
    if(!stick)return
    const handle=stick.firstElementChild
    let moving=null
    const move=e=>{
      if(e.pointerId!==moving)return
      const rect=stick.getBoundingClientRect()
      const x=e.clientX-(rect.x+rect.width/2), z=e.clientY-(rect.y+rect.height/2)
      const r=rect.width*.345,k=max(r,hypot(x,z))
      this.stick.x=x/k;this.stick.z=z/k
      handle.style.transform='translate('+x*r/k+'px,'+z*r/k+'px)'
    }
    stick.addEventListener('pointerdown',e=>{
      if(moving!==null)return
      gesture()
      moving=e.pointerId
      stick.setPointerCapture(e.pointerId)
      move(e)
    })
    stick.addEventListener('pointermove',move)
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{
      if(e.pointerId!==moving)return
      moving=null
      this.stick.x=this.stick.z=0
      handle.style.transform=''
    })
    for(const btn of document.querySelectorAll('[data-hold]')) {
      const key=btn.dataset.hold
      btn.addEventListener('pointerdown',e=>{
        gesture()
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        if(key==='Space')this.press=true
        this.keys.add(key)
        btn.classList.add('held')
      })
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(ev,()=>{
        this.keys.delete(key)
        btn.classList.remove('held')
      })
    }
  }
  reset() {
    this.pinch=null
    this.keys.clear()
    this.drag=null
    this.stick.x=this.stick.z=0
    this.press=false
    this.dx=this.dy=this.zoom=0
    this.canvas.classList.remove('dragging')
  }
  read(dt) {
    const down=(...keys)=>keys.some(k=>this.keys.has(k))
    const result={...zero,
      x:+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+this.stick.x,
      z:+down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+this.stick.z,
      turn:this.dx+dt*2.15*(down('KeyQ')-down('KeyZ')),
      tilt:this.dy+dt*1.52*(down('PageDown')-down('PageUp')),
      zoom:this.zoom, lift:down('KeyR','Space')-down('KeyF','KeyX'),
      press:this.press,held:down('Space'),
      fast:down('ShiftLeft','ShiftRight')||hypot(this.stick.x,this.stick.z)>.94}
    this.dx=this.dy=this.zoom=0
    this.press=false
    return result
  }
}
