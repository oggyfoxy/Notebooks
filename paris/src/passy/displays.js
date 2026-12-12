import {random,TAU} from '../math.js'

// Hand-drawn shop interiors grouped by OSM activity, baked once per atlas.
// All panes share one material and remain cheap to draw down a long street.
const groups={
  table:'restaurant bar cafe pub ice_cream fast_food food_court hotel',
  bread:'bakery pastry chocolate confectionery deli cheese butcher',
  plants:'florist garden_centre',
  grocery:'convenience supermarket greengrocer organic variety_store frozen_food',
  clothes:'clothes boutique tailor fashion fabric',
  laundry:'laundry dry_cleaning',
  office:'bank insurance travel_agency estate_agent post_office car rental',
  care:'pharmacy beauty cosmetics hairdresser perfumery chemist massage optician hearing_aids',
  bottle:'wine alcohol beverages',
  shelf:'books stationery gift electronics mobile_phone tobacco games music',
  gallery:'museum gallery kitchen furniture interior_decoration',
  shoes:'shoes jewelry bag watches leather',
  hall:''
}
const themes=new Map()
for(const [theme,names] of Object.entries(groups))for(const tag of names.split(' '))themes.set(tag,theme)
const light=['#ffe9a8','#efc484','#fff0d4','#ffcb8b']
const swatches=['#ef7252','#edb555','#5ac4ac','#4970a5','#cd455e','#f9dda2','#8e5c7d','#e4c4a5']
const dark='#1a2e3c',wood='#754437',brass='#efb355',white='#ffedd4'

