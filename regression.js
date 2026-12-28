const fs=require("node:fs"),{unzipSync}=require("./vendor/fflate")
const cases=[]
function test(name,args,label,verify){cases.push({name,args,label,verify})}
function audit(t,g,label,verify){test("audit_document",{documentText:t,guidelines:g},label,verify)}
audit("Results","Required: Methods","missing heading",r=>r.results[0].code==="MISSING")
audit("Results","Required: ###","empty heading should need review",r=>r.unknown.length===1)
audit("Metode","Wajib: Metode\rWajib: Hasil","CR rule separators",r=>r.results.length===1&&r.checked.length===2)
audit("Total budget: IDR 100\nTotal budget: IDR 100\nTotal budget: IDR 1,200","Consistent budget","unparsed third total",r=>r.unknown.length||r.results.length)
audit("Scope","Required: Scope","present heading",r=>!r.results.length&&r.checked.length===1)
function compare(left,right,status){test("compare_documents",{left,right,labels:"ID"},status+" "+left,r=>r[0].status===status)}
compare("ID: A","ID: B","different")
compare("ID: A\nID:","ID: A","ambiguous")
compare("ID: A","ID: A","match")
compare("ID: A","Name: A","missing")
function extract(guidelineText,label,verify){test("extract_guidelines",{guidelineText},label,verify)}
extract("Intro\fRequired: Methods","page two",r=>r.candidates[0].page===2)
extract("Maksimal 1..5 kata","malformed word limit",r=>!r.candidates[0].rule)
extract("1. Required: Scope","numbered English rule",r=>r.candidates[0].rule==="Required: Scope")
extract("Minimum 5 words\n".repeat(101),"truncation",r=>r.truncated&&r.total===101)
function cite(documentText,label,verify){test("check_citations",{documentText},label,verify)}
cite("(Putra, 2020)\nReferences\nPutra (2020)","matched citation",r=>!r.issues.length&&r.found===1)
cite("(García, 2021)\nReferences\nGarcía (2021)","accented surname",r=>r.issues.length===0)
cite("(李, 2021)\nReferences\n李 (2021)","non-Latin surname",r=>r.found===1&&r.references===1&&!r.issues.length)
cite("(Putra, 2020)\nReferences\nPutra (2020) A\nPutra (2020) B","ambiguous bibliography",r=>r.issues.length>0)
cite("(Lee, 2022)\nReferences\nPutra (2020)","unmatched pair",r=>r.issues.length===2)
const folder=process.argv[2]
if(!folder)throw Error("Pass a temporary test directory")
if(process.argv[3]){
 const pack=unzipSync(fs.readFileSync(process.argv[3]))
 fs.mkdirSync(folder,{recursive:true})
 for(const f of ["core.js","lens.js","server.js"])fs.writeFileSync(folder+"/"+f,pack[f])
 const req=[{id:0,method:"initialize",params:{protocolVersion:"2025-06-18"}},{method:"notifications/initialized"},{id:1,method:"tools/list"},...cases.map(({name,args},i)=>({id:i+2,method:"tools/call",params:{name,arguments:args}}))]
 fs.writeFileSync(folder+"/in.txt",req.map(r=>JSON.stringify({jsonrpc:"2.0",...r})).join("\n")+"\n")
}else{
 const replies=fs.readFileSync(folder+"/out.txt","utf8").trim().split(/\r?\n/).map(x=>JSON.parse(x))
 console.log(replies[0].result.serverInfo,replies[1].result.tools.map(t=>t.name))
 let failures=0
 cases.forEach(({label,verify},i)=>{
 const reply=replies[i+2]
 try{if(reply.id===i+2&&!reply.result.isError&&verify(JSON.parse(reply.result.content[0].text)))return}catch{}
 failures++;console.log("FAIL",label,reply?.result?.content[0].text.slice(0,155))
 })
 console.log({total:cases.length,failures});if(failures)process.exitCode=1
}
