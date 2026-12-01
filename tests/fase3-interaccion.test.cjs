/* Fase III: modo LLM por defecto según /health, diálogo accesible y deshacer.
   DOM simulado (vm): no sustituye pruebas con lector de pantalla ni navegador real. */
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
const question='Las hojas están amarillas desde ayer';
const flush=()=>new Promise(resolve=>setImmediate(resolve));

// Arnés: health simulado, registro de foco por selector y temporizadores.
async function harness({health=async()=>false,store=new Map(),hash='#consultar'}={}){
 const handlers={},app={innerHTML:''},focused=[],timers=[];let calls=0;
 const element=selector=>({focus(){focused.push(selector);},remove(){}});
 const document={getElementById:id=>(id==='app'?app:null),addEventListener:(name,fn)=>handlers[name]=fn,
  querySelector:element,querySelectorAll:()=>[],createElement:()=>({setAttribute(){},remove(){}}),body:{appendChild(){}}};
 const window={addEventListener:(name,fn)=>handlers['window-'+name]=fn,scrollTo(){}};
 const context={createRoomsCommunity:()=>({isReal:()=>false,selector:()=>'',sync(){},chooseMode(){}}),document,window,
  location:{hash,protocol:'http:',hostname:'localhost'},navigator:{onLine:true},console,AbortController,crypto:require('node:crypto').webcrypto,
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,String(value))},
  setTimeout:(fn,ms)=>{timers.push(ms);return timers.length;},clearTimeout(){},checkProviderHealth:health,
  consultLLM:async()=>{calls++;throw new Error('No debe enviarse nada');}};
 vm.createContext(context);
 for(const module of ['voice-commands.js','personalization.js'])vm.runInContext(fs.readFileSync(path.join(root,'modules',module),'utf8').replace(/^export /gm,''),context);
 vm.runInContext(source,context);
 await flush();
 const run=code=>vm.runInContext(code,context);
 run('account().voice=false');
 return {run,app,handlers,store,focused,timers,get calls(){return calls;},
  click:dataset=>handlers.click({target:{closest:()=>({dataset})}}),
  key:key=>handlers.keydown({key,preventDefault(){}})};
}

test('Modo por defecto: con backend configurado una cuenta nueva usa LLM; sin backend sigue en demostración',async()=>{
 const withBackend=await harness({health:async()=>true});
 assert.equal(withBackend.run('modeOf(account())'),'server');
 assert.equal(withBackend.run('account().mode'),undefined,'no se escribe el modo en la cuenta');
 assert.match(withBackend.app.innerHTML,/IA local: funciona sin internet/);
 for(const health of [async()=>false,async()=>{throw new TypeError('sin backend');}]){
  const h=await harness({health});
  assert.equal(h.run('modeOf(account())'),'demo');
  assert.match(h.app.innerHTML,/Modo demostración sin IA/);
 }
 // checkProviderHealth real: solo true si provider_configured es true; errores de red dan false.
 const {checkProviderHealth}=await modulePromise;
 assert.equal(await checkProviderHealth({fetchImpl:async url=>{assert.equal(url,'http://127.0.0.1:8000/health');return {ok:true,json:async()=>({status:'ok',provider_configured:true})};}}),true);
 assert.equal(await checkProviderHealth({fetchImpl:async()=>({ok:true,json:async()=>({status:'ok',provider_configured:false})})}),false);
 assert.equal(await checkProviderHealth({fetchImpl:async()=>{throw new TypeError('network');}}),false);
});

test('Modo por defecto: una cuenta con modo guardado no cambia aunque el backend responda',async()=>{
 const first=await harness();first.run("account().mode='demo';save()");
 const h=await harness({health:async()=>true,store:first.store});
 assert.equal(h.run('account().mode'),'demo');assert.equal(h.run('modeOf(account())'),'demo');
});

test('Diálogo de revisión: role=dialog, foco en Cancelar, Escape no envía y devuelve el foco',async()=>{
 const h=await harness({health:async()=>true});
 h.run(`confirmQuery('consult',{elements:{crop:{value:'papa'},question:{value:${JSON.stringify(question)}}}})`);
 assert.equal(h.run('modal'),'review');
 assert.match(h.app.innerHTML,/role="dialog" aria-modal="true"/);
 assert.match(h.app.innerHTML,/data-action="confirm-review"/);
 assert.equal(h.focused.at(-1),'.modal [data-action=cancel-modal]','el foco inicial va a Cancelar');
 h.key('Escape');
 assert.equal(h.run('modal'),null);assert.equal(h.calls,0);assert.equal(h.run('account().history.length'),0);
 assert.equal(h.focused.at(-1),'#consultForm button[type=submit]','el foco vuelve al botón que abrió el diálogo');
});

test('Diálogo de aprendizaje: cancelar no borra; confirmar borra solo el aprendizaje',async()=>{
 const h=await harness();
 h.run("account().learning=true;learn('emotion',{value:'normal'})");
 h.click({action:'learning-reset'});assert.equal(h.run('modal'),'learning');
 h.click({action:'cancel-modal'});assert.equal(h.run('account().personalization.emotion.value'),'normal');
 h.click({action:'confirm-learning'});assert.equal(h.run('account().personalization.emotion.value'),'normal','sin diálogo abierto no se borra');
 h.click({action:'learning-reset'});h.click({action:'confirm-learning'});
 assert.equal(h.run('account().personalization.emotion'),null);
});

test('Deshacer: quitar acceso sugerido ofrece Deshacer 8 s y restaura el estado guardado',async()=>{
 const h=await harness({hash:'#perfil'});
 h.click({action:'accept-personalization'});assert.equal(h.run('account().quickAccess'),true);
 h.click({action:'reset-preferences'});
 assert.equal(h.run('account().quickAccess'),false);assert.equal(h.run('typeof toastUndo'),'function');
 assert.equal(h.timers.at(-1),8000);
 h.click({action:'undo'});
 assert.equal(h.run('account().quickAccess'),true);assert.equal(h.run('account().quickSuggestionDismissed'),false);
 assert.equal(h.run('toastUndo'),null);
 const saved=JSON.parse(h.store.get('agrovozdemo_v3'));
 assert.equal(saved.accounts.ana.quickAccess,true);
 // Una acción sin deshacer reemplaza el aviso y anula el Deshacer anterior.
 h.click({action:'reset-preferences'});h.run("alertToast('Otro aviso')");assert.equal(h.run('toastUndo'),null);
});
