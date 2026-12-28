import {defaults} from "../../english";
import {bucket,database,getRecord,json,normalizeRecord,owner,sameOrigin,seedRecords} from "../../store";
import type {Attachment,StudioRecord} from "../../model";

export const dynamic="force-dynamic";
const totalLimit=24*1024*1024;
const inlineTypes=new Map([["jpg","image/jpeg"],["jpeg","image/jpeg"],["png","image/png"],["webp","image/webp"],["gif","image/gif"]]);
const allowedExt=new Set([...inlineTypes.keys(),"pdf","txt","csv"]);

export async function GET(request:Request) {
  const admin=new URL(request.url).searchParams.has("manage");
  if (admin && !owner(request)) return json({error:"소유자 계정으로 로그인해 주세요."},403);
  try {
    await seedRecords();
    const query=admin ? "SELECT document FROM studio_records ORDER BY updated DESC"
      : "SELECT document FROM studio_records WHERE json_extract(document,'$.visibility') = 'public' AND json_extract(document,'$.status')='ready' ORDER BY updated DESC";
    const {results}=await database().prepare(query).all<{document:string}>();
    const rows=results.map(row=>JSON.parse(row.document) as StudioRecord);
    return json({rows:admin ? rows.map(defaults) : rows.map(({source:_source,needsUpdate:_needs,nextDate: _date,nextAction: _action,...r})=>r),canManage:owner(request)});
  } catch (error) {
    console.error("studio read",error);
    return json({error:"활동 정보를 불러오지 못했습니다."},500);
  }
}

export async function POST(request:Request) {
  if (!owner(request) || !sameOrigin(request)) return json({error:"수정 권한을 확인해 주세요."},403);
  let added:Attachment[]=[];
  let saved=false;
  try {
    await seedRecords();
    const db=database();
    const contentType=request.headers.get("content-type")??"";
    if (contentType.startsWith("application/json")) {
      const {rows} = await request.json() as {rows:Partial<StudioRecord>[]};
      if (!Array.isArray(rows)||!rows.length||rows.length>100) return json({error:"한 번에 1~100개 항목을 가져올 수 있습니다."},400);
      const imported=rows.map((row,i)=>{
        try { return normalizeRecord(row,crypto.randomUUID(),true); }
        catch(error) { throw new Error((i+1)+"번째 항목: "+(error as Error).message); }
      });
      await db.batch(imported.map(r=>db.prepare("INSERT INTO studio_records (id,document,updated) VALUES (?,?,?)").bind(r.id,JSON.stringify(r),r.updated)));
      return json({count:imported.length},201);
    }
    if (!contentType.startsWith("multipart/form-data")) return json({error:"입력 형식을 확인해 주세요."},400);
    if (Number(request.headers.get("content-length")) > totalLimit+200000) return json({error:"첨부는 한 번에 최대 24MB입니다."},413);
    const form=await request.formData();
    const value=JSON.parse(String(form.get("record")??"{}")) as StudioRecord;
    const original= value.id ? await getRecord(value.id) : null;
    if (value.id && !original) return json({error:"이 항목을 찾을 수 없습니다."},404);
    if (original && original.updated!==value.updated) return json({error:"다른 창에서 수정된 항목입니다. 새로고침 후 다시 편집해 주세요."},409);
    const record=normalizeRecord(value,original?.id||crypto.randomUUID());
    const keep=new Set(Array.isArray(value.files)?value.files.map(f=>f.key):[]);
    record.files=original?.files.filter(f=>keep.has(f.key))??[];
    const files=form.getAll("attachments").filter((file):file is File=>typeof file!=="string" && file.size>0);
    if (record.files.length+files.length>8 || files.reduce((sum,file)=>sum+file.size,0)>totalLimit) throw new Error("첨부는 항목당 8개, 한 번에 최대 24MB입니다.");
    for (const file of files) {
      const ext=file.name.toLowerCase().split(".").pop()??"";
      if (!allowedExt.has(ext)) throw new Error("PDF, 이미지, CSV, TXT 파일을 첨부해 주세요.");
      const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
      const sig=Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");
      const signatures:Record<string,string>={jpg:"ffd8ff",jpeg:"ffd8ff",png:"89504e470d0a1a0a",gif:"47494638",pdf:"255044462d",webp:"52494646"};
      if(signatures[ext]&&(!sig.startsWith(signatures[ext])||(ext==="webp"&&!sig.endsWith("57454250"))))throw new Error("파일 형식이 확장자와 다릅니다.");
      const info={key:crypto.randomUUID(),name:file.name.slice(0,180),type:inlineTypes.get(ext)??"application/octet-stream",size:file.size};
      await bucket().put(info.key,await file.arrayBuffer(),{httpMetadata:{contentType:info.type}});
      added.push(info);
    }
    record.files.push(...added);
    const result=original
      ? await db.prepare("UPDATE studio_records SET document=?,updated=? WHERE id=? AND updated=?").bind(JSON.stringify(record),record.updated,record.id,original.updated).run()
      : await db.prepare("INSERT INTO studio_records (id,document,updated) VALUES (?,?,?)").bind(record.id,JSON.stringify(record),record.updated).run();
    if (!result.meta.changes) return json({error:"다른 창에서 수정된 항목입니다. 새로고침 후 다시 편집해 주세요."},409);
    saved=true;
    const removed=original?.files.filter(f=>!keep.has(f.key)).map(f=>f.key)??[];
    if (removed.length) await bucket().delete(removed).catch(error=>console.error("studio file cleanup",error));
    return json({record},original?200:201);
  } catch (error) {
    if (error instanceof Error && /[가-힣]/.test(error.message)) return json({error:error.message},400);
    console.error("studio write",error);
    return json({error:"저장 중 오류가 발생했습니다. 입력과 첨부 파일을 확인해 주세요."},500);
  } finally {
    if (!saved && added.length) await bucket().delete(added.map(f=>f.key)).catch(error=>console.error("studio file cleanup",error));
  }
}

export async function DELETE(request:Request) {
  if (!owner(request) || !sameOrigin(request)) return json({error:"수정 권한을 확인해 주세요."},403);
  const params=new URL(request.url).searchParams;
  try {
    const record=await getRecord(params.get("id")??"");
    if (!record) return json({error:"이 항목을 찾을 수 없습니다."},404);
    if (record.updated!==params.get("updated")) return json({error:"다른 창에서 수정된 항목입니다. 새로고침 후 다시 편집해 주세요."},409);
    const result=await database().prepare("DELETE FROM studio_records WHERE id=? AND updated=?").bind(record.id,record.updated).run();
    if (!result.meta.changes) return json({error:"다른 창에서 수정된 항목입니다."},409);
    if (record.files.length) await bucket().delete(record.files.map(f=>f.key)).catch(error=>console.error("studio file cleanup",error));
    return json({deleted:true});
  } catch (error) { console.error("studio delete",error);return json({error:"삭제 중 오류가 발생했습니다."},500); }
}
