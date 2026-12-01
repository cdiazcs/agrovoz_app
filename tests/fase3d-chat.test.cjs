/* Fases III-D y III-D2: chat del Asistente en DOM simulado (vm), sin red ni modelo real.
   No sustituye la prueba con Ollama, lector de pantalla ni navegador real. */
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
const clientPromise=import(pathToFileURL(path.join(root,'modules/assistant-client.js')));
const routesPromise=import(pathToFileURL(path.join(root,'modules/assistant.js')));
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve};};
const reply=(data,status=200)=>({ok:status===200,status,json:async()=>data});

// Arnés: fetch simulado que registra cada petición; registro y estado del chat como elementos falsos.
async function harness(fetchImpl,windowExtras={}){
 const {askAssistant,ASSIST_UNAVAILABLE}=await clientPromise,{ASSIST_ROUTES}=await routesPromise;
 const handlers={},store=new Map(),app={innerHTML:''},requests=[];
 const log={html:'',insertAdjacentHTML(where,html){this.html+=html;}},status={innerHTML:''},voiceStatus={innerHTML:''},input={value:'',focus(){}};
 const document={getElementById:id=>({app,assistantLog:log,assistantStatus:status,assistantVoiceStatus:voiceStatus,assistantInput:input}[id]||null),addEventListener:(name,fn)=>handlers[name]=fn,
  querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({setAttribute(){},remove(){}}),body:{appendChild(){}},documentElement:{dataset:{}}};
 const window={addEventListener:(name,fn)=>handlers['window-'+name]=fn,scrollTo(){},...windowExtras};
 const context={createRoomsCommunity:()=>({isReal:()=>false,selector:()=>'',sync(){},chooseMode(){}}),document,window,location:{hash:'#asistente',protocol:'http:',hostname:'localhost'},
  navigator:{onLine:true},console,AbortController,crypto:require('node:crypto').webcrypto,
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,String(value))},
  setTimeout:()=>1,clearTimeout(){},checkProviderHealth:async()=>false,ASSIST_ROUTES,ASSIST_UNAVAILABLE,
  consultLLM:async()=>{throw new Error('El chat no debe usar /api/consult');},
  askAssistant:(message,options)=>askAssistant(message,{...options,fetchImpl:(url,init)=>{requests.push({url,init,body:JSON.parse(init.body)});return fetchImpl(url,init);}})};
 vm.createContext(context);
 for(const module of ['voice-commands.js','personalization.js'])vm.runInContext(fs.readFileSync(path.join(root,'modules',module),'utf8').replace(/^export /gm,''),context);
 vm.runInContext(source,context);
 const run=code=>vm.runInContext(code,context);
 return {run,app,log,status,voiceStatus,input,window,store,requests,handlers,ASSIST_UNAVAILABLE,
  send:text=>run(`sendAssistant(${JSON.stringify(text)})`),
  click:dataset=>handlers.click({target:{closest:()=>({dataset})}})};
}

test('Pantalla Asistente: registro aria-live, etiqueta visible, Enviar, tres sugerencias y entrada en el menú',async()=>{
 const h=await harness(async()=>reply({route:null,reply:'Hola'}));
 assert.equal(h.run('route'),'asistente');
 const html=h.app.innerHTML;
 assert.match(html,/href="#asistente"/);assert.match(html,/id="assistantLog"[^>]*aria-live="polite"/);
 assert.match(html,/<label for="assistantInput"[^>]*>Tu pregunta sobre cómo usar AgroVoz<\/label>/);
 assert.match(html,/<button type="submit" class="btn">Enviar<\/button>/);
 // III-D2: tres sugerencias de uso más dos nuevas.
 for(const s of ['¿Cómo guardo una consulta?','¿Cómo cambio a modo oscuro?','¿Dónde veo mi historial?','¿Qué necesita el café para crecer?','¿Cómo registro una parcela?'])assert.ok(html.includes(`data-action="assistant-suggest" data-text="${s}"`));
 assert.match(html,/🌙 Modo oscuro/);
});

