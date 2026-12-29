const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict")
const {spawnSync}=require("node:child_process")
const {zipSync,unzipSync}=require("./vendor/fflate")
const read=fs.readFileSync
const skill={"plugin.json":read("ai/plugin.json"),"skills/doclens-review/SKILL.md":read("ai/SKILL.md")}
const runtime=Object.fromEntries(["server.js","core.js","lens.js"].map(name=>[name,read(name)]))
const packs={
 "DocLens-ChatGPT-Desktop.zip":{...skill,...runtime,"mcp.json":read("ai/mcp.json")},
 "DocLens-Claude.mcpb":{...runtime,"manifest.json":read("ai/claude.json")},
 "DocLens-Review.zip":skill
}
fs.mkdirSync("dist",{recursive:true})
const call=(id,name,args)=>({id,method:"tools/call",params:{name,arguments:args}})
const messages=[{id:1,method:"initialize",params:{protocolVersion:"2025-06-18"}},{method:"notifications/initialized"},{id:2,method:"tools/list"},
 call(3,"audit_document",{documentText:"Title\nResults",guidelines:"Required: Methods"}),
 call(4,"compare_documents",{left:"ID: A",right:"ID: B",labels:"ID"}),
 call(5,"extract_guidelines",{guidelineText:"Intro\fRequired: Scope"}),
 call(6,"check_citations",{documentText:"(Putra, 2020)\nReferences\nLee (2021)"}),
 call(7,"audit_document",{documentText:"",guidelines:"Required: Title"}),
 call(8,"review_summary",{documentText:"Classified example",guidelines:"Required field: Code"})]
for(const [name,files] of Object.entries(packs)){
 const archive=zipSync(files,{mtime:new Date(2026,11,29)})
 const entries=unzipSync(archive)
 for(const key of Object.keys(files))assert.deepEqual(Buffer.from(entries[key]),files[key])
 if(entries["server.js"] && !process.argv.includes("--pack-only")){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"DocLens test "))
 try{
 for(const [key,value] of Object.entries(entries))if(key.endsWith(".js"))fs.writeFileSync(path.join(dir,key),value)
 const conf=entries["mcp.json"]?JSON.parse(Buffer.from(entries["mcp.json"])).mcpServers.doclens:JSON.parse(Buffer.from(entries["manifest.json"])).server.mcp_config
 const args=conf.args.map(v=>v.replace("${__dirname}",dir))
 const p=spawnSync(conf.command,args,{cwd:dir,encoding:"utf8",input:messages.map(m=>JSON.stringify({jsonrpc:"2.0",...m})).join("\n")+"\n"})
 assert.equal(p.status,0,String(p.error||p.stderr))
 const out=p.stdout.trim().split(/\r?\n/).map(l=>JSON.parse(l).result)
 assert.equal(out[0].protocolVersion,"2025-06-18")
 assert.equal(out[1].tools.length,5)
 assert(out[1].tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.openWorldHint))
 const get=i=>JSON.parse(out[i].content[0].text)
 assert.equal(get(2).results[0].code,"MISSING")
 assert.equal(get(3)[0].status,"different")
 assert.equal(get(4).candidates[0].page,2)
 assert.equal(get(5).issues.length,2)
 assert.equal(out[6].isError,true)
 assert.equal(get(7).findings[0].code,"FIELD")
 assert(!JSON.stringify(get(7)).includes("Classified"))
 }finally{for(const key of Object.keys(runtime))if(fs.existsSync(path.join(dir,key)))fs.unlinkSync(path.join(dir,key));fs.rmdirSync(dir)}
 }
 fs.writeFileSync(path.join("dist",name),archive)
 console.log(name,archive.length,"OK")
}

