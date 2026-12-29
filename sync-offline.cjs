// Keep the no-network runtime independent of the Connected bundle.
const fs = require("node:fs")
const core = fs.readFileSync("core.js","utf8").replace(/^if\(typeof module.*$/m,"")
const lens = fs.readFileSync("lens.js","utf8")
const cite = lens.slice(lens.indexOf("function citations("),lens.indexOf("function doiIds("))
if(!cite.startsWith("function citations(")) throw Error("Missing citation function")
const expected=core.trim()+"\n\n"+cite.trim()+"\n"
const dest="offline/app/rules.js"
if(process.argv.includes("--check")){
 if(fs.readFileSync(dest,"utf8")!==expected)throw Error("Run node sync-offline.cjs")
}else fs.writeFileSync(dest,expected)
