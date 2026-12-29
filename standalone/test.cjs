const {Miniflare}=require(process.cwd()+'/node_modules/miniflare'),es=require(process.cwd()+'/node_modules/esbuild'),assert=require('node:assert/strict');
(async()=>{
const script=es.buildSync({stdin:{contents:`import w from "./worker";import {importFeed} from "./notion";export default {async fetch(req,env){if(new URL(req.url).pathname==="/mock")return Response.json(await importFeed(await req.json()));return w.fetch(req,env)}}`,resolveDir:process.cwd()},bundle:true,format:'esm',external:['cloudflare:workers'],write:false}).outputFiles[0].text;
const pass=crypto.randomUUID().slice(0,12);
const mf=new Miniflare({modules:true,script,compatibilityDate:"2026-05-15",bindings:{ADMIN_PASSWORD:pass},serviceBindings:{ASSETS:async request=>{const path=new URL(request.url).pathname;const file='dist'+(path==='/'?'/index.html':path);return new Response(require("fs").readFileSync(file))}},d1Databases:["DB"],kvNamespaces:["JIEUN_FILES"]});
try{
const db=await mf.getD1Database("DB");for(let sql of require('fs').readFileSync("drizzle/0000_watery_vance_astro.sql","utf8").split("--> statement-breakpoint"))await db.prepare(sql.trim()).run();
const url='https://test.invalid',base='/api/studio',req=(path,id='',opts={})=>mf.dispatchFetch(url+path,{headers:{...opts.h,origin:url,...(id?{authorization:'Basic '+btoa(id+':'+pass)}:{})},...opts});
const get=async(admin=false)=>(await (await req(base+(admin?'?manage=1':''),admin?'owner':'')).json()).rows;
const save=async(r,attach=false)=>{const body=new FormData();body.set('record',JSON.stringify(r));if(attach)body.set('attachments',new File(['draft'],'test.txt'));let post=new Response(body);let res=await req(base,'owner',{method:'POST',h:{'content-type':post.headers.get('content-type')},body:await post.arrayBuffer()});let data=await res.json();assert.ok(data.record,JSON.stringify(data));return data.record};
assert.equal((await req("/manage")).status,401);
assert.equal((await req("/manage","owner")).status,200);
assert.equal((await req("/manage","",{h:{authorization:"Basic "+btoa("owner:"+pass.slice(0,11)+"!")}})).status,401);
assert.equal((await req("/api/notion","visitor",{method:"POST"})).status,403);
for(const path of ['/', '/cv?lang=en','/research','/practice','/manage','/talks','/books','/contact','/teaching','/papers','/writing']){
 const page=await req(path,'owner');assert.equal(page.status,200);assert.ok((await page.text()).includes('/main.js'))
}
for(const p of ['/main.js','/style.css'])assert.ok((await(await req(p)).text()).length>10000);
console.log("PASS independent pages, private management and static assets");
const initial=(await get(true)).length;
const r=await save({kind:'paper',title:'TEMP-QA',status:'draft',visibility:'public'},true),file='/api/files/'+r.files[0].key+'?record='+r.id;
assert.equal((await get(true)).find(x=>x.id===r.id).title,'TEMP-QA');assert.equal((await get()).some(x=>x.title.includes('TEMP-QA')),false);
for(let id of ['','visitor']){assert.equal((await req(file,id)).status,404);assert.equal((await req(base+'?manage=1',id)).status,401);assert.equal((await req(base,id,{method:'POST'})).status,403)}
assert.equal(await (await req(file,'owner')).text(),'draft');
let y=await save({...r,title:'TEMP-QA-edited',rank:2});assert.equal((await get(true)).find(x=>x.id===r.id).title,y.title);
assert.equal((await req(base+'?id='+y.id+'&updated='+encodeURIComponent(y.updated),'owner',{method:'DELETE'})).status,200);assert.equal((await get(true)).length,initial);assert.equal((await (await mf.getKVNamespace('JIEUN_FILES')).list()).keys.length,1);console.log('PASS draft CRUD, independent reads, hidden list, admin 401/403, file 404, KV cleanup',initial)
const rows=await get();assert.equal(rows.length,65); const fs=require('fs'),React=require(process.cwd()+'/node_modules/react'),render=require(process.cwd()+'/node_modules/react-dom/server').renderToStaticMarkup;let source=fs.readFileSync('app/visitor.tsx','utf8').replace('useState<Row[]>([])','useState<Row[]>(globalThis.input)').replace('useState("loading")','useState("")');
for(const row of rows)for(const k of ["summary","details"])assert.ok(!/니다[.]/.test(row[k]),row.id);
let code=es.buildSync({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()+'/app'},platform:'node',external:['react','react/*'],jsx:'automatic',bundle:true,write:false}).outputFiles[0].text;
let mod={exports:{}};new Function('require','module','exports',code)(require('module').createRequire(process.cwd()+'/package.json'),mod,mod.exports);globalThis.input=rows;
let total=0;
for(let tab=0;tab<=9;tab++){
const html=render(React.createElement(mod.exports.Visitor,{tab,initialEnglish:true}));let hangul=html.match(/[가-힣ㄱ-ㅎㅏ-ㅣᄀ-ᇿ]+/g);if(hangul)console.log('FAIL',tab,hangul);total+=(html.match(/<details/g)||[]).length;
if([1,3,7].includes(tab))for(const t of rows.filter(r=>r.kind==="talk"))assert.ok(html.includes(t.id));if([1,7].includes(tab))for(const x of ["reflective-writing-26","icls-25","ewha-support","novetos-award","icome-award","uvick-award","meta-hrd-23","meta-review-22","scaffold-24"])assert.ok(html.includes(x),x);if(tab===0){assert.ok(html.includes("<img"));assert.ok(!html.includes('href="/writing'));assert.ok(html.includes("News"))}if(tab===7)assert.ok(!html.includes("View portrait")&&!html.includes("<img")&&!html.includes("Education, teaching experience")&&html.includes("Google Faculty")&&!html.includes("Google Certified")&&html.includes("Jeju Naeil")&&html.includes("kset-b1-24")&&html.includes("jeju-chair")&&html.includes("google-trainer")&&html.includes("beconnected-past"));if(tab===3)assert.equal(rows.filter(x=>x.kind==='talk'&&html.includes(x.id)).length,12);if(tab===8)assert.ok(html.includes('978-626-7427-78-1')&&html.includes('013595998'));if(tab===8){assert.ok(html.includes('Harvard')&&html.includes('Work Habits'));total+=2}if(tab===9){assert.ok(html.includes('mailto:janeha0209@gmail.com'));total++}}
const feed=require("./notion-start.json");feed.research.push({title:"Sample",type:"국내학회",year:"2026",show:true},{title:"Hidden",show:false});
for(let n of [1,0])assert.equal(await(await req("/mock","owner",{method:"POST",body:JSON.stringify(feed)})).json(),n);
assert.equal((await get(true)).length,initial+1);assert.equal((await get()).length,initial);
console.log("Notion draft and duplicate test passed");console.log('verified' ,total,rows.length,rows.find(r=>r.id==='profile').files.length);}finally{await mf.dispose()}
})()
