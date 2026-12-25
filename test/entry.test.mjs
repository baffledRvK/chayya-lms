import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("public homepage and authenticated routes serve separate entry files",()=>{
 const config=JSON.parse(read("firebase.json"));
 for(const path of ["/student","/lecturer","/canteen"]){
   const destination=config.hosting.rewrites.find(r=>r.source===path).destination;
   const app=read("dist/hosted"+destination);
   assert.match(app,/<script type="module" src="\/app.js"/);
   assert.match(app,/name="robots" content="noindex"/);
 }
 const welcome=read("dist/hosted/index.html");
 assert.doesNotMatch(welcome,/src="\/app.js"/);
 for(const intent of ["signup","login","setup"])assert.ok(welcome.includes("/student#"+intent));
 assert.match(welcome,/Chayya LMS/);
 assert.doesNotMatch(welcome,/noindex/);
});
test("shared owner and workspace links survive the homepage change",()=>{
 for(const hash of ["#owner","#home","#map","#login","#setup"]){
   let target;
   runInNewContext(read("web/welcome.js"),{location:{hash,replace:p=>target=p}});
   assert.equal(target,"/student"+hash);
 }
 let redirected=false;
 runInNewContext(read("web/welcome.js"),{location:{hash:"",replace:()=>redirected=true}});
 assert.equal(redirected,false);
});
