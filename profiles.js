const profiles=[
 ["Research paper","Artikel ilmiah","Methods","Metode","Results","Hasil","Sample size","Ukuran sampel"],
 ["Business plan","Rencana bisnis","Market analysis","Analisis pasar","Revenue model","Model pendapatan","Project ID","Kode proyek"],
 ["Financial report","Laporan keuangan","Revenue","Pendapatan","Expenses","Beban","Currency","Mata uang"],
 ["Procurement","Pengadaan","Scope","Ruang lingkup","Deliverables","Luaran","Tender ID","Kode tender"],
 ["Contract","Kontrak","Parties","Para pihak","Term","Jangka waktu","Contract ID","Nomor kontrak"],
 ["Job description","Deskripsi pekerjaan","Responsibilities","Tanggung jawab","Qualifications","Kualifikasi","Job ID","Kode posisi"],
 ["Policy","Kebijakan","Purpose","Tujuan","Scope","Cakupan","Version","Versi"],
 ["Sustainability report","Laporan keberlanjutan","Emissions","Emisi","Methodology","Metodologi","Reporting year","Tahun laporan"],
 ["Technical guide","Dokumentasi teknis","Installation","Instalasi","Usage","Penggunaan","Version","Versi"],
 ["Scholarship essay","Esai beasiswa","Motivation","Motivasi","Study plan","Rencana studi","Program","Program"]
]
function example(i,id){
 const p=profiles[i],k=id?1:0
 return {name:p[k],first:p[k+2],second:p[k+4],field:p[k+6],rules:[p[k+2],p[k+4]].map(h=>(id?"Wajib: ":"Required: ")+h).concat(id?["Dilarang: Draf","Maksimal 500 kata","Tanpa spasi ganda"]:["Forbidden: Draft","Maximum 500 words","No double spaces"]).join("\n")}
}
if(typeof module!=="undefined")module.exports=example
else{
 const id=document.documentElement.lang==="id",sel=$("profile")
 profiles.forEach((p,i)=>sel.add(new Option(p[id?1:0],i)))
 function clearComparison(){$("diff").textContent=""}
 $("load").onclick=()=>{
 if(doc.value&&!confirm(id?"Ganti kedua teks dan aturan?":"Replace both texts and the rules?"))return
 const x=example(+sel.value,id)
 doc.value=[x.name,x.field+": 2026",x.first,id?"Contoh  pertama.":"First  example."].join("\n")
 $("other").value=x.field+": 2027"
 $("fields").value=x.field;rules.value=x.rules
 pages=[];$("summary").textContent=id?"Contoh fiktif":"Illustrative template only"
 $("quotes").textContent=$("answer").textContent=$("extra").textContent=""
 clearComparison();reset();run()
 }
 $("second").onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value="";clearComparison()
 try{$("other").value=(await readPages(f)).join("\n")}catch(err){$("other").value="";$("diff").textContent=err.message}
 }
 for(const el of [doc,$("other"),$("fields")])el.addEventListener("input",clearComparison)
 $("compare").onclick=()=>{
 try{
 const rows=compareFields(doc.value,$("other").value,$("fields").value)
 const fmt=a=>a.map(t=>"#"+t.line+" "+t.value).join(" | ")||"—"
 const names={match:"sama",different:"berbeda",missing:"tidak ada",ambiguous:"ganda"}
 $("diff").textContent=rows.map(t=>t.label+" · "+(id?names[t.status]:t.status)+"\nA "+fmt(t.left)+"\nB "+fmt(t.right)).join("\n\n")
 }catch(e){$("diff").textContent=e.message}
 }
}
