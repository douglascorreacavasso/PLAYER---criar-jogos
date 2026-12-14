'use strict';
(function(){
 const M=window.PlayerMesh,{h}=App;let box,mesh,profile=5,yaw=28,pitch=18,sel=null,mode='vertex',kind='cube',wire=true,undo=[],redo=[],project=null;
 const $=s=>box.querySelector(s);
 function dl(name,data,type='text/plain'){const url=URL.createObjectURL(new Blob([data],{type}));const a=h('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function setStatus(s){$('[data-m-status]').textContent=s;}
 function snapshot(){return {mesh:M.copy(mesh),kind,profile};}
 function persist(){if(!App.p)return;App.p.malhaEditor=snapshot();App.mudou();}
 function apply(fn,nextKind=kind){try{const next=fn();undo.push(snapshot());if(undo.length>12)undo.shift();redo=[];mesh=next;kind=nextKind;sel=null;persist();draw();setStatus('Operação aplicada.');}catch(e){setStatus(e.message);}}
 function restore(s){mesh=s.mesh;profile=s.profile;kind=s.kind;sel=null;persist();draw();}
 function back(){if(undo.length){redo.push(snapshot());restore(undo.pop());}}
 function forward(){if(redo.length){undo.push(snapshot());restore(redo.pop());}}
 function open(p){if(project!==p){project=p;undo=[];redo=[];sel=null;const s=p.malhaEditor;mesh=s&&M.inspect(s.mesh).ok?M.copy(s.mesh):M.primitive('cube');kind=s&&s.kind||'cube';profile=s&&Number.isInteger(s.profile)&&s.profile>=1&&s.profile<=10?s.profile:5;}draw();}
 function projectPoints(cv){const a=yaw*Math.PI/180,b=pitch*Math.PI/180;let radius=1;for(const p of mesh.v)radius=Math.max(radius,Math.hypot(...p));const z=.36*Math.min(cv.width,cv.height)/radius;return mesh.v.map(([x,y,w])=>{let X=x*Math.cos(a)+w*Math.sin(a),Z=-x*Math.sin(a)+w*Math.cos(a),Y=y*Math.cos(b)-Z*Math.sin(b);return [cv.width/2+X*z,cv.height/2-Y*z,y*Math.sin(b)+Z*Math.cos(b)];});}
 let projected=[],paint=[];
 function draw(){const cv=$('canvas'),cx=cv.getContext('2d');projected=projectPoints(cv);cx.fillStyle='#08101b';cx.fillRect(0,0,cv.width,cv.height);paint=mesh.f.map((f,i)=>({f,i,z:f.reduce((s,j)=>s+projected[j][2],0)/3})).sort((a,b)=>a.z-b.z);
 for(const {f,i,z} of paint){const [a,b,c]=f.map(j=>projected[j]);const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(area>=0&&kind!=='plane')continue;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.lineTo(c[0],c[1]);cx.closePath();const tone=Math.round(95+65*Math.tanh(z));cx.fillStyle=mode==='face'&&sel===i?'#e9a33e':'rgb('+Math.round(tone*.55)+','+tone+','+Math.min(245,tone+42)+')';cx.fill();if(wire){cx.strokeStyle='#163d53';cx.lineWidth=.7;cx.stroke();}}
 if(mode==='vertex'&&sel!==null&&projected[sel]){const p=projected[sel];cx.beginPath();cx.arc(p[0],p[1],5,0,Math.PI*2);cx.fillStyle='#ffd06a';cx.fill();}
 const r=M.inspect(mesh);$('[data-m-stats]').textContent=r.vertices+' vértices · '+r.edges+' arestas · '+r.faces+' triângulos · '+r.boundary+' arestas de fronteira · '+(r.ok?'topologia básica válida':'falha')+' · '+(r.closed?'fechada':'aberta');
 $('[data-m-profile]').value=profile;$('[data-m-selection]').textContent=sel===null?'Nenhuma seleção':(mode==='face'?'Face ':'Vértice ')+sel;
 for(const el of box.querySelectorAll('[data-min]'))el.disabled=profile<Number(el.dataset.min);
 $('[data-m-sub]').disabled=mesh.f.length*4>M.MAX*2;
 }
 function click(e){const cv=e.currentTarget,r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,y=(e.clientY-r.top)*cv.height/r.height;sel=null;const visible=new Set();
 for(let k=paint.length-1;k>=0;k--){const {f,i}=paint[k], [a,b,c]=f.map(j=>projected[j]);const cross=(u,v)=>(v[0]-u[0])*(y-u[1])-(v[1]-u[1])*(x-u[0]);const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(area>=0&&kind!=='plane')continue;f.forEach(j=>visible.add(j));if(mode==='face'){const t=[cross(a,b),cross(b,c),cross(c,a)];if(t.every(q=>q>=0)||t.every(q=>q<=0)){sel=i;break;}}}
 if(mode==='vertex'){let d=18;for(const i of visible){const p=projected[i],r=Math.hypot(p[0]-x,p[1]-y);if(r<d){d=r;sel=i;}}}draw();}
 function val(id){const x=Number($(id).value);if(!Number.isFinite(x))throw Error('Valor inválido');return x;}
 const button=(label,fn,min=1,extra={})=>h('button',{'data-min':min,onclick:()=>{try{fn();}catch(e){setStatus(e.message);}},...extra},label);
 const range=(label,min,max,value,fn)=>h('label',{style:{display:'grid',gap:'3px'}},label,h('input',{type:'range',min,max,value,oninput:e=>{fn(+e.target.value);draw();}}));
 App.mesa('malhasprof',{nome:'Editor de malhas 3D',icone:'◇',grupo:'Construir',precisaProjeto:true,dica:'Geometria editável, normais, UV, extrusão e exportação para Blender.',
 montar(el){box=el;box.append(h('h2',{},'Editor geométrico — PLAYER'),h('p',{},'N1–N10 controla as operações recomendadas; a geometria existente é preservada ao trocar de nível. Prévia ortográfica de malha, não renderização cinematográfica.'),
 h('div',{style:{display:'flex',gap:'6px',flexWrap:'wrap'}},h('select',{'data-m-profile':'',onchange:e=>{profile=+e.target.value;persist();draw();}},...PlayerGraphics.profiles.map((p,i)=>h('option',{value:i+1},'N'+(i+1)+' — '+p[0]))),...['plane','cube','sphere'].map((k,i)=>button(['Plano','Cubo','Esfera'][i],()=>apply(()=>M.primitive(k),k))),button('Desfazer',back),button('Refazer',forward)),
 h('p',{'data-m-stats':''}),h('canvas',{width:800,height:490,style:{width:'100%',maxWidth:'800px',border:'1px solid #356074',display:'block',touchAction:'manipulation'},onclick:click}),
 h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:'8px'}},range('Órbita horizontal',-180,180,yaw,v=>yaw=v),range('Órbita vertical',-89,89,pitch,v=>pitch=v),h('label',{},h('input',{type:'checkbox',checked:true,onchange:e=>{wire=e.target.checked;draw();}}),' Aramado')),
 h('div',{style:{display:'flex',gap:'8px',flexWrap:'wrap',marginTop:'8px'}},h('select',{onchange:e=>{mode=e.target.value;sel=null;draw();}},h('option',{value:'vertex'},'Selecionar vértice'),h('option',{value:'face'},'Selecionar face')),h('span',{'data-m-selection':''}),h('input',{type:'number',id:'malha-dist',min:-.5,max:.5,step:.05,value:.1,style:{width:'85px'},title:'Distância de edição'}),...['X','Y','Z'].map((axis,i)=>button('Mover '+axis,()=>{if(mode!=='vertex'||sel===null)throw Error('Selecione um vértice');const d=[0,0,0];d[i]=val('#malha-dist');apply(()=>M.move(mesh,sel,d));})),button('Extrudar face',()=>{if(mode!=='face'||sel===null)throw Error('Selecione uma face');apply(()=>M.extrude(mesh,sel,val('#malha-dist')));},2),button('Subdividir ×4',()=>apply(()=>M.subdivide(mesh,kind==='sphere'&&mesh.v.every(v=>Math.abs(Math.hypot(...v)-1)<1e-6))),1,{'data-m-sub':''}),button('Suavizar',()=>apply(()=>M.smooth(mesh)),4),button('Deslocar por normal',()=>apply(()=>M.displace(mesh,val('#malha-dist'))),8)),
 h('p',{'data-m-status':'',role:'status'}),h('div',{style:{display:'flex',gap:'8px',flexWrap:'wrap'}},button('Exportar OBJ + UV + normais',()=>dl('player-malha.obj',M.obj(mesh))),button('Exportar projeto de malha JSON',()=>dl('player-malha.json',JSON.stringify(snapshot(),null,2),'application/json')),button('Guardar no baú',()=>App.Bau.adicionar({nome:'Malha '+kind+' N'+profile,tipo:'malha3d',dados:snapshot()}))),h('p',{},'UV por projeção de face: pode sobrepor ilhas. Não é UV1 de lightmap. Verificação de topologia não detecta auto-interseção. Não há colisores ou integração com o jogo nesta etapa.'));},
 abrir:open
 });
})();
