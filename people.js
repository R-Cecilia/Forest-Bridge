import {Visit} from './visit.js'
import {Follow} from './navigation.js'
import {Drive} from './motion.js'
import * as T from 'three'
import {RoundedBoxGeometry} from './lib/examples/jsm/geometries/RoundedBoxGeometry.js'
const PI=Math.PI,ground=13.843,clamp=T.MathUtils.clamp
const white=new T.MeshStandardMaterial({color:0xf4f1e7,roughness:.84,emissive:0x18191b})
const accent=white.clone();accent.color.set(0xcacac4)
const sphere=new T.SphereGeometry(1,20,14)
const shared=new Map()
function geometry(key,make){
 if(!shared.has(key))shared.set(key,make())
 return shared.get(key)
}
// Keep independent animated transforms. Only the renderable parts are shared.
function batchVisitors(scene,people){
 const batches=new Map()
 for(const visitor of people.slice(1)){
  visitor.body.traverse(o=>{
   if(!o.isMesh)return
   const key=o.geometry.uuid+o.material.uuid
   if(!batches.has(key))batches.set(key,[])
   batches.get(key).push({o,visitor})
  })
 }
 const draws=[]
 for(const parts of batches.values()){
  if(parts.length<2)continue
  const {geometry,material}=parts[0].o
  const batch=new T.InstancedMesh(geometry,material,parts.length)
  batch.receiveShadow=true;batch.frustumCulled=false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(batch)
  for(const {o} of parts)o.visible=false
  draws.push({batch,parts})
 }
 const frustum=new T.Frustum(),matrix=new T.Matrix4(),bounds=new T.Sphere()
 return cam=>{
  cam.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const v of people){
   if(!v.id)continue
   bounds.center.copy(v.root.position);bounds.center.y+=.85
   bounds.radius=1.25
   v.inView=v.root.visible&&frustum.intersectsSphere(bounds)
   if(v.inView)v.root.updateMatrixWorld(true)
  }
  for(const {batch,parts} of draws){
   batch.count=0
   for(const {visitor,o} of parts)if(visitor.inView)batch.setMatrixAt(batch.count++,o.matrixWorld)
   batch.visible=batch.count>0
   if(batch.visible)batch.instanceMatrix.needsUpdate=true
  }
 }
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function mesh(parent,geo,x,y,z,mat=white){
 const o=new T.Mesh(geo,mat);parent.add(o);o.position.set(x,y,z);o.receiveShadow=true;return o
}
function oval(p,x,y,z,w,h,d,mat){
 const o=mesh(p,sphere,x,y,z,mat);o.scale.set(w,h,d);return o
}
function box(p,x,y,z,w,h,d,mat){
 return mesh(p,geometry([w,h,d].join(),()=>new RoundedBoxGeometry(w,h,d,2,.03)),x,y,z,mat)
}
// Elliptical sections in metres, with a separate centre line for the profile.
function form(p,x,y,z,rows,mat){
 const shape=geometry(JSON.stringify(rows),()=>{
 const a=[],ix=[],n=24
 rows.forEach(([h,w,d,c=0],j)=>{
 for(let i=0;i<n;i++){
 const t=i*2*PI/n,k=j*n+i,l=j*n+(i+1)%n
 a.push(w*Math.cos(t),h,c+d*Math.sin(t))
 if(j)ix.push(k-n,k,l,l,l-n,k-n)
 }})
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(ix);g.computeVertexNormals()
 return g
 })
 return mesh(p,shape,x,y,z,mat)
}
const pad=document.createElement('canvas');pad.width=pad.height=128
const ctx=pad.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'#000b');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false})
function person(scene,id,role,x,z,yaw,size){
 const root=group(scene,x,ground,-z),body=group(root),sit=role==='read'||role==='rest',walk=role==='walk'
 root.name='访客 '+(id+1);root.rotation.y=yaw;body.scale.setScalar(size)
 const foot=mesh(root,new T.PlaneGeometry(.88,1.02),0,.003,sit?.42:0,shadow);foot.rotation.x=-PI/2
 const hips=group(body,0,sit?.43/size+.095:.916,0),torso=group(hips)
 const slim=id%3!==0
 form(torso,0,0,0,[[-.11,0,0],[-.092,.154,.113],[-.025,.18,.126],[.12,.158,.108],[.31,slim?.171:.198,.127,.01],[.424,.202,.114],[.463,.179,.092],[.50,.081,.082],[.51,0,0]])
 oval(torso,0,.512,0,.061,.098,.062)
 oval(hips,0,-.019,0,.175,.104,.119)
 const head=group(torso,0,.523,.018)
 form(head,0,0,0,[[0,0,0,.06],[.014,.049,.055,.045],[.063,.083,.091,.018],[.128,.094,.104],[.19,.085,.095,-.007],[.224,.06,.069,-.009],[.244,0,0]])
 oval(head,0,.092,.105,.017,.026,.018)
 for(const s of [-1,1])oval(head,.09*s,.099,0,.013,.027,.017)
 oval(head,0,.166,-.02,.102,.093,.108,id%2?accent:white)
 if(id%3===1)oval(head,0,.148,-.128,.059,.058,.058)
 if(id%3===2)oval(head,0,.078,-.075,.108,.135,.067,accent)
 if(walk&&id%2===0){
 box(torso,0,.225,-.149,.275,.372,.135,accent)
 box(torso,0,.155,-.22,.235,.14,.045)
 for(const s of [-1,1])oval(torso,.134*s,.35,.055,.024,.142,.052,accent)
 }
 const limbs=[]
 for(const s of [-1,1]){
 const leg=group(hips,.092*s,0,0)
 form(leg,0,0,0,[[-.452,0,0],[-.428,.064,.067],[-.32,.072,.08],[-.12,.088,.102],[-.03,.091,.105],[.07,0,0]])
 const shin=group(leg,0,-.416,0)
 oval(shin,0,0,0,.065,.071,.068)
 form(shin,0,0,0,[[-.435,0,0],[-.416,.049,.051],[-.29,.052,.057],[-.134,.068,.079,-.012],[0,.059,.061],[.04,0,0]])
 const shoe=group(shin,0,-.417,0)
 box(shoe,0,-.037,.057,.117,.092,.264,accent)
 oval(shoe,0,-.009,.018,.056,.061,.096)
 const arm=group(torso,s*.183,.405,0)
 arm.rotation.z=s*.128
 oval(arm,0,-.109,0,.062,.173,.071)
 const elbow=group(arm,0,-.268,0)
 oval(elbow,0,0,0,.046,.054,.05)
 oval(elbow,0,-.103,0,.049,.161,.053)
 oval(elbow,0,-.282,.009,.036,.083,.047)
 oval(elbow,0,-.222,0,.033,.046,.036)
 limbs.push({s,leg,shin,shoe,arm,elbow})
 }
 const reading=role==='read'
 if(reading){
 torso.rotation.x=.16
 const book=group(torso,0,.055,.354);book.rotation.x=.31
 for(const s of [-1,1])box(book,s*.081,0,0,.168,.027,.223,accent).rotation.z=s*.21
 }
 function pose(t,dist,moving){
 const phase=dist*2*PI/(1.34*size),idle=Math.sin(t*(1.36+.09*(id%5))+id*2)
 const glance=Math.max(0,Math.sin(t*(.39+.02*(id%4))+id*1.8))**5
 head.rotation.x=reading?.43-.26*glance:role==='art'?.07-.16*glance:.035+idle*.028-.08*glance
 if(sit)torso.rotation.x=reading?.16-.045*glance:.06+.025*idle
 head.rotation.y=Math.sin(t*(.49+.05*(id%6))+id)*(sit?.055:.12)
 torso.rotation.y=moving?Math.sin(phase)*.085:idle*.022
 torso.scale.y=1+idle*.005
 let lowest=0
 for(const {s,leg,shin,shoe,arm,elbow} of limbs){
 const a=phase+(s<0?PI:0),swing=moving?Math.sin(a):0
 const knee=moving?.09+.79*Math.max(0,Math.cos(a))**2:0
 leg.rotation.x=sit?-1.52:-.388*swing-knee*.5
 shin.rotation.x=sit?1.61:knee
 shoe.rotation.x=-shin.rotation.x-leg.rotation.x
 lowest=Math.max(lowest,.416*Math.cos(leg.rotation.x)+.417*Math.cos(leg.rotation.x+shin.rotation.x)+.083)
 arm.rotation.x=sit?(reading?-.33:-.22):.085+swing*(.27+.025*(id%4))
 elbow.rotation.x=sit?(reading?-1.03:-.78):-.24-.12*Math.max(0,-swing)
 elbow.rotation.z=sit?-s*.38:0
 }
 if(!sit)hips.position.y=lowest
 }
 return {root,body,pose,walk,id,size,sit}
}
const radius=.43,len=13,arc=PI*radius,loop=2*(len+arc)
function path(d){
 d=((d%loop)+loop)%loop
 if(d<len)return [94.89,114.2+d,PI]
 if(d<len+arc){const a=(d-len)/radius;return [95.32-radius*Math.cos(a),127.2+radius*Math.sin(a),PI-a]}
 if(d<2*len+arc)return [95.75,127.2-(d-len-arc),0]
 const a=(d-2*len-arc)/radius;return [95.32+radius*Math.cos(a),114.2-radius*Math.sin(a),-a]
}
export function visitors(scene,cam,keys,resize){
 const stick={x:0,z:0,fast:false}
 const follow=new Follow()
 const visit=new Visit(document.getElementById('interact'),follow)
 const steps=Array.from({length:6},()=>new T.Vector4())
 const strength=new Float32Array(6)
 const specs=[['walk',0,0,0,1.025],['walk',0,0,0,.975],['art',91.64,122.67,-PI/2,.986],
 ['read',89.90,122.45,PI,.997],['walk',0,0,0,1.055],['rest',92.74,119.46,-PI/2,.996],
 ['walk',0,0,0,.954],['art',91.55,124.21,-1.42,1.04],['read',89.90,124.35,PI,.98],
 ['walk',0,0,0,1.01],['art',88.52,114.97,1.96,.99],['art',91.68,121.23,-1.42,1.03]]
 specs.push(['walk',0,0,0,1.03],...[[119.97,PI],[121.14,0],[123.61,0],[125.51,0]].map(([z,a])=>['read',89.90,z,a,1]))
 const layouts=[[0,1,2,3,4,5],[0,1,4,6,9,12],[0,1,4,3,8,13],[3,8,13,14,15,16]]
 const passing=new Map()
 const actors=[],layout=document.getElementById('layout')
 const people=specs.map((a,i)=>person(scene,i,...a)),offset=[4,18,0,0,10,0,24,0,0,14,0,0,0]
 const syncVisitors=batchVisitors(scene,people)
 let count=6,mode=0,time=0,paused=false,film=0,drive=new Drive()
 const buttons=(id,fn)=>[...document.querySelectorAll('#'+id+' button')].map((b,i)=>{b.onclick=()=>fn(i);return b})
 const mark=(bs,i)=>bs.forEach((b,j)=>b.classList.toggle('on',i===j))
 function setCount(n){
 visit.reset()
 passing.clear()
 count=clamp(n,0,12)
 mark(counts,[0,3,6,12].indexOf(count))
 layout.disabled=count!==6
 if(count!==6)layout.value='0'
 if(!count&&mode===1)select(0)
 }
 const counts=buttons('counts',i=>setCount([0,3,6,12][i]))
 document.getElementById('less').onclick=()=>setCount(count-1)
 document.getElementById('more').onclick=()=>setCount(count+1)
 layout.onchange=()=>{visit.reset();if(mode===1&&layout.value==='3')select(0)}
 const modes=buttons('cams',i=>select(i))
 function select(i){
 if(i!==1)visit.reset()
 if(i===1&&layout.value==='3')layout.value='0'
 if(i===1&&!count)counts[1].click()
 if(i===1&&mode!==1){drive.vx=drive.vz=drive.turn=0}
 document.body.dataset.mode=i
 mode=i;mark(modes,i);film=0
 document.querySelector('footer span').textContent=['拖动环视 · 滚轮变焦 · WASD 移动 · QE 升降 · H 隐藏界面','WASD 行走 · Shift 加速 · F 互动或退出 · 拖动环视 · R 回起点 · H 隐藏界面','自动巡游 · 点击下方机位返回自由视角 · H 隐藏界面'][i]
 if(i){resize(84);document.querySelectorAll('#views button').forEach(b=>b.classList.remove('on'))}
 }
 const pause=document.getElementById('pause')
 pause.onclick=()=>{paused=!paused;pause.textContent=paused?'继续':'暂停';pause.classList.toggle('on',paused)}
 counts[2].click();select(1)
 function tick(dt){
 if(paused)dt=0
 time+=dt;film+=dt
 const speed=1.09,axis=(a,b)=>+keys.has('Key'+a)-keys.has('Key'+b)
 let moving=false,dx=0,dz=0
 if(mode===1){
 if(keys.delete('KeyR')){visit.reset();drive=new Drive();Object.assign(follow,new Follow())}
 const before=drive.z,old=drive.x
 const right=axis('D','A')+stick.x,forward=axis('W','S')+stick.z
 const c=Math.cos(follow.yaw),s=Math.sin(follow.yaw)
 const others=people.filter(p=>!p.walk&&p.root.visible).map(p=>({x:p.root.position.x,z:-p.root.position.z}))
 const engaged=visit.update(dt,drive,this.floor,others,right||forward)
 if(!engaged)drive.step(dt,right*c+forward*s,forward*c-right*s,keys.has('ShiftLeft')||keys.has('ShiftRight')||stick.fast,this.floor,Math.min(1,Math.hypot(right,forward)))
 // Give stationary visitors a little room. Moving visitors yield below.
 if(!engaged)for(const visitor of people){
  if(visitor.walk||!visitor.root.visible||!dt)continue
  const x=drive.x-visitor.root.position.x,z=drive.z+visitor.root.position.z
  const d=Math.hypot(x,z),gap=visitor.sit?.43:.49
  if(d<gap){
   const push=Math.min(gap-d,dt*2.6)
   this.floor.move(drive,d?push*x/d:push,d?push*z/d:0)
  }
 }
 dx=drive.x-old;dz=before-drive.z;moving=dx!==0||dz!==0
 if(dt){drive.vx=dx/dt;drive.vz=-dz/dt}
 follow.update(cam,drive,this.floor,dt,visit.stop?.seated?.29*visit.entry:0)
 }
 if(mode===2){
 const k=(film%40)/10,u=(1-Math.cos(PI*(k%1)))/2
 const shots=[[95.94,15.61,-114.7,95.92,15.54,-119.6,93.7,15,-123.9],
 [91.79,15.42,-127.2,91.74,15.51,-123.91,92.33,14.99,-119.4],
 [87.99,15.3,-121.1,88.22,15.38,-123.5,89.89,14.95,-124.2],
 [95.82,15.67,-127.61,95.69,15.46,-124.7,93.54,15,-116]]
 const v=shots[Math.floor(k)]
 cam.position.set(...v.slice(0,3).map((a,i)=>a+(v[i+3]-a)*u));cam.lookAt(...v.slice(6))
 }
 actors.length=0
 let j=0
 people.forEach(({root,pose,walk},i)=>{
 root.visible=count===6?layouts[+layout.value].includes(i):i<count;if(!root.visible)return
 const controlled=mode===1&&i===0
 // Vary pace without letting neighbours overtake on the closed circuit.
 const pace=i&&walk?.34*Math.sin(.38*time+i*2.4):0
 const d=time*speed+pace+(layout.value==='1'?[0,1,4,6,9,12].indexOf(i)*loop/6:offset[i])
 if(walk){
 const [x,z,yaw]=controlled?[drive.x,drive.z,PI+drive.yaw]:path(d)
 root.position.set(x,ground,-z);root.rotation.y=yaw
 if(i===0&&people[0].model)people[0].model.visible=!controlled||follow.arm>.53
 if(mode===1&&!controlled&&Math.abs(x-drive.x)<.83&&Math.abs(z-drive.z)<1.75){
 // Pick a clear side once for the whole encounter, including when the player turns.
 const w=1-T.MathUtils.smoothstep(Math.abs(z-drive.z),.36,1.75)
 if(!passing.has(i)){
  const score=side=>{
   const q=drive.x+side*.59
   return Math.min(.36,this.floor.distance(q,drive.z))*5-Math.abs(q-x)
  }
  passing.set(i,score(1)>score(-1)?1:-1)
 }
 const side=passing.get(i),bypass={x,z}
 const offset=side*Math.max(0,.59-(x-drive.x)*side)*w
 this.floor.move(bypass,offset,0,.21)
 root.position.set(bypass.x,ground,-bypass.z)
 }else passing.delete(i)
 }
 actors.push({x:root.position.x,z:-root.position.z,role:controlled&&visit.entry>.5?(visit.stop.read?'read':'rest'):specs[i][0]})
 if(walk){
 const last=steps[j],length=Math.hypot(dx,dz)
 if(!controlled||moving||!strength[j]||Math.hypot(last.x-root.position.x,last.y-root.position.z)>1){
 const px=root.position.x-last.x,pz=root.position.z-last.y,travel=Math.hypot(px,pz)
 const direction=controlled&&moving?[dx/length,dz/length]:
  travel>.0001&&travel<.3?[px/travel,pz/travel]:[Math.sin(root.rotation.y),Math.cos(root.rotation.y)]
 last.set(root.position.x,root.position.z,...direction)
 }
 if(!controlled||moving)strength[j]=1
 else strength[j]=Math.max(0,strength[j]-dt/.66)
 j++
 }
 if(i===0)pose(time,dt,controlled?(dt?Math.hypot(dx,dz)/dt:0):speed,controlled?drive.turn:0,controlled?visit.pose:null)
 else pose(time,d,walk)
 })
 strength.fill(0,j)
 return mode
 }
 return {visit,follow,stick,people,syncVisitors,tick,steps,strength,get clock(){return time},actors,materials:[white,accent],free:()=>select(0),get active(){return !paused&&(count>0||mode===2)},get mode(){return mode}}
}
