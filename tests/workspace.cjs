"use strict"
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict")
const test=require("node:test")
function workspace(lang){
 const html=fs.readFileSync(lang==="id"?"id.html":"index.html","utf8")
 const nodes={},downloads=[],calls=[]
 function node(){
  return {dataset:{},value:"",defaultValue:"",textContent:"",children:[],
   replaceChildren(){this.children=[]},append(...args){this.children.push(...args)},
   dispatchEvent(e){this["on"+e.type]?.()},click(){if(this.download)downloads.push(this.href);else this.onclick()},
   add(){}}
 }
 for(const m of html.matchAll(/\bid="?([a-zA-Z]+)"?/g)){
  assert(!nodes[m[1]],"duplicate id "+m[1])
  nodes[m[1]]=node()
 }
 nodes.rules.value=nodes.rules.defaultValue=html.split("id=rules>")[1].split("</textarea>")[0]
 nodes.profile.value="3"
 const context=vm.createContext({
  document:{documentElement:{lang},getElementById:id=>{assert(nodes[id],id);return nodes[id]},createElement:node},
  window:{addEventListener(){}},Option:class{},Event,confirm:()=>true,alert:s=>assert.fail(s),
  Blob,URL:{createObjectURL:b=>b},setTimeout(){},TextDecoder,TextEncoder,AbortController,AbortSignal,
  fetch:async(url,opts)=>{calls.push({url,opts});return Response.json({choices:[{message:{content:"mock"}}]})}
 })
 for(const src of html.matchAll(/<script src="([^"]+)"/g))
  vm.runInContext(fs.readFileSync(src[1],"utf8"),context,{filename:src[1]})
 const read=(key,data)=>nodes[key].onchange({target:{files:[{name:"f.txt",size:42,arrayBuffer:async()=>typeof data==="string"?Buffer.from(data):await data}]}})
 const fill=(id,s)=>{nodes[id].value=s;nodes[id].oninput()}
 return {e:nodes,read,fill,downloads,calls,context}
}
for(const lang of ["en","id"]){
 test(lang+" complete local workflow and export invalidation",async()=>{
  const {e,fill,read,downloads,calls}=workspace(lang)
  e.demo.click();assert.equal(e.findings.children.length,4)
  e.fix.click();assert.equal(e.findings.children.length,3)
  e.undo.click();assert.equal(e.findings.children.length,4)
  e.load.click();e.compare.click();assert.match(e.diff.textContent,/different|berbeda/)
  const old=e.other.value
  await read("second","  ");assert.equal(e.other.value,old)
  await read("file","ID: 10\nResults\nScope\n(Lee, 2020)")
  await read("second","ID: 11")
  await read("guide","Order: Scope > Results\nRequired field: ID")
  fill("fields","ID")
  e.run.click();e.cite.click();e.compare.click();e.save.click();e.brief.click()
  const full=JSON.parse(await downloads[0].text())
  assert.equal(full.comparison[0].status,"different")
  assert.equal(full.citations.found,1)
  assert.equal(full.results[0].code,"ORDER")
  assert.doesNotMatch(await downloads[1].text(),/Results|Scope|Lee|ID: 10/)
  fill("doc","other");assert(e.save.disabled);assert.equal(e.diff.textContent,"")
  assert.equal(calls.length,0)
 })
 test(lang+" late reads cannot replace an edit, a newer file or a cleared session",async()=>{
  const {e,read,fill}=workspace(lang)
  for(const [id,target] of [["file","doc"],["second","other"],["guide","rules"]]){
   for(const action of ["edit","import","clear"]){
    let finish
    const pending=read(id,new Promise(r=>finish=r))
    if(action==="edit")fill(target,"new")
    if(action==="import")await read(id,"Required: New")
    if(action==="clear")e.clear.click()
    const expected=e[target].value
    finish(Buffer.from("Required: Stale"))
    await pending
    assert.equal(e[target].value,expected)
   }
  }
 })
 test(lang+" preview, revoke and send only after explicit action",async()=>{
  const {e,read,fill,calls,context}=workspace(lang)
  await read("guide","Required: Scope")
  fill("doc","Private 10.1234/abc")
  fill("query","Scope")
  e.ask.click();e.key.value="test"
  assert.match(e.payload.textContent,/Scope/)
  fill("query","Scope revision");assert.equal(e.key.value,"");assert(e.confirmBox.hidden)
  e.doi.click();assert.equal(e.payload.textContent,"10.1234/abc");e.cancel.click()
  assert.equal(calls.length,0)
  e.ask.click();e.key.value="test";await e.send.onclick()
  assert.equal(calls.length,1);assert.equal(e.key.value,"")
  assert.doesNotMatch(calls[0].opts.body,/Private/)
  assert.equal(e.answer.textContent,"mock")
  let finish
  context.fetch=()=>new Promise(r=>finish=r)
  e.ask.click();e.key.value="test";const late=e.send.onclick()
  e.clear.click();finish(Response.json({choices:[{message:{content:"stale"}}]}));await late
  assert.equal(e.answer.textContent,"");assert.equal(e.payload.textContent,"")
 })
}
