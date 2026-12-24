import * as T from 'three'

// Each pair of opposite stools shares one reading lamp.
export const desks=[120.556,123.0245,124.9245]
export class Responses{
 lamps=new Float32Array(3)
 accent=new T.Vector4(0,0,0,0)
 canopy=new T.Vector3()
 poster=new T.Vector2()
 update(dt,actors,visit){
  let changing=false
  const fade=(v,target)=>{
   const next=v+(target-v)*(1-Math.exp(-dt*(target>v?4:2.8)))
   if(Math.abs(next-target)<.001)return target
   changing=true
   return next
  }
  desks.forEach((z,i)=>{
   const occupied=actors.some(a=>a.role==='read'&&a.x<90.55&&Math.abs(a.z-z)<.68)
   this.lamps[i]=fade(this.lamps[i],occupied?1:0)
  })
  const s=visit.stop,w=visit.entry
  if(s?.clip===8)this.canopy.set(s.x,-s.z,w)
  else this.canopy.z=0
  if(s?.clip===1)this.poster.set(-s.z,w)
  else this.poster.y=0
  if(s&&w&&s.clip>=1&&s.clip<=5){
   const reach=[0,1.08,1.10,.61,.39,-.44][s.clip]
   const height=[0,1.41,1.5,.83,1.06,.62][s.clip]
   this.accent.set(s.x-Math.sin(s.yaw)*reach,13.843+height,-s.z-Math.cos(s.yaw)*reach,w)
  }else this.accent.w=0
  return changing
 }
}
