import {Vector3,Quaternion,MathUtils} from 'three'

// Hold the planted ankle in world space. Limit corrections near turns and cuts.
export function makeFoot(model,id){
 const [hip,knee,ankle]=[id,id+1,id+2].map(n=>model.getObjectByName('Bone'+n))
 const chain=[hip,knee,ankle]
 const sampled=chain.map(b=>b.quaternion.clone())
 const anchor=new Vector3(),p=new Vector3(),q=new Vector3(),r=new Vector3()
 const target=new Vector3(),axis=new Vector3(),pole=new Vector3(),bend=new Vector3()
 const from=new Vector3(),to=new Vector3(),parent=new Quaternion(),delta=new Quaternion(),boot=new Quaternion()
 let planted=false
 function aim(joint,start,end,goal){
  from.subVectors(end,start).normalize()
  to.subVectors(goal,start).normalize()
  parent.setFromRotationMatrix(joint.parent.matrixWorld)
  delta.setFromUnitVectors(from,to).multiply(parent).premultiply(parent.invert())
  joint.quaternion.premultiply(delta).normalize()
  joint.updateMatrixWorld(true)
 }
 return {
  restore(){chain.forEach((b,i)=>b.quaternion.copy(sampled[i]))},
  apply(phase,speed){
   chain.forEach((b,i)=>sampled[i].copy(b.quaternion))
   const span=.218-.061*Math.max(0,(speed-1.25)/1.35)
   const edge=span-Math.abs(phase-.25)
   if(edge<=0||speed<.08){planted=false;return}
   p.setFromMatrixPosition(hip.matrixWorld)
   q.setFromMatrixPosition(knee.matrixWorld)
   r.setFromMatrixPosition(ankle.matrixWorld)
   if(!planted||anchor.distanceTo(r)>.12)anchor.copy(r)
   planted=true
   const weight=MathUtils.smoothstep(edge,0,.045)*MathUtils.smoothstep(speed,.08,.42)
   target.subVectors(anchor,r).clampLength(0,.036).multiplyScalar(weight).add(r)
   if(target.distanceToSquared(r)<1e-10)return
   boot.setFromRotationMatrix(ankle.matrixWorld)
   const a=p.distanceTo(q),b=q.distanceTo(r)
   axis.subVectors(target,p)
   const d=MathUtils.clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001)
   axis.normalize()
   const along=(a*a-b*b+d*d)/(2*d)
   // Preserve the knee bend direction from the original pose.
   from.subVectors(r,p).normalize()
   pole.subVectors(q,p)
   pole.addScaledVector(from,-pole.dot(from))
   if(pole.lengthSq()<1e-10)return
   pole.applyQuaternion(delta.setFromUnitVectors(from,axis)).normalize()
   bend.copy(p).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
   aim(hip,p,q,bend)
   r.setFromMatrixPosition(ankle.matrixWorld)
   aim(knee,bend,r,target)
   ankle.quaternion.setFromRotationMatrix(knee.matrixWorld).invert().multiply(boot)
   ankle.updateMatrixWorld(true)
  }
 }
}
