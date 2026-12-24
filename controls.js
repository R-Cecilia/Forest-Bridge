export function controls(canvas,crowd,rotate,zoom,reset){
 const $=id=>document.getElementById(id)
 // Multi-touch gestures can suppress the browser's next synthetic click.
 const taps=new Map()
 document.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button')
  if(e.pointerType==='touch'&&button)taps.set(e.pointerId,{button,x:e.clientX,y:e.clientY})
 })
 document.addEventListener('pointercancel',e=>taps.delete(e.pointerId))
 document.addEventListener('touchend',e=>{
  if(!e.target.closest('button'))return
  e.preventDefault()
 },{passive:false})
 document.addEventListener('pointerup',e=>{
  const tap=taps.get(e.pointerId)
  taps.delete(e.pointerId)
  if(tap&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<12)tap.button.click()
 })
 const pad=$('pad'),knob=pad.firstElementChild,stick=crowd.stick
 const compact=matchMedia('(max-width:1040px),(pointer:coarse),(max-height:560px)')
 function layout(){
  if(compact.matches)$('places').append($('views'))
  else document.querySelector('footer').prepend($('views'))
  $('interact').dataset.touch=compact.matches
  release()
 }
 let pointer=null
 function release(){
  pointer=null
  stick.x=stick.z=0
  knob.style.transform=''
 }
 function move(e){
  if(pointer!==e.pointerId)return
  const box=pad.getBoundingClientRect(),r=(box.width-knob.offsetWidth)/2
  const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
  const d=Math.hypot(x,y),m=Math.max(r,d)
  knob.style.transform='translate('+r*x/m+'px,'+r*y/m+'px)'
  stick.x=d<6?0:x/m;stick.z=d<6?0:-y/m
 }
 pad.onpointerdown=e=>{
  if(pointer!==null)return
  pointer=e.pointerId;pad.setPointerCapture(pointer);move(e)
 }
 pad.onpointermove=move
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(e.pointerId===pointer)release()}
 $('boost').onclick=()=>{stick.fast=!stick.fast;$('boost').setAttribute('aria-pressed',stick.fast)}
 const points=new Map()
 const distance=()=>{
  const [a,b]=points.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }
 canvas.onpointermove=e=>{
  const p=points.get(e.pointerId)
  if(!p)return
  const before=points.size===2?distance():0
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(points.size===2)zoom((before-distance())*4)
  else if(points.size===1)rotate(dx,dy)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId)
 canvas.onwheel=e=>zoom(e.deltaY)
 function drawer(open){
  $('settings').hidden=$('shade').hidden=!open
  $('menu').setAttribute('aria-expanded',open)
  if(open){release();$('close').focus()}
 }
 $('menu').onclick=()=>drawer(true)
 $('shade').onclick=$('close').onclick=()=>drawer(false)
 $('views').addEventListener('click',()=>drawer(false))
 $('reset').onclick=()=>{drawer(false);reset()}
 addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false)})
 addEventListener('blur',()=>{release();points.clear()})
 compact.onchange=layout
 layout()
}
