import {database,normalizeRecord,seedRecords} from "./app/store";
import baseline from "./notion-start.json";
const url="https://raw.githubusercontent.com/janeha0209-sudo/janeha0209-sudo.github.io/main/data/site-data.json";
function entries(data:any){
 const out=new Map<string,any>();
 for(const section of ["research","teaching","press","site"]){
 if(!Array.isArray(data[section]))throw Error("Invalid feed");
 for(const item of data[section]){
 if(item.show!==true)continue;
 const key=section+JSON.stringify(item,Object.keys(item).sort());
 out.set(key,{section,item})
 }}
 return out
}
export async function sync(){
 await seedRecords();
 const res=await fetch(url,{redirect:"error"});
 if(!res.ok)throw Error("Feed unavailable");
 return importFeed(await res.json())
}
export async function importFeed(data:any){
 const old=entries(baseline), db=database();let count=0;
 for(const [key,{section,item:x}] of entries(data)){
 if(old.has(key))continue;
 const marker="notion-"+Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))),n=>n.toString(16).padStart(2,"0")).join("");
 const kind=section==="teaching"?"course":section==="press"?"writing":section==="site"?"profile":x.type?.includes("학회")?"talk":x.type?.includes("수상")?"award":x.type?.includes("저서")?"book":"paper";
 const title=x.course||x.title||x.ko||x.key;
 if(!title)continue;
 const r=normalizeRecord({kind,title,titleEn:x.en,context:x.org||x.outlet||x.detail||x.kind,summary:x.authors||x.note||x.desc||x.ko,details:[x.term,x.target,x.period,x.when].filter(Boolean).join(" · "),date:String(x.year||x.term||"").match(/20\d\d/)?.[0],topics:Array.isArray(x.tags)?x.tags:[],source:"Notion · "+section+" · "+(x.key||""),links:/^https?:\/\//.test(x.link)?[{label:"Source",url:x.link}]:[]},crypto.randomUUID(),true);
 const [a]=await db.batch([db.prepare("INSERT INTO studio_records(id,document,updated) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM studio_settings WHERE key=?)").bind(r.id,JSON.stringify(r),r.updated,marker),db.prepare("INSERT OR IGNORE INTO studio_settings VALUES(?,?)").bind(marker,r.id)]);
 count+=a.meta.changes;
 if(count>=35)break
 }
 return count
}
