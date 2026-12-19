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

;{
// Exercise actual combat functions from the game. Substitute visuals, sound and passive bonuses.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script>').pop().split('</script>')[0];
new vm.Script(source);
const extract=name=>{
 const i=source.indexOf('function '+name+'(');
 assert(i>=0,name);
 const line=source.slice(i,source.indexOf('\n',i));
 return line.endsWith('}')?line:source.slice(i,source.indexOf('\n}',i)+2);
};
const functions='vsOpponents vsHit swingHit leapStomp magHit magTick reloadP tickShoot fireBolt updateBolts calcHit afterDash lv newPlayer withP arcH reachMul takeStill tickDash startSwing autoAim'.split(' ').map(extract);
const tuning=source.slice(source.indexOf('const TUNE ='),source.indexOf('const EN ='));
vm.runInNewContext([tuning,...functions,`
const PW={},BO={};
const g={L:0,view:'top',scene:'room',t:0,bl:{},enemies:[],props:[],hitstop:0,bolts:[],countT:0};
const W=5,D=5,SLOTS=0,geo={},M={},scene={},add=()=>({position:{set(){}},rotation:{}});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const noop=()=>{},burst=noop,pop=noop,sfx=noop,shake=noop,rm=noop;
const sharedPool=()=>0,mysPool=()=>0,hasMast=()=>false,hasInsp=hasMast,critChance=()=>0,PR=()=>1;
const isBossFoe=hasMast,emptySlots=()=>5,angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
let versus={},wall=false;
const propAt=()=>wall,hitProp=noop;
const a=g.me=g.p=newPlayer(),b=newPlayer();g.ps=[a,b];a.team=0;b.team=1;b.r=a.r=TUNE.pR;
a.x=a.z=0;b.x=0;b.z=1;
startSwing({mag:0});swingHit();assert.equal(b.hp,100-TUNE.base[0]);assert(b.kvz>0);
const hp=b.hp;swingHit();assert.equal(b.hp,hp);
b.iframe=0;b.dashI=.1;swingHit();assert.equal(b.hp,hp);
b.dashI=0;b.team=0;swingHit();assert.equal(b.hp,hp);
b.team=1;b.z=-1;swingHit();assert.equal(b.hp,hp);
b.z=4;swingHit();assert.equal(b.hp,hp);
b.z=1;versus=null;swingHit();assert.equal(b.hp,hp);
versus={};const ammo=a.ammo;
function shoot(){
 a.shotCd=0;tickShoot(1/60,{shoot:true,aim:true,ax:0,az:1});
 for(let i=0;i<35;i++)updateBolts(1/60);
}
wall=true;shoot();assert.equal(b.hp,hp);assert.equal(a.ammo,ammo-1);
wall=false;shoot();assert.equal(b.hp,hp-TUNE.boltBase);
b.iframe=0;b.hp=1;leapStomp();assert(b.dead);assert.equal(b.hp,0);
console.log('PASS sword aim, arc, reach, knockback, immunity, teams, co-op isolation, ammo, cover, bolts and stomp KO');
`].join('\n'),{assert,console});

}
