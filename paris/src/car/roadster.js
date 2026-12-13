import * as T from 'three'
import {PI,TAU,sin,cos} from '../math.js'
import {model, enamel, gold, lit, glow} from '../geometry.js'

const red=enamel(0xdd2e33), cherry=enamel(0x9f1d36),vermilion=enamel(0xff4b3e)
const pearl=enamel(0xffedd2),metal=enamel(0xdce6eb),edge=enamel(0x8194a2)
const ink=0x172638,tire=0x232836,saddle=0xa25836,caramel=0xd78854,brass=gold(0xe4b060)
const sides=[-1,1]
const vertical=[0,0,0],sideways=[0,PI/2,0],axle=[0,0,PI/2]

// The transverse axis runs to the driver's left. The windscreen is a
// separate transparent mesh so the cabin is visible from every angle.
function seat(b) {
  b.soft(0,.492,-.183,.609,.194,.693,.076,saddle)
  b.soft(0,.628,-.161,.562,.126,.583,.058,caramel)
  b.soft(0,.813,-.493,.613,.604,.174,.075,saddle,[-.17,0,0])
  b.soft(0,.823,-.416,.51,.513,.106,.051,caramel,[-.17,0,0])
  for(let i=-2;i<=2;i++){
    b.soft(i*.092,.853,-.386,.079,.421,.048,.024,0xdb8d54,[-.17,0,0])
    b.box(i*.092,.696,-.162,.007,.006,.44,saddle)
  }
  for(const a of sides){
    b.cyl(a*.079,1.117,-.545,.013,.013,.163,metal,7)
    b.rod([a*.264,.574,-.421],[a*.264,1.061,-.492],.013,pearl,6)
  }
  b.soft(0,1.217,-.551,.356,.201,.147,.066,caramel)
}
function plate(b) {
  b.soft(0,0,0,.543,.164,.045,.02,ink)
  b.box(0,0,.027,.49,.121,.011,pearl)
  for(const a of sides)b.box(a*.22,0,.035,.055,.121,.01,0x23529c)
  // Small enamel Paris registration plate.
  const text=['111 111 111 1 1 111','  1 1   1   1 1   1','  1 111 111 111 111','  1   1 1     1   1','  1 111 111   1 111']
  for(const [j,row] of text.entries())for(let i=0;i<row.length;i++)
    if(row[i]==='1')b.box((i-9)*.017,(2-j)*.018,.037,.017,.018,.011,ink)
}

