import {createRoot} from "react-dom/client";
import {Visitor} from "./app/visitor";
import {Manager} from "./app/manager";
const path=location.pathname.replace(/\/$/,"");
const tab=["","/research","/papers","/talks","/teaching","/practice","/writing","/cv","/books","/contact"].indexOf(path);
createRoot(document.getElementById("root")!).render(path==="/manage"?<Manager/>:<Visitor tab={Math.max(0,tab)} initialEnglish={new URLSearchParams(location.search).get("lang")==="en"}/>);
