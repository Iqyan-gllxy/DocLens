"use strict"
const en=document.documentElement?.lang==="en"
const tr=(english,indonesian)=>en?english:indonesian
const $=id=>document.getElementById(id),doc=$("doc"),rules=$("rules"),out=$("out")
let report,backup,citationReport,comparison,shown
function toggleExports(){
 const empty=!report&&!citationReport&&!comparison
 $("save").disabled=$("brief").disabled=empty
}
function counts(){
 $("count").textContent=doc.value.length+tr(" characters"," karakter")
 $("ruleCount").textContent=rules.value.split(/\r\n?|\n/).filter(x=>x.trim()).length+" / 100"
}
function clearAudit(){
 $("findings").replaceChildren()
 out.textContent=""
 report=backup=null
 $("fix").disabled=$("undo").disabled=true
 counts()
 toggleExports()
}
function clearComparison(){
 comparison=null
 $("diff").textContent=""
 toggleExports()
}
function reset(){
 citationReport=null
 $("extra").textContent=""
 clearComparison()
 clearAudit()
}
function sample(text,guide,b="",fields=""){
 if((doc.value||$("other").value||rules.value!==rules.defaultValue||$("summary").dataset?.loaded) &&
  !confirm(tr("Replace both documents and rules?","Ganti kedua naskah dan aturan?")))return
 if(typeof clearImports==="function")clearImports()
 doc.value=text
 rules.value=guide
 $("other").value=b
 $("fields").value=fields
 reset()
 run()
}
$("demo").onclick=()=>sample(tr("Cover\nPackaging study\nIntroduction\nWe  tested two designs.\nTotal budget: IDR 2000\nTotal budget: IDR 3000",
 "Sampul\nRiset kemasan\nBAB I Pendahuluan\nKami  menguji dua desain.\nTotal anggaran: Rp2.500.000\nRAB\nTotal anggaran: Rp2.750.000"),rules.defaultValue)
function renderMore(){
 const panel=$("findings")
 const rows=[...report.unknown,...report.results]
 for(const t of rows.slice(shown,shown+50)){
  const a=document.createElement("article"),h=document.createElement("strong")
  h.textContent=tr("Rule ","Aturan ")+t.ruleLine+" · "+t.rule
  if(t.reason)a.className="manual"
  a.append(h,"\n"+(t.reason?(t.reason+(t.lines?" · "+t.lines.join(", "):"")):[t.location,t.evidence,t.action].join("\n")))
  const line=t.line||t.lines?.[0]
  if(line){
   const button=document.createElement("button")
   button.textContent=tr("Show line ","Lihat baris ")+line
   button.onclick=()=>{
    const lines=doc.value.split("\n")
    const offset=lines.slice(0,line-1).reduce((n,s)=>n+s.length+1,0)
    doc.focus()
    doc.setSelectionRange(offset,offset+lines[line-1].length)
    doc.scrollIntoView({block:"center"})
   }
   a.append(button)
  }
  panel.append(a)
 }
 shown+=50
 if(shown<rows.length){
  const more=document.createElement("button")
  more.textContent=tr("Show more","Lihat lainnya")
  more.onclick=()=>{more.remove();renderMore()}
  panel.append(more)
 }
}
function run(){
 $("findings").replaceChildren()
 try{report=audit(doc.value,rules.value,en?"en":"id")}catch(e){
  clearAudit()
  out.textContent=e.message
  return
 }
 const {words,checked,unknown,results,totalFindings,duplicates,truncated}=report
 out.textContent=[words+tr(" words"," kata"),checked.length+tr(" rules checked"," aturan diperiksa"),
  totalFindings+tr(" findings"," temuan"),unknown.length+tr(" for manual review"," tinjauan manual"),
  duplicates.length+tr(" duplicates skipped"," duplikat dilewati")].join(" · ")
 if(truncated)out.textContent+=tr(" · Partial evidence. Review in smaller batches."," · Bukti terbatas. Periksa per bagian.")
 shown=0
 renderMore()
 toggleExports()
 $("fix").disabled=!results.some(t=>t.code==="SPACE")
}
$("run").onclick=run
function changeText(value){
 doc.value=value
 doc.dispatchEvent?.(new Event("input"))
 run()
}
$("fix").onclick=()=>{
 const original=doc.value
 changeText(fixSpaces(original))
 backup=original
 $("undo").disabled=false
}
$("undo").onclick=()=>{
 const original=backup
 reset()
 changeText(original)
}
function download(content,type,name){
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([content],{type}))
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$("save").onclick=()=>download(JSON.stringify({...report,auditPerformed:!!report,citations:citationReport,comparison},null,2),"application/json","DocLens.json")
$("brief").onclick=()=>{
 const lines=["DocLens · "+tr("Review summary","Ringkasan audit")]
 if(report){
  lines.push(out.textContent)
  for(const t of report.unknown)lines.push(tr("Rule ","Aturan ")+t.ruleLine+" · "+tr("Manual review","Tinjau manual"))
  for(const t of report.results)lines.push(tr("Rule ","Aturan ")+t.ruleLine+" · "+t.code+" · "+t.location)
 }
 if(citationReport)lines.push(tr("Citation flags","Catatan sitasi")+" · "+citationReport.issues.length)
 if(comparison)comparison.forEach((r,i)=>lines.push(tr("Field ","Kolom ")+(i+1)+" · "+r.status))
 download(lines.join("\n"),"text/plain;charset=utf-8","DocLens.txt")
}
async function wordText(buf){
 const v=new DataView(buf),u=i=>v.getUint16(i,true),d=i=>v.getUint32(i,true)
 let i=v.byteLength-22
 while(i>=0&&d(i)!==0x06054b50)i--
 if(i<0)throw Error("Arsip DOCX tidak valid")
 let p=d(i+16)
 for(let n=0;n<u(i+10);n++){
 if(d(p)!==0x02014b50)break
 const name=new TextDecoder().decode(new Uint8Array(buf,p+46,u(p+28)))
 if(name==="word/document.xml"){
 const l=d(p+42),start=l+30+u(l+26)+u(l+28),method=u(p+10)
 if(![0,8].includes(method)||d(p+24)>12000000||u(p+8)&1)break
 let stream=new Blob([buf.slice(start,start+d(p+20))]).stream()
 if(method===8)stream=stream.pipeThrough(new DecompressionStream("deflate-raw"))
 const chunks=[];let size=0
 for await(const chunk of stream){size+=chunk.length;if(size>12000000)throw Error("DOCX terlalu besar");chunks.push(chunk)}
 const xml=await new Blob(chunks).text()
 if(/<!DOCTYPE/i.test(xml))break
 const tree=new DOMParser().parseFromString(xml,"application/xml")
 if(tree.querySelector("parsererror"))break
 return Array.from(tree.getElementsByTagNameNS("*","p"),para=>Array.from(para.getElementsByTagNameNS("*","*"),t=>t.localName==="t"?t.textContent:t.localName==="tab"?"\t":["br","cr"].includes(t.localName)?"\n":"").join("")).join("\n")
 }
 p+=46+u(p+28)+u(p+30)+u(p+32)
 }
 throw Error("Tidak bisa membaca DOCX. Tempel teks secara manual.")
}

