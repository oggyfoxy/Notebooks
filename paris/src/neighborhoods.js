import {Model} from './geometry.js'
import {PI,cos,sin,random,hypot} from './math.js'
import {lawn,road,pathStone,sand,tiles} from './atlas.js'
import {sample,river} from './layout.js'
import {tree,shrub,hedge,topiary,boxwood} from './gardens.js'
import {bench,lamp,streetSign,planter,pennants} from './furniture.js'
import {row} from './houses.js'
import {fountain,plaza} from './landmarks/common.js'

// Reuse the same four levels of detail as the individual landmark streets.
// Each template owns its collision volumes in the same local coordinates.
function template(w,id) {
  const size=id%3===0?16:27
  const layers=new Map(),solids=[],blocks=[]
  const local={
    atlas:w.atlas,blocks,r:random(521993*id+8513),
    tile(x,z,range=0) {
      if(!layers.has(range))layers.set(range,new Model())
      return layers.get(range)
    },
    solid(...args){solids.push(args)}
  }
  row(local,0,0,0,size,17,{count:size===16?1:2,levels:id%4===0?[2,3]:[3,3,4,4,5],quiet:id%5===3})
  const parts=[]
  for(const [range,b] of layers){
    const key='houses-'+id+'-'+range
    w.prototypes.set(key,b.geometry())
    parts.push({key,range})
  }
  return {parts,solids,blocks,size}
}
function blockPlacer(w){
  const templates=new Map(),r=random(774)
  function block(x,z,width,depth,yaw=0) {
    const id=width<20?3*Math.floor(r(0,4)):3*Math.floor(r(0,5))+(r.chance(.5)?1:2)
    if(!templates.has(id))templates.set(id,template(w,id))
    const {size,parts,solids,blocks}=templates.get(id)
    const sx=width/size,sz=depth/17,sy=r(.877,1.147)
    const coords=(u,v)=>[x+u*sx*cos(yaw)+v*sz*sin(yaw),z-u*sx*sin(yaw)+v*sz*cos(yaw)]
    for(const {key,range} of parts)w.put(key,null,x,0,z,yaw,[sx,sy,sz],range,true)
    for(const [u,y,v,a,b,c,rot,kind] of solids){
      const [px,pz]=coords(u,v)
      w.solid(px,y*sy,pz,a*sx,b*sy,c*sz,yaw+rot,kind)
    }
    for(const bl of blocks){
      const [px,pz]=coords(bl.x,bl.z)
      w.blocks.push({x:px,z:pz,w:sx*bl.w,d:sz*bl.d,yaw,h:sy*bl.h})
    }
  }
  return block
}

function axes(w){
  const vertical=(x,z,v,width=6.322)=>w.strip(x,z,x,v,width,road,.014)
  const horizontal=(z,x,u,width=6.322)=>w.strip(x,z,u,z,width,road,.016)
  // Links from the quays to the parks and the southern boulevards.
  for(const x of [-62,56,139,177,215,252,278,310,338]){
    const edge=sample(river,x)
    vertical(x,edge.south+7.884,126,x===139?7.114:6.115)
  }
  for(const z of [29.89,68.61,105.49]){
    horizontal(z,-109,-27.5,5.62)
    horizontal(z,z<40?139:27.5,z<40?215:349,z>40&&z<90?5.77:6.118)
  }
  vertical(-97,12,124)
  vertical(102,50,126,7.143)
  vertical(30.9,105,124,5.429)
  vertical(-30.9,105,124,5.429)
  horizontal(20.116,56,139,3.393)
  // North of the Seine the streets diverge around the Arc and Louvre.
  for(const x of [-96,-62,278,310,338]){
    vertical(x,-215,sample(river,x).north-6.121)
  }
  vertical(252,-215,-173)
  vertical(260,-173,-46)
  vertical(252,-46,-32)
  vertical(237,-104,-33)
  vertical(159,-215,-104)
  vertical(84,-214,-134)
  for(const z of [-173.14,-136.02,-75.06,-45.48]){
    horizontal(z,z===-173.14?252:z===-136.02?159:237,351)
  }
  horizontal(-145.2,84,159)
  horizontal(-59.5,-110,-33)
  horizontal(-125.17,-110,-10)
  horizontal(-161.1,-110,-38)
  horizontal(-193,-110,84)
  vertical(-32,-213,-161)
  vertical(56,-83,-51.179)
  horizontal(-59.72,31,86)
  w.strip(119,-105,133,-104.05,6.614,road,.015)
}

// Small squares, with a footpath all the way through.
function square(w,x,z,width,depth,style){
  w.floor(x,z,width,depth,sand,.018)
  for(const s of [-1,1]){
    const u=x+s*(width*.263)
    w.floor(u,z,width*.362,depth-.734,lawn,.027)
    hedge(w,x+s*(width*.433),z,.522,depth-.684,.594)
    for(const a of [-1,1]){
      const v=z+a*depth*.318
      tree(w,x+s*width*.306,v,w.r(.797,1.047),a===1?style:0)
      shrub(w,x+s*width*.234,v-.583,.869,.014,1)
      lamp(w,x+s*width*.206,z+a*depth*.421,0,false,.819)
    }
    bench(w,x+s*4.164,z,-s*PI/2)
  }
  if(width>18&&depth>15) {
    plaza(w,x,z,3.717,tiles)
    fountain(w,x,z,2.029,style===2)
  }
}

