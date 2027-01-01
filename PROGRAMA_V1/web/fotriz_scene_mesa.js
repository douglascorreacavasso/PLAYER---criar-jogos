'use strict';
(function(){
 const {h}=App;let panel=null,frame=null;
 App.mesa('fotriz-scene',{nome:'Minifábrica FOTRIZ · 3D',icone:'▧',grupo:'Construir',precisaProjeto:true,dica:'Compare três materiais MOTRIZ em cenário nativo, com luz móvel e câmera do jogador.',montar(el){panel=el;panel.append(h('h2',{},'Laboratório 3D de materiais'),h('p',{},'Prévia isolada, sem alteração do projeto atual. Escolha mapas autorizados e gere as três esteiras.'));},abrir(){if(frame)return;frame=h('iframe',{src:'fotriz_scene_lab.html',title:'Laboratório 3D FOTRIZ',style:{width:'100%',height:'780px',border:'1px solid #497c83'}});panel.append(frame);},fechar(){if(frame){frame.remove();frame=null;}}});
})();