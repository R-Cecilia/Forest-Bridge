import * as T from 'three'

// Both UE meshes encode the pendant centre in TEXCOORD_0.
// Evaluate lighting once per vertex using that shared point.
const vertex = `
uniform float levels[10],night,clockTime,strength[6];
uniform vec4 steps[6];
uniform vec3 canopy;
varying vec3 lightRGB;
varying vec3 normalV,eye;
varying float power,depth;
void main(){
 vec4 mv=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mv;
 normalV=normalMatrix*normal;
 eye=-mv.xyz;
 vec2 p=vec2(88.,-110.)+uv*vec2(10.24,-20.48);
 float key=fract(dot(fract(floor((p-vec2(88.,-110.))*100.)*vec2(.1031,.11369)),vec2(19.21,73.75)));
 float wave=0.;
 for(int i=0;i<6;i++){
   vec2 d=p-steps[i].xy,dir=steps[i].zw;
   float along=dot(d,dir),across=abs(dot(d,vec2(dir.y,-dir.x)));
   float band=(1.-smoothstep(.25,1.25,across))*smoothstep(-.9,.12,along)*(1.-smoothstep(3.35,4.90,along));
   float crest=.5+.5*cos(along*2.6-clockTime*3.65-key*.45);
   wave=max(wave,strength[i]*band*(.22+.78*crest*crest));
 }
 float tier=key<.17?1.65:(key<.53?1.:.56);
 float pulse=1.+.105*levels[1]*sin(clockTime*1.42+key*21.);
 // Keep the idle canopy dim enough to see a travelling crest at low occupancy.
 float baseline=levels[2]*mix(.29,1.,smoothstep(.19,.88,levels[2]));
 float radius=length(p-canopy.xy);
 float gaze=canopy.z*(1.-smoothstep(.55,2.85,radius))*(1.25+.32*cos(4.*radius-clockTime*2.2));
 power=tier*(baseline*pulse+wave*levels[1]*2.55+gaze);
 lightRGB=mix(vec3(1.,.42,.105),vec3(1.,.73,.36),key);
 depth=length(eye);
}`
export function starMaterial(uniforms,halo){
 const body=`
 vec3 n=normalize(normalV);
 float sun=.43+.52*abs(dot(n,normalize(vec3(.4,.86,.23))));
 vec3 daylight=vec3(.73,.46,.18)*sun;
 vec3 lamp=lightRGB*(.045+3.75*power);
 gl_FragColor=vec4(mix(daylight,lamp,night),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 `
 // The original translucent shells are 27.4 cm in diameter.
 // Add light only on their front surface, leaving silhouettes depth-tested.
 const haze=`
 float f=clamp(dot(normalize(normalV),normalize(eye)),0.,1.);
 float gain=(1.-exp(-power*1.55))*smoothstep(.06,.32,depth);
 float energy=.255*pow(f,5.)+.53*pow(f,24.);
 gl_FragColor=vec4(vec3(1.,.65,.29)*night*gain*energy,1.);
 `
 return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:`
 uniform float night;
 varying vec3 lightRGB,normalV,eye;
 varying float power,depth;
 void main(){${halo?haze:body}}`,
 side:halo?T.FrontSide:T.DoubleSide,depthWrite:!halo,transparent:halo,
 blending:halo?T.AdditiveBlending:T.NormalBlending,toneMapped:!halo})
}
