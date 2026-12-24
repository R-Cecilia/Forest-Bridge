import {unpack} from './assets.js'
import {controls} from './controls.js'
import {Responses} from './responses.js'
import {Floor} from './navigation.js'
import {attachHero} from './hero.js'
import {starMaterial} from './starlight.js'
import {Lighting,detect} from './lighting.js'
import {visitors} from './people.js'
let crowd
import * as T from 'three'
import {GLTFLoader} from './lib/examples/jsm/loaders/GLTFLoader.js'
const $=id=>document.getElementById(id),msg=$('msg')
const variant=new URLSearchParams(location.search).get('quality')
const mobile=variant==='mobile'||(variant!=='full'&&matchMedia('(pointer:coarse)').matches)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.025,800),r=new T.WebGLRenderer({antialias:true})
document.body.append(r.domElement)
r.domElement.style.touchAction='none'
r.toneMapping=T.ACESFilmicToneMapping
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
r.shadowMap.autoUpdate=false
const sun=new T.DirectionalLight(),sky=new T.HemisphereLight(),night={value:0}
scene.add(sun,sky,sun.target)
sun.target.position.set(92,15,-121)
sun.position.set(108,41,-134)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:62})
const shadowSize=mobile?1536:3072
sun.shadow.mapSize.set(shadowSize,shadowSize)
sun.shadow.normalBias=.007
sun.shadow.bias=-.00008
let dirty=true
function light(i){
 night.value=i
 sky.color.set(i?0x93b8eb:0xfff8e9);sky.groundColor.set(i?0x606985:0xdebea4)
 sky.intensity=i?.57:1.87
 sun.color.set(i?0x9ab9fa:0xffedcf);sun.intensity=i?1.42:3.3
 r.toneMappingExposure=i?1.04:1.1
 ;[...$('mode').children].forEach((b,j)=>b.classList.toggle('on',i===j))
 dirty=true
}
;[...$('mode').children].forEach((b,i)=>b.onclick=()=>light(i))
const views=[['主廊',9586,11330,1540,2,-104,87],['花岛',9572,11784,1505,-9,-135,85],['阅读区',8850,12192,1530,-16,-46,90],['展廊',9380,12282.75,1524,0,180,78],['微缩展台',9041,11551,1557,-17,180,103],['藤顶',9560,11550,1520,28,-112,88],['回望',9555,12700,1530,-3,106,84]]
let hfov=90
function resize(){
 cam.aspect=innerWidth/innerHeight
 cam.fov=2*Math.atan(Math.tan(hfov*Math.PI/360)/Math.min(1.82,Math.max(cam.aspect,1.12)))*180/Math.PI
 cam.updateProjectionMatrix();dirty=true
}
onresize=()=>{r.setPixelRatio(Math.min(devicePixelRatio,1.5,mobile?Math.sqrt(950000/(innerWidth*innerHeight)):2));r.setSize(innerWidth,innerHeight);resize()}
onresize()
views.forEach(([title,x,y,h,p,yaw,fov],i)=>{
 const b=document.createElement('button');b.textContent=title;$('views').append(b)
 b.onclick=()=>{
 crowd?.free()
 cam.position.set(x/100,h/100,-y/100)
 cam.rotation.set(p*Math.PI/180,(-90-yaw)*Math.PI/180,0,'YXZ')
 hfov=fov;resize()
 for(const t of $('views').children)t.classList.toggle('on',t===b)
 }
})
$('views').firstChild.click();light(1)
const canvas=r.domElement,keys=new Set()
onkeydown=e=>{
 if(e.code==='KeyF'&&crowd?.mode===1){
  if(!e.repeat)crowd.visit.request=true
  return
 }
 keys.add(e.code)
 if(e.code==='KeyH'&&!e.repeat)document.body.classList.toggle('clean')
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>keys.clear()
crowd=visitors(scene,cam,keys,v=>{hfov=v;resize()})

document.addEventListener('click',()=>dirty=true)
const response=new Responses()
const controller=new Lighting(),levels={value:new Float32Array(10)}
let demo=false,manualPreset=false
// A direct scene selection supersedes any pending sensor hold or fade.
$('counts').addEventListener('click',e=>{if(e.target.closest('button'))manualPreset=true})
$('layout').addEventListener('change',()=>{manualPreset=true})
controls(canvas,crowd,(dx,dy)=>{
 if(crowd.mode===1)crowd.follow.drag(dx,dy)
 if(!crowd.mode){
  cam.rotation.y-=dx*.003
  cam.rotation.x=T.MathUtils.clamp(cam.rotation.x-dy*.003,-1.55,1.55)
 }
 dirty=true
},delta=>{
 if(crowd.mode===1)crowd.follow.zoom(delta)
 if(!crowd.mode){hfov=T.MathUtils.clamp(hfov+delta*.04,25,115);resize()}
 dirty=true
},()=>{$('cams').children[1].click();keys.add('KeyR')})
;[...$('logic').children].forEach((b,i)=>b.onclick=()=>{
 demo=!!i
 for(const el of $('logic').children)el.classList.toggle('on',el===b)
})
document.addEventListener('change',()=>dirty=true)
function show(id,value){
 if($(id).textContent!==value)$(id).textContent=value
}
function lighting(seconds){
 const stats=detect(crowd.actors)
 const {name,left,values,running}=controller.update(seconds,stats,demo,manualPreset)
 manualPreset=false
 const local=response.update(seconds,crowd.actors,crowd.visit)
 levels.value.set(values)
 show('state',night.value?name+(left?' · '+left+'s':''):'日照模式')
 show('total',stats.all+' 人')
 show('zones','通行 '+stats.walk+' · 阅读 '+stats.read+' · 其他 '+(stats.all-stats.walk-stats.read))
 ;['base','motion'].forEach((key,i)=>{
 const v=Math.round(100*values[i]*night.value)
 if($(key).value!==v)$(key).value=v
 show(key+'Val',v+'%')
 })
 show('note',!night.value?'白天关闭装饰光，切换夜晚查看联动。':demo?'按总人数演示。直接选档快速切换，逐人加减用 5 秒过渡。':stats.read===stats.all&&stats.all?'阅读灯保持暖光，主廊按退场规则回到待机。':stats.read&&stats.publicCount===stats.walk?'阅读区独立调光，主廊只统计通行人数。':'选档立即切换。用 ± 模拟感应，6 人持续 3 秒渐亮，4 人及以下持续 10 秒回退。')
 return running||local
}
async function main(){
 const loader=new T.TextureLoader()
 const [clearance,,asset,bin,leaf,...prints]=await Promise.all([
 unpack('floor'),
 attachHero(crowd.people[0],night),
 unpack(mobile?'mobile':'full').then(data=>new GLTFLoader().parseAsync(data,'')),
 unpack('light'),loader.loadAsync('model/T_LeafIslands18.png'),
 ...[1,2,3,4,5].map(i=>loader.loadAsync('model/T_Print0'+i+'.png'))])
 crowd.floor=new Floor(new Uint8Array(clearance))
 await Promise.all(prints.map(async t=>{
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?2:8
  if(mobile){
   const img=t.image
   t.image=await createImageBitmap(img,{resizeWidth:Math.round(1024*img.width/img.height),resizeHeight:1024,resizeQuality:'high',imageOrientation:'flipY',colorSpaceConversion:'none'})
   t.flipY=false;t.needsUpdate=true
  }
 }))
 leaf.flipY=false
 const grid=new T.Data3DTexture(new Uint8Array(bin),128,64,224)
 grid.format=T.RGBAFormat;grid.minFilter=grid.magFilter=T.LinearFilter;grid.needsUpdate=true
 const uniforms={night,levels,lamps:{value:response.lamps},focusLight:{value:response.accent},canopy:{value:response.canopy},poster:{value:response.poster},clockTime:{value:0},strength:{value:crowd.strength},steps:{value:crowd.steps},grid:{value:grid},leaf:{value:leaf}}
 prints.forEach((t,i)=>uniforms['art'+i]={value:t})
 const gallery=[[60,1469/1071,1521.5],[32.5,1520/1035,1528.5],[61,1674/940,1522.5],[33.8,1693/929,1525.5],[56,1674/940,1523.5]].map(([w,a,h],i)=>
 `{vec2 uv=vec2((-wp.z*100.-${12117.75+82.5*i})/${w.toFixed(3)},(wp.y*100.-${h})/${w*a})+.5;
 float d=max(abs(uv.x-.5),abs(uv.y-.5));
 if(d<.5)outgoingLight=texture2D(art${i},uv).rgb*.88;
 else if(abs(d-.511)<.003)outgoingLight=vec3(.64,.4,.12);}`).join('\n')
 const done=new Set()
 function shade(o){

 if(!o.isMesh)return
 const m=o.material,n=m.name.split('_').pop()
 if(/^(Embers|Pendant|Diffusion)$/.test(n)){
 const halo=n==='Diffusion'
 o.material=starMaterial(uniforms,halo)
 o.castShadow=!halo
 if(halo)o.renderOrder=2
 return
 }
 if(n==='Nightfall'){
 o.material=new T.ShaderMaterial({uniforms:{night},side:T.DoubleSide,depthWrite:false,vertexShader:'varying vec3 v; void main(){v=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform float night;void main(){float h=smoothstep(0.,.87,normalize(v).y);gl_FragColor=vec4(mix(mix(vec3(.96,1.,1.2),vec3(.16,.47,.95),h),mix(vec3(.045,.083,.17),vec3(.002,.009,.038),h),night),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});return
 }
 o.castShadow=!m.transparent;o.receiveShadow=true
 if(done.has(m))return
 done.add(m)

 const wood=/Chestnut|Walnut/.test(n),plant=/Ivy|Hosta|Maidenhair/.test(n)
 let fx=''
 if(wood)fx='outgoingLight*=.92+.075*sin(wp.x*289.+wp.y*483.+sin(wp.z*8.)*3.)+.05*sin(wp.z*490.+sin(wp.x*17.));'
 if(plant)fx='outgoingLight*=.93+.19*sin(dot(floor(wp*13.),vec3(14.,7.,3.)));'
 if(n==='Gallery')fx='outgoingLight=vec3(.018,.038,.033);'+gallery+'outgoingLight*=mix(1.,.42+.8*levels[9]+.38*poster.y*(1.-smoothstep(.28,.46,abs(wp.z-poster.x))),night);'
 if(/^(Floor|Risers|Trellis|FineCable|IslandEdge|Rim|IslandDash|RailOpal|ArchOpal|ReadingOpal|Aperture)$/.test(n)){
 fx+=`
 float glow=0.;
 for(int j=0;j<6;j++){
 vec4 v=steps[j];
 vec2 delta=wp.xz-v.xy;
 float fwd=dot(delta,v.zw);
 float lane=1.-smoothstep(.13,${n==='Floor'?'1.02':'2.65'},abs(dot(delta,vec2(v.w,-v.z))));
 glow=max(glow,strength[j]*lane*smoothstep(-1.4,.05,fwd)*(1.-smoothstep(.22,2.85,fwd)));
 }
 glow*=levels[1];
 `
 if(n==='Floor')fx+=`
 vec4 mask=texture2D(leaf,(wp.xz*vec2(1.,-1.)-vec2(88.,110.))/vec2(10.24,20.48));
 outgoingLight+=night*(mask.a*vec3(.34,.135,.036)*levels[6]+vec3(.08,.74,.54)*(mask.r*levels[5]*.235+glow*(.014+mask.r*.46)));`
 if(n==='Risers')fx+='outgoingLight+=night*vec3(1.,.54,.2)*(.53*levels[4]+.65*glow);'
 if(n==='Trellis'||n==='FineCable')fx+='outgoingLight+=night*vec3(.23,.128,.045)*(levels[3]+.4*glow)*smoothstep(15.8,16.25,wp.y);'
 if(/IslandEdge|IslandDash|Rim|Aperture|RailOpal|ArchOpal|ReadingOpal/.test(n)){
 const idx=n==='RailOpal'?7:/Reading|Arch/.test(n)?8:6
 fx+='outgoingLight+=night*(vec3(1.,.49,.134)*'+(idx===8?'deskLevel':'levels['+idx+']')+'-totalEmissiveRadiance);'
 if(idx===6)fx+='outgoingLight+=night*glow*vec3(.05,.4,.25);'
 }
 }
 if(crowd.materials.includes(m))fx='outgoingLight+=night*(vec3(.028,.025,.021)+min(lum*lum,vec3(3.))*.045*gain);'
 m.customProgramCacheKey=()=>fx
 m.onBeforeCompile=s=>{
 Object.assign(s.uniforms,uniforms)
 s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n\n#ifdef USE_INSTANCING\nwp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nwp=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n')
 s.fragmentShader='varying vec3 wp;uniform float night;uniform vec4 steps[6],focusLight;uniform vec2 poster;uniform float lamps[3];uniform float strength[6];uniform float levels[10];uniform highp sampler3D grid;uniform sampler2D leaf,art0,art1,art2,art3,art4;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 uvw=(wp-vec3(86.,13.,-131.))/vec3(12.8,6.4,22.4);
 vec3 lum=texture(grid,uvw).rgb*3.923;
 float reading=(1.-smoothstep(90.2,90.75,wp.x))*smoothstep(119.,119.9,-wp.z);
 float exhibit=(1.-smoothstep(90.1,91.4,wp.x))*(1.-reading);
 lum*=step(0.,min(uvw.x,min(uvw.y,uvw.z)))*step(max(uvw.x,max(uvw.y,uvw.z)),1.);
 vec3 falloff=vec3(1.)-smoothstep(vec3(.58),vec3(1.12),abs(vec3(wp.z)+vec3(120.556,123.0245,124.9245)));
 float occupied=max(falloff.x*lamps[0],max(falloff.y*lamps[1],falloff.z*lamps[2]));
 float deskLevel=mix(.4,levels[8],occupied);
 float gain=mix(mix(.52+.73*levels[0],levels[9]*1.38,exhibit),deskLevel*1.34,reading);
 outgoingLight+=diffuseColor.rgb*lum*lum*mix(.015,.115*gain,night)*(.32+.68*max(0.,(vec4(normal,0.)*viewMatrix).y));
 outgoingLight-=totalEmissiveRadiance*(1.-night)*.9;
 ${fx}
 float pool=1.-smoothstep(.14,1.12,length(wp-focusLight.xyz));
 outgoingLight+=night*diffuseColor.rgb*vec3(.46,.285,.112)*(focusLight.w*pool+reading*occupied*(1.-smoothstep(.25,.89,abs(wp.y-14.62))));
 #include <opaque_fragment>`)
 }
 }
 asset.scene.traverse(shade)
 for(const material of crowd.materials)shade({isMesh:true,material})
 scene.add(asset.scene);r.shadowMap.needsUpdate=true
 let time=performance.now()
 function update(t){
 const elapsed=Math.max(0,(t-time)/1000),dt=Math.min(.08,elapsed)*2;time=t
 const mode=crowd.tick(dt/2)
 uniforms.clockTime.value=crowd.clock
 const changing=lighting(elapsed)
 dirty ||= crowd.active||changing
 if(!mode&&(keys.size||crowd.stick.x||crowd.stick.z)){
 const axis=(a,b)=>Number(keys.has('Key'+a))-Number(keys.has('Key'+b))
 cam.translateX(dt*(axis('D','A')+crowd.stick.x));cam.translateZ(dt*(axis('S','W')-crowd.stick.z));cam.position.y+=dt*axis('E','Q');dirty=true
 }
 if(dirty){crowd.syncVisitors(cam);r.render(scene,cam);dirty=false;msg.hidden=true}
 requestAnimationFrame(update)
 }
 update(time)
}
main().catch(e=>{msg.textContent='载入失败，请刷新页面重试。'+e.message;console.error(e)})


