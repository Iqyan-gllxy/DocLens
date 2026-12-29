// Run with Playwright installed. Loads local, unpacked extensions in a temporary profile.
const {chromium}=require("playwright")
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const root=path.resolve(process.env.CONNECTED||"."), offline=path.resolve(process.env.OFFLINE||"offline/app")
const txt=(name,s)=>({name:name+".txt",mimeType:"text/plain",buffer:Buffer.from(s)})
function pdfFixture(){
 const text="BT /F1 12 Tf 40 700 Td ("+"Document review ".repeat(8)+") Tj ET"
 const objects=[
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1400 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  "<< /Length "+text.length+" >>\nstream\n"+text+"\nendstream"
 ]
 let data="%PDF-1.4\n",xref="xref\n0 6\n0000000000 65535 f \n"
 objects.forEach((obj,i)=>{
  xref+=String(data.length).padStart(10,"0")+" 00000 n \n"
  data+=(i+1)+" 0 obj\n"+obj+"\nendobj\n"
 })
 const buffer=Buffer.from(data+xref+"trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n"+data.length+"\n%%EOF\n")
 return {name:"test.pdf",mimeType:"application/pdf",buffer}
}
async function exercise(ext,isOffline){
 const ctx=await chromium.launchPersistentContext("",{
  executablePath:process.env.CHROMIUM||undefined,headless:true,channel:"chromium",ignoreDefaultArgs:["--disable-extensions"],
  args:["--disable-extensions-except="+ext,"--load-extension="+ext]
 })
 const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"doclens-inputs-"))
 try{
  const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:8000})
  const page=await ctx.newPage()
  page.setDefaultTimeout(3500)
  const origin=worker.url().replace(/open\.js$/,"")
  const errors=[],requests=[]
  page.on("pageerror",e=>{errors.push(String(e));console.error("Page error",e.message)})
  page.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,150))})
  page.on("dialog",d=>d.accept())
  page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  await page.route(/^https?:/,route=>route.abort())
  const get=id=>page.locator("#"+id)
  const click=id=>get(id).click()
  const has=async(id,text)=>page.waitForFunction(([id,s])=>document.getElementById(id).textContent.includes(s),[id,text])
  // Use native paths so Chromium fires trusted change events, required by Offline.
  const upload=async(id,f)=>{
   const file=typeof f==="string"?f:path.join(tmp,f.name)
   if(typeof f!=="string")fs.writeFileSync(file,f.buffer)
   await get(id).setInputFiles(file)
  }
  await page.goto(origin+"index.html")
  if(isOffline){
   await click("demo");await click("audit");await has("result","3 temuan")
   await page.locator("#comparison summary").click()
   await click("compare");await has("result","berbeda")
   await click("hide");await get("cover").waitFor();await click("resume")
   await page.keyboard.press("Escape");assert.equal(await get("text").inputValue(),"")
   await upload("file",txt("proposal","Hasil\nMetode\nID:"))
   await has("result","dimuat");await get("rules").fill("Urutan: Metode > Hasil\nKolom wajib: ID")
   await click("audit");await has("result","2 temuan")
   assert(!((await get("result").innerText()).includes("Hasil")))
  }else{
   await click("demo");await has("out","4 findings")
   await click("fix");await has("out","3 findings")
   await click("undo");await has("out","4 findings")
   await get("profile").selectOption("3");await click("load");await click("compare");await has("diff","different")
   await upload("second",txt("B","Tender ID: 2026"));await has("secondStatus","Loaded")
   await click("compare");await has("diff","match")
   await upload("second",txt("empty"," "));await has("secondStatus","Read failed")
   assert.equal(await get("other").inputValue(),"Tender ID: 2026")
   await upload("guide",txt("guide","1. Required field: Tender ID\nOrder: Scope > Deliverables\nPlease sign.\nMaximum 250 words"))
   await has("summary","3 unique")
   await click("run");await has("out","1 findings")
   await get("doc").fill("Study\nDeliverables\nScope\nTender ID: 2026\n(Putra, 2020)\nReferences\nPutra (2020)\n10.1234/test")
   await click("run");await has("out","1 findings")
   await page.locator("#findings button").first().click()
   assert.equal(await get("doc").evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),"Deliverables")
   await click("cite");await has("extra","1 unique")
   await click("compare")
   async function readDownload(id){
    const event=page.waitForEvent("download");await click(id)
    return fs.readFileSync(await(await event).path())
   }
   const json=JSON.parse(await readDownload("save"))
   assert.equal(json.results[0].code,"ORDER");assert.equal(json.comparison[0].status,"match")
   assert.equal(json.citations.found,1)
   assert(!String(await readDownload("brief")).includes("Tender"))
   const docx=await readDownload("export"), original=await get("doc").inputValue()
   await get("doc").fill("")
   await upload("file",{name:"roundtrip.docx",mimeType:"application/octet-stream",buffer:docx})
   await has("fileStatus","Loaded")
   assert.equal(await get("doc").inputValue(),original)
   await page.locator("#network summary").click()
   await click("doi");await has("payload","10.1234/test")
   await get("query").fill("Tender");await click("ask");await has("payload","Required field")
   await get("key").fill("fake-for-test")
   await get("query").fill("Changed")
   assert.equal(await get("key").inputValue(),"")
   assert(await get("confirmBox").isHidden())
   for(const input of [pdfFixture(),...(process.env.TEST_PDF?[path.resolve(process.env.TEST_PDF)]:[])]){
    await upload("file",input)
    await page.waitForFunction(()=>document.getElementById("fileStatus").textContent.match(/Loaded|failed/),null,{timeout:18000})
    assert.match(await get("fileStatus").innerText(),/Loaded/)
    assert((await get("doc").inputValue()).length>100)
    console.log("PDF import OK")
   }
   await click("clear");assert(await get("save").isDisabled())
   assert.equal(await get("doc").inputValue(),"")
   await page.goto(origin+"id.html");await click("demo");await has("out","4 temuan")
   for(let i=0;i<10;i++){
    await get("profile").selectOption(String(i));await click("load");await has("out","2 temuan")
    await click("compare");await has("diff","berbeda")
   }
  }
  for(const width of [390,1280]){
   await page.setViewportSize({width,height:850})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   if(process.env.PREVIEW_DIR)await page.screenshot({path:path.join(process.env.PREVIEW_DIR,(isOffline?"offline":"app")+width+".png")})
  }
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log(isOffline?"Offline":"Connected","Chromium flow passed")
 }finally{await ctx.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
exercise(offline,true).then(()=>exercise(root,false)).catch(e=>{console.error(e);process.exitCode=1})
