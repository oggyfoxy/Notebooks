import * as T from 'three'
import { optimizeGeometry } from './geometry.js'
import { Backdrop } from './backdrop.js'
import { ContactPass } from './contact.js'

// Paint, fog, sky and water are shaded in display space. This keeps small
// changes to the palette predictable, including on mobile displays.
function color(n) { return new T.Color(n).convertLinearToSRGB() }
const looks = [
  {name:'Daylight',sky:0x168afa, horizon:0xc9f4ff, fog:0xade1fd, amb:0xa2b1d0,
   sun:0xffe6bc, sunPower:.51, rim:0xfffadd, zenith:0x0967e9, water:0x14b8d5, deep:0x147bad, night:0, dusk:0},
  {name:'Golden hour',sky:0x9583e6,horizon:0xffdd97,fog:0xffc48f,amb:0x9583ad,
   sun:0xffad5a,sunPower:.78,rim:0xffcf80,zenith:0x445fc6,water:0xffb079,deep:0x7565b4,night:.24,dusk:1},
  {name:'Night',sky:0x132866,horizon:0x7162ac,fog:0x43418b,amb:0x3a4675,
   sun:0x789eff,sunPower:.26,rim:0x8bddff,zenith:0x090e3b,water:0x2879a5,deep:0x15275a,night:1,dusk:0}
]
const globals=/* glsl */`
  uniform vec3 uSky, uHorizon, uFog, uAmb, uSun, uRim, uZenith, uSunDir, uWater, uDeep;
  uniform float uNight, uDusk, uTime, uMist;
  float haze(float d) {
    float x = max(0., d-6.)*uMist;
    return min(.9998,1.-exp(-.00285*x-.0000085*x*x));
  }
  vec3 air(vec3 rgb, vec3 ray, float dist) {
    vec3 veil = mix(uFog, uHorizon, smoothstep(140.,440.,dist));
    return mix(rgb,veil,haze(dist));
  }
  vec3 sky(vec3 d) {
    float h=max(0.,d.y);
    vec3 base=mix(uHorizon, uSky, 1.-exp(-h*4.8));
    base=mix(base,uZenith,smoothstep(.15,.94,h));
    vec3 light=normalize(vec3(uSunDir.x, mix(.46,.13,uDusk), uSunDir.z));
    float l=max(0.,dot(d,light));
    base+=uRim*(.25*pow(l,6.)+.35*pow(l,56.)+smoothstep(.9982,.9987,l));
    return base;
  }
`
const worldVert=/* glsl */`
  #include <skinning_pars_vertex>
  attribute vec4 paint;
  varying vec3 vPaint, vN, vP;
  varying vec2 vUV;
  varying float vKind;
  uniform float uTime;
  void main() {
    vec3 transformed=position;
    vec3 objectNormal=normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m *= instanceMatrix;
    #endif
    vKind = floor(paint.a * 255. + .5);
    vPaint = paint.rgb;
    vUV = uv;
    vec4 world=m*vec4(transformed,1.);
    mat3 r=mat3(m);
    vN=normalize(r*(objectNormal/vec3(dot(r[0],r[0]),dot(r[1],r[1]),dot(r[2],r[2]))));
    if(vKind>8.5 && vKind<9.5) {
      world.z+=.105*sin(world.x*3.4+uTime*4.2+world.y);
      world.y+=.038*cos(world.x*6.+uTime*4.);
    }
    if(vKind>29.5 && vKind<34.5 && vKind!=31.) {
      // Continuous breathing wave, including the shared hand geometry.
      float phase=dot(m[3].xz,vec2(.147,.399));
      if(vKind==30.)vPaint.gb*=.968+.15*sin(phase);
      float cycle=uTime*1.065+dot(world.xz,vec2(.0233,.0176));
      float breath=.316*sin(cycle)+.087*sin(2.*cycle-.7);
      float chest=smoothstep(39.,63.,world.y);
      // Each guardian slowly scans the streets inside its section.
      if(position.y>71.) {
        float a=.107*sin(phase+uTime*.392)*smoothstep(71.,75.,position.y);
        mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
        vec2 d=world.xz-m[3].xz;
        world.xz+=turn*d-d;
        vN.xz=turn*vN.xz;
      }
      world.y+=breath*chest;
      world.xz+=normalize(r[2].xz)*chest*breath*.437;
    }
    vP=world.xyz;
    gl_Position=projectionMatrix * viewMatrix * world;
  }
`
const shadows=/* glsl */`
  uniform highp sampler2DShadow uNearDepth, uFarDepth, uActorDepth;
  uniform mat4 uNearVP, uFarVP, uActorVP;
  uniform vec2 uTexel;
  uniform bool uCrisp;
  float filtered(highp sampler2DShadow sm,vec3 p,float s) {
    vec2 d=vec2(.4,1.05)*s;
    return .25*(texture(sm, p+vec3(d,0.))+
                texture(sm, p-vec3(d,0.))+
                texture(sm, p+vec3(d.y,-d.x,0.))+
                texture(sm, p+vec3(-d.y,d.x,0.)));
  }
  float staticAt(vec3 pos,vec3 n,float tilt) {
    vec3 p=(uNearVP*vec4(pos+n*(.016+.039*tilt),1.)).xyz*.5+.5;
    float edge=max(abs(p.x-.5),abs(p.y-.5));
    float a=1.;
    if(edge<.5) {
      p.z-=.000112+tilt*.00011;
      a=uCrisp?filtered(uNearDepth,p,uTexel.x):texture(uNearDepth,p);
      if(edge<.44) return a;
    }
    vec3 q=(uFarVP*vec4(pos+n*(.07+.19*tilt),1.)).xyz*.5+.5;
    q.z-=.000155+tilt*.00013;
    float b=texture(uFarDepth,q);
    return mix(a,b,smoothstep(.44,.499,edge));
  }
`
const actorShadow=`
  float litAt(vec3 pos,vec3 n,float tilt) {
    float a=staticAt(pos,n,tilt);
    vec3 q=(uActorVP*vec4(pos+.006*n,1.)).xyz*.5+.5;
    if(all(lessThan(abs(q-.5),vec3(.499)))) {
      q.z-=.00048+tilt*.00057;
      a=min(a,filtered(uActorDepth,q,1./450.));
    }
    return a;
  }
`
const worldFrag=/* glsl */`
  varying vec3 vPaint, vN, vP;
  varying vec2 vUV;
  varying float vKind;
  uniform sampler2D uAtlas;
  uniform vec4 uAvatar;
  uniform bool uReflection;
  ${globals}
  ${shadows}
  ${actorShadow}
  void main() {
    if(uReflection && vP.y < -3.04 && vKind!=7.)discard;
    vec3 rgb=vPaint;
    vec3 ray=vP-cameraPosition;
    float dist=length(ray);
    ray/=dist;
    vec3 N=normalize(vN);
    if (!gl_FrontFacing) N=-N;
    float NL=dot(N,uSunDir);
    float facing=max(0.,-dot(ray,N));
    float rim=pow(1.-facing,3.);
    if (vKind>35.5 && vKind<37.5) {
      // Continuous metric UVs on the curved métro vaults. Give the
      // earthenware a staggered bevel and the tunnels pools of light.
      bool tile=vKind<36.5;
      vec2 st=vUV*vec2(tile?4.8:1.75,tile?9.6:3.5);
      st.x+=mod(floor(st.y),2.)*.5;
      vec2 q=fract(st);
      float inset=min(.5-abs(q.x-.5),.5-abs(q.y-.5));
      float relief=(1.-smoothstep(.0,.116,inset))*(1.-smoothstep(8.,23.,dist));
      float reflectance=.912+.175*facing-.111*abs(N.y);
      rgb*=reflectance-relief*mix(.337,-.06,smoothstep(.04,.31,q.y));
      if(!tile){
        float falloff=max(0.,cos(vUV.x*.392699));
        rgb*=.387+.79*falloff*falloff;
      }
    }else if (vKind>28.5 && vKind<29.5) {
      // Recessed windows on courtyard and rear elevations.
      vec2 f=abs(fract(vUV)-.5);
      float pane=(1.-smoothstep(.213,.231,f.x))*(1.-smoothstep(.292,.307,f.y));
      vec3 glass=mix(vec3(.258,.391,.538),vec3(.977,.74,.35),uNight*step(.76,fract(sin(dot(floor(vUV),vec2(4.64,8.31)))*854.9)));
      rgb=mix(rgb,glass,pane);
    }else if (vUV.x>=0.) {
      vec4 tex=texture2D(uAtlas,vUV);
      if(tex.a<.32) discard;
      rgb*=tex.rgb;
    }
    int k=int(vKind+.5);
    bool coachwork=k>=128;
    if(coachwork)k-=128;
    // Keep the player visible under a canopy or directly behind a thin post.
    if (!coachwork && k<20 && uAvatar.w>0. && dist<15.) {
      vec3 axis=uAvatar.xyz-cameraPosition;
      float farEnd=length(axis);
      float depth=dot(axis,ray/farEnd)*dist;
      float fromLine=length(ray*dist-axis*(depth/farEnd));
      if(depth<farEnd-1.11 && vP.y>uAvatar.y-.91) {
        float gap=max(.712,1.13-depth*.077);
        float coverage=smoothstep(.03,.44,fromLine-gap);
        if(k==5)coverage*=smoothstep(.72,2.1,dist);
        if(coverage<.999 && coverage<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
      }
    }
    if(k==17 && rgb.b>rgb.r*1.14) {
      rgb=mix(rgb,vec3(1.,.75,.32),uNight*.81);
    }
    if(k>=11 && k<=16) {
      float id=float(k-11);
      vec2 uv0=k==16 ? vec2(dot(vP.xz,vec2(1.)),vP.y)*.23 :
        vP.xz*(k==12?.125:k==13?.195:k==14?.132:.15);
      vec2 gradX=dFdx(uv0)/6., gradY=dFdy(uv0)/6.;
      vec2 coord=vec2(id,5.)/6.+(.03125+.9375*fract(uv0))/6.;
      vec3 tex=textureGrad(uAtlas,coord,gradX,gradY).rgb;
      rgb*=mix(tex, k==12 ? vec3(.89,.94,.73) : vec3(.96,.88,.78),smoothstep(25.,82.,dist));
      rgb*=k==12 ? vec3(.89,.92,.89) : vec3(.893,.872,.856);
    }
    float light=NL>0. ? litAt(vP,N,1.-NL) : 0.;
    float warm=smoothstep(.0,.36,NL)*light;
    float diffuse=max(0.,NL)*.77*light+.23*warm;
    float up=.84+.16*N.y;
    vec3 ambient=uAmb*up+vec3(.09,.043,.005)*max(-N.y,0.);
    vec3 bounce=vec3(.085,.04,.027)*(1.-abs(N.y))*(1.-uNight);
    vec3 base=rgb * (ambient + uSun*diffuse + bounce);
    float spec=max(0.,dot(normalize(uSunDir-ray),N));
    float shine=.032;
    if(k==1||k==2) {
      shine=k==2?.82:.31;
      base+=rgb*max(0.,N.y)*.055;
    }
    if(k==5) {
      base=rgb*(ambient+uSun*(.24+.92*diffuse)+bounce);
      base+=vec3(.078,.08,.001)*warm;
      shine=.016;
    }
    base+=uRim * (rim*(.075+.085*warm)+shine*pow(spec,29.)*light);
    if(k==3) {
      // Lit shop windows, lantern glass and tower lights.
      base=mix(base, rgb*1.17+.12, smoothstep(.02,.48,uNight));
    }
    if(k==4) base=rgb*1.07 + vec3(.12,.12,.08);
    if(k==17 && rgb.r>.69 && rgb.g<.85 && rgb.b<.56) base+=uNight*vec3(.69,.46,.18);
    if(k==6) {
      base=mix(base,mix(uSky,uHorizon,.35), .19+.36*rim);
      base+=uRim*shine*warm;
      base+=vec3(.76,.49,.19)*uNight*pow(rgb.r,.5);
    }
    if(k==7) {
      base=rgb*mix(uAmb*.9+vec3(.09,.12,.155),vec3(1.05,.99,.96),.54+.43*NL);
      base*=mix(vec3(1.),vec3(.45,.55,.81),uNight);
      base=mix(base,sky(ray),.13);
      gl_FragColor=vec4(base,1.);return;
    }
    if(k==18) {
      vec2 uv=vP.xz;
      float wave=sin(uv.x*3.33+sin(uv.y*3.+uTime)+uTime*2.);
      float l=cos(uv.y*8.01+sin(uv.x*3.17-uTime*.82)+uTime*.68);
      float q=smoothstep(.78,.999,wave*.46+l*.54);
      base=mix(uDeep,uWater,.68+.13*sin(wave+l+uTime*.26));
      base=mix(base, uHorizon,.19+.42*rim+.31*q);
      base*=.86+light*.14;
    }
    if(k==19) {
      vec3 dir=reflect(ray,N);
      float band=sin(dot(vP,vec3(.69,.86,.54))+.7);
      float refraction=clamp(.65+dir.y*.44-vP.y*.044,0.,1.);
      base=mix(rgb*.76,sky(dir)*.8+vec3(.045,.127,.144),refraction);
      base+=.086*band+.235*smoothstep(.91,1.,band);
      base+=.13*rim+.14*pow(spec,14.);
      base*=1.-uNight*.41;
    }
    // A soft cel ramp, a warm reflected light and a hand-painted ink layer.
    if(k>=20 && k<=28) {
      float cel=smoothstep(.04,.275,NL)*light;
      vec3 cool=mix(vec3(.686,.716,.845),vec3(.368,.432,.727),uNight);
      vec3 shade=mix(cool,vec3(1.,.945,.931)-uNight*vec3(.414,.304,.14),.45+.32*N.y);
      vec3 day=shade+uSun*(.25*cel+.147*diffuse);
      if(k==20){
        shade=mix(vec3(.871,.699,.701),vec3(.996,.951,.934),.604+.27*N.y);
        shade*=mix(vec3(1.),vec3(.606,.618,.82),uNight);
        day=shade+uSun*(.18*cel+.086*diffuse);
      }
      base=rgb*day;
      if(k==21){
        base=rgb*(.856*shade+uSun*(.427*cel+.212*diffuse));
        base+=uRim*(.175*light*smoothstep(.822,.912,spec)+.062*rim);
      }
      if(k==22||k>=27){
        base=rgb*(.938*shade+uSun*(.25*cel+.182*diffuse));
        base+=vec3(.006,.011,.033)*(1.-cel);
      }
      if(k==26||k==23)base+=uRim*(.184*rim+.684*pow(spec,14.)*light);
      base+=uRim*rim*(.052+.11*cel);
      if(k==24||k==25)base=rgb*mix(vec3(1.),vec3(.714,.742,.889),uNight);
    }
    if(k==35) {
      // Softly illuminated display cases, with oblique sky reflections.
      base=mix(base,rgb*vec3(1.1,1.04,.93),.48+.38*uNight);
      base=mix(base,sky(reflect(ray,N)),.056+.237*rim);
    }
    if(k==8) base=rgb;
    if(k==36)base=mix(base,rgb*vec3(1.,.992,.98),.826);
    if(k==37)base=rgb;
    if(k==38){
      // Interior fluorescent fill is independent of the street's daylight.
      float bounce=.865+.132*N.y+.117*facing;
      base=mix(base,rgb*bounce,.835);
    }
    if(k==39)base=mix(base,rgb*mix(vec3(1.,1.,1.),vec3(.39,.51,.73),uNight),.63);
    if(k==10) base+=rgb*.22*(1.-uNight*.5);
    if(k==30||k==32||k==33) {
      // Sunlit red stone and hammered brass. Keep silhouettes readable
      // along the perimeter while softening the opposite bank.
      base=rgb*(ambient*.84+uSun*(.32+diffuse*.97)+bounce*.75);
      base+=rgb*vec3(.236,.103,.155)*uNight;
      if(k==32)base+=uRim*(.127+.504*pow(spec,12.)+.153*rim);
      if(k==33)base=rgb*1.26+vec3(.18,.13,.06)*sin(uTime*1.049+.081*vP.x);
      dist*=.562;
    }
    if(k==31)dist=min(292.,dist*.181);
    gl_FragColor=vec4(air(base,ray,dist),1.);
  }
`
const skyVert=/* glsl */`
  varying vec3 vRay;
  void main() {
    vRay=position;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=p.xyww;
  }
`
const skyFrag=/* glsl */`
  varying vec3 vRay;
  ${globals}
  void main(){
    vec3 ray=normalize(vRay);
    vec3 col=sky(ray);
    if(uNight>.5) {
      vec2 uv=ray.xz/(ray.y+.82)*170.;
      float hash=fract(sin(dot(floor(uv),vec2(12.9898,78.233)))*43758.5453);
      float star=(1.-smoothstep(.03,.18,length(fract(uv)-.5)))*step(.97,hash);
      col+=star*(.6+.25*sin(uTime*3.+hash*730.))*smoothstep(.025,.25,ray.y);
    }
    gl_FragColor=vec4(col,1.);
  }
`

