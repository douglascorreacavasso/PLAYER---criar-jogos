'use strict';
(function(G){

function fit(points){
 if(!Array.isArray(points)||points.length<5||points.length>120||points.some((p,i)=>!Number.isFinite(p?.time)||!Array.isArray(p.center)||p.center.length!==2||p.center.some(v=>!Number.isFinite(v)||v<0||v>1)||(i&&p.time<=points[i-1].time)))throw Error('Selecione 5 a 120 amostras válidas em ordem temporal');
 const t0=points[0].time,duration=points[points.length-1].time-t0;if(duration<.08)throw Error('Intervalo curto demais');
 const rows=points.map(p=>{const t=(p.time-t0)/duration;return [1,t,t*t,p.center[1]];});
 const m=Array.from({length:3},(_,i)=>Array.from({length:4},(_,j)=>rows.reduce((a,r)=>a+r[i]*r[j],0)));
 for(let k=0;k<3;k++){let pivot=k;for(let j=k+1;j<3;j++)if(Math.abs(m[j][k])>Math.abs(m[pivot][k]))pivot=j;[m[k],m[pivot]]=[m[pivot],m[k]];const d=m[k][k];if(Math.abs(d)<1e-10)throw Error('Amostragem insuficiente');for(let j=k;j<4;j++)m[k][j]/=d;for(let i=0;i<3;i++)if(i!==k){const f=m[i][k];for(let j=k;j<4;j++)m[i][j]-=f*m[k][j];}}
 const [y0,b,c]=m.map(r=>r[3]),vy=b/duration,acceleration=2*c/duration**2,mean=points.reduce((a,p)=>a+p.center[1],0)/points.length;
 const predicted=points.map(p=>{const t=p.time-t0;return {time:p.time,y:y0+vy*t+.5*acceleration*t*t};});
 const sse=points.reduce((a,p,i)=>a+(p.center[1]-predicted[i].y)**2,0),sst=points.reduce((a,p)=>a+(p.center[1]-mean)**2,0),rmse=Math.sqrt(sse/points.length),r2=sst>1e-10?1-sse/sst:null;
 const apex=acceleration>0?-vy/acceleration:null,span=Math.max(...points.map(p=>p.center[1]))-Math.min(...points.map(p=>p.center[1]));
 const candidate=acceleration>.01&&vy<0&&apex>0&&apex<duration&&span>=.02&&r2!==null&&r2>=.95&&rmse<=.015;
 return {samples:points.length,t0,duration,y0,vy,acceleration,rmse,r2,apex,span,candidate,predicted,scope:'ajuste de trajetória vertical aparente, não medida de gravidade do jogo'};
}
function calibrate(fit,viewportHeight,{fixedCamera=false,verifiedObject=false}={}){
 if(!fixedCamera||!verifiedObject||!fit?.candidate||!Number.isFinite(viewportHeight)||viewportHeight<64||viewportHeight>8192)throw Error('Confirme câmera fixa, mesma entidade, segmento de pulo e escala de unidades');
 const gravidade=fit.acceleration*viewportHeight,pulo=-fit.vy*viewportHeight;
 if(!Number.isFinite(gravidade)||!Number.isFinite(pulo)||gravidade<50||gravidade>10000||pulo<20||pulo>3000)throw Error('Estimativa fora dos limites do motor 2D');
 return {gravidade:Math.round(gravidade),pulo:Math.round(pulo),viewportHeight,scope:'parâmetros experimentais; supõe início do salto no primeiro quadro'};
}

const api={fit,calibrate};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerPhysicsRecognition=api;
})(typeof globalThis!=='undefined'?globalThis:this);
