/* Fase III-B: comprobaciones estáticas del CSS adaptable.
   No sustituyen la revisión visual en teléfono ni en DevTools. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../AgroVoz-App');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');

// Lista de reglas {media, selectors, body, index} en orden de aparición (un nivel de @media).
function rules(source){
 const out=[];let i=0,media=null,depth=0,start=0;
 while(i<source.length){
  const ch=source[i];
  if(ch==='{'){
   const prelude=source.slice(start,i).trim();
   if(prelude.startsWith('@media')){media=prelude.replace(/\s+/g,'');depth=1;start=i+1;}
   else if(prelude.startsWith('@')){let level=1,j=i+1;while(level&&j<source.length){if(source[j]==='{')level++;else if(source[j]==='}')level--;j++;}i=j;start=j;continue;}
   else{const end=source.indexOf('}',i);out.push({media,selectors:prelude.split(',').map(s=>s.trim()),body:source.slice(i+1,end),index:out.length});i=end;start=end+1;}
  }else if(ch==='}'&&depth){media=null;depth=0;start=i+1;}
  i++;
 }
 return out;
}
const all=rules(css);
const declarations=(selector,media)=>all.filter(r=>r.selectors.includes(selector)&&(media===undefined||r.media===media));

test('styles.css conserva las media queries de 950 y 670 px y añade la de 360 px',()=>{
 const medias=new Set(all.map(r=>r.media).filter(Boolean));
 for(const m of ['@media(max-width:950px)','@media(max-width:670px)','@media(max-width:360px)'])
  assert.ok(medias.has(m),`falta ${m}`);
});

// .alt-screen se retiró junto con la sección Diseños.
test('.modal y .toast no tienen ancho ni alto fijo mayor de 320 px y limitan su ancho',()=>{
 for(const selector of ['.modal','.toast']){
  const rs=declarations(selector);assert.ok(rs.length,`no hay reglas para ${selector}`);
  for(const r of rs)for(const [,prop,value] of r.body.matchAll(/(?:^|;)\s*(width|height)\s*:\s*(\d+)px/g))
   assert.ok(Number(value)<=320,`${selector} tiene ${prop}:${value}px fijo`);
 }
 for(const selector of ['.modal','.toast'])
  assert.ok(declarations(selector).some(r=>/max-width\s*:\s*min\([^;]*calc\(100vw - 32px\)/.test(r.body)),`${selector} sin max-width calc(100vw - 32px)`);
});

test('En móvil: hero en una columna, selector de usuario y aviso a todo el ancho',()=>{
 const last=(selector,prop)=>all.filter(r=>r.selectors.includes(selector)&&new RegExp(`(^|;)\\s*${prop}\\s*:`).test(r.body)).at(-1);
 const hero=last('.hero','grid-template-columns');
 assert.equal(hero.media,'@media(max-width:670px)','la última regla de columnas de .hero debe ser la móvil');
 assert.match(hero.body,/grid-template-columns:minmax\(0,1fr\)/);
 assert.ok(declarations('.user-switch','@media(max-width:670px)').some(r=>/width:100%/.test(r.body)));
 assert.ok(declarations('.toast','@media(max-width:670px)').some(r=>/left:16px/.test(r.body)&&/right:16px/.test(r.body)));
 assert.ok(declarations('.nav','@media(max-width:950px)').some(r=>/min-width:0/.test(r.body)),'la navegación necesita min-width:0 para desplazarse');
});

test('index.html conserva la meta viewport',()=>{
 assert.match(html,/<meta name="viewport" content="width=device-width, initial-scale=1"\s*\/?>/);
});

test('sw.js usa una caché v10 o posterior porque styles.css cambió',()=>{
 // III-C subió a v11; se exige al menos v10.
 const version=Number(fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/const CACHE = 'agrovoz-shell-v(\d+)-pwa';/)?.[1]);
 assert.ok(version>=10,`caché v${version}`);
});
