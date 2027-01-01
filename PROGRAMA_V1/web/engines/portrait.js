'use strict';
// Retratos articulados em coordenadas locais. A mandíbula acompanha o ritmo do texto sem áudio.
function portrait(host){
 const palettes=[
 ['#d69060','#8f453a','#572f37','#271f2a','#156068','#82c2b6'],
 ['#ac6f4e','#714137','#482a2c','#515058','#33445a','#92a6b2'],
 ['#f0b47d','#bc694a','#76393b','#63312b','#944129','#eda961']];
 let actor=-1,start=0,elapsed=0,last=0,units=0,mood=0,emotion=0,parts={};
 function mount(i){
  const [skin,shade,deep,hair,coat,trim]=palettes[i],man=i===1;
  const curls=Array.from({length:15},(_,k)=>{
   const t=k*Math.PI/14;
   return '<circle cx="'+(201+97*Math.cos(t))+'" cy="'+(157-100*Math.sin(t))+'" r="'+(18+8*Math.sin(k*7))+'" fill="'+hair+'"/>';
  }).join('');
  host.innerHTML=`<svg viewBox="0 0 400 430" width="100%" height="100%" aria-hidden="true">
  <defs>
   <linearGradient id="skin"><stop stop-color="#ffd395"/><stop offset=".16" stop-color="${skin}"/><stop offset=".62" stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
   <linearGradient id="coat" x2="1" y2=".4"><stop stop-color="${trim}"/><stop offset=".31" stop-color="${coat}"/><stop offset="1" stop-color="#121e2b"/></linearGradient>
   <linearGradient id="hair" x2=".8" y2="1"><stop stop-color="${hair}"/><stop offset="1" stop-color="#181924"/></linearGradient>
   <pattern id="seam" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="#d9dfd4" opacity=".08"/></pattern>
  </defs>
  <g id="body" stroke="#251e29" stroke-width="2.2" stroke-linejoin="round">
   ${man?'':'<path fill="url(#hair)" d="M118 123Q69 201 98 267Q126 302 75 340H333Q299 285 305 209L278 103Z"/>'}
   <path fill="url(#coat)" d="M2 450L24 366Q29 337 70 324L154 294H248L337 324Q370 337 378 368L405 450Z"/>
   <path fill="url(#seam)" stroke="none" d="M2 450L24 366Q29 337 70 324L154 294H248L337 324Q370 337 378 368L405 450Z"/>
   <path fill="${shade}" d="M155 228L147 302L201 376L258 299L244 225Z"/>
   <path fill="${deep}" stroke="none" d="M153 245L150 286L210 318L249 280L245 235Z"/>
   <path fill="#e9d3ab" d="M139 293L206 344L263 292L227 441H172Z"/>
   <path fill="#ac8b72" stroke="none" d="M203 350L180 407L202 387L222 430L224 369Z"/>
   <path fill="url(#coat)" d="M149 284L90 328L126 345L95 365L175 447H210Z M256 286L319 327L282 347L310 365L232 448H195Z"/>
   <path d="M36 357Q65 365 62 427M361 352Q334 369 339 430M166 426L106 365L134 345L102 326" stroke="${trim}" opacity=".7" fill="none"/>
   <path d="M44 340L100 316L105 326L47 351Z" fill="${trim}"/>
   <circle cx="91" cy="327" r="5" fill="#efb96a"/>
   ${i===0?'<path fill="#be6137" d="M144 287Q190 331 259 290L240 350L203 342L159 357Z"/><path d="M194 337L223 335L215 360L191 355Z" fill="#f4bc70"/>':man?'<path d="M168 340L235 337L211 360L194 360Z" fill="#683039"/><path d="M196 355L211 355L219 394L201 423L185 383Z" fill="#873b36"/>':'<path d="M110 310L155 440M284 315L251 440" stroke="#372728" stroke-width="13"/><rect x="143" y="392" width="122" height="76" rx="9" fill="#26303a"/><circle cx="202" cy="427" r="32" fill="#53616a"/><circle cx="202" cy="427" r="24" fill="#132630"/>'}
   <g id="head">
    <path fill="url(#hair)" d="M114 202C60 89 109 29 201 32C303 24 326 112 287 212Z"/>
    ${i===0?curls:''}
    ${[-1,1].map(f=>`<g transform="translate(${200+f*85} 188) scale(${f} 1)"><path fill="${skin}" d="M-6 -12Q18 -35 21 -4Q20 27 -5 33Z"/><path d="M4 -4Q18 -18 8 13L3 8" stroke="${deep}" fill="none"/>${man?'':'<circle cy="32" cx="5" r="7" fill="#edb35b"/>'}</g>`).join('')}
    <path fill="url(#skin)" d="M114 135Q119 71 193 68Q273 64 286 137L279 204L${man?'269 253L230 282L178 282L135 251':'262 237L219 273Q202 281 186 273L143 238'}L122 206Z"/>
    <path fill="${shade}" stroke="none" opacity=".55" d="M257 103L271 153L254 176L269 199L247 215L238 245L209 275L${man?'265 252':'261 236'}L280 202L285 131Z"/>
    <path fill="#ffda98" opacity=".62" stroke="none" d="M117 141L129 200L156 244L123 206Z"/>
    <path fill="${shade}" opacity=".42" stroke="none" d="M130 146L158 134L187 151L181 167L136 166ZM219 149L249 136L274 147L262 166L220 169Z"/>
    ${[163,241].map((x,j)=>`<g transform="translate(${x} 166)">
     <g class="eye">
      <defs><clipPath id="iris${j}"><path d="M-21 0Q-2 -17 21 0Q3 12 -21 0"/></clipPath></defs>
      <path fill="#f5dbb8" stroke-width="1" d="M-21 0Q-2 -17 21 0Q3 12 -21 0"/>
      <g clip-path="url(#iris${j})"><g class="pupil"><circle r="8.5" cy="-1" fill="${i===2?'#316562':'#69402e'}"/><circle cy="-1" r="4.4" fill="#141b24"/><circle r="2" cx="-2" cy="-4" stroke="none" fill="white"/></g></g>
      <path d="M-23 0Q-3 -18 22 0" fill="none" stroke-width="3.6"/>
     </g>
     <path d="M-15 10Q-3 15 11 10" stroke="${deep}" opacity=".55" fill="none" stroke-width="1.4"/>
     <path class="brow" d="${j?'M-22 -18Q6 -31 25 -17L9 -20L-19 -13Z':'M-25 -17Q-6 -31 22 -18L18 -13L-9 -20Z'}" fill="${hair}"/>
    </g>`).join('')}
    <path d="M200 166L190 198L201 204L214 200" fill="${shade}" stroke="${deep}" stroke-width="1.4"/>
    <path d="M205 174L210 194L201 196Z" stroke="none" fill="#ffdb9f" opacity=".55"/>
    <path id="mouth" fill="#471f26" stroke="#6c3332" stroke-width="3"/>
    <path d="M187 240Q201 245 214 240" stroke="${deep}" opacity=".5" fill="none"/>
    ${man?`<path fill="url(#hair)" d="M128 186Q132 233 177 245L214 253L248 236L276 193L270 254Q206 326 138 259Z"/><path fill="${hair}" d="M201 211Q227 199 245 231Q223 218 201 219Q178 218 158 230Q175 202 201 211"/><path d="M162 252L176 268M184 255L194 277M218 258L211 281M252 245L239 263" stroke="#ac9e87"/>`:
    '<path fill="#77312c" stroke="none" d="M139 186h3v3h-3ZM152 190h2v2h-2ZM247 192h3v3h-3ZM262 184h2v2h-2Z"/>'}
    ${man?'<path d="M105 120L97 71Q195 13 303 72L291 121Z" fill="#274156"/><path fill="#121e2a" d="M104 108Q183 82 297 111Q273 150 113 129Z"/><path d="M107 103Q190 79 292 104" stroke="#e6af55" stroke-width="5" fill="none"/><circle cx="200" cy="79" r="14" fill="#e2ab59"/>':
    `<path fill="url(#hair)" d="M107 179Q74 73 164 47Q248 13 288 105L285 185Q266 130 237 92Q181 137 124 133L125 182Z"/>
    <path d="M116 110Q161 62 219 70M128 122Q189 113 218 84M243 76Q271 101 278 134" stroke="${i===0?'#6f5250':'#bc6d44'}" stroke-width="4" fill="none"/>`}
    ${i===0?'<path d="M103 118Q193 10 295 116Q255 23 163 53Q106 74 103 118" fill="#cd703d"/><path d="M117 101Q191 35 273 94" stroke="#fac676" fill="none"/>':''}
    ${i===2?'<g fill="none" stroke="#46242a" stroke-width="4"><circle cx="162" cy="168" r="29"/><circle cx="242" cy="168" r="29"/><path d="M191 162Q202 153 213 162M132 162L112 150M271 162L292 150"/></g>':''}
   </g>
  </g></svg>`;
  parts={};
  for(const key of ['head','mouth','body'])parts[key]=host.querySelector('#'+key);
  for(const key of ['eye','pupil','brow'])parts[key]=host.querySelectorAll('.'+key);
 }
 function frame(ts){
  const dt=Math.min(.06,(ts-last)/1000);last=ts;
  if(!document.hidden&&actor>=0){
   const motion=Palco.motion;
   if(motion){elapsed+=dt;start+=dt}
   emotion=motion?guardBlend({prev:emotion,target:mood,seconds:dt,rate:MemoriaRamal.aplicacao.resposta/4}).guard:mood;
   const r=performancePose({time:motion?start:0,actor,elapsed:motion?elapsed:1000,units,mood:emotion});
   const beat=r.gesture,lean=[-1.9,.85,2.4][actor]*beat;
   const nod=actor===1?Math.sin(elapsed*7)*beat*6:0;
   parts.body.setAttribute('transform','translate(0 '+(motion?r.breath:0)+') rotate('+lean+' 200 415)');
   parts.head.setAttribute('transform','rotate('+(r.tilt+lean)+' 200 264) translate(0 '+(beat*4+nod)+')');
   parts.eye.forEach(v=>v.setAttribute('transform','scale(1 '+Math.max(.045,1-r.lid)+')'));
   parts.pupil.forEach(v=>v.setAttribute('transform','translate('+(motion?r.look+[-3,1,3][actor]*beat:0)+' 0)'));
   parts.brow.forEach((v,j)=>v.setAttribute('transform','translate(0 '+(-beat*(actor===2&&j?10:5))+') rotate('+(j?1:-1)*emotion*12+')'));
   const y=226-emotion*5;
   parts.mouth.setAttribute('d','M178 '+y+' Q201 '+(227-r.jaw*5)+' 224 '+y+' Q201 '+(228+r.jaw*17)+' 178 '+y+'Z');
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
 return (id,text,value,ended)=>{
  if(id!==actor){actor=id;mount(id);emotion=0}
  elapsed=0;units=ended?0:text.length;mood=value;
 };
}