function leftBank(w,block){
  for(const [x,z,width,depth,a=0] of [
    [-79.1,21.331,21.432,8.781,.125],
    [-79.241,86.056,23.171,18.436],
    [-79.355,116.244,22.443,12.737,PI],
    [-45.11,116.835,20.975,12.312,PI],[41.81,115.976,15.677,12.228,PI],
    [66.729,6.412,19.927,9.742,-PI/2],
    [79.226,86.137,29.153,18.63,PI],[79.136,116.115,28.785,12.545,PI],
    [120.231,85.775,21.889,18.425],[120.031,116.814,21.287,13.114,PI],
    [157.998,11.154,24.945,19.917,-.078],[195.86,16.372,24.339,12.145,-.113],
    [157.851,49.564,23.552,22.693,PI/2],[157.78,86.319,23.44,18.121,PI],
    [157.84,116.398,23.421,12.519,PI],[196.078,86.179,23.801,18.249],
    [196.147,116.512,23.801,12.639,PI],
    [233.721,48.301,20.331,22.566,PI/2],[265.109,54.713,13.882,12.08],
    [294.089,56.84,20.363,10.673],[323.979,56.715,15.186,10.451],
    [233.556,86.114,21.879,18.984],[265.085,86.39,14.635,18.988,PI],
    [323.947,86.381,16.079,18.839,PI],
    [233.369,116.663,22.411,13.201,PI],[265.175,116.581,14.22,12.117,PI],
    [294.275,116.138,19.775,12.183,PI],[323.941,116.33,15.324,12.312,PI]
  ])block(x,z,width,depth,a)
  square(w,-79.562,49.632,22.27,24.217,2)
  square(w,196.114,49.531,24.317,23.121,1)
  square(w,294.527,86.144,19.348,19.075,2)
}

function rightBank(w,block){
  // West of Chaillot and the tree-lined radial avenues around the Arc.
  for(const [x,z,width,depth,a=0] of [
    [-79.1,-48.7,21.5,8.48,.278],[-79.1,-77.12,18.43,18.941,-PI/2],
    [-79.1,-110.04,21.888,15.371],[-79.1,-178.2,21.471,17.355,PI],[-79.1,-205.23,21.171,11.44],
    [-49.802,-77.18,19.683,11.127,-PI/2],[-46.25,-117.8,15.77,6.58,PI],
    [-48.996,-142.87,20.87,13.701,PI/2],[-46.721,-176.855,16.517,18.244,-PI/2],
    [-46.573,-205.15,16.543,11.276],[-14.963,-205.244,22.841,11.649],
    [16.842,-205.177,23.088,11.783],[47.425,-205.127,23.144,11.973],[70.67,-204.884,13.788,11.061],
    [-15.542,-175.716,20.127,18.612,.201],[18.175,-179.446,18.573,12.363],
    [61.714,-178.337,22.846,14.754,.122],[60.847,-161.057,18.874,9.852,.409],
    [73.276,-143.982,11.771,8.87,.39],
    [48.40,-75.085,14.241,7.211,PI/2],
    [108.687,-127.323,19.97,16.559],[137.841,-124.75,24.859,22.21],
    [170.603,-123.244,11.91,12.5],[170.644,-155.973,14.214,10.044],
    [172.085,-194.061,23.485,15.352,PI/2]
  ])block(x,z,width,depth,a)
  square(w,-79.264,-142.713,22.874,23.17,0)
  // Narrow shopping streets on the east side of the Louvre and Montmartre.
  for(const [x,z,width,depth,a=0] of [
    [265.02,-195.018,26.895,12.923,PI/2],[294.172,-194.031,26.495,19.286,-PI/2],
    [324.359,-194.816,25.366,15.995,PI/2],[293.886,-154.416,19.534,23.153,PI],
    [324.284,-154.593,22.946,15.069,PI/2],
    [268.915,-120.168,13.156,9.628,-PI/2],[294.085,-120,19.644,17.389],
    [323.995,-120.014,15.599,16.541,PI],
    [248.344,-89.842,16.717,10.462,PI/2],[269.226,-89.934,16.941,8.14,-PI/2],
    [294.004,-89.513,20.11,15.253,PI],[324.526,-89.614,16.712,15.472],
    [248.715,-60.101,16.667,10.871,-PI/2],[269.316,-59.991,16.217,8.296,PI/2],
    [293.561,-60.224,19.887,16.768],
    [324.029,-28.681,16.456,19.47,PI]
  ])block(x,z,width,depth,a)
  square(w,324.233,-60.336,16.734,17.526,1)
  square(w,269.075,-155.09,11.184,20.56,2)
}

export function neighborhoods(w) {
  const block=blockPlacer(w)
  axes(w)
  leftBank(w,block)
  rightBank(w,block)
}
