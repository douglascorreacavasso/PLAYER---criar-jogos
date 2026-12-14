'use strict';
(function(){
 const C=window.PlayerGraphics, {h}=App;
 const vert=`attribute vec3 pos; attribute vec2 uv; varying vec2 v; varying vec3 point; uniform vec2 rotation; uniform float aspect, lens;
 void main(){v=uv; point=pos; float a=rotation.x,b=rotation.y; vec3 p=vec3(cos(a)*pos.x+sin(a)*pos.z,pos.y,-sin(a)*pos.x+cos(a)*pos.z); p=vec3(p.x,cos(b)*p.y-sin(b)*p.z,sin(b)*p.y+cos(b)*p.z); float d=3.2-p.z; gl_Position=vec4(p.x*lens/aspect,p.y*lens,d*.8-1.,d);}`;
 const frag=`precision mediump float; varying vec2 v; varying vec3 point; uniform float level,kind,tiles,relief,rough,metal,blend,light,exposure,wire;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.12);}
 float heightAt(vec2 t){vec2 p=t*tiles*vec2(4.,3.);if(kind>1.5&&kind<2.5)return .5+.08*sin(p.x*29.+p.y*5.);if(kind>2.5)return .5+.13*sin(p.x*19.+sin(p.y*3.)*2.);p.x+=floor(p.y)*.5;vec2 f=fract(p);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));return clamp(e*13.,0.,1.)*(.77+.12*sin(p.x*17.)*cos(p.y*19.));}
 void main(){if(wire>.5){gl_FragColor=vec4(.04,.87,.95,1.);return;}vec2 t=v; if(level<2.5&&level>1.5)t=floor(t*256.)/256.;
 float z=heightAt(t);vec3 base=kind<.5?vec3(.49,.45,.39):kind<1.5?vec3(.60,.25,.15):kind<2.5?vec3(.49,.54,.58):vec3(.52,.31,.16);
 if(level>=2.){base*=.55+.6*z; if(kind<1.5)base=mix(vec3(.19,.17,.14),base,smoothstep(.04,.5,z));}
 if(level>=6.)base*=.88+.24*hash(floor(t*850.));
 if(level>=7.){float mask=smoothstep(.2,.8,sin(t.x*21.)*cos(t.y*17.)*.5+.5)*blend;base=mix(base,vec3(.15,.25,.08),mask);}
 vec3 n=vec3(0.,0.,1.);if(level>=4.){float dx=heightAt(t+vec2(.001,0.))-heightAt(t-vec2(.001,0.));float dy=heightAt(t+vec2(0.,.001))-heightAt(t-vec2(0.,.001));n=normalize(vec3(-dx*relief*55.,-dy*relief*55.,1.));}
 vec3 L=normalize(vec3(-.6,.7,1.));float nd=max(0.,dot(n,L));vec3 col=base*(.26+light*.85*nd);if(level>=3.)col*=.8+.2*sin(t.y*3.14);
 if(level>=5.){vec3 H=normalize(L+vec3(0.,0.,1.));float spec=pow(max(0.,dot(n,H)),mix(100.,3.,rough));vec3 f0=mix(vec3(.04),base,metal);col=col*(1.-metal*.75)*(.65+.35*z)+f0*spec*light*2.;}
 gl_FragColor=vec4(pow(clamp(col*exposure,0.,1.),vec3(.8)),1.);}`;
 function viewer(canvas){
  const gl=canvas.getContext('webgl',{antialias:true});if(!gl)throw Error('WebGL indisponível neste dispositivo');
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const b=gl.createBuffer(),uv=gl.createBuffer(),idx=gl.createBuffer();let last='',m;
  function draw(p){const key=JSON.stringify([p.level,p.segments,p.material,p.tiling,p.relief]);if(key!==last){m=C.mesh(p);last=key;}
   gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.025,.035,.05,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(program);
   const attr=(buffer,name,data,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);const l=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0);};
   attr(b,'pos',m.vertices,3);attr(uv,'uv',m.uv,2);
   const u=(name,value)=>gl.uniform1f(gl.getUniformLocation(program,name),value);
   gl.uniform2f(gl.getUniformLocation(program,'rotation'),p.yaw*Math.PI/180,p.pitch*Math.PI/180);
   Object.entries({aspect:canvas.width/canvas.height,lens:1/Math.tan(p.fov*Math.PI/360),level:p.level,kind:['stone','brick','metal','wood'].indexOf(p.material),tiles:p.tiling,relief:p.relief,rough:p.roughness,metal:p.metallic,blend:p.blend,light:p.light,exposure:p.exposure,wire:0}).forEach(([k,v])=>u(k,v));
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.triangles),gl.DYNAMIC_DRAW);
   if(p.wire){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);}gl.drawElements(gl.TRIANGLES,m.triangles.length,gl.UNSIGNED_SHORT,0);gl.disable(gl.POLYGON_OFFSET_FILL);
   if(p.wire){u('wire',1);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.edges),gl.DYNAMIC_DRAW);gl.drawElements(gl.LINES,m.edges.length,gl.UNSIGNED_SHORT,0);}
  }return {draw};
 }
 const controls=[['segments','Subdivisões',2,192,1,1],['tiling','Repetição',1,12,1,2],['relief','Relevo / amplitude',0,.3,.01,4],['roughness','Rugosidade',.04,1,.01,5],['metallic','Metalicidade',0,1,.01,5],['blend','Mistura / musgo',0,1,.01,7],['light','Intensidade de luz',0,1,.01,1],['exposure','Exposição',.3,2,.05,1],['fov','Campo de visão',25,85,1,1],['yaw','Órbita horizontal',-65,65,1,1],['pitch','Órbita vertical',-45,45,1,1]];
 let box,p,views;
 function download(name,body,type){const url=URL.createObjectURL(new Blob([body],{type}));const a=h('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function render(){const q=C.profiles[p.level-1];box.querySelector('[data-info]').textContent='N'+p.level+' · '+q[0]+' — '+q[3]+' | resolução-alvo: '+(q[1]||'sem mapa')+' | '+(2*p.segments*p.segments).toLocaleString('pt-BR')+' triângulos';
 box.querySelector('[data-warning]').textContent=p.level>=9?'N9/N10: prévia procedural aproximada. Scan, GI, streaming, bake e ray/path tracing NÃO executados.':p.level>=3?'Prévia procedural WebGL; mapas de imagem, lightmap real, decals e POM ainda não implementados.':'Prévia procedural WebGL; não representa uma textura fotográfica.';
 for(const [k,, , , ,min] of controls){const i=box.querySelector('[data-k="'+k+'"]');i.value=p[k];i.disabled=p.level<min;i.parentElement.querySelector('output').textContent=p[k];}
 box.querySelector('[data-level]').value=p.level;box.querySelector('[data-material]').value=p.material;box.querySelector('[data-wire]').checked=p.wire;
 try{if(!views)views=[...box.querySelectorAll('canvas')].map(viewer);views[0].draw(C.normalize({...p,level:1}));views[1].draw(p);}catch(e){box.querySelector('[data-warning]').textContent+=' | Falha gráfica: '+e.message;}
 }
 function change(delta){p=C.normalize({...p,...delta});App.p.graficos=p;App.mudou();render();}
 App.mesa('graficos',{nome:'Malhas e materiais N1–N10',icone:'◈',grupo:'Construir',precisaProjeto:true,dica:'Compare níveis, ajuste geometria e material e exporte OBJ.',
 montar(el){box=el;const level=h('select',{'data-level':'',onchange:e=>{const l=+e.target.value;change({level:l,segments:C.profiles[l-1][2]});}},...C.profiles.map((q,i)=>h('option',{value:i+1},'N'+(i+1)+' — '+q[0])));
 const mat=h('select',{'data-material':'',onchange:e=>change({material:e.target.value})},...['stone','brick','metal','wood'].map((k,i)=>h('option',{value:k},['Pedra','Tijolo','Metal','Madeira'][i])));
 box.append(h('h2',{},'Laboratório de malhas e materiais'),h('p',{},'Compare a mesma superfície e câmera. Os níveis avançados são receitas de produção, não certificação de qualidade.'),h('div',{style:{display:'flex',gap:'8px',flexWrap:'wrap'}},level,mat,h('label',{},h('input',{type:'checkbox','data-wire':'',onchange:e=>change({wire:e.target.checked})}),' Aramado')),h('p',{'data-info':''}),h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:'10px'}},...['N1 — referência','Nível selecionado'].map(t=>h('div',{},h('strong',{},t),h('canvas',{width:480,height:360,style:{width:'100%',background:'#07101c',border:'1px solid #356074'}})))),h('p',{'data-warning':'',style:{color:'#ffcf6b'}}),h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'8px'}},...controls.map(([k,label,min,max,step,l])=>h('label',{style:{display:'grid',gap:'2px',padding:'6px',border:'1px solid #29394b'}},label+' · N'+l,h('input',{type:'range',min,max,step,'data-k':k,oninput:e=>change({[k]:+e.target.value})}),h('output',{})))),h('div',{style:{display:'flex',gap:'8px',marginTop:'12px',flexWrap:'wrap'}},h('button',{onclick:()=>download('player-malha.obj',C.obj(p),'text/plain')},'Exportar malha OBJ'),h('button',{onclick:()=>download('player-receita.json',JSON.stringify({schema:1,perfil:p,alvo:C.profiles[p.level-1],status:'preview procedural; pipeline externo pendente'},null,2),'application/json')},'Exportar receita JSON'),h('button',{onclick:()=>App.Bau.adicionar({nome:'Material N'+p.level+' '+p.material,tipo:'material3d',dados:{...p}})},'Guardar no baú')));},
 abrir(projeto){p=C.normalize(projeto.graficos||{});render();}
 });
})();
