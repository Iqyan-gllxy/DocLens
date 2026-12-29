"use strict"
const initialSummary=$("summary").textContent
const targets={file:"doc",guide:"rules",second:"other"}
const statuses={file:"fileStatus",guide:"summary",second:"secondStatus"}
const revisions={file:0,guide:0,second:0}
let pages=[],preview=null,request=null
function closePreview(){
 request?.abort()
 request=null
 preview=null
 $("confirmBox").hidden=true
 $("payload").textContent=$("key").value=$("answer").textContent=""
 $("send").disabled=false
}
function cancelRead(id){
 revisions[id]++
 $(id).value=""
 $(statuses[id]).textContent=id==="guide"?(pages.length?tr("Guide loaded. Review each rule.","Pedoman dimuat. Periksa setiap aturan."):initialSummary):""
}
function clearImports(){
 closePreview()
 pages=[]
 for(const id of Object.keys(targets))cancelRead(id)
 $("quotes").textContent=""
 delete $("summary").dataset.loaded
 $("sources").hidden=true
 $("query").value=$("query").defaultValue
 $("network").open=$("sources").open=false
}
function clearSession(){
 clearImports()
 doc.value=rules.value=$("other").value=$("fields").value=""
 reset()
}
$("clear").onclick=()=>{
 if(confirm(tr("Clear both documents, guidelines, API key and results?","Bersihkan kedua naskah, pedoman, kunci API, dan hasil?")))clearSession()
}
$("lang").onclick=e=>{
 if((doc.value||$("other").value||pages.length||rules.value!==rules.defaultValue) &&
 !confirm(tr("Switching languages clears the editor. Continue?","Ganti bahasa akan membersihkan editor. Lanjutkan?")))e.preventDefault()
}
window.addEventListener("pagehide",clearSession)
doc.oninput=()=>{cancelRead("file");closePreview();reset()}
rules.oninput=()=>{cancelRead("guide");clearAudit()}
$("other").oninput=()=>{cancelRead("second");clearComparison()}
$("fields").oninput=clearComparison
$("query").oninput=closePreview
async function readPages(f){
 if(!f||f.size>20000000||!(/\.(md|txt|docx|pdf)$/i.test(f.name)))
  throw Error(tr("Choose TXT, MD, PDF or DOCX up to 20 MB.","Pilih TXT, MD, PDF atau DOCX maks. 20 MB."))
 const buf=await f.arrayBuffer()
 if(/\.pdf$/i.test(f.name))return Lens.pdf(new Uint8Array(buf))
 if(/\.docx$/i.test(f.name))return [await wordText(buf)]
 const text=new TextDecoder("utf-8",{fatal:true}).decode(buf)
 if(text.includes("\0"))throw Error(tr("Use UTF-8 text.","Gunakan teks UTF-8."))
 return [text]
}
function loadGuide(p){
 const rows=Lens.extract(p),auto=[...new Set(rows.map(r=>r.rule).filter(Boolean))]
 const list=auto.join("\n")
 if(list.length>20000||auto.length>100)throw Error(tr("Split this guide into smaller sections.","Pisahkan pedoman menjadi bagian lebih kecil."))
 if(rules.value.trim()&&(rules.value!==rules.defaultValue||pages.length||!list)&&
 !confirm(tr("Replace rules with "+auto.length+" detected rules?","Ganti aturan dengan "+auto.length+" aturan terdeteksi?")))return false
 closePreview()
 pages=p
 rules.value=list
 $("quotes").textContent=rows.slice(0,500).map(x=>tr("Page ","Hlm. ")+x.page+" · "+x.line+" · "+x.quote+" → "+(x.rule||tr("manual review","tinjau manual"))).join("\n\n")
 $("sources").hidden=!rows.length
 $("summary").dataset.loaded="true"
 $("summary").textContent=p.length+tr(" pages"," halaman")+" · "+auto.length+tr(" unique rules"," aturan unik")+" · "+rows.filter(x=>!x.rule).length+
 tr(" manual candidates. Verify scope and missed rules."," kandidat manual. Periksa cakupan dan aturan yang terlewat.")+
 (rows.length>500?tr(" Showing first 500."," Hanya 500 pertama."):"")
 clearAudit()
 return true
}
for(const [id,target] of Object.entries(targets))$(id).onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 e.target.value=""
 const current=++revisions[id],status=$(statuses[id])
 status.textContent=tr("Reading…","Membaca…")
 try{
  const p=await readPages(f)
  if(current!==revisions[id])return
  const s=p.join("\n")
  if(!s.trim())throw Error(tr("No text found.","Tidak ada teks."))
  if(s.length>500000)throw Error(tr("Limit 500,000 characters.","Batas 500.000 karakter."))
  if(id==="guide"){
   if(!loadGuide(p))cancelRead(id)
   return
  }
  if($(target).value&&!confirm(tr("Replace document ","Ganti naskah ")+(id==="file"?"A?":"B?"))){
   status.textContent=tr("Cancelled","Dibatalkan")
   return
  }
  $(target).value=s
  $(target).dispatchEvent(new Event("input"))
  status.textContent=tr("Loaded. Check reading order and line breaks.","Dimuat. Periksa urutan dan pemisah baris.")+
   (p.some(page=>!page.trim())?tr(" Some pages have no text."," Ada halaman tanpa teks."):"")
 }catch(err){
  if(current===revisions[id])status.textContent=tr("Read failed. Previous data retained. ","Gagal membaca. Data sebelumnya dipertahankan. ")+err.message
 }
}
$("export").onclick=()=>{
 if(!doc.value.trim()||doc.value.length>500000)return alert(tr("Enter 1–500,000 characters.","Masukkan 1–500.000 karakter."))
 download(Lens.docx(doc.value,fflate),"application/vnd.openxmlformats-officedocument.wordprocessingml.document","Naskah-DocLens.docx")
}
$("cite").onclick=()=>{
 if(!doc.value.trim()||doc.value.length>500000)return alert(tr("Enter 1–500,000 characters.","Masukkan 1–500.000 karakter."))
 const r=citationReport=Lens.citations(doc.value)
 const names={"Unmatched citation":"Sitasi tanpa referensi","Unmatched reference":"Referensi tanpa sitasi","Ambiguous author-year key":"Nama dan tahun ganda"}
 $("extra").textContent=r.found+tr(" unique citations · "," sitasi unik · ")+r.references+tr(" references. Author-year only."," referensi. Hanya pola nama-tahun.")+
 (r.hasBibliography?"":tr(" No bibliography heading detected."," Judul daftar pustaka tidak terdeteksi."))+"\n"+
 r.issues.slice(0,100).map(t=>{
  const message=t.firstLine?"Ambiguous author-year key":t.message.startsWith("Referensi")?"Unmatched citation":"Unmatched reference"
  return tr("Line ","Baris ")+t.line+" · "+t.key+" · "+tr(message,names[message])
 }).join("\n")+(r.issues.length>100?tr("\nFirst 100 shown. See JSON.","\n100 pertama ditampilkan. Lihat JSON."):"")
 toggleExports()
}
$("compare").onclick=()=>{
 clearComparison()
 try{
  comparison=compareFields(doc.value,$("other").value,$("fields").value,en?"en":"id")
  const fmt=a=>(a.slice(0,20).map(t=>"#"+t.line+" "+t.value).join(" | ")+(a.length>20?" …":""))||"—"
  const names={match:"sama",different:"berbeda",missing:"hilang atau kosong",ambiguous:"ganda"}
  $("diff").textContent=comparison.map(t=>t.label+" · "+tr(t.status,names[t.status])+"\nA "+fmt(t.left)+"\nB "+fmt(t.right)).join("\n\n")
  toggleExports()
 }catch(e){$("diff").textContent=e.message}
}
function prepare(kind){
 closePreview()
 const ai=kind==="ai",question=$("query").value.trim()
 try{
  if(ai&&!pages.length)throw Error(tr("Import guidelines first.","Impor pedoman dahulu."))
  const parts=ai?Lens.retrieve(pages,question):Lens.doiIds(doc.value)
  if(!parts.length)throw Error(ai?tr("No relevant excerpts.","Tidak ada kutipan relevan."):tr("No DOIs found.","DOI tidak ditemukan."))
  preview={ai,question}
  $("keyLabel").hidden=!ai
  $("send").textContent=ai?tr("Send to OpenAI","Kirim ke OpenAI"):tr("Send to Crossref","Kirim ke Crossref")
  $("payload").textContent=ai?question+"\n\n"+parts.map(x=>tr("Page ","Hlm. ")+x.page+"\n"+x.text).join("\n\n"):parts.join("\n")
  $("confirmBox").hidden=false
 }catch(e){$("answer").textContent=e.message}
}
$("ask").onclick=()=>prepare("ai")
$("doi").onclick=()=>prepare("doi")
$("cancel").onclick=closePreview
$("send").onclick=async()=>{
 if(!preview||request)return
 const {ai,question}=preview,key=$("key").value.trim()
 $("key").value=""
 if(ai&&!key){$("answer").textContent=tr("Enter your API key.","Isi kunci API.");return}
 const controller=request=new AbortController()
 $("send").disabled=true
 $("answer").textContent=tr("Waiting…","Menunggu…")
 let result
 try{
  if(ai)result=await Lens.rag(pages,question,key,controller.signal)
  else{
   const list=await Lens.doi(doc.value,controller.signal)
   const names={"Tidak ditemukan di Crossref":"Not found in Crossref","Belum terverifikasi":"Unverified","Koneksi gagal":"Connection failed","Terdaftar":"Registered"}
   result=list.map(t=>t.id+" · "+(en?names[t.title]||t.title:t.title)).join("\n")
  }
 }catch(e){result=tr("Request failed. ","Permintaan gagal. ")+e.message}
 if(request!==controller)return
 closePreview()
 $("answer").textContent=result
}
reset()
