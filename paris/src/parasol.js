import { PI, TAU, sin, cos } from './math.js'
import { gold } from './geometry.js'

const leather=0x94432b
export function umbrella(b) {
  const yellow=gold(0xffc143)
  b.cyl(0,0,0,.023,.023,1.28,leather,10)
  b.cyl(0,.476,0,.051,.07,.16,yellow,10)
  b.sphere(0,.746,0,.07,yellow)
  const n=10
  function at(i,r) {
    const a=TAU*i/n
    return [sin(a)*r*1.14,.68-r*r*.346-.115*Math.pow(r,10)*sin(PI*(i%1)),cos(a)*r*1.14]
  }
  for(let i=0;i<n;i++) {
    const c=i%2?0xfff0c3:0xf83e36
    for(let j=0;j<4;j++)for(let k=0;k<6;k++){
      const a=i+k/6,h=a+1/6
      b.face([at(a,j/4),at(a,(j+1)/4),at(h,(j+1)/4),at(h,j/4)],c)
    }
    b.rod([0,.33,0],at(i,.85),.012,leather,5)
    b.tube([at(i,1),at(i+.5,1),at(i+1,1)],.014,yellow,6,6)
    b.sphere(...at(i,1),.035,yellow,8)
  }
}
