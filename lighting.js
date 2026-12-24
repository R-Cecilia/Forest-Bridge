// Relative design levels: ambient, movement, stars, canopy, uprights,
// floor, planters, rail, reading, gallery. No photometric units.
const levels=[
 [0,0,.08,.05,.10,0,.25,.30,.40,.40],
 [.20,1,.20,.15,.10,0,.40,.40,.40,.65],
 [.65,.35,.65,.40,.60,.30,.65,.60,.40,.75],
 [.85,.05,.90,.55,.80,.45,.75,.80,.40,.80]
]
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
function target(n,on,read){
 let s
 if(!n)s=[...levels[0]]
 else if(on)s=mix(levels[2],levels[3],Math.max(0,(n-6)/6))
 else if(n<=3){s=mix(levels[0],levels[1],n/3);s[1]=1}
 else s=mix(levels[1],levels[2],(Math.min(5,n)-3)/3)
 s[8]=read?.88:.4
 return s
}
export function detect(actors){
 let read=0,walk=0
 const zones=new Set()
 for(const {role,x,z} of actors){
 if(role==='read'&&x<90.55&&z>119&&z<126){read++;continue}
 if(role==='walk')walk++
 zones.add(x>94.5?'lane':x>92?'island':'gallery')
 }
 return {all:actors.length,read,walk,publicCount:actors.length-read+(zones.size>=2?read:0)}
}
export class Lighting {
 constructor(){
 this.on=false;this.hold=0;this.values=[...levels[0]];this.to=[...this.values]
 this.elapsed=this.duration=0
 }
 update(dt,stats,demo=false,preset=false){
 const {all,read,publicCount}=stats,n=demo?all:publicCount
 const prev=this.on
 let wait=0
 if(preset||demo||!all){this.on=n>=6;this.hold=0}
 else if((!this.on&&n>=6)||(this.on&&n<=4)){
 const delay=this.on?10:3
 this.hold+=dt
 if(this.hold>=delay-1e-8){this.on=!this.on;dt=Math.max(0,this.hold-delay);this.hold=0}
 else wait=delay-this.hold
 }else this.hold=0
 const goal=target(n,this.on,read)
 // Hysteresis holds the steady mode, never the previous peak occupancy.
 if(wait){
 for(let i=0;i<goal.length;i++)if(i!==8)goal[i]=(wait&&!this.on&&this.to[0]===0?levels[1]:this.to)[i]
 }
 if(goal.some((v,i)=>v!==this.to[i]) || (preset && this.elapsed<this.duration)){
 this.start=this.values.slice();this.to=goal;this.elapsed=0
 this.duration=preset ? 0.65 : !all&&!demo?30:demo||prev!==this.on||this.on?5:2
 }
 const running=this.elapsed<this.duration
 if(running){
 this.elapsed=Math.min(this.duration,this.elapsed+dt)
 const t=this.elapsed/this.duration
 this.values=mix(this.start,this.to,t*t*(3-2*t))
 }
 const remain=this.duration-this.elapsed
 let name=!all?'空场待机':this.on?n>=12?'星河常明':'星光汇聚':!n?'阅读区常亮':'循迹星光'
 if(wait)name=this.on?'等待回退':'等待常亮'
 else if(remain>0)name=!all?'退场渐暗':this.to[0]>this.start[0]?'渐亮':this.to[0]<this.start[0]?'渐暗':'分区调光'
 return {name,left:Math.ceil(wait||remain),values:this.values,running}
 }
}
