"use strict";
function clean(s){return s.normalize("NFKC").replace(/\s+/gu," ").trim().toLowerCase()}
function heading(s){return clean(s).replace(/^#{1,6} */,"").replace(/^(?:(?:bab|chapter) +)?(?:[ivxlcdm]+|\d+(?:\.\d+)*)(?:[.) :–—\-]+)(?=\S)/i,"").replace(/:$/,"").trim()}
function audit(documentText,guidelines,lang='id'){
 if(typeof documentText!=="string"||!documentText.trim()||documentText.length>500000||typeof guidelines!=="string"||!guidelines.trim()||guidelines.length>20000)throw Error("Enter a document and rules (500,000 and 20,000 character limits).")
 const lines=documentText.split(/\r\n?|\n/), results=[],unknown=[],checked=[];
 const words=documentText.match(/[\p{L}\p{N}]+(?:[-'.,][\p{L}\p{N}]+)*/gu)||[];
 const heads=new Set(lines.map(heading));
 const totals=[],unread=[];
 lines.forEach((s,i)=>{
 let m=clean(s).match(/^(?:total (?:anggaran|biaya)|jumlah anggaran|total rab|total budget)\s*[:=]?\s*(?:rp\.?|idr)\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,00|,-)?\.?(?: \((?:estimasi|perkiraan)\))?$/);
 if(!m&&/^(?:total (?:anggaran|biaya)|jumlah anggaran|total rab|total budget)\s*(?:[:=]|rp|idr)/.test(clean(s)))unread.push(i+1)
 if(m)totals.push({amount:BigInt(m[1].replaceAll(".","")).toString(),line:i+1,quote:s.trim()})
 });
 guidelines.split(/\r\n?|\n/).forEach((raw,n)=>{
 let rule=clean(raw).replace(/^[-•] +/,"").replace(/\.$/,"");
 if(!rule)return;rule=canonical(rule);
 const source={rule:raw.trim(),ruleLine:n+1};
 function add(code,location,evidence,action){results.push({...source,code,location,evidence,action})}
 let m;
 if(m=rule.match(/^(?:(?:bagian|bab|judul) )?(wajib|dilarang|tidak boleh)(?: ada)? *: *(.+)$/)){
 let target=heading(m[2]),must=m[1]==="wajib";
 if(!target)return unknown.push({...source,reason:"Judul kosong"});
 if(must&&!heads.has(target))add("MISSING","Seluruh dokumen","Judul persis tidak ditemukan: "+m[2]+" ("+lines.length+" baris diperiksa)","Cek penamaan atau tambahkan bagian ini.")
 if(!must&&heads.has(target)){let i=lines.findIndex(s=>heading(s)===target);add("FORBIDDEN","Baris "+(i+1),lines[i],"Periksa apakah bagian ini perlu dihapus.")}
 }else if(m=rule.match(/^(?:(?:jumlah kata|dokumen) *:? *)?(maksimal|maksimum|minimal|minimum) *:? *(\d{1,6}) kata$/)){
 if(m[1].startsWith("ma")?words.length>+m[2]:words.length<+m[2])add("WORDS","Seluruh dokumen",words.length+" kata termasuk judul, batas "+m[2],m[1].startsWith("ma")?"Ringkas isi.":"Lengkapi isi.")
 }else if(/^(?:total )?anggaran (?:harus )?konsisten$/.test(rule)){
 if(unread.length)unknown.push({...source,reason:"Nominal tidak terbaca",lines:unread});
 if(unread.length&&new Set(totals.map(t=>t.amount)).size<2)return;
 if(totals.length<2)return unknown.push({...source,reason:"Butuh minimal dua baris Total anggaran: Rp1.000"})
 if(new Set(totals.map(t=>t.amount)).size>1)add("BUDGET",totals.map(t=>"Baris "+t.line).join(", "),totals.map(t=>t.quote).join(" ↔ "),"Cocokkan dengan RAB asli sebelum mengubah angka.")
 }else if(m=rule.match(/^judul maksimal (\d+) kata$/)){
 const i=lines.findIndex(s=>s.trim()),count=lines[i].trim().split(/\s+/).length
 if(count>Number(m[1]))add("TITLE","Baris "+(i+1),lines[i],"Ringkas judul menjadi "+m[1]+" kata.")
 }else if(rule==="tanpa spasi ganda"){
 lines.forEach((s,i)=>{if(/\S {2,}\S/.test(s))add("SPACE","Baris "+(i+1),s,"Ganti spasi ganda di antara kata dengan satu spasi.")})
 }else return unknown.push({...source,reason:"Aturan belum dikenali. Tinjau manual."});
 if(!unknown.some(t=>t.ruleLine===n+1))checked.push(source)
 });
 return {words:words.length,checked,unknown:lang==='en'?unknown.map(english):unknown,results:lang==='en'?results.map(english):results}
}
function fixSpaces(s){return s.replace(/(?<=\S) {2,}(?=\S)/g," ")}



function canonical(raw){
 return raw.replace(/^required(?: section)?\s*:/i,"wajib:")
 .replace(/^forbidden(?: section)?\s*:/i,"dilarang:")
 .replace(/^(?:document )?(maximum|minimum|max|min)\s*:?\s*(\d+) words?$/i,(_,op,n)=>(/^ma/i.test(op)?"maksimal ":"minimal ")+n+" kata")
 .replace(/^title (?:maximum|max)\s*:?\s*(\d+) words?$/i,"judul maksimal $1 kata")
 .replace(/^no double spaces$/i,"tanpa spasi ganda")
 .replace(/^consistent budget$/i,"anggaran konsisten")
}
function compareFields(a,b,labels){
 if(!a.trim()||!b.trim()||a.length>500000||b.length>500000)throw Error("Provide two documents up to 500,000 characters each.")
 const keys=[...new Set(labels.split(/[\n,]/).map(clean).filter(Boolean))]
 if(!keys.length||keys.length>40)throw Error("Choose 1 to 40 field labels.")
 function fields(s){
 const map=new Map()
 s.split(/\r\n?|\n/).forEach((line,i)=>{
 const j=line.indexOf(":")
 if(j<1)return
 const k=clean(line.slice(0,j))
 if(!keys.includes(k))return
 if(!map.has(k))map.set(k,[])
 map.get(k).push({line:i+1,value:line.slice(j+1).trim()})
 })
 return map
 }
 const x=fields(a),y=fields(b)
 return keys.map(label=>{
 const left=x.get(label)||[],right=y.get(label)||[]
 const status=!left.length||!right.length?"missing":left.length!==1||right.length!==1?"ambiguous":!left[0].value||!right[0].value?"missing":left[0].value===right[0].value?"match":"different"
 return {label,status,left,right}
 })
}
function english(t){
 if(t.reason)return {...t,reason:t.lines?"Unparsed total on line(s) "+t.lines.join(", ")+". Verify manually.":t.code==="BUDGET"||t.reason.startsWith("Butuh")?"Provide two labeled IDR totals.":"Unsupported rule. Review manually."}
 const messages={MISSING:"Check the heading or add the required section.",FORBIDDEN:"Review this section for removal.",SPACE:"Replace repeated spaces between words.",TITLE:"Shorten the title to the specified limit.",WORDS:"Adjust the length to meet the word limit.",BUDGET:"Verify the totals against the original budget."}
 return {...t,location:t.location.replaceAll("Baris ","Line ").replace("Seluruh dokumen","Entire document"),evidence:t.code==="MISSING"?t.evidence.replace("Judul persis tidak ditemukan: ","Heading not found: ").replace("baris diperiksa","lines searched"):t.code==="WORDS"?t.evidence.replace("kata termasuk judul, batas","words including headings, limit"):t.evidence,action:messages[t.code]}
}


function citations(text){
 const lines=text.split(/\r\n?|\n/),idx=lines.findIndex(l=>/^(?:#+\s*)?(daftar pustaka|references|bibliografi)\s*:?$/i.test(l.trim()))
 const refs=new Map(),used=new Set(),issues=[]
 if(idx>=0)lines.slice(idx+1).forEach((s,i)=>{
 const m=s.trim().match(/^([\p{L}'-]+)(?=[\s,.(]).{0,140}?\b((?:19|20)\d{2}[a-z]?)\b/iu)
 if(m){const key=(m[1]+" "+m[2]).toLowerCase(),line=idx+i+2
 if(refs.has(key))issues.push({line,key,firstLine:refs.get(key),message:"Ambiguous author-year key"})
 else refs.set(key,line)}
 })
 lines.slice(0,idx<0?lines.length:idx).forEach((s,i)=>{
 for(const m of s.matchAll(/(?:\(|;\s*)([\p{L}'-]+)(?: et al\.| dkk\.)?,\s*((?:19|20)\d{2}[a-z]?)(?=[;)])/giu)){
 const k=(m[1]+" "+m[2]).toLowerCase();used.add(k)
 if(!refs.has(k))issues.push({line:i+1,key:k,message:"Referensi belum cocok"})
 }
 })
 for(const [key,line] of refs)if(!used.has(key))issues.push({line,key,message:"Sitasi belum cocok"})
 return {issues,found:used.size,references:refs.size}
}
