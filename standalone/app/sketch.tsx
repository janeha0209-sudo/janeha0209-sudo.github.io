import {assetUrl,type StudioRecord as Row} from "./model";
export function Disc({i}:{i:number}){
 const [bg,ink]=[["#dbe8de","#296150"],["#f3dfcf","#aa5935"],["#dae6ef","#375f86"],["#efe7c9","#927325"],["#e8dfed","#795689"]][i%5];
 return <svg aria-hidden="true" viewBox="0 0 120 120" style={{background:bg,borderRadius:"50%"}} fill="none" stroke={ink} strokeWidth="1.3">{Array.from({length:12},(_,j)=>
 [<circle cx="60" cy={79-j*1.8} r={8+j*2.4}/>,<ellipse cx="60" cy="45" rx="13" ry="23" transform={"rotate("+j*30+" 60 60)"}/>,<rect x="34" y="34" width="52" height="52" transform={"rotate("+j*7.5+" 60 60)"}/>,<path d={"M25 "+(75+j*2)+" Q60 "+(75-j*6)+" 95 "+(25+j*5)}/>,<ellipse cx="60" cy="60" rx={3+j*3} ry="37" transform="rotate(35 60 60)"/>].map((x,k)=>i%5===k?<g key={j}>{x}</g>:null))}</svg>
}
export function Inquiry({rows,en}:{rows:Row[],en:boolean}){
 const mail=rows.flatMap(r=>r.links).find(a=>a.url.startsWith("mailto:"))?.url.split("?")[0];
 if(!mail)return null;
 return <form id="inquiry" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);location.href=mail+"?subject="+encodeURIComponent(String(f.get("topic")))+"&body="+encodeURIComponent([f.get("name"),f.get("email"),"",f.get("body")].join("\n"))}}>
 <h2>{en?"Get in touch":"강의·연구 문의"}</h2>
 <label>{en?"Name":"성함"}<input required name="name" autoComplete="name"/></label>
 <label>{en?"Email":"회신 이메일"}<input required name="email" type="email" autoComplete="email"/></label>
 <label>{en?"Subject":"제목"}<input required name="topic"/></label>
 <label>{en?"Message":"문의 내용"}<textarea required name="body" rows={6}/></label>
 <small>{en?"Review and send your message in your email app.":"메일 앱에서 내용을 확인한 후 전송해 주세요."}</small>
 <button>{en?"Open email app ↗":"메일 앱 열기 ↗"}</button></form>
}
export function Photo({r,src,i}:{r:Row,src?:string,i:number}){
 const file=r.files.find(f=>f.type.startsWith("image/"));
 return file||src?<img loading="lazy" alt="" src={file?assetUrl(r,file):src}/>:<Disc i={i}/>
}
