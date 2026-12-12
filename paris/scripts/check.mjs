import {chromium} from 'playwright'
import {createServer} from 'vite'
import {strict as assert} from 'node:assert'
import {places} from '../src/layout.js'
import {districtPlaces} from '../src/passy/data.js'

const url=process.argv[2]
const vite=url?null:await createServer({server:{port:0,host:'127.0.0.1',hmr:false}})
await vite?.listen()
const home=url||vite.resolvedUrls.local[0]
const args=process.env.SOFTWARE?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:
  ['--enable-gpu','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--ignore-gpu-blocklist']
const errors=[]
async function open(b,hash,touch=false){
  const viewport=touch?{width:390,height:844}:{width:1216,height:812}
  const p=await b.newPage({viewport,locale:'fr-FR',hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(24000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url().slice(0,100)])})
  await p.goto(home+hash)
  await p.waitForSelector('#game')
  await p.waitForSelector('#cover',{state:'hidden'})
  return p
}
async function desktop(b){
  const p=await open(b,'#assomption')
  const where=()=>p.locator('#here').innerText()
  assert.equal(await where(),'Rue de l’Assomption')
  await p.mouse.move(600,415)
  await p.mouse.down()
  await p.mouse.move(785,352,{steps:5})
  await p.mouse.up()
  await p.keyboard.down('w')
  if(!url){
    await p.waitForFunction(()=>window.__paris.rig.yaw<.9&&window.__paris.ui.sound.track.currentTime>0&&window.__paris.ui.sound.samples)
    await p.waitForFunction(()=>Math.hypot(__paris.player.vx,__paris.player.vz)>0)
  }
  await p.keyboard.up('w')
  await p.keyboard.press('Space')
  if(!url)await p.waitForFunction(()=>!window.__paris.player.grounded)
  await p.keyboard.press('b')
  await p.keyboard.press('m')
  const link=new URL(await p.getAttribute('.map-short a','href'))
  assert.equal(link.searchParams.get('map_action'),'pano')
  assert.match(link.searchParams.get('viewpoint'),/^48\.85\d+,2\.2\d+$/)
  await p.click('[data-zoom="1"]')
  await p.click('[data-zoom="-1"]')
  await p.fill('input[type="search"]','59 assomption')
  assert.match(await p.locator('.results button').first().innerText(),/^59 Rue de l’Assomption/)
  await p.keyboard.press('Enter')
  await p.waitForSelector('dialog',{state:'hidden'})
  await p.keyboard.press('m')
  await p.click('.view-btn')
  if(!url)assert.equal(await p.evaluate(()=>__paris.rig.first),false)
  await p.keyboard.press('v')
  await p.check('[data-set="muted"]')
  if(!url)assert.ok(await p.evaluate(()=>__paris.ui.sound.track.paused))
  await p.keyboard.press('Escape')
  console.log('Keyboard, mouse, sound, pedestrian view, address, Street View and map passed')
  for(const [i,dest] of [...districtPlaces,...places].entries()){
    const n=i<districtPlaces.length?i+places.length:i-districtPlaces.length
    await p.keyboard.press('m')
    if(n===0)await p.click('summary')
    await p.click('[data-go="'+n+'"]')
    await p.waitForFunction(id=>location.hash===(id==='champ'?'':'#'+id)&&document.querySelector('#cover').hidden,dest.id)
    if(!url){
      const offset=await p.evaluate(({x,z})=>Math.hypot(__paris.player.x-x,__paris.player.z-z),dest)
      assert.ok(offset<.3,dest.id+' spawn obstructed')
    }
    if(i<3)assert.equal(await where(),dest.tag)
  }
  await p.keyboard.press('m')
  await p.click('.lookout')
  await p.waitForFunction(()=>location.hash==='#gardiens'&&document.querySelector('#here').textContent==='Les Gardiens')
  await p.keyboard.press('t')
  await p.keyboard.press('p')
  const save=p.waitForEvent('download')
  await p.keyboard.press('Enter')
  const file=await save
  assert.match(file.suggestedFilename(),/\.png$/)
  assert.equal(await file.failure(),null)
  await p.keyboard.press('Escape')
  console.log('All destinations and photo download passed')
  await p.close()
}
async function phone(b){
  const p=await open(b,'#mozart',true)
  await p.tap('.radar')
  await p.tap('[data-go="'+(places.length+1)+'"]')
  await p.waitForFunction(()=>document.querySelector('#here').textContent==='Rue de Passy')
  await p.tap('.bottom .travel')
  await p.tap('.view-btn')
  await p.waitForSelector('dialog',{state:'hidden'})
  await p.tap('[data-hold=Space]')
  await p.tap('.top button[data-cmd=help]')
  await p.tap('dialog [data-cmd=first]')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  console.log('Touch map, movement controls, settings and viewport passed')
  await p.close()
}
let b
try{
  b=await chromium.launch({args})
  await desktop(b)
  await phone(b)
  assert.deepEqual(errors,[])
}finally{
  if(errors.length)console.error(errors.slice(0,6))
  await b?.close()
  await vite?.close()
}