test('Un mensaje vacío o de un carácter no envía nada',async()=>{
 const h=await harness(async()=>reply({route:null,reply:'No debería llegar'}));
 for(const text of ['','   ','a'])await h.send(text);
 h.handlers.submit({preventDefault(){},target:{id:'assistantForm',elements:{assistantInput:{value:'  '}}}});
 assert.equal(h.requests.length,0);assert.equal(h.run('chat.messages.length'),0);
});

test('El envío incluye solo el mensaje y el historial acotado; nada de perfil, consultas ni fotos',async()=>{
 const waiting=deferred();const h=await harness(()=>waiting.promise);
 h.run("account().history.push({id:'r1',question:'Consulta privada de papa',crop:'papa'});draft.photo='data:image/png;base64,AAAA'");
 h.run(`for(let n=0;n<8;n++)chat.messages.push({role:n%2?'assistant':'user',content:'turno '+n+' '+'x'.repeat(320)});chat.messages.push({role:'assistant',content:'error previo',error:true})`);
 const pending=h.send('¿Cómo guardo una consulta?');
 assert.match(h.status.innerHTML,/El asistente está respondiendo…/);assert.match(h.status.innerHTML,/data-action="assistant-cancel"/);
 await h.send('Segunda pregunta mientras espera');assert.equal(h.requests.length,1,'no se envía otra mientras hay una pendiente');
 waiting.resolve(reply({route:'consultar',reply:'Ve a Consultar.'}));await pending;
 const {url,body}=h.requests[0];
 assert.equal(url,'http://127.0.0.1:8000/api/assist');
 assert.deepEqual(Object.keys(body).sort(),['history','message']);
 assert.equal(body.message,'¿Cómo guardo una consulta?');
 assert.equal(body.history.length,6);
 assert.ok(body.history.every(t=>Object.keys(t).join()==='role,content'&&t.content.length<=300&&['user','assistant'].includes(t.role)));
 assert.ok(!body.history.some(t=>t.content==='error previo'),'los mensajes de error no se envían');
 const raw=JSON.stringify(body);
 for(const secret of ['Marco','Valle Verde','Consulta privada','data:image','Cajamarca'])assert.ok(!raw.includes(secret),`no debe enviar ${secret}`);
 assert.equal(h.status.innerHTML,'');
});

test('Ruta inválida no ofrece botón; «Ir a» solo navega al pulsarlo y solo a pantallas permitidas',async()=>{
 const answers=[{route:'admin',reply:'Mira el menú.'},{route:'consultar',reply:'Pulsa Revisar y enviar consulta.'}];
 const h=await harness(async()=>reply(answers.shift()));
 await h.send('¿Dónde está la administración?');
 assert.equal(h.run('chat.messages.at(-1).route'),null);assert.doesNotMatch(h.log.html,/assistant-go/);
 await h.send('¿Cómo guardo una consulta?');
 assert.match(h.log.html,/data-action="assistant-go" data-target="consultar">Ir a Consultar<\/button>/);
 assert.equal(h.run('route'),'asistente','no navega sola');
 h.click({action:'assistant-go',target:'admin'});assert.equal(h.run('route'),'asistente');
 h.click({action:'assistant-go',target:'__proto__'});assert.equal(h.run('route'),'asistente');
 h.click({action:'assistant-go',target:'consultar'});assert.equal(h.run('route'),'consultar');
});

