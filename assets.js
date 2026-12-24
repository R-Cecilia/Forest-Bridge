const files={"mobile": ["assets/mobile-0.bin", "assets/mobile-1.bin"], "full": ["assets/full-0.bin", "assets/full-1.bin", "assets/full-2.bin", "assets/full-3.bin"], "light": ["assets/light-0.bin"], "floor": ["assets/floor-0.bin"], "actor": ["assets/actor-0.bin"]}
export async function unpack(key){
 const blobs=await Promise.all(files[key].map(async url=>{
  const response=await fetch(url)
  if(!response.ok)throw Error(url+' '+response.status)
  return response.blob()
 }))
 const blob=new Blob(blobs)
 if(typeof DecompressionStream!=='undefined')
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const {gunzipSync}=await import('./lib/examples/jsm/libs/fflate.module.js')
 return gunzipSync(new Uint8Array(await blob.arrayBuffer())).buffer
}
