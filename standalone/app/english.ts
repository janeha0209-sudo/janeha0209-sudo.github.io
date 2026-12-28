import type {StudioRecord as Row} from "./model";
const translations:Record<string,string[]>={
 "metaverse-adults":["Why adults continue using the metaverse","This study explores how personal characteristics and interactivity relate to adults’ intentions to keep using the metaverse.","Adult learning and educational technology"],
 "prompt-project":["Prompt engineering for midlife career transitions","I designed a program for women preparing to change careers in midlife and examined their experiences using generative AI."],
 "ai-trust":["Trust, AI Literacy, and Ethical Attitude in Human-Generative AI Interaction: An Exploratory Study of Perceptions and Opinion Change","","The Journal of Internet Electronic Commerce Research"],
 "chatgpt-eti":["Community College Students’ Use of ChatGPT for Computational Problem-Solving Tasks: Perceptions and Interaction Patterns"],
 "women-eti":["Exploring Middle-Aged Women’s Perceptions of Generative AI Utilization: A Post-Session Perspective"],
 "meta-jet":["Personal characteristics and continued use of the metaverse: The moderating role of interactivity","Ha, J. E., & Chung, J. (2023). Journal of Educational Technology, 39(3), 787–814.","Journal of Educational Technology"],
 "career-review":["Career development in the AI era: Research trends and strategies","Ha, J. E., & Yun, H. (2025). Journal of Information Technology Services, 24(5), 115–135.","Journal of Information Technology Services","Text mining and a systematic literature review."],
 "jtu-youth":["How young people in Jeju experience job searching before giving up: A qualitative study","Ha, J. E., & Baek, J. (2026). Education Community Research and Practice, 8(2), 469–493.","Education Community Research and Practice"],
 aect:["","I presented the development of a framework and assessment tool for adult learners’ generative AI competencies."],
 novetos:["","This talk explored how to define and measure adult learners’ ability to use generative AI."],
 icome:["","I presented the design and implementation of a prompt engineering program for women in midlife."],
 "advanced-it":["Advanced IT Skills","Students practice using collaborative tools and creating digital documents for study and work.","University course"],
 internet:["Using the Internet","A practical course on finding information online and working with digital tools.","University course"],
 office:["Office Environment Analysis","Students examine changes in the workplace and use digital tools to support office operations.","University course"],
 "staff-ai":["Using AI to prepare job applications","Employment support staff practiced using generative AI to guide job seekers as they prepared application materials.","Professional development for Jeju Naeil staff"],
 communication:["Designing communication at work","In this workshop, staff examined how they communicate and collaborate across their organization.","Jeju City Family Center"],
 "career-consulting":["Career design and professional skills","At Be-Connected, I offered education and counseling on career exploration, professional skills and career planning.","Former role · Be-Connected"],
 telos:["Work habits in the age of AI","This invited lecture explored human–AI collaboration and job crafting through the lens of people analytics.","TELOS Program, Ewha Womans University"],
 "design-lecture":["Prompt engineering for instructional design","This invited lecture showed how to apply generative AI to instructional design tasks.","Department of Educational Technology, Ewha Womans University"]
};
const terms:Record<string,string>={"성인학습":"Adult learning","생성형 AI 활용역량":"Generative AI competencies","생성형 AI 활용역량 진단":"Generative AI competency assessment","교육설계":"Learning design","교수설계":"Instructional design","경력개발":"Career development","일터학습":"Workplace learning","메타버스":"Metaverse","프롬프트 엔지니어링":"Prompt engineering"};
const clean=(s="")=>/[가-힣ㄱ-ㅎㅏ-ㅣᄀ-ᇿ]/.test(s)?"":s;
export function defaults(r:Row){
 const [title,summary,context,details]=translations[r.id]||[];
 return {...r,titleEn:r.titleEn||title||clean(r.title),summaryEn:r.summaryEn||summary||clean(r.summary),contextEn:r.contextEn||context||clean(r.context),detailsEn:r.detailsEn||details||clean(r.details)};
}
export function english(r:Row){
 const e=defaults(r);
 return {...e,title:clean(e.titleEn),summary:clean(e.summaryEn),context:clean(e.contextEn),details:clean(e.detailsEn),question:clean(e.questionEn),topics:r.topics.map((s,i)=>terms[s]||clean(r.topicsEn?.[i])||clean(s)).filter(Boolean),links:r.links.map((a,i)=>({...a,label:clean(a.label)||clean(r.labelsEn?.[i])|| (a.url.startsWith("mailto:")?"Email":"Resource "+(i+1))})),files:r.files.map((f,i)=>({...f,name:clean(f.name)||"Attachment "+(i+1)}))};
}
