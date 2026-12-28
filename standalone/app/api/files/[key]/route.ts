import {bucket,getRecord,json,owner,protectedResponse} from "../../../store";

export const dynamic="force-dynamic";

export async function GET(request:Request,{params}:{params:Promise<{key:string}>}) {
  const {key}=await params;
  const id=new URL(request.url).searchParams.get("record")??"";
  const record=await getRecord(id);
  if (!record || ((record.visibility!=="public"||record.status!=="ready") && !owner(request))) return json({error:"파일을 찾을 수 없습니다."},404);
  const info=record.files.find(file=>file.key===key);
  if (!info) return json({error:"파일을 찾을 수 없습니다."},404);
  const asset=await bucket().get(key);
  if (!asset) return json({error:"파일을 찾을 수 없습니다."},404);
  const safe=encodeURIComponent(info.name).replace(/['()]/g,c=>"%"+c.charCodeAt(0).toString(16));
  return new Response(asset.body,{headers:{...protectedResponse,
    "Content-Type":info.type,"Content-Length":String(asset.size),
    "Content-Disposition":(info.type.startsWith("image/")?"inline":"attachment")+"; filename*=UTF-8''"+safe,
    "Content-Security-Policy":"default-src 'none'; sandbox",
  }});
}
