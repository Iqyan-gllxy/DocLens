const fs=require("fs"),assert=require("node:assert/strict"),vm=require("node:vm")
const els={}
function element(){return {value:"",append(){},replaceChildren(){}}}
const document={getElementById:id=>els[id]??=element(),createElement:element}
vm.runInNewContext(fs.readFileSync("core.js","utf8")+"\n"+fs.readFileSync("ui.js","utf8"),{document})
els.rules.defaultValue=fs.readFileSync("id.html","utf8").split("id=rules>")[1].split("</textarea>")[0]
els.rules.value=els.rules.defaultValue
els.demo.onclick()
assert.match(els.out.textContent,/4 temuan/)
els.fix.onclick();assert.match(els.out.textContent,/3 temuan/)
els.undo.onclick();assert.match(els.out.textContent,/4 temuan/)
const handle=require("./server")
assert.equal(handle({method:"notifications/initialized"}),undefined)
assert.equal(handle({id:1,method:"tools/list"}).result.tools[0].name,"audit_document")
const r=handle({id:2,method:"tools/call",params:{name:"audit_document",arguments:{documentText:els.doc.value,guidelines:els.rules.value}}})
assert.deepEqual(JSON.parse(r.result.content[0].text).results.map(t=>t.code),["MISSING","FORBIDDEN","BUDGET","SPACE"])
console.log("UI simulation and MCP handler passed")
