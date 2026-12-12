import * as T from 'three'

// Screen-space contact shading. Work in eye space so a cornice occludes
// the plaster immediately below it without outlining the distant skyline.
export class ContactPass {
  constructor(camera,gl) {
    this.camera=camera
    this.target=new T.WebGLRenderTarget(1,1,{
      samples:Math.min(4,gl.capabilities.maxSamples),
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
    })
    this.screen=new T.Scene()
    this.uniforms={
      ink:{value:this.target.texture},depth:{value:this.target.depthTexture},
      pixel:{value:new T.Vector2()},lens:{value:new T.Vector2()},
      limits:{value:new T.Vector2(camera.near,camera.far)}
    }
    const material=new T.ShaderMaterial({
      uniforms:this.uniforms,depthWrite:false,depthTest:false,
      vertexShader: `
        varying vec2 vUV;
        void main() {
          vUV=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }
      `,
      fragmentShader: `
        varying vec2 vUV;
        uniform sampler2D ink,depth;
        uniform vec2 pixel,lens,limits;
        float zAt(vec2 uv) {
          float d=texture2D(depth,uv).r;
          return limits.x*limits.y/(limits.y-d*(limits.y-limits.x));
        }
        vec3 point(vec2 uv,float z) {
          return vec3((uv*2.-1.)*lens,-1.)*z;
        }
        vec3 edge(vec2 dp, vec3 P) {
          vec2 A=vUV+dp,B=vUV-dp;
          float a=zAt(A),b=zAt(B);
          return abs(a+P.z)<abs(b+P.z)? point(A,a)-P : P-point(B,b);
        }
        float sampleOcclusion(vec3 P, vec3 N, vec2 delta, float r) {
          vec2 uv=vUV+delta;
          vec3 V=point(uv,zAt(uv))-P;
          float d2=max(dot(V,V),.000001);
          float angle=dot(N,V)*inversesqrt(d2);
          float falloff=max(0.,1.-d2/(r*r));
          return max(angle-.083,0.)*falloff*falloff;
        }
        void main() {
          float z=zAt(vUV);
          vec3 col=texture2D(ink,vUV).rgb;
          if(z<93.) {
            vec3 P=point(vUV,z);
            vec3 N=normalize(cross(edge(vec2(pixel.x,0.),P),edge(vec2(0.,pixel.y),P)));
            float radius=.47+z*.019;
            float width=min(radius/(z*2.*lens.y*pixel.y),64.);
            float a=0.;
            float angle=fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*.93;
            vec2 dir=vec2(cos(angle),sin(angle));
            for(int i=0;i<20;i++) {
              float f=(float(i)+1.)*.05;
              vec2 step0=round(dir*mix(1.7,width,f*f))*pixel;
              a+=sampleOcclusion(P,N,step0,radius);
              dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            }
            float ao=min(.41,a*.081)*(1.-smoothstep(56.,93.,z));
            col*=1.-ao*vec3(1.,.98,.91);
          }
          vec2 v=(vUV-.5)*2.;
          col*=1.02-.036*dot(v,v);
          col=mix(vec3(dot(vec3(.222,.707,.071),col)),col,1.055);
          gl_FragColor=vec4(col,1.);
        }
      `
    })
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
    this.quad.frustumCulled=false
    this.screen.add(this.quad)
  }
  render(renderer,scene,camera) {
    const w=renderer.domElement.width, h=renderer.domElement.height
    this.target.setSize(w,h)
    const f=Math.tan(camera.fov*Math.PI/360)
    this.uniforms.lens.value.set(f*camera.aspect,f)
    this.uniforms.pixel.value.set(1/w,1/h)
    renderer.setRenderTarget(this.target)
    renderer.render(scene,camera)
    const {calls,triangles}=renderer.info.render
    renderer.setRenderTarget(null)
    renderer.render(this.screen,camera)
    renderer.info.render.calls+=calls
    renderer.info.render.triangles+=triangles
  }
}

// A landing cue remains directly under the player during high jumps.
export function footShadow(world) {
  const m=new T.Mesh(new T.PlaneGeometry(1.5,1.21),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{amount:{value:.46}},
      vertexShader:`varying vec2 vUV;
        void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUV;uniform float amount;
        void main(){float t=length(vUV-.5);
          gl_FragColor=vec4(.15,.06,.22,amount*(1.-smoothstep(.1,.5,t)));}`
    }))
  m.rotation.x=-Math.PI*.5
  m.renderOrder=2
  world.scene.add(m)
  world.updates.push((time,dt,p)=>{
    const g=p.groundY??0
    const rise=Math.max(0,p.y-g)
    m.position.set(p.x,g+.069,p.z)
    m.scale.setScalar(1+Math.min(.4,rise*.14))
    m.material.uniforms.amount.value=.55-Math.min(.29,rise*.102)
    m.visible=!p.swimming&&world.actor.visible
  })
}