test('Un error muestra el mensaje de no disponible y conserva el historial',async()=>{
 const answers=[async()=>reply({route:'historial',reply:'En Historial.'}),async()=>{throw new TypeError('Failed to fetch');},async()=>reply({},503),async()=>reply({route:null,reply:'Otra vez disponible.'})];
 const h=await harness(()=>answers.shift()());
 await h.send('¿Dónde veo mi historial?');await h.send('¿Y cómo cambio de cuenta?');await h.send('¿Sigues ahí?');
 const messages=h.run('chat.messages.map(m=>({role:m.role,content:m.content,error:!!m.error}))');
 assert.equal(messages.length,6);
 assert.equal(messages[1].content,'En Historial.');
 for(const i of [3,5]){assert.equal(messages[i].content,h.ASSIST_UNAVAILABLE);assert.equal(messages[i].error,true);}
 assert.equal(h.ASSIST_UNAVAILABLE,'El asistente con IA no está disponible. Puedes usar el menú para encontrar la sección.');
 assert.equal(h.run('chat.pending'),null);
 await h.send('Última pregunta');
 assert.ok(!h.requests.at(-1).body.history.some(t=>t.content===h.ASSIST_UNAVAILABLE));
 assert.equal(h.run('chat.messages.at(-1).content'),'Otra vez disponible.');
});

test('Cancelar la espera aborta la petición y deja el chat usable',async()=>{
 let signal;const h=await harness((url,init)=>{signal=init.signal;return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('abort','AbortError'))));});
 const pending=h.send('¿Cómo uso Comunidad?');h.click({action:'assistant-cancel'});await pending;
 assert.equal(signal.aborted,true);assert.equal(h.run('chat.pending'),null);
 assert.match(h.run('chat.messages.at(-1).content'),/Espera cancelada/);
});

test('La conversación vive solo en memoria y se borra al cambiar de cuenta',async()=>{
 const h=await harness(async()=>reply({route:null,reply:'Respuesta secreta del chat'}));
 await h.send('Pregunta secreta del chat');h.run('save()');
 for(const value of h.store.values())assert.ok(!value.includes('secreta del chat'),'no se guarda en localStorage');
 h.handlers.change({target:{id:'demoUser',value:'jose'}});
 assert.equal(h.run('chat.messages.length'),0);
});

test('routeAssistantText y askAssistant solo aceptan la lista cerrada',async()=>{
 const {routeAssistantText,ASSIST_ROUTES}=await routesPromise,{askAssistant}=await clientPromise;
 assert.equal(routeAssistantText('Consultar'),'consultar');assert.equal(routeAssistantText('Diseños'),'alternativas');
 assert.equal(routeAssistantText('comunidad'),'alertas');
 for(const bad of ['admin','asistente','',null,42,'consultar y borrar'])assert.equal(routeAssistantText(bad),null);
 assert.equal(Object.keys(ASSIST_ROUTES).length,8);
 const data=await askAssistant('¿Dónde cambio el tema?',{fetchImpl:async()=>reply({route:'configuracion',reply:'En la barra superior.'})});
 assert.deepEqual(data,{reply:'En la barra superior.',route:null,source:null,notice:null});
 // III-D2: una respuesta del modelo sin aviso se rechaza.
 await assert.rejects(askAssistant('¿Qué es el café?',{fetchImpl:async()=>reply({route:null,reply:'Un arbusto.',source:'llm'})}),/no está disponible/);
 await assert.rejects(askAssistant('x',{fetchImpl:async()=>{throw new Error('no debe llamar');}}),/2 a 200/);
});

const NOTICE='Respuesta del modelo local, no validada por un agrónomo. Para decisiones sobre tu cultivo, consulta a un agrónomo.';

test('III-D2 Pregunta general: envía historial y muestra la respuesta, su origen y el aviso',async()=>{
 const answers=[{route:null,reply:'Hola, ¿en qué te ayudo?',source:'llm',notice:NOTICE},{route:null,reply:'El café crece en zonas cálidas y húmedas con sombra parcial.',source:'llm',notice:NOTICE}];
 const h=await harness(async()=>reply(answers.shift()));
 await h.send('Hola asistente');await h.send('¿Qué necesita el café para crecer?');
 const body=h.requests[1].body;
 assert.equal(body.message,'¿Qué necesita el café para crecer?');
 assert.deepEqual(body.history,[{role:'user',content:'Hola asistente'},{role:'assistant',content:'Hola, ¿en qué te ayudo?'}]);
 const last=h.log.html.split('<li').at(-1);
 assert.match(last,/<span class="tag chat-source">Respuesta del modelo local<\/span>/);
 assert.match(last,/El café crece en zonas cálidas/);
 assert.ok(last.includes(`<p class="chat-notice">${NOTICE}</p>`),'el aviso va debajo de la respuesta');
 assert.doesNotMatch(h.log.html,/No hay información/);
});

