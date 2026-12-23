// Reuse the five campaign contract scenarios in pristine browser pages.
// Run the same scripted match on each style and render after input sequences.
// Each page drives every seat. Network coverage is separate (modes-browser).
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {LAB,AID}=require('./lab-kit.cjs');
const source=fs.readFileSync(path.join(__dirname,'invasions.cjs'),'utf8');
const cases=source.match(/^  \{\n    const \{ P, L, J \} = await lab\([\s\S]*?^  \}$/gm);
assert.equal(cases.length,5);
require('./l7-kit.cjs')(async(p,open)=>{
 let count=0;
 for(const [i,script] of cases.entries()){
  let previous;
  for(const style of [0,1]){
   const page=await open(style);
   const body=`(async()=>{
    const errors=[],checks=[],check=(name,ok,info)=>{if(!ok)throw Error(name+' '+JSON.stringify(info));checks.push(name)};
    window.addEventListener('error',e=>errors.push(e.message));
    const AID={${Object.entries(AID).map(([k,v])=>k+':'+v).join(',')}};
    const lab=(m,n,o={})=>{
     const ev=c=>window.__T.ev(c);
     ev('window.__RS.T.lab('+JSON.stringify(m)+','+n+','+JSON.stringify(o)+')');
     ev(${JSON.stringify(LAB)});
     // First lab tick has zero elapsed time, regardless of how long loading the profile took.
     ev("window.__RS.lastT=window.__L.t+1000/60");
     const wrap=c=>'(()=>{const L=window.__L,RS=window.__RS,MW=RS.T.mw;return '+c+';})()';
     const L=c=>{const v=ev(wrap(c));if(c.includes("L.until")||c.includes("L.settle"))window.__T.render();return v;};
     const J=c=>JSON.parse(ev('JSON.stringify('+wrap(c)+')'));
     return {P:{errors,close(){}},L,J};
    };
    ${script}
    return checks;
   })()`;
   const values=await page.evaluate(body);
   console.log(i,style,values.length);
   if(previous)assert.deepEqual(values,previous);previous=values;count+=values.length;
   await page.close();
  }
 }
 console.log('PASS',count);
},{viewport:{width:440,height:304}});
