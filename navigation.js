const {min,max,hypot,sin,cos}=Math
const width=550,height=900,area=width*height
export class Floor{
 constructor(bytes){
  if(bytes.length!==area*2)throw Error('通行图尺寸不匹配')
  this.bytes=bytes
 }
 // UE plan coordinates in metres, +Z here corresponds to -Z in Three.
 distance(x,z,layer=0){
  x=(x-87)*50;z=(z-112)*50
  if(x<0||z<0||x>=width-1||z>=height-1)return 0
  const i=Math.floor(x),j=Math.floor(z),k=layer*area+j*width+i
  const a=x-i,b=z-j,v=this.bytes
  return ((v[k]*(1-a)+v[k+1]*a)*(1-b)+(v[k+width]*(1-a)+v[k+width+1]*a)*b)*.01
 }
 move(body,dx,dz,radius=.25){
  const count=max(1,Math.ceil(hypot(dx,dz)/.025))
  dx/=count;dz/=count
  for(let s=0;s<count;s++){
   let x=body.x+dx,z=body.z+dz
   const gap=this.distance(x,z)-radius
   if(gap<0){
    const nx=this.distance(x+.04,z)-this.distance(x-.04,z)
    const nz=this.distance(x,z+.04)-this.distance(x,z-.04)
    const length=hypot(nx,nz)
    if(length<1e-6)break
    x-=nx/length*(gap-.00001);z-=nz/length*(gap-.00001)
    if(this.distance(x,z)<radius){
     x+=nx/length*.001;z+=nz/length*.001
     if(this.distance(x,z)<radius)break
    }
   }
   body.x=x;body.z=z
  }
 }
}
export class Follow{
 yaw=0
 pitch=.285
 range=2.85
 arm=2.85
 drag(x,y){
  this.yaw+=x*.004
  this.pitch=max(-.16,min(.58,this.pitch+y*.003))
 }
 zoom(delta){this.range=max(1.4,min(4,this.range+delta*.002))}
 update(cam,body,floor,dt,lower=0){
  const sx=sin(this.yaw),sz=cos(this.yaw)
  const pivot=14.91-lower
  let reach=this.range
  for(let d=.04;d<=this.range+.04;d+=.04){
   const x=body.x-sx*d,z=body.z-sz*d
   if(floor.distance(x,z,1)<.105||floor.distance(x,z)<.04&&this.pitch<0){
    reach=max(.04,d-.04);break
   }
  }
  this.arm=min(reach,this.arm+(reach-this.arm)*(1-Math.exp(-6*dt)))
  const lift=min(.91,max(-.33,this.arm*Math.tan(this.pitch)))
  cam.position.set(body.x-sx*this.arm,pivot+lift,-body.z+sz*this.arm)
  cam.lookAt(body.x,pivot,-body.z)
  return this.arm
 }
}
