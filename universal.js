const {audit,compareFields}=require("./core"),example=require("./profiles"),assert=require("node:assert/strict"),lens=require("./lens")
let tp=0,fp=0,tn=0,fn=0,evidence=0
const docs=new Set()
for(let i=0;i<10;i++)for(const id of [false,true])for(let variant=0;variant<6;variant++){
 const p=example(i,id),missing=variant===1||variant===5,forbidden=variant===2||variant===5,long=variant===3,spaces=variant===4||variant===5
 const doc=[p.name,p.field+": "+(2020+variant),"1. "+p.first,missing?"":p.second,forbidden?(id?"Draf":"Draft"):"",long?"data ".repeat(501):spaces?"A  B":"A B"].join("\n")
 docs.add(doc)
 const result=audit(doc,p.rules,id?"id":"en")
 assert.equal(result.checked.length,5)
 const expected=[false,missing,forbidden,long,spaces]
 expected.forEach((bad,n)=>{
 const issue=result.results.find(t=>t.ruleLine===n+1)
 if(issue){bad?tp++:fp++;if(issue.location&&issue.evidence&&issue.action&&issue.rule)evidence++}
 else bad?fn++:tn++
 })
}
const precision=tp/(tp+fp),recall=tp/(tp+fn),f1=2*precision*recall/(precision+recall)
console.log({documents:docs.size,decisions:tp+fp+tn+fn,tp,fp,tn,fn,precision,recall,f1,evidence})
assert(docs.size===120&&precision>=.95&&recall>=.90&&f1>=.92&&evidence===tp+fp)
const a="ID: 001\nCurrency: EUR\nTerm: 1\nTerm: 2",b="ID: 01\nCurrency: EUR\nTerm: 1"
assert.deepEqual(compareFields(a,b,"ID,Currency,Term,Name").map(x=>x.status),["different","match","ambiguous","missing"])
assert.equal(require("./server")({id:4,method:"tools/call",params:{name:"compare_documents",arguments:{left:a,right:b,labels:"ID"}}}).result.content[0].text.includes("different"),true)
assert.equal(lens.extract(["Required: Scope\nMaximum 300 words\nThe applicant must sign."]).filter(t=>t.rule).length,2)
assert.equal(audit("Total budget: IDR 100\nTotal budget: IDR 300","Consistent budget","en").results[0].code,"BUDGET")
assert.equal(audit("one two three","Title maximum 2 words\nMinimum 4 words","en").results.length,2)
if(process.argv.includes("--public"))(async()=>{
 for(const n of [8259,9111,9110]){
 const r=await fetch("https://www.rfc-editor.org/rfc/rfc"+n+".txt")
 assert(r.ok)
 const text=await r.text(),rules="Required: Abstract\nRequired: Security Considerations\nForbidden: Draft"
 if(text.length>500000){assert.throws(()=>audit(text,rules));console.log(n,text.length,"over limit");continue}
 const report=audit(text,rules,"en")
 console.log(n,text.length,report.checked.length,report.results)
 }
})()
