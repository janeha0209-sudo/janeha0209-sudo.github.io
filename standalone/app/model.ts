export const kinds = {
  project: {label:"연구 프로젝트", group:"research"},
  chapter:{label:"학술서 챕터",group:"research"},
  proceedings:{label:"학술대회 프로시딩",group:"research"},
  service:{label:"학술·대외활동",group:"about"},
  experience:{label:"주요 경력",group:"about"},
  credential:{label:"자격",group:"about"},
  award:{label:"수상",group:"about"},
  support:{label:"연구지원 선정",group:"research"},
  paper: {label:"논문", group:"research"},
  talk: {label:"학회 발표", group:"research"},
  course: {label:"강의 과목", group:"teaching"},
  program: {label:"교육 프로그램", group:"teaching"},
  consulting: {label:"컨설팅", group:"consulting"},
  activity: {label:"외부 활동", group:"consulting"},
  book:{label:"저서",group:"writing"},
  contact:{label:"문의처",group:"about"},
  field:{label:"강의 분야",group:"teaching"},
  writing:{label:"글",group:"writing"},
  profile: {label:"소개", group:"about"},
} as const;
export const groups = {research:"연구",teaching:"강의",consulting:"컨설팅",writing:"글 · 저서",about:"소개 · CV · 문의"} as const;
export const audiences = { researcher:"연구자용", university:"대학·기관용", client:"강의·컨설팅 의뢰용" } as const;
export const states = { ready:"완료", draft:"작성 중", review:"검토 중" } as const;
export const topics = ["생성형 AI 활용역량","성인학습","메타버스","프롬프트 엔지니어링","교수설계","경력개발","Human–AI Interaction"];
export type Kind = keyof typeof kinds;
export type Group = keyof typeof groups;
export type Audience = keyof typeof audiences;
export type State = keyof typeof states;
export type Attachment = { key:string; name:string; type:string; size:number };
export type StudioRecord = {
  topicsEn?:string[];labelsEn?:string[];manualEnglish?:boolean;rank:number; doi:string; titleEn:string; summaryEn:string; detailsEn:string; contextEn:string; question:string; questionEn:string; id:string; kind:Kind; title:string; summary:string; details:string; context:string; date:string;
  topics:string[]; audiences:Audience[]; visibility:"public"|"private"; status:State;
  needsUpdate:boolean; nextDate:string; nextAction:string; links:{label:string;url:string}[];
  source:string; files:Attachment[]; updated:string;
};
export const emptyRecord = (kind:Kind = "project"): StudioRecord => ({
  rank:100,doi:"",titleEn:"",summaryEn:"",detailsEn:"",contextEn:"",question:"",questionEn:"",id:"",kind,title:"",summary:"",details:"",context:"",date:"",topics:[],audiences:["researcher","university","client"],
  visibility:"private",status:"draft",needsUpdate:false,nextDate:"",nextAction:"",links:[],source:"",files:[],updated:"",
});
export const incomplete = (r:StudioRecord) => r.status !== "ready" || !r.summary;
export const dateLabel = (value:string) => {
  if (!value) return "—";
  if (value.length <= 10) return value.replaceAll("-",".");
  return new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
};
export const assetUrl = (item:StudioRecord, file:Attachment) => "/api/files/" + encodeURIComponent(file.key) + "?record=" + encodeURIComponent(item.id);
