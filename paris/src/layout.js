import { abs, clamp, mix } from './math.js'

// x runs east, z runs south. The city is compressed around the major walks.
// Land, collision, boats and the illustrated map all use the same shorelines.
export const bounds={west:-107,east:349,north:-212,south:124}
export const waterLevel=-3.04
export const pavement=.017
// x, centreline, half width
export const river=[
  [-460,135,13],[-167,20,13],[-113,-5,12],[-82,-18,11],
  [-48,-28,11],[-16,-30,11],[32,-31,11],[71,-38,11.5],
  [106,-39,12.5],[141,-36,12],[176,-28,11.5],[203,-21,12.5],
  [225,-13,15],[239,-6,20],[254,1.5,26],[279,7,28],
  [300,11,28],[316,15,22],[328,20,14],[363,33,12],[710,143,12]
]
export const cite=[
  [232,-8,0],[244,-4,5.4],[258,2,10.43],[277,7,14.7],
  [296,11,15.1],[307,13.4,11.1],[316,15,4.1],[321,16,0]
]
export const crossings=[
  {x:-62,width:8,style:'iron'},
  {x:0,width:12,style:'stone'},
  {x:56,width:9,style:'stone'},
  {x:102,width:12.5,style:'gold'},
  {x:139,width:10,style:'stone'},
  {x:177,width:5.5,style:'iron'},
  {x:215,width:9,style:'stone'},
  {x:252,width:8,style:'stone'},
  {x:278,width:8,style:'stone'},
  {x:310,width:6.5,style:'iron'},
  {x:338,width:9,style:'stone'}
]
export function sample(banks,x) {
  let i=1
  while(i<banks.length-1 && banks[i][0]<x)i++
  const a=banks[i-1],b=banks[i],t=clamp((x-a[0])/(b[0]-a[0]),0,1)
  const center=mix(a[1],b[1],t),half=mix(a[2],b[2],t)
  return {center,half,north:center-half,south:center+half}
}
export function inChannel(x,z) {
  const edges=sample(river,x)
  if(z<=edges.north||z>=edges.south)return false
  if(x>cite[0][0]&&x<321){
    const c=sample(cite,x)
    if(z>=c.north&&z<=c.south)return false
  }
  return true
}
export function onBridge(x,z) {
  for(const bridge of crossings) if(abs(x-bridge.x)<bridge.width*.5)return true
  return false
}
export function terrain(x,z) {
  return inChannel(x,z)&&!onBridge(x,z)?waterLevel-.99:pavement
}

export const places=[
  {id:'champ',name:'Champ de Mars',tag:'Tour Eiffel',arr:'7ᵉ',x:0,z:79,aim:[0,0],mark:[0,7],pitch:-.003},
  {id:'trocadero',name:'Trocadéro',tag:'Jardins du Trocadéro',arr:'16ᵉ',x:0,z:-86,aim:[0,0],mark:[0,-66],pitch:-.022},
  {id:'arc',name:'Champs-Élysées',tag:'Arc de Triomphe',arr:'8ᵉ',x:51,z:-118,aim:[18,-133],mark:[18,-133],pitch:.023},
  {id:'invalides',name:'Les Invalides',tag:'Dôme des Invalides',arr:'7ᵉ',x:102,z:-17,aim:[102,39],mark:[102,36],pitch:.016},
  {id:'pont',name:'Pont Alexandre III',tag:'Pont Alexandre III',arr:'8ᵉ',x:95,z:-59,aim:[103,-36],mark:[102,-39],pitch:.117},
  {id:'concorde',name:'Concorde',tag:'Place de la Concorde',arr:'8ᵉ',x:130,z:-56,aim:[144,-88],mark:[139,-79],pitch:-.064},
  {id:'louvre',name:'Le Louvre',tag:'Pyramide du Louvre',arr:'1ᵉʳ',x:182.9,z:-79.16,aim:[205,-74.3],mark:[205,-74.3],pitch:-.018},
  {id:'cite',name:'Île de la Cité',tag:'Notre-Dame de Paris',arr:'4ᵉ',x:264.86,z:6.44,aim:[287,8.48],mark:[291,10],pitch:-.222},
  {id:'montmartre',name:'Montmartre',tag:'Sacré-Cœur',arr:'18ᵉ',x:217,z:-141,aim:[217,-187],mark:[217,-187],pitch:-.174}
]
export const lookout={id:'gardiens',tag:'Les Gardiens',x:121,z:-174,aim:[121,-245],pitch:-.406}
export function locationName(x,z) {
  if(z<-151&&x>88&&x<154)return 'Les Gardiens'
  if(inChannel(x,z))return abs(x-102)<8?'Pont Alexandre III':abs(x)<7?'Pont d’Iéna':abs(x-252)<5?'Pont Neuf':'La Seine'
  if(x>232&&x<321&&abs(z-sample(cite,x).center)<=sample(cite,x).half)return 'Île de la Cité'
  if(z<-136&&x>172&&x<268)return 'Montmartre'
  if(x>165&&x<232&&z<sample(river,x).north&&z>-102)return x<179?'Tuileries':'Le Louvre'
  if(z<-93&&x<119)return 'Champs-Élysées'
  if(z<-47&&x<43)return 'Trocadéro'
  if(z<-46&&x<166)return x<116?'Champs-Élysées':'Concorde'
  if(x>=60&&x<144&&z>-28)return 'Les Invalides'
  if(x<33&&x>-32&&z>-17&&z<105)return abs(z)<12?'Tour Eiffel':'Champ de Mars'
  if(z<sample(river,x).center)return 'Rive droite'
  return 'Rive gauche'
}
