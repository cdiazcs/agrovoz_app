/* Fase 1: divulgación progresiva en Inicio y botón Volver en Resultado.
   DOM simulado (vm): prueba lógica y HTML generado; no sustituye pruebas con usuarios ni lector de pantalla. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const root=path.join(__dirname,'../AgroVoz-App');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8')
 .replace("import {consultLLM,checkProviderHealth} from './modules/llm-client.js';",'')
 .replace("import {createRoomsCommunity} from './modules/rooms-client.js';",'')
 .replace("import {ASSIST_ROUTES} from './modules/assistant.js';",'')
 .replace("import {askAssistant,ASSIST_UNAVAILABLE} from './modules/assistant-client.js';",'')
 .replace("import {createPersonalization,personalizationView} from './modules/personalization.js';",'')
 .replace("import {parseVoiceCommand} from './modules/voice-commands.js';",'');
const modulePromise=import(pathToFileURL(path.join(root,'modules/llm-client.js')));
const advice={headline:'Orientación',observation:'No puedo confirmar una causa. Observa las hojas.',steps:['Registra desde cuándo ocurre.'],source:'LLM sin RAG',limitations:'No es diagnóstico.',provider:'llama3.2:1b'};
const question='Las hojas están amarillas desde ayer';

async function harness({hash='#inicio',fetchImpl=async()=>({ok:true,status:200,json:async()=>advice})}={}){
 const {consultLLM}=await modulePromise;
 const handlers={},store=new Map(),app={innerHTML:''};
 const document={getElementById:id=>(id==='app'?app:null),addEventListener:(name,fn)=>handlers[name]=fn,
  querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({setAttribute(){},remove(){}}),body:{appendChild(){}}};
 const location={hash,protocol:'http:',hostname:'localhost'};
 const window={addEventListener:(name,fn)=>handlers['window-'+name]=fn,scrollTo(){}};
 const context={createRoomsCommunity:()=>({isReal:()=>false,selector:()=>'',sync(){},chooseMode(){}}),document,window,location,
  navigator:{onLine:true},console,AbortController,crypto:require('node:crypto').webcrypto,
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,String(value))},
  setTimeout:()=>1,clearTimeout(){},consultLLM:(payload,options)=>consultLLM(payload,{...options,fetchImpl})};
 vm.createContext(context);
 for(const module of ['voice-commands.js','personalization.js'])vm.runInContext(fs.readFileSync(path.join(root,'modules',module),'utf8').replace(/^export /gm,''),context);
 vm.runInContext(source,context);
 const run=code=>vm.runInContext(code,context);
 run('account().voice=false;render()');
 return {run,app,handlers,location,
  click:dataset=>handlers.click({target:{closest:()=>({dataset})}}),
  consult:()=>{run(`confirmQuery('consult',{elements:{crop:{value:'papa'},question:{value:${JSON.stringify(question)}}}})`);return run('acceptReview()');}};
}
// Contenido principal de Inicio dividido en lo visible y lo que está dentro de <details>.
function inicioParts(html){
 const start=html.indexOf('<section class="hero"'),open=html.indexOf('<details id="homeMore"'),close=html.indexOf('</details>',open);
 assert.ok(start>=0&&open>start&&close>open,'Inicio debe contener hero y un único bloque <details> posterior');
 return {visible:html.slice(start,open),more:html.slice(open,close+'</details>'.length)};
}

test('Inicio muestra exactamente 3 acciones principales y el resto dentro de <details>',async()=>{
 const h=await harness();
 h.run('account().uses=3;account().learning=true;account().quickAccess=false;account().quickSuggestionDismissed=false;render()');
 const {visible,more}=inicioParts(h.app.innerHTML);
 assert.equal((visible.match(/class="card action-card"/g)||[]).length,3);
 for(const route of ['parcelas','consultar','alertas'])assert.match(visible,new RegExp(`class="card action-card" data-route="${route}"`));
 assert.equal((more.match(/action-card/g)||[]).length,0);
 assert.match(more,/<summary>Ver más sobre tu campo/);
 // Bloques secundarios: presentes, pero solo dentro de Ver más.
 for(const block of [/Sugerencia personalizada/,/Tu semana con AgroVoz/,/Tu uso de AgroVoz/,/¿Cómo te sientes hoy\?/,/data-action="show-help"/,/Estado del campo/]){
  assert.match(more,block);assert.doesNotMatch(visible,block);
 }
 assert.match(more,/Sugerencia nueva/,'el resumen avisa de una sugerencia pendiente sin abrir el bloque');
 h.click({action:'accept-personalization'});
 const after=inicioParts(h.app.innerHTML);
 assert.match(after.more,/Tu acceso frecuente/);assert.doesNotMatch(after.visible,/Tu acceso frecuente/);
});

test('Ver más es colapsable con teclado y conserva su estado al re-renderizar',async()=>{
 const h=await harness();
 assert.match(h.app.innerHTML,/<details id="homeMore" class="home-more" ><summary>/,'cerrado por defecto');
 assert.equal(typeof h.handlers.toggle,'function','escucha el evento toggle (no burbujea: captura)');
 h.handlers.toggle({target:{id:'homeMore',open:true}});h.run('render()');
 assert.match(h.app.innerHTML,/<details id="homeMore" class="home-more" open><summary>/);
 h.handlers.toggle({target:{id:'homeMore',open:false}});h.run('render()');
 assert.doesNotMatch(h.app.innerHTML,/id="homeMore" class="home-more" open/);
 const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
 assert.match(css,/\.home-more>summary\{min-height:44px/);
 assert.match(css,/\.home-more>summary:focus-visible\{outline:3px solid var\(--deep\)/);
});

test('Consultar no duplica el check-in emocional y conserva ayuda y formulario',async()=>{
 const h=await harness({hash:'#consultar'});
 h.run('account().learning=true;render()');
 assert.doesNotMatch(h.app.innerHTML,/¿Cómo te sientes hoy\?/);
 assert.match(h.app.innerHTML,/data-action="show-help"/);
 assert.match(h.app.innerHTML,/id="consultForm"/);assert.match(h.app.innerHTML,/data-action="start-voice"/);
 h.run("navTo('inicio')");assert.match(inicioParts(h.app.innerHTML).more,/¿Cómo te sientes hoy\?/);
});

test('Volver desde Resultado regresa a Consultar y no borra la última respuesta (demo)',async()=>{
 const h=await harness({hash:'#consultar'});
 await h.consult();
 assert.equal(h.run('route'),'resultado');
 const id=h.run('draft.lastResult.id');
 assert.match(h.app.innerHTML,/<button type="button" class="btn light back-btn" data-action="go-back"><span aria-hidden="true">←<\/span> Volver a Consultar<\/button>/);
 h.click({action:'go-back'});
 // El location simulado guarda el valor tal cual; el navegador real antepone '#'.
 assert.equal(h.run('route'),'consultar');assert.equal(h.location.hash.replace(/^#/,''),'consultar');
 assert.equal(h.run('draft.lastResult.id'),id);assert.equal(h.run('account().history.length'),1);
 h.run("navTo('resultado')");assert.match(h.app.innerHTML,/Orientación inicial para Papa/);
});

test('Volver tras consulta LLM real (modo servidor) conserva la respuesta del modelo',async()=>{
 const h=await harness({hash:'#consultar'});
 h.run("account().mode='server';render()");await h.consult();
 assert.equal(h.run('route'),'resultado');assert.equal(h.run('draft.lastResult.real'),true);
 h.click({action:'go-back'});
 assert.equal(h.run('route'),'consultar');assert.equal(h.run('draft.lastResult.response.provider'),'llama3.2:1b');
});

test('Volver regresa a Historial cuando se abrió un resultado desde Historial',async()=>{
 const h=await harness({hash:'#consultar'});
 await h.consult();const id=h.run('draft.lastResult.id');
 h.run("navTo('historial')");h.click({action:'view-history',id});
 assert.equal(h.run('route'),'resultado');assert.match(h.app.innerHTML,/Volver a Historial/);
 h.click({action:'go-back'});
 assert.equal(h.run('route'),'historial');assert.equal(h.run('draft.lastResult.id'),id);
});

test('Volver funciona con navegación por hash (enlaces y atrás del navegador), sin history.back()',async()=>{
 const h=await harness({hash:'#consultar'});
 await h.consult();
 h.location.hash='#planta';h.handlers['window-hashchange']();
 h.location.hash='#resultado';h.handlers['window-hashchange']();
 assert.match(h.app.innerHTML,/Volver a Revisar planta/);
 h.click({action:'go-back'});assert.equal(h.run('route'),'planta');
 assert.doesNotMatch(source,/history\.back\(/);
});

test('Volver también aparece sin resultados y apunta a Consultar por defecto',async()=>{
 const h=await harness({hash:'#resultado'});
 assert.match(h.app.innerHTML,/Todavía no hay resultados/);assert.match(h.app.innerHTML,/Volver a Consultar/);
 h.click({action:'go-back'});assert.equal(h.run('route'),'consultar');
});

test('Botón Volver: <button> alcanzable con Tab y área táctil de 44 px',async()=>{
 const h=await harness({hash:'#resultado'});
 const button=h.app.innerHTML.match(/<button[^>]*data-action="go-back"[^>]*>/)[0];
 assert.doesNotMatch(button,/tabindex="-1"|disabled|hidden/);
 const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
 assert.match(css,/\.btn\.back-btn\{min-width:44px;min-height:44px\}/);
 assert.match(css,/\.btn:focus-visible[^{]*\{outline:3px solid/);
});
