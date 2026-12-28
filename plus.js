let pages=[]
async function readPages(f){
 if(!f||f.size>20000000||!/\.(md|txt|docx|pdf)$/i.test(f.name))throw Error((en?"Choose TXT, MD, PDF or DOCX up to 20 MB.":"Pilih TXT, MD, PDF atau DOCX maks. 20 MB."))
 if(/\.pdf$/i.test(f.name))return Lens.pdf(new Uint8Array(await f.arrayBuffer()))
 return [/\.docx$/i.test(f.name)?await wordText(await f.arrayBuffer()):await f.text()]
}
for(const id of ["file","guide"])$(id).onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=""
 const status=id==="guide"?$("summary"):$("extra")
 status.textContent=(en?"Reading…":"Membaca…")
 try{
 const p=await readPages(f),s=p.join("\n")
 if(!s.trim())throw Error((en?"No text found":"Tidak ada teks"))
 if(id==="guide"){
 const rows=Lens.extract(p),auto=rows.filter(x=>x.rule)
 pages=p
 rules.value=[...new Set(auto.map(x=>x.rule))].join("\n")
 $("quotes").textContent=rows.map(x=>(en?"Page ":"Hlm. ")+x.page+" · "+x.quote+(x.rule?" → "+x.rule:(en?" · manual review":" · tinjau manual"))).join("\n\n")
 $("answer").textContent=""
 status.textContent=en?p.length+" pages · "+rows.length+" candidate lines · "+auto.length+" pattern matches. Review scope before auditing.":p.length+" halaman • "+rows.length+" kandidat • "+auto.length+" cocok pola. Cek ulang aturan dan cakupan. Judul = baris pertama. Pilih pedoman satu skema."
 }else{
 if(doc.value&&!confirm((en?"Replace the current document?":"Ganti naskah di editor?"))){status.textContent=(en?"Cancelled":"Dibatalkan");return}
 doc.value=s;status.textContent=(en?"Text loaded. Check reading order and line breaks.":"Teks dimuat. Periksa urutan dan pemisah baris.")
 }
 reset()
 }catch(err){status.textContent=(en?"Read failed. Previous data retained. ":"Gagal membaca. Data sebelumnya tetap dipakai. ")+err.message}
}
$("ask").onclick=async()=>{
 const key=$("key").value.trim();$("key").value=""
 try{if(!key||!pages.length)throw Error((en?"Select a guideline file and enter an API key.":"Pilih pedoman dan isi kunci API."))
 $("answer").textContent=(en?"Waiting for a response…":"Menunggu jawaban…")
 $("answer").textContent=await Lens.rag(pages,$("query").value,key)
 }catch(e){$("answer").textContent=e.message}
}
$("export").onclick=()=>{
 if(!doc.value.trim())return
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([Lens.docx(doc.value,fflate)],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}))
 a.download="Naskah-DocLens.docx";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$("cite").onclick=()=>{
 const r=Lens.citations(doc.value)
 $("extra").textContent=r.found+(en?" unique citations • ":" sitasi unik • ")+r.references+(en?" references parsed (author, year)\n":" referensi terbaca (pola Nama, Tahun)\n")+r.issues.map(t=>(en?"Line ":"Baris ")+t.line+" · "+t.key+" · "+(t.firstLine?(en?"Ambiguous author-year key":"Nama dan tahun ganda"):en?(t.message.startsWith("Referensi")?"Unmatched citation":"Unmatched reference"):t.message)).join("\n")
}
$("doi").onclick=async()=>{
 const text=doc.value
 $("extra").textContent=(en?"Checking up to 10 DOIs…":"Mengecek hingga 10 DOI…")
 const list=await Lens.doi(text)
 if(text===doc.value)$("extra").textContent=list.map(t=>t.id+" · "+(en?({"Tidak ditemukan di Crossref":"Not found in Crossref","Belum terverifikasi":"Unverified","Koneksi gagal":"Connection failed","Terdaftar":"Registered"}[t.title]||t.title):t.title)).join("\n")||(en?"No DOIs found.":"DOI tidak ditemukan.")
}
doc.addEventListener("input",()=>{$("extra").textContent=""})
