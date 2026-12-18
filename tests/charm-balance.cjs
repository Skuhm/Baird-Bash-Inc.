// Run from the repository root. Compare isolated hits using the game's charm definitions.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const html = fs.readFileSync('index.html','utf8');
const charms = vm.runInNewContext(html.match(/const CHARMS = (\[[\s\S]*?\n\]);/)[1]);
assert.equal(charms.length,23);
const boss = {boss:true,guarded:true,fullHp:true,missing:0,clean:0,goldN:20,e:{}};
const burst = {...boss,crit:true,afterDash:true,marked:true,burn:5,clean:3,e:{burn:5,markT:1}};
function best(hit,slots) {
  // Positive additions before multipliers maximize this hit. Brawn can favor an empty slot.
  let result = {mult:1};
  for(let filled=1;filled<=slots;filled++){
    const state={...hit,empty:slots-filled,mult:1};
    const rank=k=>charms.filter(c=>c.k===k).map(c=>{
      const x={...state}; c.fn(x); return {id:c.id,value:x.mult};
    }).sort((a,b)=>b.value-a.value);
    const add=rank('m'),mul=rank('x');
    for(let i=0;i<=filled;i++){
      const row=add.slice(0,i).concat(mul.slice(0,filled-i));
      if(row.length!==filled)continue;
      const x={...state};
      for(const c of row)charms.find(q=>q.id===c.id).fn(x);
      if(x.mult>result.mult)result={mult:x.mult,row:row.map(c=>c.id)};
    }
  }
  return result;
}
for(const [label,hit] of Object.entries({boss,burst,streak:{...burst,clean:10}})){
  let prev=1;
  for(let n=5;n<=8;n++){
    const {mult,row}=best(hit,n);
    assert(mult>=prev && Number.isFinite(mult));
    console.log(label,n,mult.toFixed(2),row.join(' ')); prev=mult;
  }
}
