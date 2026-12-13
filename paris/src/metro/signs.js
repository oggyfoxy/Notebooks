import {lines} from './path.js'
import {PI, sin, cos} from '../math.js'

const navy='#172e64',white='#fffcf0'
function disc(c,x,y,r,color,text=''){
  c.beginPath();c.arc(x,y,r,0,2*PI)
  c.fillStyle=color;c.fill()
  if(text){
    c.fillStyle='#182449';c.font='900 '+r*1.6+'px Arial,sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText(text,x,y+r*.07)
  }
}
export function stationSign(w,stop){
  const big=stop.name.length>15
  const bir=stop.name==='Bir-Hakeim'
  const h=bir?101:76
  return w.atlas.draw('platform'+stop.line+stop.name,big?514:332,h,(c,W,H)=>{
    c.fillStyle='#585967';c.fillRect(0,0,W,H)
    c.fillStyle=navy;c.fillRect(3,3,W-6,H-6)
    disc(c,37,37,24,lines[stop.line].color,stop.line)
    c.fillStyle=white
    c.font='700 47px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(stop.name,29+W*.5,40,W-84)
    if(bir){
      c.fillStyle='#96542e';c.fillRect(3,71,W-6,27)
      c.font='italic 700 22px Arial,sans-serif'
      c.fillStyle=white;c.fillText('Tour Eiffel',W*.5,86)
    }
  })
}
export function destination(w,id,direction) {
  const name=lines[id].directions[direction>0?1:0]
  return w.atlas.draw('train'+id+direction,328,58,(c,W,H)=>{
    c.fillStyle='#131b2b';c.fillRect(0,0,W,H)
    disc(c,31,H/2,22,lines[id].color,id)
    c.font='bold 34px monospace';c.textAlign='center'
    c.fillStyle='#ffc471';c.fillText(name,185,31,248)
  })
}
export function diagram(w,id) {
  const {stops}=w.rail[id]
  const line=lines[id]
  return w.atlas.draw('diagram'+id,642,96,(c,W,H)=>{
    c.fillStyle='#fffbec';c.fillRect(0,0,W,H)
    disc(c,39,45,29,line.color,id)
    c.fillStyle=line.color;c.fillRect(66,40,W-66,9)
    for(const s of stops) {
      const x=124+(W-190)*s.i/(stops.length-1)
      disc(c,x,44,10,navy);disc(c,x,44,6,'white')
      c.textBaseline='middle';c.textAlign='center'
      c.font='bold 17px Arial,sans-serif';c.fillStyle=navy
      c.fillText(s.name,x,s.i%2?70:21,124)
      if(s.name==='Trocadéro'){
        const alt=id===6?9:6
        disc(c,x,s.i%2?20:70,13,lines[alt].color,alt)
      }
    }
  })
}
// Original travel posters, shared by the stops of both routes.
export function affiche(w,i) {
  return w.atlas.draw('voyages'+i,248,316,(c,W,H)=>{
    const [sky,water,sun,hill,land,place,subtitle]=[
      ['#f68c67','#4371b5','#ffd15d','#c44449','#1b2b5d','PARIS','La Seine au couchant'],
      ['#57c8d8','#123964','#ffeb94','#21838d','#154c5f','ÉTRETAT','Le train de la mer'],
      ['#a09bf7','#6850b7','#ffc85a','#ff7488','#272254','MONTMARTRE','Les nuits de Paris'],
      ['#ffcc6c','#3788b7','#fff295','#ffa06c','#114473','ANTIBES','Sous le soleil du Midi']
    ][i]
    c.fillStyle='#fff5d5';c.fillRect(0,0,W,H)
    c.fillStyle=sky;c.fillRect(8,8,232,300)
    c.beginPath();c.rect(8,8,232,300);c.clip()
    disc(c,166,135,58,sun)
    const shape=(pts,col)=>{
      c.beginPath();for(const [x,y] of pts)c.lineTo(x,y)
      c.closePath();c.fillStyle=col;c.fill()
    }
    shape([[0,201],[39,170],[117,187],[236,138],[258,254],[0,267]],hill)
    c.fillStyle=water;c.fillRect(0,214,W,112)
    for(let j=0;j<12;j++){
      c.fillStyle=j%3?sky:sun;c.fillRect(146+sin(j)*23,217+j*6,39-2*j,2.4)
    }
    c.fillStyle=land
    if(i===0){
      for(const a of [-1,1]){
        const curve=(x,y)=>[101+x*a,y]
        shape([[101,68],curve(16,164),curve(43,212),curve(27,212),curve(6,170)],land)
      }
      for(const [x,y,v] of [[85,136,32],[72,177,58],[67,188,68]])c.fillRect(x,y,v,6)
      c.fillRect(8,206,232,9)
      for(let j=0;j<5;j++)c.fillRect(18+50*j,213,5,12)
    }else if(i===1){
      shape([[8,127],[72,141],[96,160],[158,198],[143,226],[133,225],[134,206],[107,190],[81,193],[66,226],[8,238]],land)
      shape([[194,224],[203,176],[210,221]],land)
    }else if(i===2){
      for(let j=0;j<18;j++){
        const x=3+j*16,y=170+cos(j*.74)*21
        c.fillStyle=land;c.fillRect(x,y,16,130)
        c.fillStyle=sun;c.fillRect(x+5,y+9,4,8)
      }
      for(let j=-1;j<=1;j++){
        let x=114+j*36,y=133+Math.abs(j)*16
        disc(c,x,y,18,land)
        c.fillStyle=land;c.fillRect(x-18,y,36,74);c.fillRect(x-1,y-26,3,14)
      }
    }else{
      for(let j=0;j<3;j++){
        const x=43+j*68,y=248-j*13
        shape([[x-25,y],[x+36,y],[x+21,y+12],[x-11,y+12]],land)
        shape([[x,y-6],[x,y-55-j*12],[x-18,y-6]],white)
        shape([[x+2,y-6],[x+2,y-76],[x+28,y-6]],sun)
      }
    }
    c.fillStyle=land;c.font='900 43px Arial,sans-serif';c.textAlign='center';c.textBaseline='alphabetic'
    c.fillText(place,124,57,211)
    c.fillStyle='#ffefbc';c.font='italic bold 20px Georgia,serif';c.fillText(subtitle,124,294,216)
  })
}
