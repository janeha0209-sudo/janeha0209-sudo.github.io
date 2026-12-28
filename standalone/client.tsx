import {createRoot} from "react-dom/client";
import {Visitor} from "./app/visitor";
import {Manager} from "./app/manager";
const path=location.pathname.replace(/\/$/,"");
document.documentElement.lang=path==="/manage"||new URLSearchParams(location.search).get("lang")==="ko"?"ko":"en";
const tab=["","/research","/papers","/talks","/teaching","/practice","/writing","/cv","/books","/contact"].indexOf(path);
createRoot(document.getElementById("root")!).render(path==="/manage"?<Manager/>:<Visitor tab={Math.max(0,tab)} initialEnglish={new URLSearchParams(location.search).get("lang")!=="ko"}/>);
