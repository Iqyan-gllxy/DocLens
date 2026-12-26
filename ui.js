const en=typeof document.documentElement!=="undefined"&&document.documentElement.lang==="en"
const $=id=>document.getElementById(id),doc=$("doc"),rules=$("rules"),out=$("out")
let report,backup
function reset(){$('diff').textContent='';out.replaceChildren();report=null;$("fix").disabled=$("save").disabled=$("undo").disabled=true}
doc.oninput=rules.oninput=reset
$("demo").onclick=()=>{
 if(doc.value&&!confirm(en?"Replace the current text?":"Ganti naskah di editor dengan contoh?"))return
 reset();rules.value=rules.defaultValue
 doc.value=en?"Cover\nPackaging study\nIntroduction\nWe  tested two designs.\nTotal budget: IDR 2000\nTotal budget: IDR 3000":"Sampul\nRiset kemasan\nBAB I Pendahuluan\nKami  menguji dua desain.\nTotal anggaran: Rp2.500.000\nRAB\nTotal anggaran: Rp2.750.000";run()
}
function run(){$("diff").textContent="";
 out.replaceChildren()
 try{report=audit(doc.value,rules.value,en?'en':'id')}catch(e){reset();out.textContent=e.message;return}
 const {words,checked,unknown,results}=report
 out.textContent=en?words+" words · "+checked.length+" rules checked · "+results.length+" findings · "+unknown.length+" for manual review":words+" kata  •  "+checked.length+" aturan diperiksa  •  "+results.length+" temuan  •  "+unknown.length+" perlu tinjauan manual"
 for(const t of [...unknown,...results]){
 const a=document.createElement("article"),h=document.createElement("strong")
 h.textContent=(en?"Rule ":"Aturan ")+t.ruleLine+" · "+t.rule
 a.append(h,"\n"+(t.reason||[t.location,t.evidence,t.action].join("\n")));out.append(a)
 }
 $("save").disabled=false;$("fix").disabled=!results.some(t=>t.code==="SPACE")
}
$("run").onclick=run
$("fix").onclick=()=>{backup=doc.value;doc.value=fixSpaces(backup);$("undo").disabled=false;run()}
$("undo").onclick=()=>{doc.value=backup;reset();run()}
$("save").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));a.download="DocLens.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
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
 return Array.from(tree.getElementsByTagNameNS("*","p"),para=>Array.from(para.getElementsByTagNameNS("*","t"),t=>t.textContent).join("")).join("\n")
 }
 p+=46+u(p+28)+u(p+30)+u(p+32)
 }
 throw Error("Tidak bisa membaca DOCX. Tempel teks secara manual.")
}

