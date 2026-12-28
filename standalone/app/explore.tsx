"use client";
import {useState,useEffect} from "react";
import {assetUrl,type StudioRecord as Row} from "./model";
type Props={rows:Row[],en:boolean};
export function Shelf({rows,en}:Props){
return <div className="shelf">{rows.filter(r=>r.kind==="book").map(r=>{
 const photo=r.files.find(f=>f.type.startsWith("image/"));
 const src=photo?assetUrl(r,photo):r.id==="habits"?"/studio/92778719.jpg":r.id==="calendar"?"/studio/120763084.jpg":"";
 return <article key={r.id} id={r.id}>{src&&<img src={src} alt={r.title}/>}<div><small>{r.context} · {r.date}</small><h3>{r.title}</h3><p>{r.summary}</p><p>{r.details}</p>{r.links.map(a=><a key={a.url} href={a.url} target="_blank" rel="noreferrer">{a.label}</a>)}{r.files.filter(f=>f!==photo).map(f=><a key={f.key} href={assetUrl(r,f)}>{f.name}</a>)}</div></article>
})}</div>}
export function Contact({rows,en}:Props){
return <div className="reach">{rows.filter(r=>r.kind==="contact").map(r=><section key={r.id}><h2>{r.title}</h2><p>{r.summary}</p><p>{r.details}</p>{r.links.map(a=><a key={a.url} href={a.url}>{a.url.startsWith("mailto:")?a.url.slice(7):a.label}</a>)}</section>)}</div>}
const inks=["#226e65","#ad5a38","#536b9b","#93732a","#785c85","#447585","#637543"];
function tone(r:Row){return inks[(r.topics[0]||r.id).split("").reduce((n,c)=>n+c.charCodeAt(0),0)%inks.length]}
function Mini({r}:{r:Row}){
 return <span className="leaf" style={{borderColor:tone(r)}} aria-hidden="true">
 <em>{r.date.slice(0,4)} · J. Ha</em><b>{r.title}</b><i/><i/><i/><i/><i/><i/><i/></span>
}
function jump(r:Row){const el=document.getElementById(r.id);if(el instanceof HTMLDetailsElement){el.open=true;el.scrollIntoView({block:"center"})}}
export function Explore({rows,en,chart=false,motion}:Props&{chart?:boolean,motion:boolean}){
 const [filter,F]=useState(""),[active,A]=useState(""),[angle,Turn]=useState(0),[pause,P]=useState(false);
 useEffect(()=>{F("");A("")},[en]);
 useEffect(()=>{if(!motion||pause||chart||matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=setInterval(()=>Turn(v=>v+.005),65);return ()=>clearInterval(timer)},[motion,pause,chart]);
 const papers=rows.filter(r=>r.kind==="paper"),works=rows.filter(r=>r.kind==="paper"||r.kind==="project");
 const topics=[...new Set(works.flatMap(r=>r.topics))].sort((a,b)=>works.filter(r=>r.topics.includes(b)).length-works.filter(r=>r.topics.includes(a)).length);
 const pub=(r:Row)=>(r.kind==="paper"?"/papers":"/research")+(en?"?lang=en":"")+"#"+r.id;
 if(chart){
 const years=[...new Set(papers.map(r=>r.date.slice(0,4)))].sort();
 if(!papers.length)return null;
 const picks=papers.filter(r=>r.doi).concat(papers.filter(r=>!r.doi)).slice(0,3);
 return <section className="libraryView">
 <div className="facts">{["paper","talk","project","book"].map((type,i)=><div key={type}><Count value={rows.filter(r=>r.kind===type).length} motion={motion}/>{(en?["Journal articles","Presentations","Research projects","Books"]:["학술 논문","학회 발표","연구 프로젝트","저서"])[i]}</div>)}</div>
 <h2>{en?"Selected publications":"대표 논문"}</h2>
 <div className="showcase">{picks.map(r=><a key={r.id} href={"#"+r.id} onClick={()=>jump(r)} style={{borderColor:tone(r)}}>
 <div><Mini r={r}/><small>{r.context||r.topics[0]}<br/>{r.date}</small></div>
 <h3>{r.title}</h3><p>{r.summary}</p><span>{r.doi?"DOI "+r.doi:en?"View record":"상세 보기"}</span></a>)}</div>
 <section className="stacks"><h2>{en?"Journal articles by year":"연도별 논문"}</h2><p>{en?"Select a paper for details":"논문 카드 선택 시 상세 정보 보기"}</p>
 <div className="piles">{years.map(y=>{const items=papers.filter(r=>r.date.slice(0,4)===y);return <div key={y}>
 <strong>{items.length}</strong>{items.map((r,i)=><a href={"#"+r.id} key={r.id} onClick={()=>jump(r)} title={r.title} aria-label={r.title} style={{animationDelay:(items.length-i)*130+"ms"}}><Mini r={r}/></a>)}<span>{y||(en?"Undated":"미상")}</span></div>})}</div></section>
 <h2>{en?"All journal articles":"전체 논문"}</h2></section>
 }
 if(!works.length)return null;
 const match=(r:Row)=>!filter||r.topics.includes(filter);
 const focus=works.find(r=>r.id===active);
 const nodes=works.map((r,i)=>{
 const theta=i*2.39996323+angle,lat=(i+.5)/works.length*2-1,ring=Math.sqrt(1-lat*lat),z=Math.cos(theta)*ring;
 return {r,x:50+39*ring*Math.sin(theta),y:50+lat*38+z*6,z}
 });
 return <section className="constellation">
 <section><h2>{en?"Research themes":"연구 주제"}</h2>
 <div className="legend">{["",...topics].map((k,i)=><button key={k} aria-pressed={filter===k} onClick={()=>{F(filter===k?"":k);A("")}}><i style={{background:i?inks[(i-1)%inks.length]:"#273835"}}/>{k||(en?"All works":"전체 연구")}<strong>{works.filter(r=>!k||r.topics.includes(k)).length}</strong></button>)}</div>
 <p>{en?"Lines indicate shared research topics":"연결선은 연구 간 공통 주제 표시"}</p></section>
 <div className="sky" onPointerEnter={()=>P(true)} onPointerLeave={()=>P(false)} onFocus={()=>P(true)} onBlur={()=>P(false)}>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 {nodes.flatMap((a,i)=>nodes.map((b,j)=>{const topic=a.r.topics.find(k=>b.r.topics.includes(k)&&(!filter||k===filter));return j>i&&topic?<line key={i+"-"+j} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={inks[topics.indexOf(topic)%inks.length]} strokeWidth={filter?".36":".19"} opacity=".73"/>:null}))}
 </svg>
 {nodes.map(({r,x,y,z},i)=><button key={r.id} className="floating" aria-label={r.title} title={r.title} aria-pressed={r.id===active} disabled={!match(r)} style={{left:x+"%",top:y+"%",zIndex:match(r)?Math.round(10+z*5):0,transform:"translate(-50%,-50%) scale("+(1+z*.25)+") rotate("+((i%5-2)*4)+"deg)"}} onClick={()=>A(active===r.id?"":r.id)}><Mini r={r}/></button>)}
 {topics.slice(0,6).map((k,i)=><button key={k} className="tag" style={{left:[30,76,18,80,24,65][i]+"%",top:[10,22,41,57,74,90][i]+"%",borderColor:inks[i]}} aria-pressed={filter===k} onClick={()=>{F(filter===k?"":k);A("")}}>{k}</button>)}
 </div>
 <section className="results"><h3>{focus?en?"Selected research":"선택한 연구":filter|| (en?"Projects and articles":"연구 프로젝트와 논문")}</h3>
 {works.filter(r=>focus?r.id===active:match(r)).map(r=><a key={r.id} href={pub(r)} onClick={()=>jump(r)}><small>{r.date} · {r.kind==="paper"?en?"Article":"논문":en?"Project":"프로젝트"}</small>{r.title}</a>)}</section>
 </section>
}
export function Count({value,motion}:{value:number,motion:boolean}){
 const [shown,set]=useState(value);
 useEffect(()=>{if(!motion){set(value);return}
 let frame=0;const begin=performance.now();
 function step(now:number){const pct=Math.min(1,(now-begin)/800);set(Math.round(value*(1-(1-pct)**3)));if(pct<1)frame=requestAnimationFrame(step)}
 frame=requestAnimationFrame(step);return ()=>cancelAnimationFrame(frame)},[value,motion]);
 return <strong>{shown}</strong>
}
export function Bib({r}:{r:Row}){
 const clean=(s:string)=>s.replace(/[{}\\]/g,"").replace(/&/g,"\\&");
 const fields=[["title",r.title],["year",r.date.slice(0,4)],["journal",r.context],["doi",r.doi],["note",r.summary]];
 const str="@article{ha"+r.date.slice(0,4)+r.id.replace(/[^a-z0-9]/gi,"")+",\n"+fields.filter(a=>a[1]).map(([k,v])=>"  "+k+" = {"+clean(v)+"}").join(",\n")+"\n}";
 return <a download={"Ha-"+r.id+".bib"} href={"data:text/plain;charset=utf-8,"+encodeURIComponent(str)}>BibTeX</a>
}
