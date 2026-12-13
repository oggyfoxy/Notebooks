import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,copyFile,cp} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const result=await build({
  entryPoints:['src/main.js'],bundle:true,minify:true,write:false,outdir:'dist',
  loader:{'.woff2':'dataurl','.woff':'dataurl','.webp':'dataurl','.mp3':'dataurl','.bin':'dataurl'},
  target:'es2020',legalComments:'none',define:{'import.meta.env.DEV':'false'}
})
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text
const css=result.outputFiles.find(f=>f.path.endsWith('.css')).text
const html=(await readFile('index.html','utf-8'))
  .replace('</head>',()=>'<style>'+css+'</style></head>')
  .replace('<script type="module" src="./src/main.js"></script>',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>')
const licenses=await Promise.all(['three','fflate','@fontsource/nunito','@fontsource/lilita-one'].map(async name=>{
  const text=await readFile('node_modules/'+name+'/LICENSE','utf8')
  return name+'\n'+text
}))
const out=path.resolve('dist')
await mkdir(out,{recursive:true})
const content=html+'\n<!--\n'+licenses.join('\n\n').replaceAll('--','—')+'\n-->\n'
const data=await readFile('public/data/passy.bin')
const version=createHash('sha256').update(data).digest('hex').slice(0,12)
await writeFile(path.join(out,'index.html'),content.replace('./data/passy.bin','./data/passy.bin?v='+version))
await mkdir(path.join(out,'audio'),{recursive:true})
const track='audio/sunshine-boulevard.mp3'
await copyFile('public/'+track,path.join(out,track))
await cp('public/data',path.join(out,'data'),{recursive:true})
const local=content
  .replace('./data/passy.bin','data:application/octet-stream;base64,'+data.toString('base64'))
  .replace('./'+track,'data:audio/mpeg;base64,'+(await readFile('public/'+track)).toString('base64'))
await writeFile('Petit-Paris.html',local)
console.log('Portable build, '+(Buffer.byteLength(content)/1024).toFixed(0)+' KiB')
