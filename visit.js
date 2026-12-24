// Visit22 SetupStops, in metres on the BridgeThird19 floor plan.
const {PI,hypot,sin,cos,atan2,min,max}=Math
const angle=v=>atan2(sin(v),cos(v))
const ease=v=>{v=min(1,max(0,v));return v*v*(3-2*v)}
export const stops=[]
function add(id,clip,x,z,heading,radius,view,label){
 stops.push({id,clip,x,z,yaw:angle(-(heading+90)*PI/180),radius,view,label,
  read:clip===6||clip===7,seated:clip>=5&&clip<=7})
}
add('South',0,95.65,113.60,90,1.45,-32,'入口示意')
add('North',0,95.65,128,-90,1.45,40,'出口示意')
for(let i=0;i<5;i++)add('Poster'+(i+1),1,91.86,121.1775+.825*i,180,1.11,i<2?-39:39,'观看展板 '+(i+1))
add('Pavilion',2,90.39,114.62,180,1.31,28,'观察亭子模型')
add('Villa',2,90.415,116.4125,180,1.31,-28,'观察住宅模型')
;[[94.72,115.24],[94.63,119.06],[94.7,125.38]].forEach(([x,z],i)=>add('Garden'+(i+1),3,x,z,180,1.08,-53,'俯身看花'))
// The Web22 railing is closer to the walkway than in BridgeDay22.
add('Rail',4,96.58,126.75,0,1.31,-32,'凭栏远眺')
add('Seat1',5,92.435,115.33,180,1.07,64,'坐下休息')
add('Seat2',5,92.24,119.44,180,1.10,-64,'坐下休息')
;[119.978,121.134,122.443,123.606,124.343,125.506].forEach((z,i)=>{
 const dir=i%2?-1:1
 add('Desk'+(i+1),6+i%2,89.385,z,-90*dir,1.03,dir*66,'坐下阅读 '+(i+1))
})
add('Stars1',8,95.34,117.12,90,.82,-39,'仰望星光')
add('Stars2',8,95.17,122.43,-90,.82,39,'仰望星光')

function reachable(body,goal,floor,others){
 const n=Math.ceil(hypot(body.x-goal.x,body.z-goal.z)/.035)||1
 for(let i=1;i<=n;i++){
  const x=body.x+(goal.x-body.x)*i/n,z=body.z+(goal.z-body.z)*i/n
  if(floor.distance(x,z)<.249)return false
  for(const p of others)if(hypot(x-p.x,z-p.z)<.38)return false
 }
 return true
}
export function nearby(body,floor,others){
 const choices=[]
 for(const stop of stops){
  const d=hypot(body.x-stop.x,body.z-stop.z)
  if(d>stop.radius||stop.read&&body.x>89.57)continue
  if(stop.seated&&others.some(p=>hypot(p.x-stop.x-.5,p.z-stop.z)<.38))continue
  const goal={...stop}
  if(stop.clip===1&&others.some(p=>hypot(p.x-stop.x,p.z-stop.z)<.5))goal.x+=.4
  const route=[]
  if(stop.clip===4&&body.x<96.24)route.push({x:96.02,z:stop.z})
  route.push(goal)
  if(route.every((p,i)=>reachable(i?route[i-1]:body,p,floor,others)))
   choices.push({goal,route,d})
 }
 return choices.sort((a,b)=>a.d-b.d)[0]
}
export class Visit{
 constructor(button,follow){
  this.button=button
  this.follow=follow
  button.onclick=()=>this.request=true
  this.reset()
 }
 reset(){
  if(this.saved)Object.assign(this.follow,this.saved)
  this.saved=null;this.stop=null;this.phase='free';this.entry=0;this.loop=0
  this.button.hidden=true;this.request=false;this.choice=null
 }
 start(choice){
  this.stop=choice.goal;this.route=choice.route.slice()
  this.phase='approach';this.elapsed=0;this.exitTime=0
  const {yaw,pitch,range}=this.follow
  this.saved={yaw,pitch,range}
 }
 exit(){
  if(this.phase==='approach'||this.phase==='turn')this.reset()
  else if(this.stop&&this.phase!=='leave'){
   this.phase='leave';this.exitTime=0;this.exitStart=this.entry
  }
 }
 update(dt,body,floor,others,input){
  if(!this.stop)this.choice=nearby(body,floor,others)
  if(this.request&&dt){
   if(this.stop)this.exit()
   else if(this.choice)this.start(this.choice)
  }else if(input&&this.stop&&dt)this.exit()
  this.request=false
  const s=this.stop
  const label=s?(this.phase==='leave'?'正在退出':s.seated&&this.entry>.5?'起身':'结束互动'):this.choice?.goal.label
  this.button.hidden=!label
  const text=(this.button.dataset?.touch==='true'?'':'F　')+label
  if(label&&this.button.textContent!==text)this.button.textContent=text
  if(!s||!dt)return !!s
  if(this.phase==='approach'){
   if(!this.elapsed)body.vx=body.vz=0
   const p=this.route[0],dx=p.x-body.x,dz=p.z-body.z,d=hypot(dx,dz)
   this.elapsed+=dt
   if(this.elapsed>4){this.reset();return false}
   if(d>.035){
    const scale=min(1,Math.sqrt(8*d)/1.25,d/(1.25*dt))
    body.step(dt,dx/d,dz/d,false,floor,scale)
    return true
   }
   body.x=p.x;body.z=p.z;body.vx=body.vz=0
   this.route.shift()
   if(this.route.length)return true
   this.phase='turn'
  }
  body.turn=0;body.vx=body.vz=0
  if(this.phase==='turn'){
   const gap=angle(s.yaw-body.yaw)
   body.yaw+=max(-6*dt,min(6*dt,gap))
   if(Math.abs(gap)>.02)return true
   body.yaw=s.yaw;this.phase='enter'
  }
  const duration=s.seated?1.64:s.clip===0?.38:.86
  if(this.phase==='enter'){
   this.entry=min(1,this.entry+dt/duration)
   if(this.entry===1)this.phase='hold'
  }else if(this.phase==='hold'){
   this.loop=(this.loop+dt)%6
  }else if(this.phase==='leave'){
   this.exitTime+=dt
   this.entry=max(0,this.entry-dt/(duration*(s.seated?.91:.75)))
   if(!this.entry){this.reset();return true}
  }
  const f=this.follow
  if(this.phase!=='hold'){
   const t=ease(this.entry/.88)
   const view=s.read?PI/2+(s.clip===6?.39:-.39):
    s.clip===5?PI/2+s.view*PI/230:
    (s.clip===3?s.yaw:-s.yaw)+s.view*PI/180
   f.yaw=this.saved.yaw+angle(view-this.saved.yaw)*t
   f.pitch=this.saved.pitch+((s.clip===8?-.15:s.seated?.32:.2)-this.saved.pitch)*t
   f.range=this.saved.range+((s.seated?2.1:2.55)-this.saved.range)*t
  }
  return true
 }
 get pose(){
  if(!this.entry)return null
  const base=(1793+241*this.stop.clip)/30
  const release=this.phase==='leave'&&this.exitStart===1?1-ease((1-this.entry)/.26):0
  return {time:base+2*this.entry+(this.phase==='hold'?this.loop:0),
   hold:base+2+(this.loop+(this.exitTime||0))%6,release,
   weight:ease(this.entry/.19),fold:this.stop.seated?ease((this.entry-.32)/.63):0,read:this.stop.read}
 }
}