test('III-D2 Pregunta de dosis: explicación general y botón Ir a Consultar, sin etiqueta ni aviso de modelo',async()=>{
 const dose='Las dosis, los productos químicos, la forma de aplicarlos y los cambios de riego dependen del diagnóstico; AgroVoz no los indica.';
 const h=await harness(async()=>reply({route:'consultar',reply:dose,source:'regla-dosis',notice:NOTICE}));
 await h.send('¿Cuántos ml de fungicida pongo a la papa?');
 const last=h.log.html.split('<li').at(-1);
 assert.match(last,/<span class="tag chat-source">Te llevamos a Consultar<\/span>/);
 assert.ok(last.includes(dose));
 assert.match(last,/data-action="assistant-go" data-target="consultar">Ir a Consultar<\/button>/);
 assert.doesNotMatch(last,/Respuesta del modelo local/);assert.doesNotMatch(last,/chat-notice/);
 assert.equal(h.run('route'),'asistente');
});

test('III-D2 Dictado: llena el campo, anuncia Escuchando… y no envía hasta pulsar Enviar',async()=>{
 let instance;
 class FakeRecognition{constructor(){instance=this;this.started=false;}start(){this.started=true;}abort(){this.aborted=true;this.onend?.();}}
 const h=await harness(async()=>reply({route:null,reply:'Respuesta',source:'llm',notice:NOTICE}),{webkitSpeechRecognition:FakeRecognition});
 h.run('render()');
 assert.match(h.app.innerHTML,/data-action="assistant-voice" aria-label="Preguntar por voz" aria-pressed="false" >/);
 assert.match(h.app.innerHTML,/id="assistantVoiceStatus" role="status" aria-live="polite"/);
 h.click({action:'assistant-voice'});
 assert.equal(instance.started,true);assert.equal(instance.lang,'es-PE');
 assert.match(h.voiceStatus.innerHTML,/Escuchando…/);assert.match(h.voiceStatus.innerHTML,/data-action="assistant-voice-cancel"/);
 instance.onresult({resultIndex:0,results:[Object.assign([{transcript:'cómo guardo una consulta'}],{isFinal:true})]});
 instance.onend();
 assert.equal(h.input.value,'cómo guardo una consulta');
 assert.equal(h.requests.length,0,'el dictado no envía nada');
 assert.match(h.voiceStatus.innerHTML,/Revísalo y pulsa Enviar/);
 await h.handlers.submit({preventDefault(){},target:{id:'assistantForm',elements:{assistantInput:{value:h.input.value}}}});
 await new Promise(r=>setImmediate(r));
 assert.equal(h.requests.length,1);assert.equal(h.requests[0].body.message,'cómo guardo una consulta');
 h.click({action:'assistant-voice'});h.click({action:'assistant-voice-cancel'});
 assert.equal(instance.aborted,true);assert.match(h.voiceStatus.innerHTML,/Escucha cancelada/);
});

test('III-D2 Sin reconocimiento de voz: el botón queda deshabilitado con una explicación',async()=>{
 const h=await harness(async()=>reply({route:null,reply:'x',source:'llm',notice:NOTICE}));
 h.run('render()');
 assert.match(h.app.innerHTML,/data-action="assistant-voice" aria-label="Preguntar por voz" aria-pressed="false" disabled aria-describedby="assistantVoiceHelp"/);
 assert.match(h.app.innerHTML,/id="assistantVoiceHelp">Preguntar por voz no está disponible: este navegador no admite reconocimiento de voz/);
 h.click({action:'assistant-voice'});assert.match(h.voiceStatus.innerHTML,/no admite reconocimiento de voz/);
});
