import { PI,TAU } from '../math.js'
const paper=0xfff9df

// Prebake glyphs, not thousands of unique sign textures. All shop names and
// house numbers remain ordinary data, never HTML or executable markup.
export class Lettering {
  constructor(atlas,db) {
    this.glyphs=new Map()
    const chars=new Set(Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890 &-Œ’ÉÈÊÀÇÎÔÜ.'))
    for(const text of [...db.shops.map(p=>p[2]),...db.axes.map(p=>p[0]),...db.numbers.map(p=>p[3])]){
      for(const ch of text.toUpperCase())chars.add(ch)
    }
    for(const ch of chars){
      let ratio=.67
      const uv=atlas.draw('letter'+ch,58,66,(ctx,w,h)=>{
        ctx.font='bold 47px Georgia, serif'
        ctx.fillStyle='white'
        ctx.textAlign='center'
        ratio=Math.min(1.13,ctx.measureText(ch).width/47)
        ctx.fillText(ch,w*.5,50,53)
      })
      this.glyphs.set(ch,{uv,ratio})
    }
    this.metro=atlas.draw('metro-roundel',154,154,(c,w,h)=>{
      c.fillStyle='#175075'
      c.beginPath();c.arc(77,77,76,0,TAU);c.fill()
      c.fillStyle='#ffe736'
      c.beginPath();c.arc(77,77,71,0,TAU);c.fill()
      c.fillStyle='#144265'
      c.font='900 111px Arial, sans-serif'
      c.textAlign='center';c.fillText('M',77,116)
    })
    this.rer=atlas.draw('rer-roundel',154,154,c=>{
      c.fillStyle='#fff9ec';c.beginPath();c.arc(77,77,76,0,TAU);c.fill()
      c.fillStyle='#112f70';c.beginPath();c.arc(77,77,69,0,TAU);c.fill()
      c.fillStyle='white';c.font='900 51px Arial';c.textAlign='center';c.fillText('RER',77,95)
    })
    this.plate=atlas.draw('plaqueEmaux',184,98,(c,w,h)=>{
      for(const [a,ink] of [[0,'#163945'],[3,'#298e66'],[8,'#faf1cf'],[10,'#173d89']]){
        c.fillStyle=ink;c.beginPath();c.roundRect(a,a,w-a*2,h-a*2,8);c.fill()
      }
      c.fillStyle='#fffbe7';c.font='bold 13px Georgia';c.textAlign='center'
      c.fillText('16ᵉ  ARRᵀ',92,25);c.fillRect(72,29,40,1.4)
      for(const a of [6,w-6])for(const b of [6,h-6]){
        c.beginPath();c.arc(a,b,1.8,0,TAU);c.fill()
      }
    })
  }
  write(b,text,x,y,z,width,height,ink=paper,spacing=.067) {
    const glyphs=Array.from(text.toUpperCase(),ch=>this.glyphs.get(ch)||this.glyphs.get(' '))
    const wide=glyphs.reduce((sum,g)=>sum+g.ratio+spacing,0)-spacing
    const scale=Math.min(height,width/Math.max(.1,wide))
    let xx=x-wide*scale*.5
    for(const g of glyphs){
      xx+=g.ratio*scale*.5
      if(g!==this.glyphs.get(' '))b.panel(xx,y,z,1.205*scale,1.379*height,ink,g.uv)
      xx+=(g.ratio*.5+spacing)*scale
    }
  }
  number(b,num,x,y,z) {
    const w=Math.min(.57,.214+.063*num.length)
    b.box(x,y,z,w,.263,.029,0xf5eddc)
    b.box(x,y,z+.016,w-.032,.235,.013,0x163c87)
    this.write(b,num,x,y,z+.033,w-.068,.183)
  }
  plaque(b,name,x,y,z,w=1.44) {
    b.box(x,y,z,w,.536*w,.045,0x214647)
    b.panel(x,y,z+.031,w,.536*w,0xffffff,this.plate)
    const a=name.split(' ')
    const top=a.length>1?a.shift():''
    this.write(b,top,x,y+.019*w,z+.045,.81*w,.087*w)
    this.write(b,a.join(' '),x,y-.087*w,z+.046,.823*w,.113*w)
  }
}
