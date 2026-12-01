/* Fase III-C: tema claro/oscuro. Contraste WCAG calculado con los valores de styles.css,
   botón de tema en app.js y script de tema en index.html. No sustituye la revisión visual. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'../AgroVoz-App');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const DARK='[data-theme="dark"]';

// Reglas de primer nivel (las de @media se ignoran: el tema no depende del ancho).
function rules(source){
 const out=[];let i=0,start=0;
 while(i<source.length){
  if(source[i]==='{'){
   const prelude=source.slice(start,i).trim();
   if(prelude.startsWith('@')){let level=1,j=i+1;while(level&&j<source.length){if(source[j]==='{')level++;else if(source[j]==='}')level--;j++;}i=j;start=j;continue;}
   const end=source.indexOf('}',i);
   const decls={};for(const part of source.slice(i+1,end).split(';')){const k=part.indexOf(':');if(k>0)decls[part.slice(0,k).trim()]=part.slice(k+1).trim();}
   out.push({selectors:prelude.split(',').map(s=>s.trim()),decls});i=end;start=end+1;continue;
  }
  i++;
 }
 return out;
}
const all=rules(css);
// Variables del tema: :root y, en oscuro, las redefinidas en [data-theme="dark"].
function variables(theme){
 const vars={};
 for(const r of all){
  const applies=r.selectors.includes(':root')||(theme==='dark'&&r.selectors.includes(DARK));
  if(applies)for(const [k,v] of Object.entries(r.decls))if(k.startsWith('--'))vars[k]=v;
 }
 return vars;
}
// Último valor de una propiedad para un selector en el tema (en oscuro, la regla oscura gana si existe).
function value(selector,prop,theme){
 const candidates=theme==='dark'?[`${DARK} ${selector}`,`${DARK} :where(${selector})`,selector]:[selector];
 const vars=variables(theme);
 for(const candidate of candidates){
  const found=all.filter(r=>r.selectors.includes(candidate)&&r.decls[prop]!==undefined).at(-1);
  if(found){let v=found.decls[prop];for(let n=0;n<5&&/var\(/.test(v);n++)v=v.replace(/var\((--[\w-]+)\)/g,(_,name)=>vars[name]);return v;}
 }
 throw new Error(`Sin ${prop} para ${selector} (${theme})`);
}
const hexes=v=>(v.match(/#[0-9a-f]{3,8}\b|\bwhite\b/gi)||[]).map(h=>h.toLowerCase()==='white'?'#ffffff':h);
function luminance(hex){
 let h=hex.slice(1);if(h.length===3)h=[...h].map(c=>c+c).join('');
 const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
const ratio=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};

// Combinaciones clave: [nombre, selector y propiedad del texto, selector y propiedad del fondo, mínimo].
const PAIRS=[
 ['Texto general sobre fondo',':root','color',':root','background',4.5],
 ['Texto sobre tarjeta',':root','color','.card','background',4.5],
 ['Párrafo sobre tarjeta','p','color','.card','background',4.5],
 ['Texto secundario sobre tarjeta','.subtle','color','.card','background',4.5],
 ['Ayuda de campo sobre tarjeta','.field-hint','color','.card','background',4.5],
 ['Texto de campo','.field','color','.field','background',4.5],
 ['Enlace sobre tarjeta','a','color','.card','background',4.5],
 ['Banner informativo','.banner','color','.banner','background',4.5],
 ['Banner de advertencia (Sin conexión)','.banner.warn','color','.banner.warn','background',4.5],
 ['Aviso','.notice','color','.notice','background',4.5],
 ['Aviso positivo','.notice.positive','color','.notice.positive','background',4.5],
 ['Estado Con conexión','.status','color','.status','background',4.5],
 ['Estado Sin conexión','.status.offline','color','.status.offline','background',4.5],
 ['Botón primario','.btn','color','.btn','background',4.5],
 ['Botón secundario','.btn.secondary','color','.btn.secondary','background',4.5],
 ['Botón claro','.btn.light','color','.btn.light','background',4.5],
 ['Botón de peligro','.btn.danger','color','.btn.danger','background',4.5],
 ['Aviso flotante (toast)','.toast','color','.toast','background',4.5],
 ['Mensaje de error de consulta','.query-status [data-state="error"]','color','.query-status','background',4.5],
 ['Etiqueta ámbar','.tag.amber','color','.tag.amber','background',4.5],
 ['Texto del hero sobre degradado','.hero p','color','.hero','background',4.5],
 ['Título del hero (texto grande)','.hero h1','color','.hero','background',3],
];
function table(theme){
 return PAIRS.map(([name,fs,fp,bs,bp,min])=>{
  const fg=hexes(value(fs,fp,theme))[0];
  const ratios=hexes(value(bs,bp,theme)).map(bg=>ratio(fg,bg));
  return {name,theme,ratio:Math.min(...ratios),min};
 });
}

for(const theme of ['light','dark'])
 test(`Contraste WCAG del tema ${theme==='light'?'claro':'oscuro'}: 4.5:1 texto normal y 3:1 texto grande`,()=>{
  const rows=table(theme);
  if(process.env.SHOW_CONTRAST)console.log(rows.map(r=>`${r.theme}\t${r.name}\t${r.ratio.toFixed(2)}\t${r.min}`).join('\n'));
  const failed=rows.filter(r=>r.ratio<r.min).map(r=>`${r.name}: ${r.ratio.toFixed(2)} < ${r.min}`);
  assert.deepEqual(failed,[]);
 });

test('El tema claro no cambia: variables nuevas con los valores anteriores',()=>{
 const v=variables('light');
 assert.equal(v['--bg'],'#f5f7f1');assert.equal(v['--surface'],'#fff');assert.equal(v['--surface-2'],'#fff');
 assert.equal(v['--text'],'#263d32');assert.equal(v['--text-muted'],'#597063');assert.equal(v['--deep'],'#164a37');
});

test('index.html aplica el tema antes del CSS, con try/catch y preferencia del sistema',()=>{
 const script=html.indexOf('<script>'),link=html.indexOf('<link rel="stylesheet"');
 assert.ok(script>0&&script<link,'el script de tema debe ir antes del CSS');
 const code=html.slice(script+8,html.indexOf('</script>',script));
 assert.match(code,/try\{/);assert.match(code,/agrovoz_theme/);assert.match(code,/prefers-color-scheme: dark/);
 const run=({stored,systemDark,storageThrows=false})=>{const documentElement={dataset:{}};
  vm.runInNewContext(code,{document:{documentElement},matchMedia:()=>({matches:systemDark}),
   localStorage:{getItem:key=>{if(storageThrows)throw new Error('bloqueado');return key==='agrovoz_theme'?stored:null;}}});
  return documentElement.dataset.theme;};
 assert.equal(run({stored:null,systemDark:true}),'dark');
 assert.equal(run({stored:null,systemDark:false}),'light');
 assert.equal(run({stored:'light',systemDark:true}),'light');
 assert.equal(run({stored:'dark',systemDark:false}),'dark');
 assert.equal(run({stored:'otro',systemDark:true}),'dark');
 assert.equal(run({storageThrows:true,systemDark:true}),'dark');
});

test('Botón de tema: texto fijo, aria-pressed, sin render y localStorage opcional; no se guarda en la cuenta',()=>{
 // Fase III-D: texto fijo «🌙 Modo oscuro»; el estado solo lo comunica aria-pressed.
 assert.match(app,/data-action="toggle-theme" aria-pressed="\$\{isDark\(\)\}">🌙 Modo oscuro<\/button>/);
 assert.doesNotMatch(app,/Modo claro/);
 const fn=app.match(/function toggleTheme\(\)\{[^\n]*\}/)[0];
 assert.doesNotMatch(fn,/render\(/);assert.doesNotMatch(fn,/save\(|account\(|db\./);
 for(const storageThrows of [false,true]){
  const stored=new Map(),button={textContent:'🌙 Modo oscuro',attrs:{},setAttribute(k,v){this.attrs[k]=v;}};
  const ctx={document:{documentElement:{dataset:{theme:'light'}},querySelectorAll:()=>[button]},
   localStorage:{setItem:(k,v)=>{if(storageThrows)throw new Error('bloqueado');stored.set(k,v);}}};
  vm.runInNewContext(`${app.match(/const THEME_KEY=[^\n]*/)[0]}\n${app.match(/const isDark=[^\n]*/)[0]}\n${fn}\ntoggleTheme();`,ctx);
  assert.equal(ctx.document.documentElement.dataset.theme,'dark');
  assert.equal(button.textContent,'🌙 Modo oscuro','el texto no cambia');assert.equal(button.attrs['aria-pressed'],'true');
  assert.equal(stored.get('agrovoz_theme'),storageThrows?undefined:'dark');
 }
 assert.doesNotMatch(app,/style="background:#e5f3e8"/,'los colores inline de Diseños pasan a la clase .accent');
});
