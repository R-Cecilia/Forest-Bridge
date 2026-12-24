const files={"sorted": ["assets/sorted-0.bin"], "motion": ["assets/motion-0.bin"], "soft": ["assets/soft-0.bin"], "full": ["assets/full-0.bin", "assets/full-1.bin", "assets/full-2.bin", "assets/full-3.bin"], "light": ["assets/light-0.bin"], "floor": ["assets/floor-0.bin"], "actor": ["assets/actor-0.bin"]}
const sizes={"sorted": 5973436, "motion": 2251789, "soft": 372179, "full": 76407138, "light": 2588819, "floor": 122014, "actor": 6314537}
const progress=new Map()
function update(){
 const msg=document.getElementById('msg')
 if(msg.hidden||msg.dataset.error)return
 let total=0,loaded=0
 for(const [key,v] of progress){total+=sizes[key];loaded+=v}
 msg.style.setProperty('--load',Math.floor(100*loaded/total)+'%')
 msg.textContent=loaded>=total?'正在准备场景…':'正在载入廊桥　'+Math.floor(100*loaded/total)+'%'
}
export async function unpack(key){
 progress.set(key,0)
 const blobs=await Promise.all(files[key].map(async url=>{
  const response=await (window.earlyAssets?.get(url) || fetch(url))
  window.earlyAssets?.delete(url)
  if(!response.ok)throw Error(url+' '+response.status)
  if(!response.body)return response.blob()
  const reader=response.body.getReader(),chunks=[]
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   chunks.push(value)
   progress.set(key,progress.get(key)+value.length)
   update()
  }
  return new Blob(chunks)
 }))
 const blob=new Blob(blobs)
 if(typeof DecompressionStream!=='undefined')
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const {gunzipSync}=await import('./lib/examples/jsm/libs/fflate.module.js')
 return gunzipSync(new Uint8Array(await blob.arrayBuffer())).buffer
}