function display(c,W,H,theme,index) {
  const r=random(8901+index*7143+theme.charCodeAt(1)*337)
  const rect=(x,y,w,h,col,rad=0)=>{
    c.fillStyle=col
    if(rad){c.beginPath();c.roundRect(x,y,w,h,rad);c.fill()}
    else c.fillRect(x,y,w,h)
  }
  const dot=(x,y,w,h,col,angle=0)=>{
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill()
  }
  const poly=(col,...pts)=>{
    c.fillStyle=col;c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.closePath();c.fill()
  }
  const shelf=y=>{
    rect(2,y+5,186,8,'#19172577')
    rect(0,y,190,7,wood);rect(0,y,190,2,brass)
  }
  const plant=(x,y,scale)=>{
    c.save();c.translate(x,y);c.scale(scale,scale)
    for(let i=-3;i<=3;i++){
      const high=r(19,31),a=i*.36
      for(const off of [-1,1])dot(i*6,-high,5.9,14.4,r.pick(['#4d974d','#2b7456','#9ecd54']),a+off*.27)
      if(theme==='plants'){
        const col=r.pick(['#ff496a','#ffe173','#f99365','#f7a8a2'])
        for(let j=0;j<5;j++)dot(i*6+4*Math.sin(j*TAU/5),-high-9+4*Math.cos(j*TAU/5),4,4,col)
        dot(i*6,-high-9,3,3,white)
      }
    }
    poly(r.pick(['#e78759','#e8bd80','#acf0d1']),-20,-20,20,-20,14,0,-13,0)
    rect(-21,-21,42,5,'#fff0aa')
    c.restore()
  }
  const wall=c.createLinearGradient(0,0,0,H)
  wall.addColorStop(0,dark)
  wall.addColorStop(.31,index?'#724f45':'#374a50')
  wall.addColorStop(.68,index?'#b47757':'#997967')
  wall.addColorStop(1,'#20313d')
  rect(0,0,W,H,wall)
  for(const x of [7,41,95,147,180])rect(x,0,3,243,'#1b243e40')
  for(const x of [36,139]){
    const y=x===36?37:24
    const glow=c.createRadialGradient(x,y,0,x,y,76)
    glow.addColorStop(0,'#ffd174b0');glow.addColorStop(1,'#ffb66000')
    rect(x-75,y-75,150,150,glow)
    rect(x-1,0,2,y,dark)
    dot(x,y+6,10,9,white)
    poly(index?'#cc7946':'#274f59',x-11,y-6,x+11,y-6,x+18,y+5,x-18,y+5)
    rect(x-18,y+5,36,3,'#ffdd8f')
  }
  if(theme==='table'||theme==='hall'){
    for(let i=0;i<3;i++){
      const x=17+i*56
      rect(x,69,44,58,dark);rect(x+3,72,38,52,brass)
      rect(x+5,74,34,48,'#31535a')
      for(let j=0;j<6;j++)rect(x+10,83+j*6,r(9,24),1.6,white)
    }
    rect(0,145,W,27,wood);rect(0,144,W,3,brass)
    rect(0,175,W,50,index?'#802e39':'#235052',9)
    for(let i=0;i<12;i++)rect(i*16,177,1,43,'#ffedcd55')
    for(const x of [32,152]){
      rect(x-4,188,8,56,dark)
      dot(x,230,25,5,dark)
      dot(x,188,47,10,'#863d30')
      dot(x,184,47,10,'#ffe9c3')
      dot(x,184,13,4,'#cb7551')
      rect(x-6,173,13,10,white,3)
      dot(x,173,6.6,2.4,'#8a482e')
    }
    plant(93,211,1.33)
    if(theme==='hall'){
      rect(0,24,188,219,'#0e294664')
      rect(60,77,64,40,dark,5);rect(62,79,60,36,white,4)
      c.font='900 16px Georgia';c.fillStyle='#774234';c.textAlign='center'
      c.fillText('OUVERT',92,103,54)
    }
  }else if(theme==='clothes'){
    rect(7,74,179,3,brass)
    for(let i=0;i<10;i++){
      const x=i*18
      rect(x+2,83,23,84,r.pick(swatches),8)
      rect(x+7,93,3,74,'#241f3645')
    }
    rect(0,74,W,165,'#1129447b')
    for(const x of [48,136]){
      const col=r.pick(swatches)
      rect(x-2,146,4,69,brass)
      dot(x,216,25,5,'#413636');dot(x,213,24,4,brass)
      rect(x-5,82,10,21,'#efc68b');dot(x,74,11,15,white)
      poly(col,x-7,91,x-23,96,x-36,126,x-24,131,x-16,116,x-13,132,x-33,181,x+34,181,x+14,132,x+17,114,x+26,131,x+35,126,x+22,96,x+7,91)
      poly('#542d5744',x+2,106,x+17,109,x+12,132,x+32,181,x+10,181)
      rect(x-15,131,31,5,white)
      poly(white,x-9,91,x,104,x+8,91)
    }
  }else if(theme==='laundry'){
    for(const y of [64,146])for(const x of [8,94]){
      rect(x,y,78,79,'#abcad0',6);rect(x+4,y+3,72,72,'#e8e7d8',5)
      rect(x+6,y+6,32,8,'#5d97ac',3);dot(x+65,y+10,5,5,'#eb6554')
      dot(x+39,y+44,27,27,'#828795')
      dot(x+39,y+44,22,22,dark);dot(x+45,y+47,15,12,'#325480')
      dot(x+32,y+35,10,4,'#94d4ed',-.55)
      dot(x+54,y+57,4,3,'#b3dfec')
    }
  }else if(theme==='office'||theme==='gallery'){
    for(const x of [13,108]){
      rect(x,63,61,83,dark,4);rect(x+3,66,55,77,'#fff3d4')
      rect(x+8,71,45,46,r.pick(swatches))
      dot(x+22,89,9,9,'#ffce54')
      poly('#206f72',x+8,117,x+32,92,x+53,115,x+53,117)
      rect(x+9,122,40,4,dark);rect(x+9,130,26,3,dark)
    }
    shelf(188);plant(39,187,1.36)
    rect(95,150,65,41,dark,3);rect(122,189,8,26,dark)
    rect(10,207,168,45,wood);rect(10,207,168,6,brass)
  }else if(theme==='plants'){
    for(const y of [129,211]){
      for(let i=0;i<3;i++)plant(i*60+32,y,r(1.34,1.88))
      shelf(y)
    }
  }else{
    for(const y of [101,158,215]){
      if(theme==='bread'){
        for(let i=0;i<6;i++) {
          const x=17+i*30
          if(y===101){
            dot(x,y-20,10,27,'#ed9339',.33)
            for(let j=0;j<3;j++)dot(x-4+j*3,y-11-j*11,7,2.1,'#fff1c1',.55)
          }else if(y===158){
            dot(x,y-4,14,3,white)
            rect(x-11,y-21,22,16,'#db9241',3)
            rect(x-12,y-26,24,9,'#ffdbbd',4)
            dot(x+1,y-29,5,5,'#f64050')
          }else{
            dot(x,y-12,14,10,'#d67235',.38)
            dot(x-2,y-14,11,7,'#ffd16a',.26)
            rect(x-10,y-4,20,3,'#ffd6a9')
          }
        }
      }else if(theme==='grocery'){
        for(let i=0;i<9;i++){
          const x=12+i*20
          for(const j of [1,0])dot(x+j*4,y-15-j*14,11,11,i<3?'#fb5747':i<6?'#91c84b':'#ffb132')
          rect(x-8,y-6,20,8,'#e89e55')
        }
      }else if(theme==='shoes'){
        for(let i=0;i<3;i++){
          const x=31+i*61
          rect(x-21,y-20,29,18,r.pick(swatches),5)
          rect(x-21,y-12,49,11,white,6);rect(x-19,y-5,45,4,dark)
        }
      }else if(theme==='shelf'){
        let x=2
        while(x<184){
          const h=r(21,46),w=r(5,14)
          rect(x,y-h,w,h,r.pick(swatches))
          rect(x+1,y-h+5,w-2,2,brass)
          x+=w+1
        }
      }else{
        for(let i=0;i<7;i++){
          const x=14+i*27,h=r(17,29)
          const col=theme==='care'?r.pick(['#77d3bd','#e7e0c3','#e5b4ce']):r.pick(['#344348','#302536','#348062'])
          rect(x-4,y-h-13,8,14,col);rect(x-4,y-h-14,8,4,brass)
          rect(x-9,y-h,18,h,col,4)
          rect(x-9,y-h+6,18,11,r.pick(light));rect(x-7,y-h+9,8,2,dark)
        }
      }
      shelf(y)
    }
  }
  // Blue bounce from the sky, diagonal glints and a timber frame.
  rect(0,0,190,246,'#26609629')
  poly('#d5faff24',0,151,97,0,150,0,0,210)
  poly('#d5faff20',4,226,164,0,172,0,7,236)
  for(const x of [0,183])rect(x,0,5,244,'#24344488')
  rect(1,0,187,6,'#16264188')
}
export function displayAtlas(atlas){
  const textures={}
  for(const theme of Object.keys(groups)){
    textures[theme]=[0,1].map(i=>atlas.draw('display-'+theme+i,188,244,(c,w,h)=>display(c,w,h,theme,i)))
  }
  return (type,i,door)=>textures[door?'hall':themes.get(type)||'shelf'][i%2]
}
