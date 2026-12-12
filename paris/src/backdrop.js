import * as T from 'three'

// On a software renderer, reuse static colour and depth while the camera
// rests. Actors, coins and other moving objects still depth-test normally.
export class Backdrop {
  constructor() {
    this.target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
    this.plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest:true,depthFunc:T.AlwaysDepth,depthWrite:true,
      uniforms:{colorTex:{value:this.target.texture},depthTex:{value:this.target.depthTexture}},
      vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        uniform sampler2D colorTex,depthTex;
        varying vec2 vUV;
        void main(){
          gl_FragDepth=texture2D(depthTex,vUV).r;
          gl_FragColor=texture2D(colorTex,vUV);
        }
      `
    }))
    this.plane.frustumCulled=false
    this.plane.renderOrder=-2000
    this.previous=new T.Matrix4()
    this.projection=new T.Matrix4()
  }
  render(renderer) {
    const {gl,scene,camera,look}=renderer
    const width=gl.domElement.width,height=gl.domElement.height
    const mask=camera.layers.mask
    camera.updateMatrixWorld()
    const dirty=!camera.matrixWorld.equals(this.previous)||!camera.projectionMatrix.equals(this.projection)||
      this.look!==look||width!==this.target.width||height!==this.target.height
    if(dirty) {
      this.look=look
      this.previous.copy(camera.matrixWorld)
      this.projection.copy(camera.projectionMatrix)
      this.target.setSize(width,height)
      camera.layers.set(3)
      gl.setRenderTarget(this.target)
      gl.render(scene,camera)
      gl.setRenderTarget(null)
    }
    camera.layers.set(0)
    scene.add(this.plane)
    gl.render(scene,camera)
    scene.remove(this.plane)
    camera.layers.mask=mask
  }
  dispose() {
    this.target.dispose()
    this.plane.material.dispose()
    this.plane.geometry.dispose()
  }
}
