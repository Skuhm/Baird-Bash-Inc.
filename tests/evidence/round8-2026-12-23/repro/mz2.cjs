const fs=require("fs");const c={};let n=0;for(const f of process.argv.slice(2))for(const l of fs.readFileSync(f,"utf8").split("\n"))if(/^(bit|NONE)/.test(l)){const h=JSON.parse(l.replace(/^\S+ /,""));n++;const k=["feet",h.post.feet,"hs>0",h.pre.hitstop>0,"calls",h.LOG.map(x=>x.st[0]+(x.r?"hit":"no")+(x.mimic?"M":"e")).join()].join(" ");c[k]=(c[k]|0)+1;}
console.log(n,c);
