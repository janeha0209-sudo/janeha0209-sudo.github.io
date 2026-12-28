"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {assetUrl,audiences,dateLabel,emptyRecord,groups,incomplete,kinds,states,topics,type Group,type Kind,type StudioRecord} from "./model";
import {availability,translateRecord} from "./translate";
import {api,Brand,Icon,Search,Status} from "./ui";

const groupIcons={writing:"paper",research:"book",teaching:"cap",consulting:"work",about:"person"};
const importKinds=Object.entries(kinds).map(([key,value])=>[value.label,key]);
const template="유형\t제목\t요약\t기관·학술지\t활동일\t주제(쉼표 구분)\t자료 링크\n학회 발표\t(예시) 기존 학회 발표 제목\t발표 요약\t학회명\t2026-11\t생성형 AI 활용역량,성인학습\thttps://example.com";

export function Manager(){
  const [rows,setRows]=useState<StudioRecord[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [section,setSection]=useState<Group|"all"|"overview">("overview");
  const [kind,setKind]=useState("");
  const [visibility,setVisibility]=useState("");
  const [status,setStatus]=useState("");
  const [topic,setTopic]=useState("");
  const [query,setQuery]=useState("");
  const [sort,setSort]=useState("updated");
  const [edit,setEdit]=useState<StudioRecord|null>(null);
  const [adding,setAdding]=useState<File[]>([]);
  const [busy,setBusy]=useState(false);
  const [online,Online]=useState(false);
  useEffect(()=>Online(localStorage.getItem("ha-google-translate")==="yes"),[]);
  const [mode,Mode]=useState("checking"),[translating,Translating]=useState(false);
  useEffect(()=>{void availability().then(Mode)},[]);
  const [formError,setFormError]=useState("");
  const [importOpen,setImportOpen]=useState(false);
  const [importText,setImportText]=useState("");
  const [pendingDelete,setPendingDelete]=useState(false);
  const editor=useRef<HTMLDialogElement>(null);
  const importer=useRef<HTMLDialogElement>(null);
  const load=async()=>{
    setLoading(true);setError("");
    try{const data=await api<{rows:StudioRecord[]}>("/api/studio?manage=1");setRows(data.rows);}
    catch(e){setError((e as Error).message);}
    finally{setLoading(false);}
  };
  useEffect(()=>{void load();},[]);
  useEffect(()=>{if(edit&&!editor.current?.open) editor.current?.showModal(); if(!edit) editor.current?.close();},[edit]);
  useEffect(()=>{if(importOpen) importer.current?.showModal();else importer.current?.close();},[importOpen]);
  const display=(s:typeof section,st="")=>{setSection(s);setStatus(st);setQuery("");setKind("");setVisibility("");setTopic("");};
  const open=(row?:StudioRecord)=>{
    const currentKind=section==="overview"||section==="all"?"project":Object.keys(kinds).find(k=>kinds[k as Kind].group===section) as Kind;
    setMessage("");setFormError("");setAdding([]);setPendingDelete(false);
    setEdit({...structuredClone(row||emptyRecord(currentKind)),manualEnglish:row?.manualEnglish??false});
  };
  const change=<T extends keyof StudioRecord>(key:T,value:StudioRecord[T])=>setEdit(previous=>previous?{...previous,[key]:value}:previous);
  const mutationError=(err:unknown)=>{setFormError((err as Error).message);setBusy(false);};
  async function save(e:FormEvent){
    e.preventDefault();
    if(!edit||busy) return;
    setBusy(true);setFormError("");
    try {
      let record=edit;
      const auto=!edit.manualEnglish&&edit.status==="ready"&&edit.visibility==="public";
      if(auto){
        Translating(true);
        try{record=await translateRecord(edit,rows.find(r=>r.id===edit.id),online);Mode(await availability())}
        catch{throw Error("영문 번역을 완료하지 못해 게시하지 않았습니다. 온라인 번역 설정과 연결을 확인하거나 영문 직접 입력을 선택하세요. 작성 중으로 저장하면 한글 초안이 보존됩니다.")}
        finally{Translating(false)}
      }
      const form=new FormData();form.set("record",JSON.stringify(record));adding.forEach(f=>form.append("attachments",f));
      const data=await api<{record:StudioRecord}>("/api/studio",{method:"POST",body:form});
      setRows(prev=>[data.record,...prev.filter(r=>r.id!==data.record.id)]);
      setMessage(auto?"한국어와 영어 버전을 저장했습니다.":edit.id?"변경사항을 저장했습니다.":"새 항목을 등록했습니다.");setEdit(null);setBusy(false);
    }catch(e){mutationError(e);}
  }
  async function remove(){
    if(!edit||busy) return;
    setBusy(true);setFormError("");
    try {
      await api("/api/studio?"+new URLSearchParams({id:edit.id,updated:edit.updated}),{method:"DELETE"});
      setRows(prev=>prev.filter(r=>r.id!==edit.id));setMessage("항목을 삭제했습니다.");setEdit(null);setBusy(false);
    }catch(e){mutationError(e);}
  }
  async function importRows(e:FormEvent){
    e.preventDefault();if(busy) return;setBusy(true);setFormError("");
    try {
      const text=importText.trim();
      let items;
      if(text.startsWith("[")) items=JSON.parse(text);
      else items=text.split(/\r?\n/).map(line=>line.split("\t")).filter(c=>c[0]!=="유형").map(c=>{
        const [kind,title,summary,context,date,labels,url]=c;
        return {kind:importKinds.find(([label])=>label===kind?.trim())?.[1]??kind?.trim(),title,summary,context,date,topics:labels?.split(",").map(t=>t.trim()),links:url?[{label:"자료 보기",url}]:[],source:"기존 자료 가져오기"};
      });
      const data=await api<{count:number}>("/api/studio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rows:items})});
      setImportOpen(false);setImportText("");display("all","incomplete");setMessage(data.count+"개 항목을 비공개 초안으로 가져왔습니다.");await load();setBusy(false);
    }catch(e){mutationError(e);}
  }
  const exportRows=()=>{
    const metadata=rows.map(({files: _files,...row})=>row);
    const href=URL.createObjectURL(new Blob([JSON.stringify(metadata,null,2)],{type:"application/json"}));
    const link=document.createElement("a");link.href=href;link.download="ji-eun-ha-contents.json";link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
  };
  const publicCount=rows.filter(r=>r.visibility==="public").length;
  const incompleteRows=rows.filter(incomplete);
  const queue=rows.filter(r=>r.needsUpdate||r.nextAction||r.nextDate).sort((a,b)=>(a.nextDate||"9999").localeCompare(b.nextDate||"9999")||b.updated.localeCompare(a.updated));
  const matching=rows.filter(r=>(section==="all"||section==="overview"||kinds[r.kind].group===section)&&
    (!kind||r.kind===kind)&&(!topic||r.topics.includes(topic))&&(!visibility||r.visibility===visibility)&&
    (!status||(status==="update"?r.needsUpdate:status==="incomplete"?incomplete(r):r.status===status))&&
    (!query.trim()||[r.doi,r.titleEn,r.summaryEn,r.detailsEn,r.title,r.summary,r.details,r.context,r.nextAction,...r.topics].join(" ").toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a,b)=>sort==="rank"?a.rank-b.rank:sort==="title"?a.title.localeCompare(b.title,"ko"):sort==="date"?b.date.localeCompare(a.date):sort==="next"?(a.nextDate||"9999").localeCompare(b.nextDate||"9999"):b.updated.localeCompare(a.updated));

  return <div className="manager">
    <header className="manager-header"><div className="shell"><Brand studio/><a className="button outlined" href="/"><Icon name="globe" size={17}/> 방문자 화면</a></div></header>
    {loading?<div className="shell empty">관리 화면을 불러오는 중입니다.</div>:error?<main className="shell denied"><p className="eyebrow">CONTENT STUDIO</p><h1>콘텐츠 관리</h1><p role="alert">{error}</p><div className="hero-actions"><a className="button primary" href="/manage" target="_top">관리자 로그인</a><button className="button outlined" onClick={load}>다시 시도</button></div></main>:
    <div className="shell workspace-layout">
      <aside className="sidebar" aria-label="관리 메뉴"><p className="side-label">관리 메뉴</p>
        <button className={section==="overview"?"selected":""} onClick={()=>display("overview")}><Icon name="grid" size={18}/> 대시보드</button>
        <button className={section==="all"?"selected":""} onClick={()=>display("all")}><Icon name="paper" size={18}/> 전체 콘텐츠</button>
        <div className="side-rule"/><p className="side-label">페이지</p>
        {Object.entries(groups).map(([key,label])=><button key={key} className={section===key?"selected":""} onClick={()=>display(key as Group)}><Icon name={groupIcons[key as Group]} size={18}/> {label}<small>{rows.filter(r=>kinds[r.kind].group===key).length}</small></button>)}
        <div className="side-rule"/>
        <button onClick={()=>{setFormError("");setImportOpen(true);}}><Icon name="upload" size={18}/> 자료 가져오기</button>
        <button disabled={busy} onClick={async()=>{setBusy(true);try{const x=await api<{count:number}>("/api/notion",{method:"POST"});await load();setMessage("Notion 변경 항목 "+x.count+"건을 비공개 초안으로 가져왔습니다.")}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}}>Notion 변경분 가져오기</button>
        <button onClick={exportRows} title="첨부 파일을 제외한 항목 데이터를 저장합니다."><Icon name="paper" size={18}/> 항목 내보내기</button>
      </aside>
      <main className="workspace-main">
        <div className="workspace-heading"><div><p className="eyebrow">ACADEMIC STUDIO</p><h1>{section==="overview"?"관리 대시보드":section==="all"?"전체 콘텐츠":groups[section]+" 관리"}</h1><p>{section==="overview"?"페이지별 진행 상태와 다음 업데이트를 확인하세요.":"항목을 선택해 내용, 공개 설정, 첨부 자료를 편집하세요."}</p></div><button className="button primary" onClick={()=>open()}><Icon name="plus" size={18}/> 새 항목</button></div>
        {message&&<div className="feedback" role="status">{message}<button className="icon-button" aria-label="알림 닫기" onClick={()=>setMessage("")}><Icon name="close" size={17}/></button></div>}
        {section==="overview"?<>
          <div className="metrics">
            <button onClick={()=>display("all")}><span>전체 항목</span><strong>{rows.length}</strong></button>
            <button onClick={()=>{display("all");setVisibility("public");}}><span>공개 항목</span><strong>{publicCount}</strong></button>
            <button onClick={()=>display("all","incomplete")}><span>미완성 항목</span><strong>{incompleteRows.length}</strong></button>
            <button onClick={()=>display("all","update")}><span>업데이트 필요</span><strong>{rows.filter(r=>r.needsUpdate).length}</strong></button>
          </div>
          <section className="workspace-section"><h2>페이지별 진행 상태</h2>
            <div className="progress-grid">{Object.entries(groups).map(([k,label])=>{
              const items=rows.filter(r=>kinds[r.kind].group===k);const count=items.filter(r=>!incomplete(r)).length;
              return <button key={k} className="progress-card" onClick={()=>display(k as Group)}><span><Icon name={groupIcons[k as Group]} size={19}/> {label}</span><b>{items.length?Math.round(count/items.length*100):0}%</b><progress value={count} max={items.length||1} aria-label={label+" 완료율"}/><small>완료 {count} / {items.length} · 미완성 {items.length-count}</small></button>;
            })}</div>
          </section>
          <div className="queue-grid">
            <section className="workspace-section box"><div className="box-title"><h2>다음 업데이트</h2><button className="text-btn" onClick={()=>{display("all");setSort("next");}}>전체 항목</button></div>{queue.length?queue.slice(0,6).map(r=><button className="queue-row" key={r.id} onClick={()=>open(r)}><span><strong>{r.nextAction||r.title}</strong><small>{r.title!==r.nextAction&&r.nextAction?r.title:kinds[r.kind].label}</small></span><span className="queue-date"><Icon name="clock" size={15}/>{r.nextDate?dateLabel(r.nextDate):"일정 미정"}</span></button>):<p className="muted">예정된 업데이트가 없습니다.</p>}</section>
            <section className="workspace-section box"><div className="box-title"><h2>미완성 항목</h2><button className="text-btn" onClick={()=>display("all","incomplete")}>전체 보기</button></div>{incompleteRows.length?incompleteRows.slice(0,6).map(r=><button className="queue-row" key={r.id} onClick={()=>open(r)}><span><strong>{r.title}</strong><small>{kinds[r.kind].label}</small></span><span className="pill">{states[r.status]}</span></button>):<p className="muted">모든 항목의 작성이 완료되었습니다.</p>}</section>
          </div>
        </>:<>
          <div className="filters admin-filters">
            <Search value={query} change={setQuery}/>
            <select aria-label="유형 필터" value={kind} onChange={e=>setKind(e.target.value)}><option value="">모든 유형</option>{Object.entries(kinds).filter(([,k])=>section==="all"||k.group===section).map(([key,k])=><option key={key} value={key}>{k.label}</option>)}</select>
            <select aria-label="공개 여부 필터" value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="">모든 공개 상태</option><option value="public">공개</option><option value="private">비공개</option></select>
            <select aria-label="진행 상태 필터" value={status} onChange={e=>setStatus(e.target.value)}><option value="">모든 진행 상태</option><option value="incomplete">미완성</option><option value="update">업데이트 필요</option>{Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
            <select aria-label="주제 필터" value={topic} onChange={e=>setTopic(e.target.value)}><option value="">모든 주제</option>{[...new Set([...topics,...rows.flatMap(r=>r.topics)])].map(t=><option key={t}>{t}</option>)}</select>
            <select aria-label="항목 정렬" value={sort} onChange={e=>setSort(e.target.value)}><option value="rank">노출 순서</option><option value="updated">수정 최신순</option><option value="date">활동 최신순</option><option value="title">제목순</option><option value="next">업데이트 예정일순</option></select>
          </div>
          <p className="result-count" aria-live="polite">{matching.length}개 항목</p>
          <div className="table-frame"><table><thead><tr><th scope="col">항목</th><th scope="col">상태</th><th scope="col">최종 수정</th><th scope="col">다음 업데이트</th><th scope="col">편집</th></tr></thead>
           <tbody>{matching.map(r=><tr key={r.id}><td><button className="table-title" onClick={()=>open(r)}>{r.title}</button><small>{kinds[r.kind].label}{r.context?" · "+r.context:""}</small></td><td><Status record={r} manage/></td><td>{dateLabel(r.updated)}</td><td>{r.nextDate?dateLabel(r.nextDate):"—"}{r.nextAction&&<small>{r.nextAction}</small>}</td><td><button className="button neutral" aria-label={r.title+" 편집"} onClick={()=>open(r)}>편집</button></td></tr>)}
             {!matching.length&&<tr><td colSpan={5} className="empty">조건에 맞는 항목이 없습니다.</td></tr>}
           </tbody></table></div>
        </>}
      </main>
    </div>}
    <dialog className="modal editor" ref={editor} onClose={()=>setEdit(null)} onCancel={e=>{if(busy)e.preventDefault();}}>
      {edit&&<form onSubmit={save}>
        <header className="modal-title"><div><p className="eyebrow">{edit.id?"EDIT CONTENT":"NEW CONTENT"}</p><h2>{edit.id?"항목 편집":"새 항목"}</h2></div><button type="button" className="icon-button" aria-label="편집 닫기" disabled={busy} onClick={()=>setEdit(null)}><Icon name="close"/></button></header>
        <div className="editor-fields">
          <div className="form-grid">
            <label>유형<select value={edit.kind} onChange={e=>change("kind",e.target.value as Kind)}>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select></label>
            <label>활동일<input placeholder="YYYY-MM-DD 또는 YYYY" value={edit.date} onChange={e=>change("date",e.target.value)} maxLength={10}/></label>
          </div>
          <label>제목<input required maxLength={230} value={edit.title} onChange={e=>change("title",e.target.value)}/></label>
          <label>소속 · 기관 · 학술지<input value={edit.context} maxLength={240} onChange={e=>change("context",e.target.value)}/></label>
          <label>요약<textarea rows={3} maxLength={900} value={edit.summary} onChange={e=>change("summary",e.target.value)}/></label>
          <label>{edit.kind==="profile"?"소개 및 역할 (한 줄에 하나씩)":"상세 내용"}<textarea rows={5} maxLength={14000} value={edit.details} onChange={e=>change("details",e.target.value)}/></label>
          <label>주제 <input key={edit.id||"new"} defaultValue={edit.topics.join(", ")} placeholder="쉼표로 주제 구분" onChange={e=>change("topics",e.target.value.split(",").map(t=>t.trim()).filter(Boolean))}/></label>
          <label>노출 순서 · 작은 숫자 우선 (동순위는 활동 최신순)<input type="number" value={edit.rank} onChange={e=>change("rank",Number(e.target.value))}/></label>
          <label>DOI<input placeholder="10.…" value={edit.doi} onChange={e=>change("doi",e.target.value)}/></label>
          {edit.kind==="profile"&&<><label>첫 화면 연구 질문<input maxLength={160} value={edit.question} onChange={e=>change("question",e.target.value)}/></label><label>Research question<input maxLength={160} value={edit.questionEn} onChange={e=>change("questionEn",e.target.value)}/></label></>}
          <fieldset><legend>영문 게시</legend><label className="check-row"><input type="checkbox" checked={!edit.manualEnglish} onChange={e=>change("manualEnglish",!e.target.checked)}/>한글 변경 시 자동 번역</label>
          {!edit.manualEnglish&&<><label className="check-row"><input type="checkbox" checked={online} onChange={e=>{Online(e.target.checked);localStorage.setItem("ha-google-translate",e.target.checked?"yes":"no")}}/>기기 번역이 어려울 때 Google 번역 사용</label>
          <p className="form-help">완료·공개로 저장하는 항목의 번역할 텍스트만 Google에 보냅니다. 초안과 첨부파일은 제외됩니다. 선택은 이 브라우저에 저장됩니다. {mode==="unavailable"&&!online?"이 브라우저에서는 온라인 번역을 켜야 자동 번역됩니다.":""}</p></>}
          <p className="form-help">{edit.manualEnglish?"영문 직접 관리 중입니다. 한글로만 작성한 항목은 영문 제목이 있어야 영문판에 표시됩니다.":"완료·공개로 저장하면 번역 후 함께 게시합니다. 기존 영문을 고정하려면 자동 번역을 끄세요. 변경한 영문은 이번 저장에 우선합니다."}</p>{(["titleEn","contextEn","summaryEn","detailsEn"] as const).map((k,i)=><label key={k}>{["Title","Affiliation / Journal","Summary","Body"][i]}<textarea rows={i+1} maxLength={[230,240,900,14000][i]} value={edit[k]} onChange={e=>change(k,e.target.value)}/></label>)}</fieldset>
          <p className="form-help">완료 + 공개로 저장해야 방문자 화면에 표시됩니다. 작성 중·검토 중은 비공개로 저장됩니다. 사이트 접근 권한은 바뀌지 않습니다.</p>
          <label>출처<input value={edit.source} maxLength={500} onChange={e=>change("source",e.target.value)}/></label>
          <div className="form-grid">
            <label>공개 여부<select value={edit.visibility} onChange={e=>change("visibility",e.target.value as StudioRecord["visibility"])}><option value="private">비공개</option><option value="public">공개</option></select></label>
            <label>진행 상태<select value={edit.status} onChange={e=>change("status",e.target.value as StudioRecord["status"])}>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          </div>
          <fieldset><legend>방문자 유형</legend><div className="check-row">{Object.entries(audiences).map(([k,v])=>{const a=k as keyof typeof audiences;return <label key={k}><input type="checkbox" checked={edit.audiences.includes(a)} onChange={e=>change("audiences",e.target.checked?[...edit.audiences,a]:edit.audiences.filter(t=>t!==a))}/>{v}</label>;})}</div></fieldset>
          <fieldset><legend>업데이트 계획</legend>
            <div className="check-row"><label><input type="checkbox" checked={edit.needsUpdate} onChange={e=>change("needsUpdate",e.target.checked)}/> 업데이트 필요</label></div>
            <div className="form-grid"><label>다음 할 일<input value={edit.nextAction} maxLength={500} onChange={e=>change("nextAction",e.target.value)}/></label><label>예정일<input type="date" value={edit.nextDate} onChange={e=>change("nextDate",e.target.value)}/></label></div>
          </fieldset>
          <fieldset><legend>링크</legend>
            {edit.links.map((l,i)=><div className="link-row" key={i}><input aria-label={"링크 이름 "+(i+1)} placeholder="표시 이름" value={l.label} onChange={e=>change("links",edit.links.map((item,n)=>n===i?{...item,label:e.target.value}:item))}/><input aria-label={"링크 주소 "+(i+1)} placeholder="https://…" value={l.url} onChange={e=>change("links",edit.links.map((item,n)=>n===i?{...item,url:e.target.value}:item))}/><button type="button" className="icon-button" aria-label="링크 제거" onClick={()=>change("links",edit.links.filter((_,n)=>n!==i))}><Icon name="close" size={18}/></button></div>)}
            <button type="button" className="button neutral" disabled={edit.links.length>=12} onClick={()=>change("links",[...edit.links,{label:"",url:""}])}><Icon name="plus" size={17}/> 링크 추가</button>
          </fieldset>
          <fieldset><legend>{edit.kind==="profile"?"프로필 사진 및 자료":"첨부 자료"}</legend>
            <p className="form-help">{edit.kind==="profile"?"첫 번째 이미지가 대표 사진으로 사용됩니다. ":""}PDF · JPG · PNG · GIF · WebP · TXT · CSV / 항목당 8개, 한 번에 최대 24MB</p>
            {edit.files.map(f=><div className="file-row" key={f.key}><a href={assetUrl(edit,f)} target="_blank" rel="noreferrer">{f.name}</a><button type="button" className="text-btn" onClick={()=>change("files",edit.files.filter(item=>item.key!==f.key))}>제거</button></div>)}
            {adding.map((f,i)=><div className="file-row" key={i}><span>{f.name} · 저장 대기</span><button type="button" className="text-btn" onClick={()=>setAdding(adding.filter((_,n)=>i!==n))}>제거</button></div>)}
            <label className="file-picker"><Icon name="upload" size={18}/> 파일 선택<input type="file" multiple accept=".pdf,.txt,.csv,.jpg,.jpeg,.png,.webp,.gif" onChange={e=>{setAdding(previous=>[...previous,...Array.from(e.target.files??[])]);e.target.value="";}}/></label>
          </fieldset>
          {edit.id&&<p className="form-help">최종 수정 {dateLabel(edit.updated)}</p>}
        </div>
        {formError&&<p className="form-error" role="alert">{formError}</p>}
        <footer className="modal-footer">
          {edit.id&&<button type="button" className="button danger" disabled={busy} onClick={()=>setPendingDelete(!pendingDelete)}>삭제</button>}
          <div className="foot-actions"><button type="button" className="button outlined" disabled={busy} onClick={()=>setEdit(null)}>취소</button><button className="button primary" disabled={busy}>{translating?"번역 중…":busy?"처리 중…":"저장"}</button></div>
          {pendingDelete&&<div className="delete-confirm"><span>이 항목과 첨부 자료를 삭제하시겠어요?</span><button type="button" className="button danger" disabled={busy} onClick={remove}>삭제 확인</button></div>}
        </footer>
      </form>}
    </dialog>
    <dialog className="modal" ref={importer} onClose={()=>setImportOpen(false)} onCancel={e=>{if(busy)e.preventDefault();}}>
      <form onSubmit={importRows}>
        <header className="modal-title"><h2>자료 가져오기</h2><button type="button" className="icon-button" aria-label="가져오기 닫기" onClick={()=>setImportOpen(false)} disabled={busy}><Icon name="close"/></button></header>
        <p>스프레드시트의 행을 탭으로 구분해 붙여넣거나, 내보낸 JSON을 붙여넣으세요. 항목은 비공개 초안으로 등록됩니다.</p>
        <label>이전할 항목<textarea rows={8} value={importText} onChange={e=>setImportText(e.target.value)} placeholder="유형 · 제목 · 요약 · 기관 · 활동일 · 주제 · 링크" required/></label>
        {formError&&<p className="form-error" role="alert">{formError}</p>}
        <div className="modal-footer"><button type="button" className="button outlined" onClick={()=>setImportText(template)}>입력 예시 넣기</button><div className="foot-actions"><button className="button primary" disabled={busy}>{busy?"가져오는 중…":"가져오기"}</button></div></div>
      </form>
    </dialog>
  </div>;
}
