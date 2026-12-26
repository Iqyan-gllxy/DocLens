const rows=JSON.parse(require("fs").readFileSync(process.argv[2],"utf8"))
if(!Array.isArray(rows)||!rows.length)throw Error("Data kosong")
for(const r of rows)if(!["manualMinutes","assistedMinutes","manualRevisions","assistedRevisions"].every(k=>Number.isFinite(r[k])&&r[k]>=0)||!Array.isArray(r.sus)||r.sus.length!==10||r.sus.some(x=>!Number.isInteger(x)||x<1||x>5))throw Error("Data tidak valid")
const mean=f=>rows.reduce((n,r)=>n+f(r),0)/rows.length
const reduction=(k,l)=>mean(r=>r[k])?100*(1-mean(r=>r[l])/mean(r=>r[k])):null
console.log({n:rows.length,timeSavedPercent:reduction("manualMinutes","assistedMinutes"),revisionReductionPercent:reduction("manualRevisions","assistedRevisions"),sus:mean(r=>2.5*r.sus.reduce((n,x,i)=>n+(i%2?5-x:x-1),0))})
