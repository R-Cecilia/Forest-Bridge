import {unpack} from './assets.js?v=3'
import {makeFoot} from './feet.js'
import {Gait} from './motion.js'
import * as T from 'three'
import {GLTFLoader} from './lib/examples/jsm/loaders/GLTFLoader.js'

export async function attachHero(player,night,mobile){
 const {scene:model,animations}=await unpack(mobile?'motion':'actor').then(data=>new GLTFLoader().parseAsync(data,''))
 const mixer=new T.AnimationMixer(model)
 model.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false
  o.receiveShadow=true
  const m=o.material
  if(m.map)m.alphaTest=.32
  if(!m.isMeshStandardMaterial)return
  m.onBeforeCompile=s=>{
   s.uniforms.night=night
   s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*night*.31;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey=()=> 'lumine-cloth'
 })
 // Keep the original path, ground shadow and sensor position on the player root.
 player.root.remove(player.body)
 player.model=model
 player.root.add(model)
 player.root.name='荧'
 const atlas=animations[0]
 // Two independently sampled actions share the same keyframe buffers.
 const pair=[atlas,new T.AnimationClip('Adjacent',atlas.duration,atlas.tracks)]
 const [a,b]=pair.map(clip=>mixer.clipAction(clip).play())
 const action=name=>mixer.clipAction(new T.AnimationClip(name,atlas.duration,atlas.tracks)).play()
 const interaction=action('Visit'),release=action('Release')
 const folds=[]
 model.traverse(o=>{
  if(o.morphTargetDictionary?.BenchFold!==undefined)folds.push(o)
 })
 const gait=new Gait()
 const spine=[20,21,22,23,24].map(id=>model.getObjectByName('Bone0'+id))
 const sampled=spine.map(bone=>bone.quaternion.clone())
 const weights=[.22,.14,.17,.18,.22]
 const eyes=[]
 model.traverse(o=>{
  const index=o.morphTargetDictionary?.VisitBlink
  if(index!==undefined)eyes.push([o.morphTargetInfluences,index])
 })
 const feet=[137,141].map(id=>makeFoot(model,id))
 let lastYaw
 player.pose=(time,dt,speed,turn,pose)=>{
  const yaw=player.root.rotation.y
  const diff=yaw-(lastYaw??yaw)
  const rate=dt?Math.atan2(Math.sin(diff),Math.cos(diff))/dt:0
  lastYaw=yaw
  const [t0,t1,mix]=gait.sample(dt,speed,rate,time)
  a.time=t0;b.time=t1
  const w=pose?.weight||0,back=pose?.release||0
 a.setEffectiveWeight((1-mix)*(1-w));b.setEffectiveWeight(mix*(1-w))
 interaction.time=pose?.time||0;release.time=pose?.hold||0
 interaction.setEffectiveWeight(w*(1-back));release.setEffectiveWeight(w*back)
 for(const mesh of folds){
  const m=mesh.morphTargetDictionary,v=mesh.morphTargetInfluences
  v[m.BenchFold]=pose&&!pose.read?pose.fold:0
  v[m.BookFold]=pose?.read?pose.fold:0
 }
  // Restore unmodified values even when the mixer skips unchanged tracks.
  spine.forEach((bone,i)=>bone.quaternion.copy(sampled[i]))
  feet.forEach(foot=>foot.restore())
  mixer.update(0)
  spine.forEach((bone,i)=>{
   sampled[i].copy(bone.quaternion)
   bone.rotateY(turn*weights[i])
  })
  player.root.updateMatrixWorld(true)
  feet.forEach((foot,i)=>foot.apply((gait.phase+i*.5)%1,w?0:gait.speed))
  const blink=Math.max(0,1-Math.abs(time%4.37-2.8)/.105)
  for(const [values,index] of eyes)values[index]=blink
 }
}
