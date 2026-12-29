import type {ReactNode} from "react";
import {assetUrl, dateLabel, kinds, states, type StudioRecord} from "./model";

const strokes:Record<string,ReactNode>={
  book:<><path d="M4 5h6a3 3 0 0 1 3 3v12a4 4 0 0 0-4-3H4z"/><path d="M20 5h-4a3 3 0 0 0-3 3v12a4 4 0 0 1 4-3h3z"/></>,
  cap:<><path d="m2 9 10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5m4-2v7"/></>,
  work:<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12a18 18 0 0 0 18 0m-9 1v2"/></>,
  search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  settings:<><circle cx="12" cy="12" r="3"/><path d="m6 4 2 1 2-1 1-2h2l1 2 2 1 2-1 2 2-1 2 1 2 2 1v2l-2 1-1 2 1 2-2 2-2-1-2 1-1 2h-2l-1-2-2-1-2 1-2-2 1-2-1-2-2-1v-2l2-1 1-2-1-2z"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  plus:<path d="M12 5v14m-7-7h14"/>,
  close:<path d="m6 6 12 12M18 6 6 18"/>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v6l3 2"/></>,
  upload:<><path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/></>,
  grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  person:<><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
  paper:<><path d="M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6"/></>,
  link:<><path d="m10 14 4-4m-6 7-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 8a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1" transform="translate(1 1) scale(.9)"/></>,
};
export function Icon({name,size=20}:{name:string;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{strokes[name]??strokes.paper}</svg>;
}
export function Brand({studio=false}:{studio?:boolean}) {
  return <a className="brand" href={studio?"/manage":"/"}><img src="/studio/mark.svg" alt="" width={40} height={40}/><span><strong>Ji Eun Ha</strong><small>{studio?"CONTENT STUDIO":"EDUCATIONAL TECHNOLOGY"}</small></span></a>;
}
export function Search({value,change,placeholder="제목, 주제, 키워드 검색"}:{value:string;change:(v:string)=>void;placeholder?:string}){
  return <label className="search"><Icon name="search" size={18}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={e=>change(e.target.value)}/></label>;
}
export function Status({record,manage=false}:{record:StudioRecord;manage?:boolean}) {
  return <span className="status-set"><span className={"pill "+(record.visibility==="public"?"public":"private")}>{record.visibility==="public"?"공개":"비공개"}</span>{manage&&<span className="pill">{states[record.status]}</span>}{record.needsUpdate&&<span className="pill attention">업데이트 필요</span>}</span>;
}
export function Materials({record}:{record:StudioRecord}) {
  const items=[...record.links.map(l=>({...l,file:false})),...record.files.map(f=>({label:f.name,url:assetUrl(record,f),file:true}))];
  return items.length>0 && <div className="materials">{items.map((l,i)=><a className="button neutral" key={i} href={l.url} target={l.url.startsWith("mailto:")?undefined:"_blank"} rel="noreferrer"><Icon name={l.file?"paper":"link"} size={16}/>{l.label}</a>)}</div>;
}
export function Details({record}:{record:StudioRecord}) {
  return <><div className="record-type">{kinds[record.kind].label}{record.date&&" · "+dateLabel(record.date)}</div><h2>{record.title}</h2>{record.context&&<p className="context">{record.context}</p>}<p>{record.summary}</p>{record.details&&<p className="preserve">{record.details}</p>}<Materials record={record}/><div className="detail-meta"><Status record={record}/><span>최종 수정 {dateLabel(record.updated)}</span>{record.source&&<span>출처 {record.source}</span>}</div></>;
}
export async function api<T=unknown>(url:string,options?:RequestInit):Promise<T>{
  const response=await fetch(url,options);
  const data=await response.json().catch(()=>({})) as {error?:string};
  if(!response.ok) throw new Error(data.error??"처리 중 오류가 발생했습니다.");
  return data as T;
}
