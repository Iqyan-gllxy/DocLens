// Rebuild packages only after checking the source and the isolated Offline edition.
"use strict"
const {execFileSync}=require("node:child_process")
const fs=require("node:fs"),os=require("node:os"),path=require("node:path")
const assert=require("node:assert/strict")
const run=(...args)=>execFileSync(process.execPath,args,{stdio:"inherit",cwd:__dirname})
run("sync-offline.cjs","--check")
run("offline/verify.cjs")
run("test.js")
run("smoke.js")
run("integration.js")
run("universal.js")
run("--test","tests/review.cjs","tests/workspace.cjs")
run("build-release.cjs")
for(const name of ["DocLens-ChatGPT-Desktop.zip","DocLens-Claude.mcpb"]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"DocLens-"))
 try{
  run("regression.js",dir,"dist/"+name)
  const input=fs.readFileSync(path.join(dir,"in.txt"))
  const output=execFileSync(process.execPath,["server.js"],{cwd:dir,input,timeout:15000})
  assert(output.length)
  fs.writeFileSync(path.join(dir,"out.txt"),output)
  run("regression.js",dir)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
