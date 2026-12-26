"use strict";
function clean(s){return s.normalize("NFKC").replace(/\s+/gu," ").trim().toLowerCase()}
function heading(s){return clean(s).replace(/^#{1,6} */,"").replace(/^(?:bab +)?(?:[ivxlcdm]+|\d+(?:\.\d+)*)(?:[.) :–—\-]+)(?=\S)/i,"").replace(/:$/,"").trim()}
function audit(documentText,guidelines){
 if(typeof documentText!=="string"||!documentText.trim()||documentText.length>500000||typeof guidelines!=="string"||!guidelines.trim()||guidelines.length>20000)throw Error("Isi dokumen dan pedoman. Batas 500.000 dan 20.000 karakter.")
 const lines=documentText.split(/\r?\n/), results=[],unknown=[],checked=[];
 const words=documentText.match(/[\p{L}\p{N}]+(?:[-'.,][\p{L}\p{N}]+)*/gu)||[];
 const heads=new Set(lines.map(heading));
 const totals=[];
 lines.forEach((s,i)=>{
 let m=clean(s).match(/^(?:total (?:anggaran|biaya)|jumlah anggaran|total rab)\s*[:=]?\s*rp\.?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,00|,-)?\.?(?: \((?:estimasi|perkiraan)\))?$/);
 if(m)totals.push({amount:BigInt(m[1].replaceAll(".","")).toString(),line:i+1,quote:s.trim()})
 });
 guidelines.split(/\r?\n/).forEach((raw,n)=>{
 const rule=clean(raw).replace(/^[-•] +/,"").replace(/\.$/,"");
 if(!rule)return;
 const source={rule:raw.trim(),ruleLine:n+1};
 function add(code,location,evidence,action){results.push({...source,code,location,evidence,action})}
 let m;
 if(m=rule.match(/^(?:(?:bagian|bab|judul) )?(wajib|dilarang|tidak boleh)(?: ada)? *: *(.+)$/)){
 let target=heading(m[2]),must=m[1]==="wajib";
 if(!target)return unknown.push(source);
 if(must&&!heads.has(target))add("MISSING","Seluruh dokumen","Judul persis tidak ditemukan: "+m[2]+" ("+lines.length+" baris diperiksa)","Cek penamaan atau tambahkan bagian ini.")
 if(!must&&heads.has(target)){let i=lines.findIndex(s=>heading(s)===target);add("FORBIDDEN","Baris "+(i+1),lines[i],"Periksa apakah bagian ini perlu dihapus.")}
 }else if(m=rule.match(/^(?:(?:jumlah kata|dokumen) *:? *)?(maksimal|maksimum|minimal|minimum) *:? *(\d{1,6}) kata$/)){
 if(m[1].startsWith("ma")?words.length>+m[2]:words.length<+m[2])add("WORDS","Seluruh dokumen",words.length+" kata termasuk judul, batas "+m[2],m[1].startsWith("ma")?"Ringkas isi.":"Lengkapi isi.")
 }else if(/^(?:total )?anggaran (?:harus )?konsisten$/.test(rule)){
 if(totals.length<2)return unknown.push({...source,reason:"Butuh minimal dua baris Total anggaran: Rp1.000"})
 if(new Set(totals.map(t=>t.amount)).size>1)add("BUDGET",totals.map(t=>"Baris "+t.line).join(", "),totals.map(t=>t.quote).join(" ↔ "),"Cocokkan dengan RAB asli sebelum mengubah angka.")
 }else if(m=rule.match(/^judul maksimal (\d+) kata$/)){
 const i=lines.findIndex(s=>s.trim()),count=lines[i].trim().split(/\s+/).length
 if(count>Number(m[1]))add("TITLE","Baris "+(i+1),lines[i],"Ringkas judul menjadi "+m[1]+" kata.")
 }else if(rule==="tanpa spasi ganda"){
 lines.forEach((s,i)=>{if(/\S {2,}\S/.test(s))add("SPACE","Baris "+(i+1),s,"Ganti spasi ganda di antara kata dengan satu spasi.")})
 }else return unknown.push({...source,reason:"Aturan belum dikenali. Tinjau manual."});
 checked.push(source)
 });
 return {words:words.length,checked,unknown,results}
}
function fixSpaces(s){return s.replace(/(?<=\S) {2,}(?=\S)/g," ")}
if(typeof module!=="undefined")module.exports={audit,fixSpaces}


