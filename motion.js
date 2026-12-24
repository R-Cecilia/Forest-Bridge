const {abs,atan2,cos,sin,PI,min,max}=Math
const clamp=(x,l,h)=>min(h,max(l,x))
const approach=(a,b,step)=>a+clamp(b-a,-step,step)
const angle=x=>atan2(sin(x),cos(x))

// World X and forward distance along the corridor, in metres.
export class Drive{
 constructor(){
  this.x=94.89;this.z=118.2;this.vx=0;this.vz=0;this.yaw=0;this.turn=0
 }
 step(dt,x,z,fast,floor,pace=1){
  if(!dt)return
  const length=Math.hypot(x,z)||1
  const target=x||z?atan2(-x,z):this.yaw
  const gap=angle(target-this.yaw)
  const braking=abs(gap)>PI/2&&Math.hypot(this.vx,this.vz)>.35
  const step=braking?0:clamp(gap,-8*dt,8*dt)
  this.yaw=angle(this.yaw+step)
  this.turn=approach(this.turn,step/dt*.052,dt*3.5)
  const facing=max(0,cos(gap-step))
  const speed=(fast?2.6:1.25)*facing*pace
  const vx=x*speed/length,vz=z*speed/length
  const delta=Math.hypot(vx-this.vx,vz-this.vz)
  const k=delta?min(1,(vx*this.vx+vz*this.vz>0?5.52:6.12)*dt/delta):1
  this.vx+=(vx-this.vx)*k
  this.vz+=(vz-this.vz)*k
  const oldX=this.x,oldZ=this.z
  floor.move(this,this.vx*dt,this.vz*dt)
  this.vx=(this.x-oldX)/dt
  this.vz=(this.z-oldZ)/dt
 }
}

// Same normalized phase and speed banks as BridgeVisit, with metres as units.
export class Gait{
 speed=0
 phase=.25
 sample(dt,speed,turnRate,time){
  const wanted=max(speed,min(.60,abs(turnRate)*.12))
  this.speed=approach(this.speed,wanted,dt*(wanted>this.speed?5.52:6.12))
  const v=this.speed
  const hz=v<.75?1/1.2:v<1.25?v/(.375+.7*v):v/(.722222+.422222*v)
  if(v>.001)this.phase=(this.phase+dt*hz)%1
  const bank=min(52,v*20),lo=Math.floor(bank)
  const at=i=>i?(150+31*i)/30+this.phase:time%6
  return [at(lo),at(min(52,lo+1)),bank-lo]
 }
}
