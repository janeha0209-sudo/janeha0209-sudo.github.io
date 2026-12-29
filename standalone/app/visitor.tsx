"use client";
import {useEffect,useState} from "react";
import {Disc,Inquiry,Photo} from "./sketch";
import {Bib,Shelf,Contact,Explore} from "./explore";
import {english} from "./english";
import {api,Icon} from "./ui";
import {assetUrl,type StudioRecord as Row} from "./model";
const tabs=[
 ["홈","Home",""],["연구","Research","project"],["논문","Publications","paper"],["발표","Presentations","talk"],["강의 분야","Teaching","field course activity"],["교육설계·컨설팅","Teaching & Consulting","program consulting"],["글","Writing","writing"],["CV","CV","profile"],["저서","Books","book"],["문의","Contact","contact"]
];
const paths=["/","/research","/papers","/talks","/teaching","/practice","/writing","/cv","/books","/contact"];
export function Visitor({tab:initialTab=0,initialEnglish=false}:{tab?:number,initialEnglish?:boolean}){
 const [tab,Tab]=useState(initialTab),[direction,Dir]=useState("");
 const order=[0,1,2,3,5,4,8,6,7,9];
 function go(i:number){
 Dir(order.indexOf(i)<order.indexOf(tab)?"previous":"next");M(false);Q("");Tab(i);
 window.scrollTo({top:0,behavior:"instant"});
 }
 useEffect(()=>{const back=()=>{const i=paths.indexOf(location.pathname);if(i>=0&&i!==tab){go(i);E(new URLSearchParams(location.search).get("lang")!=="ko")}};window.addEventListener("popstate",back);return()=>window.removeEventListener("popstate",back)},[tab]);
 const [motion,Motion]=useState(false),[dark,Dark]=useState(false),[copied,Copy]=useState("");
 useEffect(()=>{Motion(localStorage.getItem("motion")!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches);Dark(localStorage.getItem("theme")==="dark")},[]);
 const [menu,M]=useState(false),[en,E]=useState(initialEnglish),[data,D]=useState<Row[]>([]),[admin,A]=useState(false),[q,Q]=useState(""),[status,S]=useState("loading");
 useEffect(()=>{api<{rows:Row[],canManage:boolean}>("/api/studio").then(d=>{D(d.rows.sort((a,b)=>a.rank-b.rank||b.date.localeCompare(a.date)));A(d.canManage);S("")}).catch(()=>S("error"))},[]);
 const l=en?1:0,t=(ko:string,eng:string)=>en?eng:ko;
 useEffect(()=>{document.documentElement.lang=en?"en":"ko";document.title=tabs[tab][l]+" | "+(en?"Ji Eun Ha":"하지은");},[en,tab,l]);
 const rows=en?data.map(english).filter(r=>r.title):data;
 const profile=rows.find(r=>r.id==="profile"&&r.kind==="profile")||rows.find(r=>r.kind==="profile"&&r.id!=="cv-education"),portrait=profile?.files.find(f=>f.type.startsWith("image/"));
 useEffect(()=>{if(tab&&data.length&&location.hash){const el=document.getElementById(location.hash.slice(1));if(el instanceof HTMLDetailsElement)el.open=true;el?.scrollIntoView({behavior:"instant"})}},[tab,data]);
 const recent=(kind:string)=>rows.filter(r=>r.kind===kind).sort((a,b)=>(b.date||b.updated).localeCompare(a.date||a.updated));
 const parent=tab===2||tab===3?1:tab===4?5:tab;
 const groups=tab===1?["project","paper","chapter","talk","proceedings","support","award"]:tab===7?["profile","service","program","experience","credential","award","support","chapter","paper","talk","proceedings"]:tab===3?["talk","proceedings"]:tab===5?["field","course activity","program consulting"]:[tabs[tab][2]];
 const group=(r:Row)=>groups.findIndex(x=>x.split(" ").includes(r.kind));
 const names:Record<string,string>={program:t("교육 프로그램 설계·개발","Program design and development"),service:t("학술·대외활동","Academic and professional service"),experience:t("주요 경력","Professional experience"),credential:t("자격","Credentials"),chapter:t("학술서 챕터","Book chapters"),award:t("수상","Awards"),support:t("연구지원 선정","Research support"),proceedings:t("학술대회 프로시딩","Conference proceedings"),profile:t("학력과 경력","Education and experience"),paper:t("학술지 논문","Journal articles"),talk:t("학술대회 발표","Conference presentations"),project:t("연구 프로젝트","Research projects")};
 const grouped=[1,3,5,7].includes(tab);
 const headings=tab!==5?groups.map(g=>names[g]):[tabs[4][l],t("강의 이력","Teaching experience"),t("교육설계·컨설팅 사례","Learning design and consulting projects")];
 const list=rows.filter(r=>(!tab||group(r)>=0)&&[r.title,r.summary,r.details,r.context,r.date,r.doi,...r.topics,...r.files.map(f=>f.name)].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
 if(grouped)list.sort((a,b)=>group(a)-group(b)||(a.kind==="field"?a.rank-b.rank:b.date.localeCompare(a.date,undefined,{numeric:true})));
 const url=(i:number)=>paths[i]+(en?"":"?lang=ko");
 const posts=[...recent("writing"),...recent("paper").slice(0,1),...recent("talk").slice(0,1)].slice(0,2);
 return <main onClick={e=>{
 if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const a=(e.target as Element).closest("a");if(!a||a.target||a.origin!==location.origin||a.hasAttribute("download"))return;
 const i=paths.indexOf(a.pathname);if(i<0)return;M(false);if(i===tab)return;
 e.preventDefault();history.pushState(null,"",a.href);go(i)
 }} className={"folio"+(motion?" moving":"")+(dark?" night":"")} lang={en?"en":"ko"}>
 <header><a href={url(0)} className="signature">Ji Eun Ha</a>
 <nav id="navigation" className={menu?"expanded":""}>{[0,1,5,8,6,7,9].filter(i=>i!==6||rows.some(r=>r.kind==="writing")).map(i=><a key={i} href={url(i)} aria-current={parent===i?"page":undefined}>{tabs[i][l]}</a>)}</nav>
 <aside><button aria-pressed={dark} onClick={()=>{Dark(!dark);localStorage.setItem("theme",dark?"light":"dark")}}>{dark?t("라이트","Light"):t("다크","Dark")}</button><button onClick={()=>{history.replaceState(null,"",paths[tab]+(en?"?lang=ko":"")+location.hash);E(!en)}}>{t("EN","KO")}</button>{admin&&<a href="/manage">{t("관리","Manage")}</a>}<button className="toggle" aria-controls="navigation" aria-label={t("메뉴","Menu")} aria-expanded={menu} onClick={()=>M(!menu)}><i/><i/></button></aside></header>
 <div key={tab} className={"sheet "+direction}>
 {status?<p role="status">{status==="loading"?t("불러오는 중…","Loading…"):t("새로고침해 주세요.","Please reload the page.")}</p>:<>
 {tab===0?<div className="sketch">
 <section className="bio">
 {profile&&portrait&&<img src={assetUrl(profile,portrait)} alt={profile.title}/>}
 <div><h1>{profile?.title||"Ji Eun Ha"} {!en&&<span>Ji Eun Ha</span>}</h1>
 <b>{profile?.context}</b><p>{profile?.summary}</p><a href={url(7)}>{t("이력 보기","View CV")} ↗</a></div></section>
 <section><h2><a href={url(1)}>{t("연구 분야","Research interests")} →</a></h2>
 <div className="discs">{profile?.topics.map((x,i)=><a key={x} href={url(1)} ><Disc i={i}/>{x}</a>)}</div></section>
 <section><h2><a href={url(5)}>{tabs[4][l]} →</a></h2><div className="lessons">{rows.filter(r=>r.kind==="field").slice(0,3).map((r,i)=><a href={url(5)+"#"+r.id} key={r.id}><Photo i={i} r={r} src={"/studio/"+["4640eb641b90","964b46f1b435","8a0090df27d8"][i]+".webp"}/>{r.title}</a>)}</div></section>
 <section><h2>{t("소식","News")}</h2><div className="notes">{posts.map((r,i)=>{const k=r.kind==="paper"?2:r.kind==="talk"?3:6;return <a key={r.id} href={url(k)+"#"+r.id}><Photo r={r} i={i+2}/><div><small>{tabs[k][l]} · {r.date||r.updated.slice(0,4)}</small>{r.title}</div></a>})}</div></section>
 <section className="homebooks"><h2><a href={url(8)}>{tabs[8][l]} →</a></h2><Shelf rows={rows.filter(r=>r.kind==="book").slice(0,2)} en={en}/></section>
 <a className="ask" href={url(9)+"#inquiry"}>{t("강의·연구 문의하기","Teaching & research inquiries")} →</a>
 </div>:
 <section id="index" className={"page"+tab}><div className="bar"><h1>{tabs[tab][l]}</h1>{tab!==7&&tab!==9&&<label><Icon name="search"/><input type="search" value={q} onChange={e=>Q(e.target.value)} placeholder={t("제목, 주제, 연도, DOI 검색","Search by topic, year or DOI")}/></label>}</div>
 {(parent===1||parent===5)&&<div className="subpages">{(parent===1?[1,2,3]:[5,4]).map(i=><a key={i} aria-current={i===tab?"page":undefined} href={url(i)}>{i===parent?t("전체","Overview"):i===4?t("강의 분야와 이력","Teaching experience"):tabs[i][l]}</a>)}</div>}
 {(tab===1||tab===7)&&<div className="archiveLinks">{groups.map((g,i)=>{const count=list.filter(r=>group(r)===i).length;return count?<a href={"#section-"+i} key={g}>{names[g]} <span>{count}</span></a>:null})}</div>}
 {(tab===1||tab===2)&&!q&&<><button className="switcher" aria-pressed={motion} onClick={()=>{Motion(!motion);localStorage.setItem("motion",motion?"off":"on")}}>{motion?t("움직임 끄기","Pause motion"):t("움직임 켜기","Enable motion")}</button><Explore rows={rows} en={en} motion={motion} chart={tab===2}/></>}
 {tab===8&&<Shelf rows={list} en={en}/>}
 {tab===9&&<><Contact rows={list} en={en}/><Inquiry rows={list} en={en}/></>}
 {!list.length&&<p className="nothing">{q?t("검색 결과 없음","No matches."):t("공개 항목 없음","No published entries yet.")}</p>}
 {tab!==8&&tab!==9&&list.map((r,i)=><div key={r.id} style={{display:"contents"}}>{grouped&&(!i||group(list[i-1])!==group(r))&&<h2 id={"section-"+group(r)} className="projectList">{headings[group(r)]}</h2>}<details id={r.id} key={r.id} open={(tab===7&&r.kind!=="credential"&&r.kind!=="experience")||["support","award","chapter","proceedings"].includes(r.kind)||r.kind==="field"||undefined}>
 <summary><span>{r.date||""}</span><b>{tab===7||grouped&&group(r)>=0&&groups[group(r)]===r.kind?"":names[r.kind]?names[r.kind]:r.kind==="course"?t("교과목","Course"):r.kind==="activity"?t("특강","Guest lecture"):tabs.slice(1).find(x=>x[2].split(" ").includes(r.kind))?.[l]}</b><strong>{r.title}</strong></summary>
 <article><b>{r.context}</b><p>{r.summary}</p><p>{r.details}</p><small>{r.topics.join(" · ")}</small>
 {r.doi&&(["10.37272/JIECR.2026.10.26.5.207","10.23095/ETI.2025.26.2.393","10.4018/979-8-2600-3840-6.ch007","10.22318/icls2025.639309"].includes(r.doi)?<p>DOI {r.doi}</p>:<a target="_blank" rel="noreferrer" href={"https://doi.org/"+r.doi}>DOI {r.doi}</a>)}
 {r.kind==="paper"&&<button className="switcher" onClick={async()=>{const str=[r.summary,r.title,r.doi?"https://doi.org/"+r.doi:""].filter(Boolean).join(" ");try{await navigator.clipboard.writeText(str);Copy(r.id)}catch{window.prompt(t("서지 정보","Reference"),str)}}}>{copied===r.id?t("복사 완료","Copied"):t("서지 정보 복사","Copy reference")}</button>}
 {r.kind==="paper"&&<Bib r={r}/>}
 {r.links.map((a,i)=><a key={i} href={a.url} target="_blank" rel="noreferrer">{a.label}</a>)}
 {r.files.filter(f=>!(tab===7&&r.kind==="profile"&&f.type.startsWith("image/"))).map((f,i)=><a key={f.key} href={assetUrl(r,f)} target="_blank" rel="noreferrer">{f.type.startsWith("image/")&&<img alt={tab===7?"":f.name} src={assetUrl(r,f)}/>}{tab===7?(t("자료 보기","View document")+(r.files.length>1?" "+(i+1):"")):f.name}</a>)}
 </article></details></div>)}</section>}
 </>}
 </div><footer>Ji Eun Ha · Educational Technology &amp; Human Resource Development　<a href={url(9)}>{tabs[9][l]}</a></footer>
 </main>
}