function depthMap(size,span,zRange) {
  const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.minFilter=depth.magFilter=T.LinearFilter
  const buffer=new T.WebGLRenderTarget(size,size,{depthTexture:depth})
  const cam=new T.OrthographicCamera(-span,span,span,-span,.5,zRange)
  cam.layers.set(1)
  return {buffer,cam,VP:new T.Matrix4(),span}
}

export class Renderer {
  constructor(canvas,atlas) {
    const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'})
    if(!gl)throw new Error('WebGL 2 is unavailable')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
    this.software=/swiftshader|llvmpipe|software/i.test(device)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.gl=new T.WebGLRenderer({canvas,antialias:!this.software,alpha:false,powerPreference:'high-performance'})
    optimizeGeometry(this.software)
    this.lightweight=this.software || (matchMedia('(pointer:coarse)').matches && innerWidth<1000)
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(60,1,.085,750)
    this.sun=new T.Vector3(-.6,.93,.49).normalize()
    const size=this.lightweight?1024:2048
    this.contact=this.lightweight?null:new ContactPass(this.camera,this.gl)
    this.backdrop=this.software?new Backdrop():null
    if(this.software)atlas.texture.anisotropy=1
    this.actorMap=depthMap(512,2.4,22)
    this.actorMap.cam.layers.set(2)
    this.actorCenter=new T.Vector3()
    this.near=depthMap(size,34,205)
    this.far=depthMap(this.software?1024:size*2,315,750)
    this.far.cam.layers.set(5)
    this.origin=new T.Vector3(Infinity,0,0)
    const uniforms=this.uniforms={
      uActorVP:{value:this.actorMap.VP},uActorDepth:{value:this.actorMap.buffer.depthTexture},
      uAvatar:{value:new T.Vector4()},uReflection:{value:false},uSunDir:{value:this.sun},uAtlas:{value:atlas.texture},uTime:{value:0},uMist:{value:1},
      uNearVP:{value:this.near.VP},uFarVP:{value:this.far.VP},uTexel:{value:new T.Vector2(1/size,1/(size*2))},
      uNearDepth:{value:this.near.buffer.depthTexture},uFarDepth:{value:this.far.buffer.depthTexture},
      uCrisp:{value:!this.software}
    }
    this.look=0
    this.setLook(0)
    this.paint=new T.ShaderMaterial({uniforms,vertexShader:worldVert,fragmentShader:worldFrag,side:T.DoubleSide})
    this.shadow=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
    this.sky=new T.Mesh(new T.SphereGeometry(1,24,12),new T.ShaderMaterial({uniforms,
      vertexShader:skyVert,fragmentShader:skyFrag,side:T.BackSide,depthWrite:false,depthTest:false}))
    if(this.software)this.sky.layers.set(3)
    this.sky.layers.enable(4)
    this.sky.frustumCulled=false
    this.sky.renderOrder=-1000
    this.scene.add(this.sky)
    this.ratio=1
    this.resize()
  }
  setLook(index) {
    this.look=index
    const l=looks[index], u=this.uniforms
    for(const key of ['sky','horizon','fog','amb','sun','rim','zenith','water','deep','night','dusk']){
      const k='u'+key[0].toUpperCase()+key.slice(1)
      if(!u[k])u[k]={value:null}
      u[k].value=key==='night'||key==='dusk'?l[key]:color(l[key])
    }
    u.uSun.value.multiplyScalar(l.sunPower)
  }
  resize() {
    const w=innerWidth,h=innerHeight
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    const cap=this.software?635000:this.lightweight?1500000:4800000
    this.ratio=Math.min(devicePixelRatio,2,Math.sqrt(cap/(w*h)))
    this.gl.setPixelRatio(this.ratio)
    this.gl.setSize(w,h,false)
  }
  cast(map,at) {
    const {buffer,cam,VP}=map
    cam.position.copy(at).addScaledVector(this.sun,cam.far*.5)
    cam.lookAt(at)
    cam.updateMatrixWorld()
    VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.scene.overrideMaterial=this.shadow
    this.gl.setRenderTarget(buffer)
    this.gl.render(this.scene,cam)
    this.gl.setRenderTarget(null)
    this.scene.overrideMaterial=null
  }
  render(time,scenery) {
    this.uniforms.uTime.value=time
    const eye=this.camera.position
    if(scenery.survey)scenery.cull(eye)
    if(!this.hasFar||(scenery.survey&&this.farPosition.distanceToSquared(eye)>146*146)) {
      this.farPosition=eye.clone()
      this.cast(this.far,scenery.survey?eye:new T.Vector3(117,4,-35))
      this.hasFar=true
    }
    if(!scenery.survey)scenery.cull(eye)
    if(this.origin.distanceToSquared(eye)>12*12) {
      this.origin.copy(eye)
      this.cast(this.near,this.origin)
    }
    if(this.actor) {
      this.actorCenter.copy(this.actor.position)
      this.actorCenter.y+=1.
      this.cast(this.actorMap,this.actorCenter)
    }
    this.water?.render()
    if(this.backdrop)this.backdrop.render(this)
    else if(this.contact) this.contact.render(this.gl,this.scene,this.camera)
    else this.gl.render(this.scene,this.camera)
  }
}
