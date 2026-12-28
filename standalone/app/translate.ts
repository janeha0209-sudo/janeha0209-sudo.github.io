import type {StudioRecord as Row} from "./model";
type Pair={sourceLanguage:string;targetLanguage:string};
type Engine={translate:(v:string)=>Promise<string>;destroy:()=>void};
type Factory={availability:(o:Pair)=>Promise<string>;create:(o:Pair)=>Promise<Engine>};
const pair={sourceLanguage:"ko",targetLanguage:"en"};
const factory=()=> (globalThis as unknown as {Translator?:Factory}).Translator;
export async function availability(){try{return await factory()?.availability(pair)||"unavailable"}catch{return "unavailable"}}
const korean=/[가-힣ㄱ-ㅎㅏ-ㅣᄀ-ᇿ]/;
const fields=["title","context","summary","details","question"] as const;
export async function translateRecord(row:Row,old?:Row,allowRemote=false){
 const r=structuredClone(row);
 const jobs:{v:string;set:(s:string)=>void}[]=[];
 for(const k of fields){
 const key=(k+"En") as "titleEn"|"contextEn"|"summaryEn"|"detailsEn"|"questionEn";
 if(r[key]&&(!old||r[key]!==old[key]||(old[k]===r[k]&&old.visibility==="public"&&!old.manualEnglish)))continue;
 if(!korean.test(r[k])){r[key]=r[k];continue}
 jobs.push({v:r[k],set:s=>{r[key]=s}});
 }
 for(const k of ["topics","links"] as const){
 const vals=k==="topics"?r.topics:r.links.map(a=>a.label),key=k==="topics"?"topicsEn":"labelsEn";
 const previous=k==="topics"?old?.topics:old?.links.map(a=>a.label);
 const dest=r[key]=vals.map((v,i)=>!korean.test(v)?v:previous?.[i]===v?old?.[key]?.[i]||"":"");
 vals.forEach((v,i)=>{if(!dest[i]&&v)jobs.push({v,set:s=>{dest[i]=s}})});
 }
 if(!jobs.length)return r;
 const api=factory();
 const online=allowRemote&&r.status==="ready"&&r.visibility==="public"&&!r.manualEnglish;
 let local:Engine|undefined;
 try{if(api)local=await api.create(pair)}catch{}
 const engine={async translate(v:string){
 try{const result=await local?.translate(v);if(result?.trim()&&!korean.test(result))return result}catch{}
 if(online)return remote(v);
 throw Error("unsupported")
 },destroy(){local?.destroy()}};
 try{
 for(const job of jobs){
 const parts=job.v.split(/(\n+)/);
 for(let i=0;i<parts.length;i++){
 if(!korean.test(parts[i]))continue;
 const result=await engine.translate(parts[i]);
 if(!result.trim()||korean.test(result))throw Error("incomplete");
 parts[i]=result.trim();
 }
 job.set(parts.join(""));
 }
 if(r.titleEn.length>230||r.contextEn.length>240||r.detailsEn.length>14000||r.summaryEn.length>900||r.questionEn.length>160)throw Error("overflow");
 return r;
 }finally{engine.destroy()}
}

async function remote(text:string){
 const chunks=Array.from(text).reduce<string[]>((a,ch)=>{
 if(a[a.length-1].length>=420&&(/\s/.test(ch)||a[a.length-1].length>=500))a.push("");
 a[a.length-1]+=ch;return a
 },[""]);
 const out=[];
 for(const chunk of chunks){
 if(!korean.test(chunk)){out.push(chunk);continue}
 const res=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q="+encodeURIComponent(chunk),{credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("translation");
 const data=await res.json() as [unknown[][]];
 const line=data[0].map((x:unknown[])=>typeof x[0]==="string"?x[0]:"").join("").trim();
 if(!line||korean.test(line))throw Error("translation");
 out.push(line)
 }
 return out.join(" ")
}
