const {audit,fixSpaces}=require("./core"),assert=require("node:assert/strict")
const cases=[]
function group(rule,fail,pass){
 for(const [list,expected] of [[fail,true],[pass,false]])for(const text of list)cases.push({rule,text,expected})
}
group("Wajib: Metode",["Rencana\nHasil","Metodologi","metode dibahas nanti","Daftar Isi\nMetode .... 4","BAB I Latar belakang"],["METODE","2.1 Metode","BAB III: Metode","## Metode","Metode:","III. Metode","BAB 2 – Metode"])
group("Dilarang: Sampul",["Sampul","## SAMPUL","I. Sampul","1) Sampul","Sampul:"],["Tanpa sampul","Desain sampul","Sampul luar","Bab 1 Pendahuluan"])
group("Maksimal 3 kata",["satu dua tiga empat","A\nB\nC\nD","uji-coba ini sudah selesai","1.000 paket di desa"],["satu dua tiga","a  b","kata-kata ini","a,b,c"])
group("Minimal 2 kata",["tes","buku-buku","1.000"],["dua kata","Tabel\nHasil","satu  lagi"])
group("Tanpa spasi ganda",["A  B","uji   data","a\nb    c"],["  Inden","a b","akhir  ","a\tb"])
group("Anggaran konsisten",["Total anggaran: Rp5.000\nTotal RAB: Rp6.000","Jumlah anggaran = Rp 1500\nTotal biaya: Rp 1.600,00","Total biaya Rp1\nTotal biaya Rp2\nTotal biaya Rp1","Total anggaran: Rp1.000,-\nTotal anggaran: Rp2.000,-","Total RAB: Rp1.000 (estimasi)\nTotal RAB: Rp2.000"],["Total RAB: Rp1.000\nTotal biaya: Rp1000","Total anggaran: Rp 5.000,00\nTotal anggaran: Rp5.000"])
let tp=0,fp=0,tn=0,fn=0,evidence=0,skipped=0
for(const c of cases){
 const r=audit(c.text,c.rule),f=r.results[0]
 c.actual=!!f;c.manual=r.unknown.length>0;if(c.manual)skipped++
 if(f){if(c.expected)tp++;else fp++;if(f.rule===c.rule&&f.location&&f.evidence&&f.action)evidence++}
 else if(c.expected)fn++;else tn++
}
const scores={total:cases.length,tp,fp,tn,fn,skipped,precision:tp/(tp+fp),recall:tp/(tp+fn),evidence:evidence/(tp+fp)}
console.log(scores,cases.filter(c=>c.expected!==c.actual))
assert.equal(audit("Tes","Margin kiri 4 cm").unknown.length,1)
assert.equal(fixSpaces("  a  b\nc   d"),"  a b\nc d")
assert.throws(()=>audit("","Wajib: A"))
require("fs").writeFileSync("benchmark.json",JSON.stringify({scores,cases},null,2))
assert(scores.precision===1&&scores.recall===1&&scores.evidence===1&&skipped===0)
