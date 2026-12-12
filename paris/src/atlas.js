import * as T from 'three'
import { random, PI, TAU, tint } from './math.js'

const SIZE=3072, TILE=512
function canvas(size) {
  const c=document.createElement('canvas')
  c.width=c.height=size
  return c
}
function rgb(n) { return '#'+n.toString(16).padStart(6,'0') }
function rounded(c,x,y,w,h,r,fill) {
  c.fillStyle=fill
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}

// Light, edge wear, sand and mortar are painted into the tiles once at startup.
function pavers(ctx,kind) {
  const r=random(527+kind)
  const cobble=kind===2
  const square=kind===3
  const ny=cobble?20:square?8:12
  const nx=cobble?11:square?8:7
  const w=TILE/nx,h=TILE/ny
  const base=cobble?0xd4dce6:square?0xf9eee1:0xffe6bc
  ctx.fillStyle=rgb(cobble?0x98a0ac:square?0xcfbfa9:0xe6bf94)
  ctx.fillRect(0,0,TILE,TILE)
  for(let j=0;j<ny;j++){
    const shift=(j%2)*.5
    for(let i=0;i<nx;i++) {
      const col=rgb(tint(base,r(.922,1.04)))
      const y=j*h
      const rad=cobble?r(5,9):r(2,5)
      const dip=cobble?3:1.55
      for(const x of [(i+shift)*w,(i+shift)*w-TILE]) {
        if(x<-w)continue
        rounded(ctx,x+.5,y+.5,w-1,h-1,rad,cobble?'#717582':'#c69a72')
        rounded(ctx,x+1,y+1,w-2,h-dip,rad,'#fffae7')
        rounded(ctx,x+1.4,y+1.9,w-2.8,h-dip-1,rad,col)
        ctx.fillStyle='#fffcf533'
        ctx.fillRect(x+rad,y+2,w-rad*2,1.2)
      }
    }
  }
  speckle(ctx,r,9000,cobble?4:3)
}
function speckle(ctx,r,count,max) {
  for(let i=0;i<count;i++) {
    ctx.fillStyle=r.chance(.5)?'rgba(110,65,58,.062)':'rgba(255,255,255,.16)'
    ctx.fillRect(r(0,TILE),r(0,TILE),r(.3,max),r(.4,max))
  }
}
function turf(c) {
  const r=random(127)
  c.fillStyle='#e3f7ca'
  c.fillRect(0,0,TILE,TILE)
  for(let i=0;i<320;i++) {
    const x=r(0,TILE),y=r(0,TILE),size=r(6,55)
    c.fillStyle=r.chance(.5)?'#8bc15222':'#fde99436'
    for(const a of [-TILE,0,TILE])for(const b of [-TILE,0,TILE]) {
      if(x+a+size<0||x+a-size>TILE||y+b+size<0||y+b-size>TILE) continue
      c.beginPath();c.ellipse(x+a,y+b,size,size*.8,1,0,TAU);c.fill()
    }
  }
  for(let i=0;i<900;i++) {
    const x=r(0,TILE),y=r(0,TILE),size=r(2,6)
    c.fillStyle=r.pick(['#ffffc262','#5baa3640','#b9ce563f'])
    c.beginPath()
    c.moveTo(x,y);c.lineTo(x-size,y-size);c.lineTo(x,y-size*.5)
    c.lineTo(x+2,y-size*1.6);c.lineTo(x+3,y);c.fill()
  }
  speckle(c,r,12000,2)
}
function gravel(c){
  const r=random(301)
  c.fillStyle='#ffebca';c.fillRect(0,0,TILE,TILE)
  speckle(c,r,26000,3)
  for(let i=0;i<600;i++){
    c.fillStyle=r.pick(['#e4be9561','#fffcf8aa','#c69b7399'])
    c.beginPath();c.ellipse(r(0,512),r(0,512),r(.8,3),r(.4,2),0,0,TAU);c.fill()
  }
}

export const pathStone=0x0bffffff
export const lawn=0x0c87df45
export const road=0x0d8996b6
export const tiles=0x0effffff
export const sand=0x0ffde1ab
export const wallStone=0x10fdeacc

export class Atlas {
  constructor() {
    this.canvas=canvas(SIZE)
    this.c=this.canvas.getContext('2d')
    for(let i=0;i<6;i++) {
      const tile=canvas(TILE)
      const ctx=tile.getContext('2d')
      if(i===1)turf(ctx)
      else if(i===4)gravel(ctx)
      else pavers(ctx,i)
      this.c.save()
      this.c.beginPath();this.c.rect(i*TILE,0,TILE,TILE);this.c.clip()
      // Repeat the edge pixels inside each atlas cell for anisotropic taps.
      for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
        this.c.drawImage(tile,i*TILE+16+480*x,16+480*y,480,480)
      }
      this.c.restore()
    }
    this.x=0;this.y=TILE+4;this.height=0
    this.cache=new Map()
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.anisotropy=4
  }
  draw(id,w,h,draw) {
    if(this.cache.has(id))return this.cache.get(id)
    if(this.x+w+4>=SIZE) {this.x=0;this.y+=this.height+5;this.height=0}
    if(this.y+h+4>=SIZE)throw Error('Sign atlas overflow at '+id)
    const x=this.x+2,y=this.y+2,c=this.c
    c.save()
    c.translate(x,y)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    draw(c,w,h)
    c.restore()
    const uv=[(x+1)/SIZE,1-(y+h-1)/SIZE,(x+w-1)/SIZE,1-(y+1)/SIZE]
    this.cache.set(id,uv)
    this.x+=w+5
    this.height=Math.max(this.height,h)
    this.texture.needsUpdate=true
    return uv
  }
  text(label,background,ink='#fff3c9',font='Georgia,serif',w=384,h=88) {
    return this.draw([label,background,ink,font,w,h].join('|'),w,h,(c,w,h)=>{
      if(background){c.fillStyle=background;c.fillRect(0,0,w,h)}
      c.font='900 '+Math.round(h*.65)+'px '+font
      c.fillStyle=ink
      c.textBaseline='middle'
      c.textAlign='center'
      c.fillText(label,w/2,h*.54,w*.925)
    })
  }
  parisSign(name,number) {
    return this.draw('paris'+name,400,182,(c,w,h)=>{
      rounded(c,0,0,w,h,16,'#173436');rounded(c,4,4,w-8,h-8,14,'#218269')
      rounded(c,13,13,w-26,h-26,12,'#fff6ca');rounded(c,16,16,w-32,h-32,10,'#154399')
      c.textAlign='center';c.fillStyle='#fff9da';c.font='bold 22px serif'
      c.fillText(number+'ᵉ  ARRᵀ',200,48)
      c.font='900 48px serif';c.fillText(name,200,119,342)
      c.fillRect(146,62,108,2)
      for(const x of [9,w-9])for(const y of [10,h-10]){
        c.fillStyle='#fff4c9';c.beginPath();c.arc(x,y,3,0,TAU);c.fill()
      }
    })
  }
}
