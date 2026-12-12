import * as T from 'three'
import { waterLevel, sample, river } from './layout.js'

// Reflect a reduced view of the city over the Seine. Ripples displace the
// projected image in screen space, so reflections remain attached to objects.
export class Water {
  constructor(renderer,geometry,scene=renderer.scene,survey=null) {
    this.survey=survey
    this.renderer=renderer
    const u=renderer.uniforms
    this.cam=new T.PerspectiveCamera()
    this.cam.layers.set(4)
    this.vp=new T.Matrix4()
    this.mirror=new T.WebGLRenderTarget(640,384,{depthBuffer:true,minFilter:T.LinearFilter})
    this.target=new T.Vector3()
    this.uniforms={
      uTime:u.uTime,uSky:u.uSky,uHorizon:u.uHorizon,uWater:u.uWater,uDeep:u.uDeep,
      uNight:u.uNight,uDusk:u.uDusk,uFog:u.uFog,reflectTex:{value:this.mirror.texture},
      vp:{value:this.vp},uReflect:{value:0}
    }
    const mat=new T.ShaderMaterial({
      uniforms:this.uniforms,side:T.DoubleSide,
      vertexShader:`
        varying vec3 vWorld;
        varying vec4 vRef;
        uniform mat4 vp;
        void main() {
          vWorld=position;
          vRef=vp*vec4(position,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:`
        varying vec3 vWorld;
        varying vec4 vRef;
        uniform float uTime,uReflect,uDusk,uNight;
        uniform vec3 uSky,uHorizon,uDeep,uWater,uFog;
        uniform sampler2D reflectTex;
        float random2(vec2 uv) {
          vec3 a=fract(uv.xyx*vec3(.1031,.103,.0973));
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float wave(vec2 uv) {
          vec2 b=floor(uv), f=fract(uv);
          f=f*f*(3.-2.*f);
          return mix(mix(random2(b),random2(b+vec2(1.,0.)),f.x),
                     mix(random2(b+vec2(0.,1.)),random2(b+1.),f.x),f.y);
        }
        void main() {
          vec2 pos=vWorld.xz;
          vec3 toEye=cameraPosition-vWorld;
          float d=length(toEye);
          float angle=1.-clamp(toEye.y/d,0.,1.);
          float t=uTime;
          float s=wave(pos*vec2(.72,2.1)+vec2(.45*t,-.34*t));
          float r=wave(pos*vec2(1.7,7.)+vec2(.68*t,.62*t));
          float l=wave(pos*vec2(.39,.91)+vec2(-.18*t,-.21*t));
          vec2 distort=vec2(s+.35*r-.675,l*.49+r*.51-.5);
          vec3 col=mix(uDeep,uWater,clamp(.17+.49*angle+s*.29+.114*l,0.,1.));
          vec2 uv=clamp(vRef.xy/max(.0001,vRef.w)*.5+.5+distort*vec2(.026,.078),.001,.999);
          vec3 mirror=texture2D(reflectTex,uv).rgb;
          float fresnel=.325+pow(angle,3.)*.456;
          col=mix(col,mirror,fresnel*uReflect);
          float sparkle=smoothstep(.86,.95,r*.66+s*.34);
          sparkle+=smoothstep(.85,.96,.45*l+.55*s)*.8;
          float glint=wave(pos*vec2(4.,8.)+vec2(.31*t,1.53*t)+2.4*distort);
          glint=smoothstep(.57,.98,glint);
          col+=mix(vec3(1.),vec3(.71,.93,1.),uNight)*(.73*sparkle+.162*glint*s)*(1.-smoothstep(27.,78.,d));
          col=mix(col,uFog,1.-exp(-d*.0035-d*d*.000011));
          gl_FragColor=vec4(col,1.);
        }
      `
    })
    this.mesh=new T.Mesh(geometry,mat)
    this.mesh.renderOrder=3
    scene.add(this.mesh)
  }
  render(force=false) {
    const {gl,scene,camera,software,lightweight}=this.renderer
    const eye=camera.position
    const distance=this.survey?Math.max(0,Math.abs(eye.x+eye.z-808)*.708-122):Math.abs(eye.z-sample(river,eye.x).center)
    const blend=Math.max(0,Math.min(1,(76-distance+eye.y*.41)/16))
    this.uniforms.uReflect.value=(software&&!force)?0:blend
    if(!this.uniforms.uReflect.value)return
    const cam=this.cam
    camera.updateMatrixWorld()
    cam.position.copy(eye)
    cam.position.y=2*waterLevel-eye.y
    camera.getWorldDirection(this.target)
    this.target.y*=-1
    this.target.add(cam.position)
    cam.up.set(0,1,0).applyQuaternion(camera.quaternion)
    cam.up.y*=-1
    cam.lookAt(this.target)
    cam.projectionMatrix.copy(camera.projectionMatrix)
    cam.updateMatrixWorld()
    this.vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const scale=force?.73:lightweight?.25:.41
    this.mirror.setSize(Math.ceil(gl.domElement.width*scale),Math.ceil(gl.domElement.height*scale))
    this.renderer.uniforms.uReflection.value=true
    gl.setRenderTarget(this.mirror)
    gl.render(scene,cam)
    gl.setRenderTarget(null)
    this.renderer.uniforms.uReflection.value=false
  }
}
