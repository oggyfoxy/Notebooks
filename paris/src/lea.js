import * as T from 'three'
import { unzlibSync } from 'fflate'
import rig from './assets/lea-rig.json'
import packed from './assets/lea.bin?url&inline'
import { model } from './geometry.js'
import { umbrella } from './parasol.js'
import { sin,cos,clamp,damp,smoothstep,mix } from './math.js'

// Positions use 0.1 mm fixed point. Each vertex has two joint indices, a weight,
// a normal, hand-painted sRGB, a surface type and an outline thickness.
export function readGeometry(url,meta) {
  const raw=atob(url.slice(url.indexOf(',')+1))
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  const data=unzlibSync(bytes)
  const view=new DataView(data.buffer,data.byteOffset)
  const count=meta.points
  const p=new Float32Array(count*3),n=new Int8Array(count*3)
  const colors=new Uint8Array(count*4),uv=new Float32Array(count*2).fill(-1)
  const joints=new Uint8Array(count*4),weights=new Uint8Array(count*4)
  const lines=new Uint8Array(count)
  for(let i=0;i<count;i++) {
    const off=17*i
    for(let k=0;k<3;k++){
      p[3*i+k]=view.getInt16(off+k*2,true)*.0001
      n[3*i+k]=view.getInt8(off+6+k)
      colors[4*i+k]=data[off+9+k]
    }
    colors[4*i+3]=data[off+12]
    joints[4*i]=data[off+13]
    joints[4*i+1]=data[off+14]
    weights[4*i]=255-data[off+15]
    weights[4*i+1]=data[off+15]
    // Keep the gathered waist fixed while the lower folds follow the legs.
    if(meta.bones[joints[4*i]][0]==='skirtL'){
      const fade=smoothstep(.745,.982,p[3*i+1])
      weights[4*i]=Math.round(weights[4*i]*(1-fade))
      weights[4*i+1]=Math.round(weights[4*i+1]*(1-fade))
      weights[4*i+2]=255-weights[4*i]-weights[4*i+1]
    }
    lines[i]=data[off+16]
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('normal',new T.BufferAttribute(n,3,true))
  geo.setAttribute('paint',new T.BufferAttribute(colors,4,true))
  geo.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
  geo.setAttribute('line',new T.BufferAttribute(lines,1,true))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  const Index=meta.width===2?Uint16Array:Uint32Array
  geo.setIndex(new T.BufferAttribute(new Index(data.buffer,data.byteOffset+meta.offset,(data.length-meta.offset)/meta.width),1))
  return geo
}
export function attachSkeleton(mesh,meta) {
  const bones={},locations={}
  const list=meta.bones.map(([key,parent,x,y,z])=>{
    const b=bones[key]=new T.Bone()
    b.name=key
    locations[key]=new T.Vector3(x,y,z)
    b.position.copy(locations[key])
    if(parent)b.position.sub(locations[parent])
    ;(bones[parent]||mesh).add(b)
    return b
  })
  mesh.bind(new T.Skeleton(list))
  mesh.frustumCulled=false
  return bones
}
function ink(mesh) {
  const lines=new T.SkinnedMesh(mesh.geometry,new T.ShaderMaterial({
    side:T.BackSide,
    vertexShader:`
      attribute float line;
      varying float width;
      #include <skinning_pars_vertex>
      void main(){
        vec3 transformed=position,objectNormal=normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        vec3 n=normalize(normalMatrix*objectNormal);
        width=line;
        p.xy+=n.xy*line*min(.0074,.00087+.00097*abs(p.z));
        p.z-=.0026+.0013*abs(p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying float width;
      void main(){if(width<.01)discard;gl_FragColor=vec4(.155,.077,.113,1.);}`
  }))
  lines.bind(mesh.skeleton,mesh.bindMatrix)
  lines.frustumCulled=false
  lines.renderOrder=1
  lines.name='Contour'
  mesh.add(lines)
  return lines
}

export function lea(world) {
  const root=new T.Group()
  root.name='Léa'
  world.scene.add(root)
  const mesh=new T.SkinnedMesh(readGeometry(packed,rig),world.material)
  const b=attachSkeleton(mesh,rig)
  const outline=world.software?null:ink(mesh)
  root.add(mesh)
  const scale=1.28
  mesh.scale.setScalar(scale)
  const parasol=new T.Mesh(model(umbrella),world.material)
  parasol.visible=false
  root.add(parasol)
  let phase=0,stride=0,sprint=0,air=0,glide=0,splash=0
  const handPoint=new T.Vector3()
  return {root,mesh,b,outline,
  seated(car,v,time) {
    stride=air=sprint=glide=splash=0
    parasol.visible=false
    const breathing=sin(time*2.35)
    root.position.set(.379,-.25,-.237).applyQuaternion(car.quaternion).add(car.position)
    root.quaternion.copy(car.quaternion)
    root.scale.setScalar(.817)
    b.hips.position.set(0,.89,0)
    b.hips.rotation.set(.019,0,0)
    b.spine.rotation.set(.018,0,.135*v.bank)
    b.chest.rotation.set(.019+.005*breathing,0,0)
    b.neck.rotation.set(-.064,v.steer*.125,0)
    b.head.rotation.set(-.054+.013*breathing,v.steer*.481+.027*sin(time),-.05*v.steer)
    b.strand.rotation.set(-.229+.063*sin(5.14*time),.073*sin(2.84*time),-.03)
    b.tip.rotation.set(.151*sin(3.83*time),.107*sin(2.01*time),.099*cos(4.671*time))
    b.tuft.rotation.x=.066*sin(time*4)
    for(const a of [-1,1]){
      const k=a<0?'L':'R'
      b['eye'+k].scale.y=1-.955*Math.pow(Math.max(0,cos(time*1.553+1.93)),265)
      b['leg'+k].rotation.set(-1.39,.015*a,0)
      b['knee'+k].rotation.set(1.122,0,0)
      b['foot'+k].rotation.set(.176,.079*a,.014*a)
      b['skirt'+k].rotation.set(-1.236,0,.042*a)
      b['skirt'+k].position.z=.176
      b['skirt'+k].scale.set(.957,.878,.96)
      b['ribbon'+k].rotation.set(.018,.014*a,.04*a)
      const reach=a*v.steer
      b['upper'+k].rotation.set(-.723+reach*.51,-.103*a,.033*a,'ZXY')
      b['lower'+k].rotation.set(-1.167-.288*reach,0,0)
      b['hand'+k].rotation.set(.171,.221*a,-.14*a)
    }
  },
  pose(p,time,dt){
    const speed=Math.hypot(p.vx,p.vz)
    stride=damp(stride,clamp(speed/5.45,0,1),13,dt)
    sprint=damp(sprint,smoothstep(6.65,11,speed),10,dt)
    air=damp(air,p.grounded?0:1,17,dt)
    glide=damp(glide,p.glide?1:0,17,dt)
    splash=damp(splash,p.swimming?1:0,15,dt)
    phase+=dt*(8.1+speed*.727)
    const walk=stride*(1-air)*(1-splash),run=sin(phase)*walk
    const breathing=sin(time*2.37),still=(1-stride)*(1-air)
    const fall=clamp(-p.vy/11,0,1)
    const bounce=p.squash>0?p.squash:0
    const hop=air*(1-glide)
    const joy=hop*(1-fall)
    const sway=.44*sin(time*.89)+.56*cos(time*.623)
    root.position.set(p.x,p.y+.029,p.z)
    root.rotation.set(0,p.facing,0)
    root.scale.setScalar(1)
    const hipDip=.008+.064*run*run+.016*sprint*walk+.436*bounce
    b.hips.position.set(.007*still+.011*run,.89-hipDip+.043*splash*cos(time*4.4),-.006*still)
    b.hips.rotation.set(.032*walk-.047*glide,-.137*run-.049*still,-.024*run+.025*still)
    b.spine.rotation.set(.044*walk+.102*sprint+.156*hop+.444*splash+.35*bounce,.205*run+.194*still,.048*run+(p.bank||0)-.038*still)
    b.chest.rotation.set(-.018+.016*breathing+.095*walk,.102*run+.085*still,.014*still)
    b.neck.rotation.set(-.061-.048*sprint,-.14*run+.059*still,.027*still)
    b.head.rotation.set(-.038+.026*breathing-.079*walk+.111*hop-.381*splash,
        -.058*run+still*(.121+.112*sway),-.068*still+.038*sin(1.839*time)-.031*run)
    const closed=Math.pow(Math.max(0,cos(time*1.553+1.93+.37*sin(time*1.231))),265)
    b.strand.rotation.set(-.093+.084*sin(3.35*time)+.227*walk-.078*run-.32*glide,
      .027*sin(time*3.114)+.054*walk,-.107+.043*breathing+.174*run)
    b.tip.rotation.set(.113*cos(3.841*time)+.157*run-.282*air,.075*sin(time*2.11),.116*sin(time*2.722)+.225*run)
    b.tuft.rotation.x=.066*sin(time*4.178)+.155*walk
    for(const a of [-1,1]) {
      const k=a<0?'L':'R'
      const side=a*run
      b['eye'+k].scale.y=1-.964*closed
      // The ankle describes a lifted elliptical arc. An analytic two-link
      // solve keeps the planted leg long and folds the advancing knee.
      const lift=Math.max(0,a*cos(phase))*walk
      const u=side*(.321+.091*sprint)-.006
      const h=.798-hipDip-lift*lift*(.126+.206*sprint)
      const flex=Math.acos(clamp(Math.sqrt(u*u+h*h)/.801,0,1))
      const angle=Math.atan2(-u,h)
      let thigh=angle-flex+.032
      let knee=Math.max(.0,2*flex-.069)
      let ankle=-thigh-knee+.437*lift
      thigh=mix(thigh,a<0?-.826+.4*fall:-.13,hop)
      knee=mix(knee,a<0?.91:1.027-.571*fall,hop)
      ankle=mix(ankle,a<0?.325:.37,air)
      thigh=mix(thigh,-.08-a*.109,glide)
      knee=mix(knee,.478-.228*a,glide)
      thigh=mix(thigh,-.26+.26*a*sin(time*6),splash)
      knee=mix(knee,1.106-.281*a*sin(time*6),splash)
      b['leg'+k].rotation.set(thigh,.016*a,-.017*a*still+.091*a*air)
      b['knee'+k].rotation.x=knee
      b['foot'+k].rotation.set(ankle,.079*a,.014*a*still)
      const panel=b['skirt'+k]
      panel.position.z=Math.max(0,-thigh)*.155
      panel.rotation.set(.5*thigh+.021*knee+.045*walk-.025+.021*breathing,
        .032*run,.023*a*still+.127*a*air+.041*a*walk)
      panel.scale.set(1+.108*air,1-.056*air,1+.292*walk+.195*air)
      const ribbon=b['ribbon'+k]
      ribbon.rotation.set(.073+.071*sin(3.77*time+a)+walk*(.371+.117*a*cos(phase))+.566*air,
        a*(.047+.067*sin(time*2.66)),a*.067+.089*sin(time*2.94+a*.796)+.149*run)
      let shoulder=.105+.716*side+.131*sprint+.035*breathing-.374*hop
      let open=.076+.049*walk+.747*air+.121*joy+.028*breathing
      let elbow=-.244-.413*walk-.424*sprint-.141*side-.496*joy
      if(a<0) {
        shoulder=mix(shoulder,-.205,glide)
        open=mix(open,2.833,glide)
        elbow=mix(elbow,-.261,glide)
      }
      shoulder=mix(shoulder,-.61+.883*a*sin(time*5.91),splash)
      open=mix(open,1.072+.274*cos(time*5.91),splash)
      b['upper'+k].rotation.set(shoulder,.068*a,a*open,'ZXY')
      b['lower'+k].rotation.x=elbow
      b['hand'+k].rotation.set(-.052*still,.126*a,.071*a*still+.145*a*air)
    }
    parasol.visible=glide>.04
    if(parasol.visible){
      b.handL.updateWorldMatrix(true,false)
      handPoint.set(0,-.076,.038)
      b.handL.localToWorld(handPoint)
      root.worldToLocal(handPoint)
      parasol.scale.setScalar(glide)
      parasol.rotation.z=.049*sin(time*4.)
      parasol.position.copy(handPoint)
      parasol.position.y+=.449*glide
    }
  }}
}
