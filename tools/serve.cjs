(function serverMain(){
"use strict";
const http=require("node:http");
const path=require("node:path");
const fs=require("node:fs");
const os=require("node:os");
const root=path.resolve(__dirname,"..");
const localPort=4187;
const localUrl=`http://127.0.0.1:${localPort}/`;
const entry=fs.readFileSync(path.join(root,"index.html"),"utf8");
if(process.argv[2]==="--open"){
  openOnWindows().catch(error=>{console.error(error.message);process.exitCode=1});
  return;
}
const lazy=require(path.join(root,"data/scripts.js"));
const files=new Map(Object.entries({
  "/":"index.html","/index.html":"index.html","/styles.css":"styles.css",
  "/manifest.webmanifest":"manifest.webmanifest","/sw.js":"sw.js",
  "/icon.svg":"icon.svg","/apple-touch-icon.png":"apple-touch-icon.png",
  "/icons/icon-192.png":"icons/icon-192.png","/icons/icon-512.png":"icons/icon-512.png",
  "/assets/Amiri-Regular.ttf":"assets/Amiri-Regular.ttf","/assets/AmiriQuran.ttf":"assets/AmiriQuran.ttf",
  "/assets/NotoSansArabic-Regular.ttf":"assets/NotoSansArabic-Regular.ttf","/assets/Amiri-OFL.txt":"assets/Amiri-OFL.txt","/assets/Noto-OFL.txt":"assets/Noto-OFL.txt"
}));
for(const match of entry.matchAll(/<script defer src="\.\/((?:data\/)?[\w-]+\.js)"><\/script>/g)){
  files.set("/"+match[1],match[1]);
}
for(const file of [...lazy.parallels,lazy.gharib]){
  files.set("/"+file,file);
}
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".ttf":"font/ttf",".txt":"text/plain; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8",".svg":"image/svg+xml",".png":"image/png"};
const port=Number(process.argv[2]||localPort);
const host=process.argv[3]||"0.0.0.0";
const server=http.createServer((req,res)=>{
  const pathname=(req.url||"/").split("?")[0];
  if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{"Allow":"GET, HEAD"});res.end();return}
  if(pathname==="/favicon.ico"){res.writeHead(204);res.end();return}
  const file=files.get(pathname);
  if(!file){res.writeHead(404);res.end();return}
  const target=path.join(root,file);
  fs.stat(target,(err,stats)=>{
    if(err){res.writeHead(404);res.end();return}
    const tag=`"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`;
    const headers={"Content-Type":types[path.extname(file)],"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cache-Control":"no-cache","ETag":tag};
    if(req.headers["if-none-match"]===tag){res.writeHead(304,headers);res.end();return}
    res.writeHead(200,{...headers,"Content-Length":stats.size});if(req.method==="HEAD"){res.end();return}
    fs.createReadStream(target).on("error",()=>res.destroy()).pipe(res);
  });
});
server.on("error",e=>{console.error(e.message);process.exitCode=1});
server.listen(port,host,()=>{
  console.log(`http://127.0.0.1:${port}/`);
  if(host==="0.0.0.0")for(const addresses of Object.values(os.networkInterfaces())){
    for(const a of addresses||[])if(a.family==="IPv4"&&!a.internal)console.log(`http://${a.address}:${port}/`);
  }
});

async function openOnWindows(){
  const {spawn}=require("node:child_process");
  function start(exe,args){
    return new Promise((resolve,reject)=>{
      const child=spawn(exe,args,{cwd:root,detached:true,windowsHide:true,stdio:"ignore"});
      child.once("error",reject);
      child.once("spawn",()=>{child.unref();resolve()});
    });
  }
  // Accept the existing server, including versions started before the launcher was added.
  async function check(){
    try{
      const response=await fetch(localUrl,{redirect:"manual",signal:AbortSignal.timeout(2000)});
      if(response.status===200&&Number(response.headers.get("content-length"))===Buffer.byteLength(entry)&&await response.text()===entry)return "ready";
      await response.body?.cancel().catch(()=>{});
    }catch(error){if(error.cause?.code==="ECONNREFUSED")return "free"}
    throw new Error("تعذّر استخدام المنفذ ٤١٨٧. أغلق البرنامج الآخر الذي يستخدمه ثم افتح التطبيق مرة أخرى.");
  }
  if(await check()==="free"){
    await start(process.execPath,[__filename,String(localPort),"127.0.0.1"]);
    let ready=false;
    for(let attempt=0;attempt<40;attempt++){
      await new Promise(resolve=>setTimeout(resolve,250));
      if(await check()==="ready"){ready=true;break}
    }
    if(!ready)throw new Error("تعذّر بدء التطبيق المحلي. أعد فتح ملف التشغيل.");
  }
  await start("rundll32.exe",["url.dll,FileProtocolHandler",localUrl]);
  console.log(localUrl);
}
})();