function chassis(b){
  b.soft(0,.378,0,1.51,.245,3.396,.116,ink)
  b.soft(0,.576,0,1.567,.356,3.49,.174,red,0,.195,2)
  b.soft(0,.874,1.079,1.531,.392,1.283,.188,red,0,.11,3)
  b.soft(0,.849,-1.217,1.543,.341,1.094,.17,red,0,.151,3)
  b.soft(0,.948,-1.17,1.352,.183,.904,.072,vermilion)
  for(const a of sides){
    b.box(a*.132,1.072,1.056,.18,.012,1.002,pearl)
    b.box(a*.132,1.044,-1.209,.18,.009,.811,pearl)
    b.soft(a*.746,.664,-.049,.195,.552,1.745,.089,red,0,.12,2)
    b.soft(a*.664,.748,-.051,.105,.384,1.367,.051,caramel)
    b.soft(a*.771,.941,-.049,.113,.055,1.723,.022,metal)
    b.soft(a*.84,.372,-.013,.079,.077,1.714,.036,metal)
    b.box(a*.849,.581,.002,.016,.027,1.68,pearl)
    b.box(a*.847,.723,-.484,.025,.411,.013,cherry)
    b.soft(a*.859,.82,-.342,.045,.048,.191,.02,metal)
    b.box(a*.859,.827,-.383,.046,.039,.037,ink)
    b.box(a*.712,.797,-.232,.026,.046,.323,saddle)
    b.rod([a*.778,.91,.342],[a*.95,1.041,.473],.026,metal,9)
    b.soft(a*.958,1.071,.473,.229,.127,.116,.049,red)
    b.soft(a*.958,1.071,.421,.193,.103,.057,.024,metal)
    for(const s of sides){
      const z=1.118*s
      b.soft(a*.687,.71,z,.395,.534,1.113,.194,red,0,.119,3)
      b.ring(a*.868,.349,z,.386,.027,cherry,sideways,32,8,PI)
      b.ring(a*.876,.349,z,.386,.016,metal,sideways,32,6,PI)
    }
    b.at(a*.378,0,0,0,()=>seat(b))
    b.at(a*.579,.826,1.629,0,()=>{
      b.cyl(0,0,.013,.177,.177,.145,edge,24,[PI/2,0,0])
      b.ring(0,0,.089,.148,.026,metal,vertical,27)
      b.ball(0,0,.094,.133,.133,.063,lit(0xffefa9),18)
      b.sphere(-.042,.045,.147,.033,glow(0xffffff),8)
      for(let j=-2;j<=2;j++)b.box(j*.034,-.032,.155,.012,.124,.006,0xffefcb)
    })
    b.soft(a*.602,.681,-1.691,.293,.224,.183,.083,metal)
    b.soft(a*.595,.688,-1.775,.235,.153,.068,.033,0x8e2033)
    b.box(a*.571,.687,-1.813,.052,.113,.019,pearl)
    b.soft(a*.633,.525,1.687,.166,.06,.073,.023,lit(0xffa429))
    b.cyl(a*.468,.267,-1.691,.076,.076,.296,edge,14,[PI/2,0,0])
    b.cyl(a*.468,.267,-1.842,.058,.058,.029,ink,14,[PI/2,0,0])
    b.soft(0,.425,a*1.737,1.589,.137,.151,.064,metal)
    for(const side of sides)b.soft(side*.504,.437,a*1.783,.091,.239,.116,.039,ink)
    b.at(0,.534,a*1.802,a>0?0:PI,()=>plate(b))
  }
  b.soft(0,.727,1.722,.777,.372,.138,.069,metal)
  b.soft(0,.733,1.781,.705,.301,.056,.025,ink)
  for(let i=-5;i<=5;i++)b.box(i*.057,.742,1.814,.022,.243,.017,edge)
  b.cyl(0,.812,1.834,.075,.075,.035,brass,18,[PI/2,0,0])
  b.box(0,.781,-1.761,.748,.073,.037,cherry)
  for(let i=-2;i<=2;i++)b.box(i*.141,.793,-1.785,.083,.01,.025,metal)
  b.soft(0,.872,-1.759,.284,.063,.071,.028,metal)
  b.cyl(0,.775,-1.82,.06,.06,.029,brass,18,[PI/2,0,0])
  for(let j=-1;j<=1;j++)b.box(j*.026,.776,-1.837,.026,.049,.008,[0xe94139,0xffefd0,0x1464b6][j+1])
  // Tubular hoops, folded soft top and the parcel shelf.
  for(const a of sides){
    b.ring(a*.379,1.104,-.713,.213,.041,metal,vertical,20,7,PI)
    for(const x of [-.213,.213])b.cyl(a*.379+x,1.018,-.713,.041,.041,.181,edge,8)
  }
  b.soft(0,.985,-.867,1.406,.156,.318,.074,ink)
  for(let k=0;k<4;k++)b.soft(0,1.05,-.738-.06*k,1.353,.058,.05,.021,0x393e4a)
  for(const a of sides)b.soft(a*.422,1.072,-.866,.084,.047,.325,.017,saddle)
  b.soft(0,.612,-.079,.189,.172,.962,.081,saddle)
  b.cyl(0,.764,.111,.019,.027,.185,metal,8)
  b.sphere(0,.878,.111,.043,ink,9)
  b.soft(0,.923,.492,1.461,.271,.314,.129,ink)
  b.box(0,.897,.328,1.342,.161,.05,saddle)
  b.box(0,.975,.305,1.345,.012,.017,metal)
  for(const x of [-.076,.233,.456]){
    const radius=x>0?.083:.049
    b.cyl(x,.937,.286,radius,radius,.076,metal,20,[PI/2,0,0])
    b.cyl(x,.937,.244,radius*.89,radius*.89,.017,ink,20,[PI/2,0,0])
    for(let i=0;i<=9;i++){
      const a=i/9*PI
      b.sphere(x+radius*.712*cos(a),.937+radius*.712*sin(a),.231,.005,lit(0xffec9e),5)
    }
    b.bar([x,.937,.228],[x-.029,.981,.228],.007,vermilion)
  }
  for(const a of sides){
    b.rod([a*.748,.954,.632],[a*.651,1.616,.335],.039,metal,10)
    b.rod([a*.711,1.027,.61],[a*.624,1.603,.324],.021,ink,9)
    b.rod([a*.466,1.069,.588],[a*.223,1.113,.549],.014,ink,7)
  }
  b.soft(0,1.618,.336,1.379,.079,.095,.037,metal)
  b.box(0,1.581,.331,1.301,.034,.028,ink)
  b.box(0,1.076,.615,1.482,.071,.061,metal)
  b.rod([0,1.587,.323],[0,1.521,.217],.013,edge)
  b.soft(0,1.503,.201,.254,.081,.043,.019,ink)
  b.box(0,1.506,.178,.225,.054,.009,metal)
}

