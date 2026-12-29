"use strict"
const test=require("node:test"),assert=require("node:assert/strict")
const {audit,compareFields}=require("../core")
const L=require("../lens")
const handle=require("../server")
const {spawnSync}=require("node:child_process")
const check=(doc,rules)=>audit(doc,rules,"en")
test("required fields honor exact label boundaries, Unicode and blank values",()=>{
 const r=check("ID name: no\nID: \nPrice: 0\nTime: 12:00","Required field: ID\nKolom wajib: Price\nRequired field: Time\nKolom wajib: No")
 assert.deepEqual(r.results.map(x=>[x.code,x.line]),[["FIELD",2],["FIELD",undefined]])
 assert.equal(check("ID number","Required: Number").totalFindings,1)
 assert.equal(check("ＩＤ: 0","Required field: id").totalFindings,0)
 assert.equal(check("ID: a\nid: b","Required field: ID").unknown[0].lines.join(","),"1,2")
 assert.equal(check("ID: a","Required field: ID: a").unknown.length,1)
})
test("order checks absent, reversed and malformed sequences",()=>{
 assert.deepEqual(check("# Results\r\n2. Methods","Order: Methods > Results > Conclusion").results.map(x=>x.code),["ORDER","MISSING"])
 assert.equal(check("I. Metode\nHasil","Urutan: Metode > Hasil").results.length,0)
 for(const bad of ["a","a > a","a > > b","a >","a > ###"])
  assert.equal(check("x","Order: "+bad).unknown.length,1)
})
test("numbered rules deduplicate and retain source lines",()=>{
 const r=check("X","\n1. Required: Scope\n- required: Scope\n\n* Forbidden: X")
 assert.deepEqual(r.results.map(t=>t.ruleLine),[2,5])
 assert.equal(r.duplicates[0].ruleLine,3)
 assert.throws(()=>check("A","Required: B\n".repeat(101)))
})
test("spacing count survives evidence cap",()=>{
 const r=check("Hi  there\n".repeat(2000),"No double spaces")
 assert.equal(r.totalFindings,2000)
 assert.equal(r.results.length,1000)
 assert(r.truncated)
})
test("labels split on CR and preserve leading zeros",()=>{
 assert.deepEqual(compareFields("ID: 01\nTime: 1:45","id: 1\nTime: 1:45","id\rtime").map(t=>t.status),["different","match"])
})
test("rule extraction leaves scope unresolved for ambiguous text",()=>{
 const r=L.extract(["1. Kolom wajib: ID\n• Order: A > B","Title minimum 20 words\nJudul bab maksimal 10 kata\nAbstrak maksimal 100 kata"])
 assert.deepEqual(r.map(t=>t.rule),["Kolom wajib: ID","Order: A > B","","",""])
})
test("two-author citation keys, Unicode, and missing bibliography",()=>{
 const r=L.citations("(O’Neil & Dewi, 2024; García dan Lee, 2025)\nReferences\nO'Neil, T (2024)\nGarcía (2025)")
 assert.equal(r.found,2);assert.equal(r.issues.length,0)
 assert.equal(L.citations("hello").hasBibliography,false)
})
test("DOIs preserve balanced parentheses and ignore case duplicates",()=>{
 assert.deepEqual(L.doiIds("(10.1234/A(b)). 10.1234/a(B) 10.5678/Z."),["10.1234/a(b)","10.5678/z"])
 assert.equal(L.doiIds(Array.from({length:13},(_,i)=>"10.1234/"+i).join(" ")).length,10)
})
test("mocked outgoing requests omit cookies, block redirects and handle missing responses",async t=>{
 let requests=0
 t.mock.method(global,"fetch",async(url,opts)=>{
  requests++
  assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error")
  assert.equal(opts.referrerPolicy,"no-referrer")
  assert(opts.signal)
  if(url.includes("crossref"))return Response.json({message:{title:["test"]}})
  assert(!opts.body.includes("SecretMarker"))
  return Response.json({})
 })
 await assert.rejects(L.rag(["Tender","SecretMarker"],"Tender","test"),/No text/)
 assert.equal((await L.doi("10.1234/abc"))[0].title,"test")
 assert.equal(requests,2)
})
test("compact MCP output omits values, labels, quotes and surnames",()=>{
 const r=handle({id:1,method:"tools/call",params:{name:"review_summary",arguments:{
  documentText:"SecretMarker  text\n(Omar, 2020)\n".repeat(60),guidelines:"No double spaces\nRequired field: PrivateName\nManual"
 }}})
 const text=r.result.content[0].text
 assert(!/SecretMarker|Omar|PrivateName/.test(text))
 const report=JSON.parse(text)
 assert.equal(report.findings.length,50);assert.equal(report.totalFindings,61)
 assert(report.truncated);assert.deepEqual(report.manual,[3])
})
test("MCP rejects invalid frames and recovers on the next line",()=>{
 const p=spawnSync(process.execPath,["server.js"],{input:'{\nnull\n'+"a".repeat(6200001)+'\n{"jsonrpc":"2.0","method":"ping","id":3}',encoding:"utf8"})
 assert.equal(p.status,0)
 const lines=p.stdout.trim().split("\n").map(s=>JSON.parse(s))
 assert.deepEqual(lines.map(x=>x.error?.code||x.id),[-32700,-32600,-32600,3])
})
