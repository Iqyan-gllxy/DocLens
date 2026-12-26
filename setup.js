const fs=require('node:fs'),crypto=require('node:crypto')
fs.mkdirSync('vendor',{recursive:true})
const files={'pdf.mjs':'pdfjs-dist@5.4.624/build/pdf.min.mjs','pdf.worker.mjs':'pdfjs-dist@5.4.624/build/pdf.worker.min.mjs','fflate.js':'fflate@0.8.2/umd/index.js','LICENSE-pdf':'pdfjs-dist@5.4.624/LICENSE','LICENSE-fflate':'fflate@0.8.2/LICENSE'}
const pins=require('./pins.json')
Promise.all(Object.entries(files).map(async ([name,path])=>{
 const res=await fetch('https://unpkg.com/'+path)
 if(!res.ok)throw Error(path+' '+res.status)
 const data=Buffer.from(await res.arrayBuffer()),hash=crypto.createHash('sha256').update(data).digest('hex')
 if(pins[name]!==hash)throw Error('Checksum mismatch '+name)
 fs.writeFileSync('vendor/'+name,data)
})).then(()=>console.log('Vendor files ready'))