function wheel(b){
  b.cyl(0,0,0,.329,.329,.231,tire,28,axle)
  for(const a of sides){
    b.ring(a*.076,0,0,.3,.049,tire,sideways,26,8)
    b.ring(a*.125,0,0,.269,.023,pearl,sideways,28,6)
    b.cyl(a*.126,0,0,.238,.238,.013,edge,26,axle)
    b.cyl(a*.141,0,0,.193,.193,.02,red,24,axle)
    b.ball(a*.158,0,0,.065,.132,.132,metal,16)
    for(let i=0;i<10;i++){
      const t=i*.1*TAU
      b.cyl(a*.153,.167*sin(t),.167*cos(t),.017,.017,.019,ink,7,axle)
    }
  }
}

function steering(b) {
  b.ring(0,0,0,.192,.023,saddle,vertical,32,7)
  for(let i=0;i<3;i++){
    const t=i*TAU/3+.532
    b.bar([0,0,0],[.189*cos(t),.189*sin(t),0],.024,metal)
  }
  b.cyl(0,0,0,.053,.053,.051,brass,18,[PI/2,0,0])
}

export function roadster(w) {
  const root=new T.Group()
  w.scene.add(root)
  root.name='Paris · Cabriolet'
  root.visible=false
  const mesh=(g,mat=w.material)=>{
    if(mat===w.material&&!g.userData.coachwork){
      // High bit prevents the player's own car from being faded by the
      // foreground occlusion effect applied to lamp posts and trees.
      const paint=g.attributes.paint.array
      for(let i=3;i<paint.length;i+=4)paint[i]|=128
      g.userData.coachwork=true
    }
    const m=new T.Mesh(g,mat)
    m.layers.enable(2);m.layers.enable(4)
    root.add(m)
    return m
  }
  const body=mesh(model(chassis))
  const pane=mesh(model(b=>b.face([[-.729,1.062,.61],[.729,1.062,.61],[.642,1.604,.326],[-.642,1.604,.326]],0xffffff)),
    new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
      vertexShader:`varying vec3 normalView;
        void main(){normalView=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 normalView;
        void main(){gl_FragColor=vec4(.48,.786,.96,.076+.239*pow(1.-abs(normalView.z),2.));}`}))
  pane.layers.disable(2)
  const steeringWheel=mesh(model(steering))
  steeringWheel.position.set(.379,1.03,.185)
  const brakes=mesh(model(b=>{
    for(const s of sides)b.soft(s*.638,.693,-1.816,.113,.118,.023,.011,glow(0xff3224))
  }))
  const wheels=[],rubber=model(wheel)
  for(const a of sides)for(const z of [-1.118,1.118]){
    const obj=mesh(rubber)
    obj.position.set(.768*a,.349,z)
    wheels.push(obj)
  }
  const shade=mesh(new T.PlaneGeometry(),
    new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:`varying vec2 p;
        void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;
        void main(){vec2 v=(p-.5)*2.;gl_FragColor=vec4(.081,.07,.124,.59*(1.-smoothstep(.206,1.,dot(v*v,v*v))));}`}))
  shade.layers.disable(2)
  shade.rotation.x=-PI/2;shade.position.y=.056;shade.scale.set(2.288,4.41,1)
  return {root,body,place(v){
    root.position.set(v.x,v.y+.01,v.z)
    root.rotation.set(v.pitch,v.yaw,v.bank,'YXZ')
    for(const m of wheels)m.rotation.set(v.spin,m.position.z>0?v.steer:0,0,'YXZ')
    steeringWheel.rotation.set(.219,0,-v.steer*1.92,'XYZ')
    brakes.visible=v.braking
  }}
}
