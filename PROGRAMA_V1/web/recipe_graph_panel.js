(() => {
 "use strict";
 const $=id=>document.getElementById(id),out=$("recipeOutput");
 if(!out)return;
 const buttons=["recipeStatus","recipeRun","recipeBatch"].map($),msg=$("recipe-message"),summary=$("recipe-summary"),routes=$("recipe-routes");
 function card(label,value){const el=document.createElement("div");el.className="card";const b=document.createElement("strong");b.textContent=value;const t=document.createElement("span");t.textContent=label;el.append(b,t);summary.append(el);}
 function present(j){summary.replaceChildren();routes.replaceChildren();out.textContent=JSON.stringify(j,null,2);
   if(j.report){msg.textContent=j.report.outcome==="PASSED_MICROTEST"?"Microteste aprovado — não é validação nativa.":"Microteste reprovado — consulte diagnóstico.";card("Rota",j.report.route);card("Tempo do motor",j.report.totalMs.toFixed(3)+" ms");card("Receitas no perfil",j.cacheCount);}
   else if(j.reports){const pass=j.reports.filter(r=>r.outcome==="PASSED_MICROTEST").length;msg.textContent="Lote concluído — "+pass+"/"+j.reports.length+" microtestes aprovados.";card("Casos aprovados",pass+"/"+j.reports.length);card("Receitas no perfil",j.cacheCount);card("Aprendizado",j.learn?"Registrado":"Desativado");}
   else{msg.textContent="Memória interna consultada — sem execução de jogo.";card("Contratos",j.cacheCount);card("Arestas familiares",j.edges.length);card("Segmentos de rota",j.gridSegments.length);for(const e of j.gridSegments){const el=document.createElement("span");el.textContent="Sala "+String.fromCharCode(65+e.from)+" → "+String.fromCharCode(65+e.to)+" · "+(e.steps.length-1)+" passos";routes.append(el);}}
 }
 async function call(route,body){const r=await fetch("/api/player/recipe-graph/"+route,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.erro||"Bancada indisponível");return j;}
 async function task(fn){buttons.forEach(b=>b.disabled=true);msg.textContent="Processando...";out.textContent="Processando...";try{present(await fn());}catch(e){msg.textContent=out.textContent="Erro: "+e.message;summary.replaceChildren();routes.replaceChildren();}finally{buttons.forEach(b=>b.disabled=false);}}
 $("recipeStatus").addEventListener("click",()=>task(()=>call("status",{})));
 $("recipeRun").addEventListener("click",()=>task(async()=>{const family=$("recipeFamily").value,variant=Number($("recipeVariant").value),c=await call("template",{family,variant});return call("run",{contract:c.contract,label:"player-internal-"+family,cold:false,learn:$("recipeLearn").checked});}));
 $("recipeBatch").addEventListener("click",()=>task(async()=>{const specs=[["hay-world",0],["train-world",0],["dragon-world",0],["ender",0],["mutant",0],["cat",0],["roster-extra",1],["roster-extra",0],["roster-base",0],["roster-base",1],["roster-base",2]],items=[];for(const [family,variant] of specs){const r=await call("template",{family,variant});items.push({contract:r.contract,label:"player-batch-"+family+"-"+variant,cold:false});}return call("batch",{items,learn:$("recipeLearn").checked});}));
})();
