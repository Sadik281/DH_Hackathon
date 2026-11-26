import fs from "node:fs";
const r=f=>fs.readFileSync(f,"utf8");let h=r("index.html");
h=h.replace('<link rel="stylesheet" href="src/styles.css">',()=>"<style>\n"+r("src/styles.css")+"</style>");
const js=[...h.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>r(m[1]).replace(/^if\(typeof module[^\n]*\n?/m,"")).join("\n");
h=h.replace(/<script src="[^"]+"><\/script>\n?/g,"").replace("</body>",()=>"<script>\n"+js+"\n</script></body>");
fs.mkdirSync("dist",{recursive:true});fs.writeFileSync("dist/aquacrop-single.html",h);console.log("dist/aquacrop-single.html written");
