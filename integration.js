const assert=require("node:assert/strict"),fs=require("node:fs"),L=require("./lens"),zip=require("./vendor/fflate"),{audit}=require("./core")
async function test(){
 const sample=["Pengantar","Judul maksimal 2 kata\nWajib: Metode\nAbstrak maksimal 200 kata"]
 assert.equal(L.extract(sample).filter(x=>x.rule).length,2)
 assert.equal(audit("Judul lebih panjang","Judul maksimal 2 kata").results[0].code,"TITLE")
 assert.equal(L.retrieve(sample,"judul")[0].page,2)
 assert.equal(L.citations("Uji (Putra, 2020)\nDaftar Pustaka\nPutra, A. (2020)").issues.length,0)
 assert.equal(L.citations("Uji (Putra, 2020)\nDaftar Pustaka\nDewi (2021)").issues.length,2)
 const xml=zip.strFromU8(zip.unzipSync(L.docx("A & <B>",zip))["word/document.xml"])
 assert(xml.includes("A &amp; &lt;B&gt;"))
 const original=global.fetch
 global.fetch=async(url,opts)=>{assert(!opts.body.includes("Pengantar"));return Response.json({choices:[{message:{content:"OK"}}]})}
 assert.equal(await L.rag(sample,"judul","mock"),"OK")
 global.fetch=original
 console.log("Rules, retrieval, citations, DOCX and mock AI passed")
 if(process.argv[2]){
 global.DOMMatrix=class{}
 Uint8Array.prototype.toHex??=function(){return Buffer.from(this).toString("hex")}
 const pages=await L.pdf(new Uint8Array(fs.readFileSync(process.argv[2])))
 const rows=L.extract(pages)
 console.log({pages:pages.length,candidates:rows.length,recognized:rows.filter(r=>r.rule).length})
 }
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
