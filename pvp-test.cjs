// Run with node pvp-test.cjs beside index.html. Headless simulation, no browser required.
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<template id="arenaTemplate">')[1].split('<script>')[1].split('</script>')[0];
class Element {
 selectedIndex=0;options=[];
 get value(){return this.options[this.selectedIndex]?.value??this.v}
 set value(v){this.v=v}
 append(){} add(o){this.options.push(o)} focus(){} click(){this.onclick()}
 getContext(){return new Proxy({},{get:()=>()=>{}})}
}
const elements={count:Object.assign(new Element(),{value:2})};
vm.runInNewContext(source+`
const check=x=>{if(!x)throw Error("failed mode "+mode)};
for(let i=0;i<5;i++){
 $('mode').selectedIndex=i;configure();rows[0].input.selectedIndex=0;configure();$('start').click();
 check(active);if(i===2)check(!hostile(players[0],players[2]));
 if(i===4){players[0].hp=1;hit(players[1],players[0]);check(owner===1)}
 for(let j=0;j<12000&&active;j++)step();
 draw();console.log(i,n,tick,$('result').textContent);check(!active);
 $('back').click()
}
$('mode').selectedIndex=1;$('count').value=3;configure();
rows[0].input.selectedIndex=rows[1].input.selectedIndex=1;configure();check($('start').disabled);
rows[1].input.selectedIndex=2;configure();check(!$('start').disabled);
$('powers').selectedIndex=2;$('work').checked=true;$('start').click();
check(players.length===3&&players[0].hp===120);
keys.add('KeyD');keys.add('KeyF');step();check(players[0].x>120&&shots.length);
hit(players[0],players[1]);hit(players[0],players[1]);check(players[0].rank===1);
$('back').click();$('limit').selectedIndex=1;$('start').click();
hit(players[0],players[1]);hit(players[0],players[1]);check(players[0].rank===2);
`,{console,document:{querySelector:()=>new Element(),createElement:()=>new Element(),getElementById:id=>elements[id]??=new Element()},
Option:class{constructor(value){this.value=value}},parent:{localStorage:{getItem:()=>'{"ups":{"vigor":2}}'}},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null});
