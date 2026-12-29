"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const read = name => fs.readFileSync(name);
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
assert.equal(require("./manifest.json").version_name,"1.0.0-rc.5");
assert.equal(require("./offline/app/manifest.json").version,"0.3.0");
const pins = require("./pins.json");
const vendor = Object.keys(pins).map(name => "vendor/" + name);
for (const [name,pin] of Object.entries(pins)) assert.equal(hash(read("vendor/"+name)),pin);
const { zipSync, unzipSync } = require("./vendor/fflate");
require("./package-ai.js");
const artifacts = ["DocLens-ChatGPT-Desktop.zip","DocLens-Claude.mcpb","DocLens-Review.zip"];
for (const name of artifacts) {
  const payload = unzipSync(read("dist/"+name));
  if (name !== "DocLens-Review.zip") {
    for(const source of ["core.js","server.js","lens.js"]) assert.deepEqual(Buffer.from(payload[source]),read(source));
  }
  const version=JSON.parse(Buffer.from(payload["manifest.json"]||payload["plugin.json"])).version;
  assert.equal(version,"1.0.0-rc.5");
}
function pack(name,prefix,files) {
  const entries=Object.fromEntries(files.map(file=>[file,read(prefix+file)]));
  const bytes=zipSync(entries,{mtime:new Date(2026,11,29)});
  const check=unzipSync(bytes);
  assert.deepEqual(Object.keys(check),files);
  for (const file of files) assert.deepEqual(Buffer.from(check[file]),entries[file]);
  fs.writeFileSync("dist/"+name,bytes);
  artifacts.push(name);
}
pack("DocLens-Offline-0.3.0.zip","offline/",[
  "app/manifest.json","app/open.js","app/index.html","app/style.css","app/rules.js","app/app.js",
  "README.md","verify.cjs","HASIL-UJI.txt"
]);
pack("DocLens-1.0.0-rc.5.zip","",[
  "manifest.json","open.js","index.html","id.html","style.css","core.js","lens.js","ui.js","profiles.js","plus.js",
  "word.js","word.html","word.xml","web.js","server.js","test.js","smoke.js","integration.js","universal.js",
  "evaluate.js","baseline.json","benchmark.json","LICENSE","README.md","RELEASE-rc5.md",...vendor
]);
const lines=artifacts.sort().map(name=>hash(read("dist/"+name))+"  "+name);
fs.writeFileSync("dist/SHA256SUMS.txt",lines.join("\n")+"\n");
console.log(lines.join("\n"));
