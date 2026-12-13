import {clamp,mix,sin,cos,hypot} from '../math.js'

export const lines={
  6:{color:'#78d5ba',ink:0x7ad4bc,directions:['Charles de Gaulle – Étoile','Nation']},
  9:{color:'#c7d624',ink:0xc2d630,directions:['Pont de Sèvres','Mairie de Montreuil']}
}

// Horizontal alignment is sampled from the track centre every four metres.
// Vertical profiles are an interpretation, not surveyed tunnel depths.
const profiles={
  6:[[0,16.91],[181,16.91],[552,11.44],[713,11.91],[830,11.91],[946,13.286],
    [1120,14.33],[1170,14.61],[1223,13.22],[1311,13.22],[1419,9.525],[1545,9.54],
    [1731,11.35],[1818,11.35],[2090,13.71],[2290,13.71]],
  9:[[0,-5.476],[200,-5.476],[676,-1.7],[769,-1.7],[1040,.33],[1136,.33],[1430,7.63],
    [1530,7.63],[2234,10.43],[2331,10.43],[2901,6.12],[3002,6.12],[3411,1.515],[3620,1.515]]
}
export function level(profile,d){
  let k=1
  while(k<profile.length-1&&profile[k][0]<d)k++
  const [a,y]=profile[k-1],[b,v]=profile[k]
  return mix(y,v,clamp((d-a)/(b-a),0,1))
}

export class RailPath {
  constructor(db,id){
    const row=db.rail[id]
    this.id=id
    this.profile=profiles[id]
    this.points=row.points
    this.length=(this.points.length/2-1)*4
    this.stops=row.stops.map(([name,d],i)=>({name,d:d*.01,i,line:id,...this.at(d*.01)}))
  }
  point(d){
    const u=clamp(d,0,this.length-.0001)*.25
    const k=Math.floor(u),i=k*2,p=this.points
    return [mix(p[i],p[i+2],u-k)*.01,mix(p[i+1],p[i+3],u-k)*.01]
  }
  at(d,lateral=0,vertical=0){
    const [x,z]=this.point(d),[a,b]=this.point(d-2),[c,e]=this.point(d+2)
    const yaw=Math.atan2(c-a,e-b)
    const y=level(this.profile,d)
    const pitch=-Math.atan2(level(this.profile,d+2)-level(this.profile,d-2),hypot(c-a,e-b))
    return {x:x+lateral*cos(yaw),z:z-lateral*sin(yaw),y:y+vertical,yaw,pitch}
  }
  // Alignment frame at the centre of a chord, including its vertical slope.
  chord(d,length,lateral=0){
    const a=this.at(d-length/2,lateral),b=this.at(d+length/2,lateral)
    const span=hypot(a.x-b.x,a.z-b.z)
    const yaw=Math.atan2(b.x-a.x,b.z-a.z)
    return {x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,y:(a.y+b.y)*.5,
      yaw,pitch:-Math.atan2(b.y-a.y,span),size:hypot(span,b.y-a.y)}
  }
}
