'use strict';
(function(G){
// Emissão procedural em camadas de profundidade. A máscara é advectada no eixo Y.
const vertexShader=`
 varying vec2 tex;
 void main(){
  tex=uv;
  vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
  center.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
  gl_Position=projectionMatrix*center;
 }`;
const fragmentShader=`
 varying vec2 tex;
 uniform float clock,gain,wind,phase;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 void main(){
  float t=clock+phase,y=tex.y,x=(tex.x-.5)*2.;
  vec2 p=vec2(x*4.,y*5.-t*3.);
  float drift=(noise(p*.63)-.5)*.52+wind*sin(t*2.1)*y;
  float heat=0.;
  for(int i=0;i<4;i++){
   float z=float(i)*.43;
   vec2 q=p+vec2(z*7.,z*4.);
   float n=noise(q)*.54+noise(q*2.4)*.31+noise(q*6.1)*.15;
   float a=abs(x+drift*y+sin(z*4.+t*1.7)*.19);
   float band=.53-.73*y-a*.87+(n-.46)*.84;
   heat+=smoothstep(.0,.45,band)*.47;
  }
  heat*=smoothstep(0.,.13,y)*(1.-smoothstep(.76,1.,y));
  float smoke=noise(vec2(p.x*.8,p.y*.42))*(1.-smoothstep(.0,.55,abs(x+drift*y)))*smoothstep(.35,.6,y)*(1.-smoothstep(.65,1.,y));
  vec3 ember=mix(vec3(.91,.115,.013),vec3(1.,.56,.075),smoothstep(.04,.56,heat));
  ember=mix(ember,vec3(1.,.94,.67),smoothstep(.55,1.33,heat*gain));
  float alpha=smoothstep(.015,.38,heat*gain);
  gl_FragColor=vec4(mix(vec3(.22,.21,.205),ember,alpha),max(alpha,smoke*.41));
 }`;
function source(scene,objects,x,y,z,size,phase,params){
 const T=G.THREE;
 const uniforms={clock:{value:0},gain:{value:params.gain},wind:{value:.14},phase:{value:phase}};
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const plane=new T.PlaneGeometry();
 objects.push(material,plane);
 const flame=new T.Mesh(plane,material);
 flame.position.set(x,y+size*1.2,z);flame.scale.set(size*1.78,size*2.65,1);
 scene.add(flame);
 return (t,intensity=1)=>{
  uniforms.clock.value=t;flame.visible=intensity>.015;
  flame.scale.set(size*1.78*Math.sqrt(intensity),size*2.65*intensity,1);
  flame.position.y=y+size*1.2*intensity;
 };
}
G.MotrizFlame={source};
})(globalThis);
