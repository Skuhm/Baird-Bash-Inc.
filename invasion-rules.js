'use strict';
// The match host owns the ledger. No browser storage, frame timers or network callbacks.
// Advance only the home simulations returned by runningHomes(). Combat and inventory
// on the visiting fighter travel with them, separate from the suspended home world.
const InvasionRules = (() => {
  const tickets = Object.freeze(Object.fromEntries(Object.entries({
    visitor: {name:'Visitor Pass', cost:20, mobs:false, exit:'free', targets:'rivals'},
    bounty: {name:'Bounty Notice', cost:10, mobs:true, exit:'free', targets:'mark'},
    overtime: {name:'Overtime Contract', cost:12, mobs:false, exit:'locked', targets:'rivals'},
    eviction: {name:'Eviction Order', cost:8, mobs:true, exit:'free', targets:'invaders'}
  }).map(([id,terms])=>[id,Object.freeze(terms)])));
  function check(ok,reason) { if(!ok) throw new Error(reason); }
  function start(mode,wallets,{sharedTeams=false,enabled=true}={}) {
    check(['duel','ffa','teams'].includes(mode) && (wallets.length===(mode==='duel'?2:4) || (mode==='ffa' && wallets.length===3)),
      'Expected duel, ffa or teams roster');
    check(!sharedTeams || mode==='teams','Shared homes need teams');
    const players=Array.from(wallets,(gold,id)=>{
      check(Number.isSafeInteger(gold)&&gold>=0,'Invalid wallet');
      const team=mode==='teams'?id%2:id;
      return {id,team,home:sharedTeams?team:id,gold,bag:{},alive:true,visit:null};
    });
    return {mode,enabled,players,sequence:0,over:false,winner:null};
  }
  const world=p=>p.visit?.world??p.home;
  const living=(s,id)=>Number.isInteger(id)&&!!s.players[id]?.alive;
  const atHome=p=>p.alive&&!p.visit;
  const guests=(s,home)=>s.players.filter(p=>p.alive&&p.visit?.world===home);
  const residents=(s,home)=>s.players.filter(p=>atHome(p)&&p.home===home);
  function runningHomes(s) {
    if(s.over) return [];
    return [...new Set(s.players.filter(atHome).map(p=>p.home))];
  }
  // A rescue requires three mutually hostile sides. Never sell an unusable ticket.
  function available(s,ticket) {
    if(!s.enabled || s.over || !Object.hasOwn(tickets,ticket)) return false;
    return ticket!=='eviction' ||
      new Set(s.players.filter(p=>p.alive).map(p=>p.team)).size>=3;
  }
  // Host passes the current shop context. Bag contents and valid targets remain
  // visible outside the shop. Entry rechecks eligibility before spending a pass.
  function inventory(s,id,shopOpen=false) {
    if(!living(s,id)||s.over||!s.enabled)return [];
    const p=s.players[id];
    return Object.entries(tickets).filter(([key])=>available(s,key)||p.bag[key]>0)
      .map(([key,t])=>({
        key,...t,owned:p.bag[key]||0,
        canBuy:shopOpen===true&&atHome(p)&&available(s,key)&&p.gold>=t.cost,
        destinations:s.players.filter(q=>eligible(s,id,q.id,key)).map(q=>q.id)
      }));
  }
  function eligible(s,id,target,ticket) {
    if(!s.enabled||s.over||!living(s,id)||!living(s,target)||!Object.hasOwn(tickets,ticket))return false;
    const a=s.players[id],b=s.players[target];
    if(!atHome(a)||!atHome(b)||a.team===b.team||!a.bag[ticket]||guests(s,a.home).length)return false;
    if(ticket==='eviction')return guests(s,b.home).some(q=>q.team!==a.team&&tickets[q.visit.ticket].targets==='rivals');
    return true;
  }
  function allows(a,b) {
    if(!a.visit)return true;
    switch(tickets[a.visit.ticket].targets) {
      case 'mark':return b.id===a.visit.target;
      case 'invaders':return !!b.visit;
      default:return true;
    }
  }
  function canHit(s,a,b) {
    if(s.over||!living(s,a)||!living(s,b))return false;
    const p=s.players[a],q=s.players[b];
    return p.team!==q.team&&world(p)===world(q)&&allows(p,q)&&allows(q,p);
  }
  function enemyTargets(s,home,id) {
    if(s.over||!living(s,id))return false;
    const p=s.players[id];
    return world(p)===home&&(!p.visit||tickets[p.visit.ticket].mobs);
  }
  // Apply ordered host events once. Only emit effects from an accepted transition.
  function apply(state,event) {
    check(!state.over && event.sequence===state.sequence+1,'Ended or stale event');
    const s=structuredClone(state),effects=[];
    s.sequence++;
    const {actor,target,ticket}=event;
    const p=s.players[actor];
    function returnHome(q,reason) {
      effects.push({type:'return',id:q.id,home:q.home,reason});
      q.visit=null;
    }
    function endEvictions(){
      for(const q of s.players.filter(q=>q.visit?.ticket==='eviction')){
        if(!guests(s,world(q)).some(r=>r.team!==q.team&&tickets[r.visit.ticket].targets==='rivals'))
          returnHome(q,'cleared');
      }
    }
    if(event.type!=='deaths')check(living(s,actor),'Unknown or eliminated fighter');
    switch(event.type) {
      case 'buy': {
        check(available(s,ticket)&&atHome(p)&&event.shopOpen===true,'Invalid purchase');
        const price=tickets[ticket].cost;
        check(p.gold>=price,'Insufficient gold');
        p.gold-=price;
        p.bag[ticket]=(p.bag[ticket]||0)+1;
        break;
      }
      case 'enter': {
        check(eligible(s,actor,target,ticket),'Unavailable invasion');
        const home=s.players[target].home;
        p.bag[ticket]--;
        p.visit={ticket,target,world:home};
        effects.push({type:'arrival',id:actor,world:home,ticket,
          notify:residents(s,home).map(q=>q.id)});
        break;
      }
      case 'leave':
        check(p.visit&&tickets[p.visit.ticket].exit==='free','Cannot withdraw');
        returnHome(p,'withdrawal');
        endEvictions();
        break;
      case 'deaths': {
        check(Array.isArray(event.ids)&&event.ids.length,'Missing death batch');
        for(const id of new Set(event.ids)){
          check(living(s,id),'Unknown or eliminated fighter');
          const dead=s.players[id];
          dead.alive=false;
          dead.visit=null;
          effects.push({type:'eliminated',id});
        }
        // Resolve simultaneous deaths before returns, even for locked contracts.
        for(const q of s.players.filter(q=>q.visit)){
          if(!residents(s,world(q)).length ||
            (q.visit.ticket==='bounty'&&!living(s,q.visit.target))){
            returnHome(q,'target gone');
          }
        }
        endEvictions();
        const teams=new Set(s.players.filter(q=>q.alive).map(q=>q.team));
        if(teams.size<=1){
          s.over=true;
          s.winner=[...teams][0]??null;
          for(const q of s.players)if(q.visit)returnHome(q,'match ended');
        }
        break;
      }
      default:throw new Error('Unknown event');
    }
    return {state:s,effects};
  }
  return {tickets,inventory,start,apply,eligible,canHit,enemyTargets,runningHomes,world};
})();
if(typeof module!=='undefined')module.exports=InvasionRules;
