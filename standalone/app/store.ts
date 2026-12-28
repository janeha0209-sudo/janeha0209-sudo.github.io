import rows from "./initial.json";
import {env} from "cloudflare:workers";
export {owner} from "./auth";
import {audiences,emptyRecord,kinds,states,type Kind,type StudioRecord} from "./model";

export const database = () => env.DB as D1Database;
export const bucket = () => env.JIEUN_FILES ? {
  put:(key:string,bytes:ArrayBuffer|Uint8Array,_options:unknown)=>env.JIEUN_FILES.put(key,bytes),
  async get(key:string){const body=await env.JIEUN_FILES.get(key,"arrayBuffer");return body?{body,size:body.byteLength}:null},
  delete:(keys:string[])=>Promise.all(keys.map(key=>env.JIEUN_FILES.delete(key)))
} : env.BUCKET as R2Bucket;
export const protectedResponse = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export const json = (data:unknown,status=200) => Response.json(data,{status,headers:protectedResponse});

export function sameOrigin(request:Request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}

export async function seedRecords(){
 const db=database();
 if(await db.prepare("SELECT 1 FROM studio_settings WHERE key='initial'").first())return;
 const data=structuredClone(rows);
 for(const row of data)for(const file of row.files){
 const bytes=Uint8Array.from(atob(file.base64),c=>c.charCodeAt(0));
 await bucket().put(file.key,bytes,{httpMetadata:{contentType:file.type}});
 delete file.base64;
 }
 await db.batch([...data.map(r=>db.prepare("INSERT OR IGNORE INTO studio_records(id,document,updated) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM studio_settings WHERE key='initial')").bind(r.id,JSON.stringify(r),r.updated)),db.prepare("INSERT OR IGNORE INTO studio_settings VALUES('initial','1')")])
}
export async function getRecord(id:string):Promise<StudioRecord|null> {
  const result=await database().prepare("SELECT document FROM studio_records WHERE id = ?").bind(id).first<{document:string}>();
  return result ? JSON.parse(result.document) : null;
}
export function normalizeRecord(value:Partial<StudioRecord>, id:string, isImport=false):StudioRecord {
  if (!value || !Object.hasOwn(kinds,value.kind??"")) throw new Error("항목 유형을 선택해 주세요.");
  const result=emptyRecord(value.kind as Kind);
  const txt=(v:unknown,max:number) => typeof v==="string" ? v.trim().slice(0,max) : "";
  const date=(v:unknown, full=false) => {
    const dt=txt(v,10);
    if (!dt) return "";
    if (!(full ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}(-\d{2}(-\d{2})?)?$/).test(dt)) throw new Error("날짜는 YYYY, YYYY-MM 또는 YYYY-MM-DD 형식으로 입력해 주세요.");
    if (!/^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12][0-9]|3[01]))?)?$/.test(dt) || (dt.length===10 && (isNaN(Date.parse(dt)) || new Date(dt).toISOString().slice(0,10)!==dt))) throw new Error("날짜를 확인해 주세요.");
    return dt;
  };
  Object.assign(result,{
    manualEnglish:value.manualEnglish===true,
    topicsEn:Array.isArray(value.topicsEn)?value.topicsEn.slice(0,14).map(v=>txt(v,200)):[],
    labelsEn:Array.isArray(value.labelsEn)?value.labelsEn.slice(0,12).map(v=>txt(v,200)):[],
    rank:Number.isFinite(value.rank)?value.rank:100,doi:txt(value.doi,200).replace(/^https?:\/\/doi\.org\//i,""),
    titleEn:txt(value.titleEn,230),summaryEn:txt(value.summaryEn,900),detailsEn:txt(value.detailsEn,14000),contextEn:txt(value.contextEn,240),question:txt(value.question,160),questionEn:txt(value.questionEn,160),
    id,title:txt(value.title,230),summary:txt(value.summary,900),details:txt(value.details,14000),context:txt(value.context,240),
    date:date(value.date),nextDate:date(value.nextDate,true),nextAction:txt(value.nextAction,500),source:txt(value.source,500),
    status:isImport ? "draft" : Object.hasOwn(states,value.status??"") ? value.status : "draft",
    visibility: !isImport && value.visibility==="public" ? "public" : "private",
    needsUpdate:isImport || value.needsUpdate===true,
    topics:Array.isArray(value.topics) ? [...new Set(value.topics.map(t=>txt(t,65)).filter(Boolean))].slice(0,14) : [],
    audiences:Array.isArray(value.audiences) ? [...new Set(value.audiences.filter(t=>Object.hasOwn(audiences,t)))] : result.audiences,
    updated:new Date().toISOString(),
  });
  if(result.doi&&!/^10\.\d{4,9}\/\S+$/i.test(result.doi))throw new Error("DOI 형식을 확인하세요.");
  if(result.status!=="ready")result.visibility="private";
  if (!result.title) throw new Error("제목을 입력해 주세요.");
  if (result.visibility==="public" && !result.audiences.length) throw new Error("공개 항목의 방문자 유형을 하나 이상 선택해 주세요.");
  for (const link of Array.isArray(value.links) ? value.links.slice(0,12) : []) {
    const url=txt(link?.url,1600);
    if (!url) continue;
    try {
      const parsed=new URL(url);
      if (!["https:","http:","mailto:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error();
    } catch { throw new Error("링크는 http://, https:// 또는 mailto: 주소로 입력해 주세요."); }
    result.links.push({label:txt(link?.label,90)||url,url});
  }
  return result;
}

