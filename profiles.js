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
else {
 const sel=$("profile")
 profiles.forEach((p,i)=>sel.add(new Option(p[en?0:1],i)))
 $("load").onclick=()=>{
  const x=example(+sel.value,!en)
  sample([x.name,x.field+": 2026",x.first,tr("First  example.","Contoh  pertama.")].join("\n"),
   x.rules,x.field+": 2027",x.field)
 }
}
