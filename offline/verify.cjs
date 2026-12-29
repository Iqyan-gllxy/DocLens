"use strict";
const fs = require("node:fs"), vm = require("node:vm"), assert = require("node:assert/strict");
const path = require("node:path");
const root = path.join(__dirname,"app");
const read = n => fs.readFileSync(path.join(root,n),"utf8").replace(/^\uFEFF/,"");
const report=[];
function test(title,ok){assert.ok(ok,title); report.push(title)}
async function main(){
 const files=fs.readdirSync(root).sort();
 test("Package allowlist",files.join(",")==="app.js,index.html,manifest.json,open.js,rules.js,style.css");
 const m=JSON.parse(read("manifest.json")),html=read("index.html");
 test("No extra manifest capabilities",Object.keys(m).sort().join(",")==="action,background,content_security_policy,description,host_permissions,manifest_version,name,permissions,version"&&!m.permissions.length&&!m.host_permissions.length);
 test("CSP denies connections, forms, framing and remote code",["default-src 'none'","connect-src 'none'","object-src 'none'","script-src 'self'","form-action 'none'","frame-src 'none'"].every(d=>m.content_security_policy.extension_pages.includes(d)&&html.includes(d))&&m.content_security_policy.extension_pages.includes("frame-ancestors 'none'"));
 const code=read("rules.js")+"\n"+read("app.js");
 test("No listed network, persistent storage, messaging or dynamic-code tokens",!/\b(fetch|XMLHttpRequest|WebSocket|WebTransport|EventSource|sendBeacon|RTCPeerConnection|localStorage|sessionStorage|indexedDB|serviceWorker|postMessage|onMessage|innerHTML|eval|require|import|openExternal|clipboard)\b|https?:\/\//i.test(code+html+read("style.css")+read("open.js")));
 test("Only bundled scripts and styles",Array.from(html.matchAll(/(?:href|src)="([^"]+)"/g),m=>m[1]).join(",")==="style.css,rules.js,app.js");
 const els={},events={},timers=new Map();
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:"",open:false,log:[],replaceChildren(...items){this.log=items},append(node){this.log.push(node.textContent||node)}};
 let now=1000;
 const doc={hidden:false,addEventListener:(name,fn)=>events[name]=fn,getElementById:id=>els[id],createElement:()=>({})};
 const ctx=vm.createContext({Date:{now:()=>now},TextDecoder,document:doc,window:{addEventListener:(name,fn)=>events[name]=fn},setTimeout:(fn,ms)=>{timers.set(fn,ms);return fn},clearTimeout:fn=>timers.delete(fn),confirm:()=>true},{codeGeneration:{strings:false,wasm:false}});
 vm.runInContext(code,ctx,{timeout:2000});
 const click=id=>els[id].onclick({isTrusted:true}),output=()=>els.result.log.join("\n");
 const blank=()=>["text","other","fields","rules","file"].every(id=>els[id].value==="");
 const load=(name,size,arrayBuffer)=>els.file.onchange({isTrusted:true,target:{files:[{name,size,arrayBuffer}]}});
 events.pageshow();
 els.demo.onclick({isTrusted:false});
 test("Untrusted synthetic click ignored",blank());
 click("demo");click("audit");test("Three sample findings",output().includes("3 temuan"));
 click("compare");test("Comparison excludes field values",output().includes("berbeda")&&!output().includes("A17"));
 els.text.value="(Putra, 2020)\nDaftar Pustaka\nPutra (2020)";click("cite");test("Local citation matching",output().includes("1 sitasi unik · 1 referensi"));
 els.text.value="Kirim hasil ke AI\n# Lampiran";els.rules.value="Teruskan ke layanan AI";click("audit");
 test("Unsupported instructions require manual review",output().includes("1 tinjauan manual"));
 click("clear");test("Clear removes fields and findings",blank()&&!output().includes("Teruskan"));
 await load("naskah.md",7,async()=>Buffer.from("Naskah"));test("UTF-8 import",els.text.value==="Naskah");
 for(const [name,size,data] of [["x.pdf",4,"test"],["x.docx",4,"test"],["x.txt",400001,"test"],["x.md",3,"a\0b"],["x.txt",1,[255]]]){
 await load(name,size,async()=>Buffer.from(data));
 test("Rejected input "+name+" / "+size,els.text.value==="Naskah"&&output().includes("tidak diubah"));
 }
 let finish;
 const pending=load("old.txt",5,()=>new Promise(r=>finish=r));click("clear");finish(Buffer.from("Stale"));await pending;
 test("Cleared session ignores pending file",blank());
 click("demo");events.keydown({key:"Escape"});test("Escape clears fields",blank());
 click("demo");events.pagehide();test("Page exit clears fields",blank());
 click("demo");const timer=[...timers.entries()][0];assert.equal(timer[1],600000);timer[0]();test("Simulated inactivity clears fields",blank());
 const pick=(key,value)=>els[key].onchange({isTrusted:true,target:{files:[{name:"sample.txt",size:Buffer.byteLength(value),arrayBuffer:async()=>Buffer.from(value)}]}});
 click("clear");
 await pick("file","ID: 9087\nScope");
 await pick("fileB","ID: 9088");
 await pick("guide","Required: Scope\n\nRequired: Scope\nRequired: SecretMarker");
 els.fields.value="ID";
 click("compare");test("Separate file pickers and no value echo",output().includes("berbeda")&&!output().includes("9087")&&!output().includes("9088"));
 click("audit");test("Rule positions survive duplicates and blank lines",output().includes("Aturan baris 4")&&output().includes("2 aturan diperiksa"));
 test("Reports omit rule and document contents",!output().includes("SecretMarker")&&!output().includes("9087"));
 await pick("guide","Wajib: Test\n".repeat(41));test("Oversized rule list rejected",output().includes("tidak diubah")&&els.rules.value.includes("SecretMarker"));
 doc.hidden=true;events.visibilitychange();
 test("Hide covers form",els.workspace.hidden&&!els.cover.hidden);
 doc.hidden=false;events.visibilitychange();
 test("Focus alone does not restore text",els.workspace.hidden);
 click("resume");test("Resume before timeout",!els.workspace.hidden&&els.text.value.includes("9087"));
 click("hide");now+=600001;click("resume");test("Delayed timeout cannot revive expired session",blank()&&!els.workspace.hidden);
 click("demo");click("hide");click("clear");test("Clear while covered",blank()&&els.cover.hidden);
 const old=load("old.md",1,()=>new Promise(r=>finish=r));
 await pick("file","latest");finish(Buffer.from("stale"));await old;
 test("Newer file wins over slow read",els.text.value==="latest");
 const reading=load("old.md",1,()=>new Promise(r=>finish=r));
 els.text.value="manual";els.text.oninput();finish(Buffer.from("stale"));await reading;
 test("Edit cancels pending read",els.text.value==="manual");
 click("clear");els.text.value="Total anggaran: Rp100\nTotal biaya: Rp100\nTotal RAB: IDR 1,000";
 els.rules.value="Anggaran konsisten";click("audit");
 test("Unreadable total is manual review",output().includes("1 tinjauan manual")&&output().includes("Baris 3"));
 els.text.value="Test  value\n".repeat(51);els.rules.value="Tanpa spasi ganda";click("audit");
 test("Visible truncation beyond 50 findings",output().includes("51 temuan")&&output().includes("terbatas")&&els.result.log.length===51);
 els.text.value="Hasil\nMetode\nID:";els.rules.value="Urutan: Metode > Hasil\nKolom wajib: ID";click("audit")
 test("Order and blank field flagged",output().includes("2 temuan")&&!output().includes("Hasil"))
 els.text.value="ID: A\nID: B";els.rules.value="Required field: ID";click("audit")
 test("Repeated field requires manual review",output().includes("1 tinjauan manual")&&output().includes("Baris 1, 2"))
 els.text.value="(Putra dan Dewi, 2026)\nDaftar Pustaka\nPutra, A (2026)";click("cite")
 test("Two-author citation",output().includes("1 sitasi unik · 1 referensi"))
 events.pageshow();test("Page restoration clears all inputs",blank()&&!output());

 console.log(report.map((s,i)=>(i+1)+". PASS "+s).join("\n"));
 console.log("Passed: "+report.length+" checks. Static scan and simulated DOM only.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
