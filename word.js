Office.onReady(({host})=>{
 if(host!==Office.HostType.Word)return
 const btn=document.getElementById("check"),out=document.getElementById("output")
 btn.disabled=false
 btn.onclick=async()=>{
 try{await Word.run(async ctx=>{
 const body=ctx.document.body;body.load("text");await ctx.sync()
 const r=audit(body.text.replace(/\r\n?/g,"\n"),document.getElementById("rules").value)
 out.textContent=r.totalFindings+" temuan · "+r.unknown.length+" aturan belum diperiksa"+(r.truncated?" · Bukti terbatas":"")+"\n"+r.results.map(x=>[x.location,x.rule,x.evidence,x.action].join("\n")).join("\n\n")+"\n"+r.unknown.map(x=>x.rule).join("\n")
 })}catch(e){out.textContent=e.message}
 }
})
