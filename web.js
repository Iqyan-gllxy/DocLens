const fs=require("node:fs")
const tls=process.argv.includes("--word")
const serve=(req,res)=>{
 const file=req.url==="/"?"index.html":req.url.slice(1)
 if(!/^(index\.html|id\.html|word\.html|style\.css|(profiles|plus|core|ui|lens|word)\.js|vendor\/(fflate\.js|pdf(\.worker)?\.mjs))$/.test(file)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader("Content-Type",file.endsWith(".css")?"text/css":file.endsWith(".html")?"text/html; charset=utf-8":"text/javascript; charset=utf-8")
 fs.createReadStream(file).pipe(res)
}
if(tls)require("node:https").createServer({key:fs.readFileSync(process.env.TLS_KEY),cert:fs.readFileSync(process.env.TLS_CERT)},serve).listen(3443,"127.0.0.1")
else require("node:http").createServer(serve).listen(3417,"127.0.0.1")
