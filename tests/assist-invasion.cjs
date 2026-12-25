// A16: single-page simulated Duel. Buy a pass as Full Assist, visit and return, then start solo.
// Controlled fighters, attacks and clocks. The actual shop, travel, combat and policy handlers execute.
"use strict";
const path = require("path");
process.env.BUILD = path.resolve(process.env.BUILD || process.argv[2] || path.join(__dirname, "..", "index.html"));
const { lab, AID } = require("./lab-kit.cjs");
let checks = 0, failures = 0;
function check(name, ok, trace) {
  console.log((ok ? "PASS " : "FAIL ") + name, JSON.stringify(trace));
  checks++; if (!ok) failures++;
}
async function run(ap, visitor, input) {
  const defender = 1 - visitor, label = ap.join('/') + ' visitor ' + visitor + ': ';
  const { P, L, J } = await lab('duel', 2, {set: {ap}});
  try {
    L("L.step(20), L.clearUi(), axPreset('full'), axSet('inp'," + input + "), axSync(performance.now()+1000), 1");
    L("L.cmd(1,['A',AXO.sim,AssistRules.packSim(AssistRules.preset('full'))]),L.step(16),L.settle()");
    const snap = () => J(`(() => {
      const h = s => L.read(L.worldOf(s), () => {
        const q = L.hero(s), a = q.ax || AssistRules.simOf(AssistRules.preset('standard'));
        return [a.dr, a.gr, a.kn, a.bf, a.mg, a.rv, !!(q.ln || q.rideOn || q.hand || q.grd || q.axAsk || q.axSh || g.axR || g.axLives)];
      });
      const e = axEff();
      return [axMode(), RS.mw.ap, [e.atk, e.dodge, e.prot, e.rev, e.inp], h(0), h(1)];
    })()`);
    const before = snap(), m = ap[1], safe = !!(m&8);
    const stats = [safe ? .6 : 0, safe ? 2.25 : 1, safe ? .4 : 1, m&1 ? .3 : 0, m&2 ? 1 : 0, 0, false];
    const expected = ['pvp', ap, [m&1 ? 1 : 0, m&4 ? 2 : 0, safe ? 4 : 0, 0, input], stats, stats];
    check(label+"match limits both seats", JSON.stringify(before)===JSON.stringify(expected),before);
    L(`(${AID.gold(visitor,100)},${AID.sturdy(0,0)},${AID.sturdy(1,1)},L.reach(L.f2()))`);
    L(`(${AID.shop(visitor)},L.reach(L.f2()),L.cmd(${visitor},['T',0,0]),L.step(12),L.settle(),L.clearUi())`);
    const wallet = () => J(`L.read(${visitor},()=>[g.gold,L.hero(${visitor}).mwBag[0]])`);
    const purchase=wallet();
    L(`(${AID.fight(visitor,'vault')},${AID.fight(defender,'swarm')},L.reach(L.f2()),L.step(112),L.settle())`);
    const going=wallet();
    L(`L.cmd(${visitor},['V',${defender},0])`);
    if (!L(`L.until(()=>RS.wid===${defender} && !!L.hero(${visitor}) && !L.hero(${visitor}).mwOut,400)`)) throw Error('No invasion');
    const arrived=J(`[g.area,g.mwWarn?.s,L.hero(${visitor}).mwBag[0],mpCanHit(L.hero(0),L.hero(1))]`);
    check(label+"bought pass spent once on arrival, rivals can hit",purchase.join()==="80,1" && arrived.join()==="swarm,"+visitor+",0,true",[purchase,arrived]);
    L(`(()=>{for(const s of [0,1]) for(const k of ['ride','shel','pull','guard','help','gift','spirit','tele','away','hand']) L.cmd(s,['A',AXO[k],1]); L.cmd(0,['A',AXO.party,AssistRules.packParty(AssistRules.party({rec:3}))]);L.step(28);L.settle()})()`);
    const during=snap();
    check(label+"no change or family action on either fighter",JSON.stringify(during)===JSON.stringify(expected),during);
    if(input===2) {
      L(`L.reach(L.at(${defender},()=>{for(const q of g.ps) {q.x=q.seat===0?0:4;q.z=q.vx=q.vz=q.kvx=q.kvz=0;q.iframe=2;}}))`);
      const getFollow=()=>J(`(()=>{const q=RS.lp, t=axMyBud(q), aim=axGoTo(q,axEff()), move=axControls({...NOCTL},STEP);return [q.seat,t?t.seat:null,aim,move.mx,move.mz,move.mag,q.x,q.z];})()`);
      const start=getFollow();
      L("L.step(12),L.settle()");
      const end=getFollow();
      check(label+"a rival never becomes my buddy and no automatic pursuit",start[1]===null && !start[2] && start[5]===0 && end[5]===0,[start,end]);
    }
    L(`L.reach(L.at(${defender},()=>{
      window.__hit=[];
      for (const s of [0,1]) {
        const a=L.hero(1-s), b=L.hero(s);
        for(const h of [a,b]) withP(h,()=>{g.bl={};g.charms=Array(5).fill(null);g.insp=null;g.insps=[];g.masts=[];g.chain=0;h.iframe=h.dashI=h.kvx=h.kvz=0;});
        RP.s=1;
        const hp=b.hp, hit=vsHit(a,b,false,100,10,0,false,'slash',{}), loss=hp-b.hp, grace=b.iframe, knock=b.kvx;
        b.iframe=b.dashI=0; RP.s=1;
        const h=b.hp, env=withP(b,()=>hurtPlayer(1,b.x+1,b.z,false,b));
        window.__hit.push([s,hit,loss,grace,knock,env,h-b.hp,b.iframe]);
      }
    }))`);
    const hits=J('__hit');
    check(label+"allowed protection changes incoming melee damage, grace and knockback",hits.every(h=>h[1]&&h[2]===(safe?40:100)&&Math.abs(h[3]-.21*(safe?2.25:1))<1e-6&&h[4]===(safe?4:10)),hits);
    check(label+"monster-hit control follows the same policy",hits.every(h=>h[5]&&h[6]>0&&(safe?h[6]<10:h[6]>=10)&&Math.abs(h[7]-1.1*(safe?2.25:1))<1e-6),hits);
    if (safe) {
      // Isolate the protection cap on the same two visitors, after the lobby policy has been applied.
      L(`L.reach(L.at(${defender},()=>{
        window.__cap=[];
        for(const s of [0,1]) {
          const a=L.hero(1-s), b=L.hero(s), old=b.ax;
          b.ax={...old,dr:1}; b.iframe=b.dashI=0;
          const hp=b.hp;
          vsHit(a,b,true,100,0,0,false,'shot',{});
          window.__cap.push(hp-b.hp);
          b.ax=old;
        }
      }))`);
      const floor=J('__cap');
      check(label+"even maximum protection preserves the rival hit minimum",floor.join()==="1,1",floor);
    }
    L(`L.cmd(${visitor},['R',0,0])`);
    if (!L(`L.until(()=>L.worldOf(${visitor})===${visitor} && RS.wid===0 && !RS.lp.mwOut,400)`))throw Error('No retreat');
    L("L.step(12),L.settle()");
    const back=snap(),home=wallet(),ledger=J("RS.T.xfer().map(t=>[t.ph,t.kind,t.gold,t.bag])");
    check(label+"retreat keeps the policy and consumed pass",JSON.stringify(back)===JSON.stringify(expected)&&home[1]===0 && ledger.length===4 && ledger.every(row=>row[2]===home[0]) && ledger.map(row=>row[3]).join()==='1000,0000,0000,0000',[back,going,home,ledger]);
    const solo=J(`(()=>{toMenu();startGame(1);const s=AssistRules.load(localStorage.getItem('bbi_assist'));return [axMode(), AssistRules.presetOf(s.cur),s.cur.inp,axEff().prot,axEff().rev,g.p.ax?.dr,!!RS.on]})()`);
    check(label+"fresh solo restores personal profile and recovery",solo.join()==="solo,full,"+input+",4,1,0.6,false",solo);
    check(label+"no page errors",!P.errors.length,P.errors);
  } finally { P.close(); }
}
(async()=>{
  for(const [ap,visitor,input] of [[[0,0],0,2], [[0,0],1,2], [[1,1],1,0], [[1,8],0,0], [[2,15],1,0]]) await run(ap,visitor,input);
  console.log(checks, 'checks',failures,'failures');process.exit(failures?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
