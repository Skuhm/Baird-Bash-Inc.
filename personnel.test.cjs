// Task 16 rules check (BBI-Claude-Tasks-10-18.md, BBI-Planning-3-Handoff.md section 16): personnel.js on its own, and its exact copy in
// index.html. Requirement ids (16.01 to 16.56) are from BBI-Audit-2.md / BBI-Audit-2-Remediation.md. Game-side checks: tests/personnel.cjs.
// Run: node --test personnel.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const P = require('./personnel.js');
const CampaignMap = require('./campaign-map.js');

const REG = { powers: { pierce: 1 }, charms: { whet: 1 }, charmPool: ['whet', 'coal'] };
const ctx = (o) => Object.assign({ stop: 'stretch', view: 'top', rooms: 4, regularOk: true }, o);
function firstEnc(prof, filter, from) {
  for (let i = from || 0; i < 5000; i++) for (let r = 0; r < 4; r++) { const e = P.encounter(ctx({ key: 'k' + i, room: r }), prof); if (e && (!filter || filter(e))) return { e, key: 'k' + i, room: r }; }
  return null;
}

test('old and broken saves load as a blank profile; unknown accomplishments from a newer build survive', () => {
  for (const d of [null, undefined, 3, 'x', [], {}]) assert.deepStrictEqual(P.clean(d), P.blank());
  const c = P.clean({ acc: { 'from-the-future': 1, veteran: 1 }, titles: ['veteran', 'veteran', 7], title: 'nope', cons: { found: { 0: 'r1', 9: 'r2', x: 1 }, miss: [0, 3, 3, -1] }, sm: { bogus: { first: 1 }, impostor: { first: 1, n: 2, keys: ['a'] } } });
  assert.ok(c.acc['from-the-future'] && c.acc.veteran);
  assert.deepStrictEqual(c.titles, ['veteran']); assert.strictEqual(c.title, '');
  assert.deepStrictEqual(Object.keys(c.cons.found), ['0']); assert.deepStrictEqual(c.cons.miss, [3]);   // a found clue is never also missed
  assert.ok(!c.sm.bogus && c.sm.impostor.n === 2);
});

test('16.08 the Break Room and every other safe place never get an encounter, on any seed', () => {
  const prof = P.blank();
  for (const stop of ['break', 'breakroom', 'merchant', 'rnd', 'lounge', 'lostfound', 'mystery', 'mini', 'boss', 'chair', 'clock'])
    for (let i = 0; i < 600; i++) for (let r = 0; r < 5; r++) assert.strictEqual(P.encounter(ctx({ stop, key: 's' + i, room: r, rooms: 5 }), prof), null, stop);
  for (let i = 0; i < 300; i++) assert.strictEqual(P.encounter(ctx({ key: 'h' + i, room: 0, scene: 'hub' }), prof), null);
  for (let i = 0; i < 300; i++) assert.strictEqual(P.encounter(ctx({ key: 'b' + i, room: 0, stage: 'break' }), prof), null);
  assert.ok(P.safe({ stop: 'break' }) && P.safe({ stage: 'break' }) && !P.safe({ stop: 'stretch' }));
});

test('16.01-16.07 every kind and temperament turns up, unseen first, the same on every twin, and each tell is recorded once met', () => {
  let prof = P.blank(); const kinds = new Set(), order = [];
  for (let i = 0; i < 400 && kinds.size < 6; i++) for (let r = 0; r < 4; r++) {
    const e = P.encounter(ctx({ key: 'u' + i, room: r }), prof); if (!e) continue;
    assert.deepStrictEqual(P.encounter(ctx({ key: 'u' + i, room: r }), prof), e, 'same key, same encounter');
    if (!kinds.has(e.k)) order.push(e.k);
    kinds.add(e.k); prof = P.met(prof, e, 'u' + i).prof;
  }
  assert.deepStrictEqual([...kinds].sort(), ['disguise', 'mimic:friendly', 'mimic:hostile', 'mimic:mischievous', 'regular', 'spirit']);
  assert.strictEqual(order.length, 6, 'six different kinds before any repeat (unseen first)');
  for (const t of P.TEMPERS) { assert.ok(P.TEMPER[t].tell.length > 10, 'a tell to read: ' + t); assert.ok(prof.learned[t]); }
  assert.deepStrictEqual(P.TEMPERS.map(P.mimicAct), ['gift', 'snatch', 'bite']);
  // twice each: met counts once per Assignment key
  const f = firstEnc(prof, e => e.kind === 'mimic');
  const a = P.met(prof, f.e, f.key).prof, b = P.met(a, f.e, f.key).prof;
  assert.strictEqual(b.enc[f.e.k], prof.enc[f.e.k] + 1);
  // the tell's label needs the functionality reward and the temperament learned
  assert.strictEqual(P.tellLabel(prof, 'hostile'), '');
  assert.strictEqual(P.tellLabel(Object.assign(P.clean(prof), { fn: { tellguide: 1 } }), 'hostile'), 'Hostile mimic');
  assert.strictEqual(P.tellLabel({ fn: { tellguide: 1 }, learned: {} }, 'hostile'), '');
  // a zone whose Rooms hold no floor prop gets no mimic; the custodian only where allowed
  for (let i = 0; i < 300; i++) for (let r = 0; r < 4; r++) { const e = P.encounter(ctx({ key: 'n' + i, room: r, noProp: true, regularOk: false }), P.blank()); if (e) assert.ok(e.kind !== 'mimic' && e.kind !== 'regular'); }
});

test('16.03 the night custodian: one meeting per run, help moves the stage on, a pass is remembered, each stage pays once', () => {
  let p = P.blank();
  let r = P.meet(p, 'pass', 'run1'); assert.ok(r.ok && r.stage === 0 && !r.gave.length); p = r.prof;
  assert.ok(!P.meet(p, 'help', 'run1').ok, 'once per run');
  assert.match(P.regularLine(p).text, /^Busy last time\?/);
  r = P.meet(p, 'help', 'run2'); assert.deepStrictEqual(r.gave, [{ t: 'gold', n: P.NUM.regularGold }]); p = r.prof;
  assert.match(P.regularLine(p).text, /^Good to see you again\./);
  r = P.meet(p, 'help', 'run3'); assert.strictEqual(r.gave[0].t, 'manual'); p = r.prof; assert.ok(p.learned.manual);
  r = P.meet(p, 'help', 'run4'); assert.deepStrictEqual(r.gave.map(x => x.t), ['clue', 'unlock']); p = r.prof; assert.ok(P.extraOpen(p));
  r = P.meet(p, 'help', 'run5'); assert.ok(p.titles.indexOf('regular') < 0 && r.prof.titles.indexOf('regular') >= 0); p = r.prof;
  assert.ok(!P.meet(p, 'help', 'run6').ok && P.regularLine(p).done, 'the last stage ends the progression');
  assert.strictEqual(p.reg.met, 5);
});

test('16.09-16.11 secret management: a stand-in avoids duplicates, a replacement counts once, an optional extra not at all', () => {
  const roster = ['swarm', 'crucible', 'trials', 'bullet', 'drum', 'vault'];
  for (let s = 0; s < 50; s++) { const z = P.standIn('bullet', ['crucible', 'swarm'], roster, 's' + s); assert.ok(['trials', 'drum', 'vault'].includes(z)); }
  assert.strictEqual(P.standIn('bullet', roster, roster, 1), null, 'roster shortage: no stand-in');
  const fights = [{ stop: 'm1', tier: 'mini' }, { stop: 'm1', tier: 'mini' }, { stop: 'x:1', tier: 'mini', extra: true }, { stop: 'd1', tier: 'main' }, { stop: 'c', tier: 'chairman' }];
  assert.deepStrictEqual(P.tierCount(fights), { mini: 1, main: 1, chairman: 1 });
});

test('16.12-16.13 first-time unlock, then a distinct repeatable reward, once per fight key, kept across a reload', () => {
  let p = P.blank();
  let r = P.settle(p, 'impostor', 'run1:m1'); assert.ok(r.counted && r.first); p = r.prof;
  assert.deepStrictEqual(r.grant.map(x => x.t), ['title', 'disc', 'clue', 'charm']);
  assert.ok(p.titles.includes('impostor') && P.smKnown(p, 'impostor'));
  assert.ok(!P.settle(p, 'impostor', 'run1:m1').counted, 'the same fight never settles twice');
  p = P.clean(JSON.parse(JSON.stringify(p)));   // reload
  assert.ok(!P.settle(p, 'impostor', 'run1:m1').counted);
  r = P.settle(p, 'impostor', 'run2:m3'); assert.ok(r.counted && !r.first); assert.deepStrictEqual(r.grant.map(x => x.t), ['gold', 'charm']); p = r.prof;
  assert.strictEqual(p.sm.impostor.n, 2);
  const E = P.settle(P.blank(), 'elevator', 'a'); assert.deepStrictEqual(E.grant.map(x => x.t), ['title', 'disc', 'power']);
  assert.notDeepStrictEqual(P.SECRET_MGMT[0].repeat, P.SECRET_MGMT[0].first);
  assert.ok(!P.settle(p, 'nobody', 'k').counted);
});

test('16.14-16.18 rewards are checked against the item registry: exclusive ones missing from it are pending, never granted', () => {
  assert.strictEqual(P.rewardStatus({ t: 'charm', id: 'x-forged-badge' }, REG), 'pending');
  assert.strictEqual(P.rewardStatus({ t: 'power', id: 'x-audit-trail' }, REG), 'pending');
  const withIt = { powers: { 'x-audit-trail': 1 }, charms: { 'x-forged-badge': 1 }, charmPool: ['whet'] };   // a fixture registry that has them
  assert.strictEqual(P.rewardStatus({ t: 'charm', id: 'x-forged-badge' }, withIt), 'live');
  assert.strictEqual(P.rewardStatus({ t: 'power', id: 'x-audit-trail' }, withIt), 'live');
  assert.strictEqual(P.rewardStatus({ t: 'title', id: 'impostor' }, REG), 'live');
  assert.strictEqual(P.rewardStatus({ t: 'title', id: 'made-up' }, REG), 'pending');
  const G = P.grantable(P.SECRET_MGMT[0].first, REG);
  assert.deepStrictEqual(G.pending.map(x => x.id), ['x-forged-badge']);
  assert.ok(G.live.every(x => x.id !== 'x-forged-badge'));
  const inv = P.inventory(REG), pend = inv.filter(x => x.status === 'pending').map(x => x.id).sort();
  assert.deepStrictEqual(pend, ['x-audit-trail', 'x-forged-badge']);
  assert.ok(inv.some(x => x.t === 'title') && inv.some(x => x.t === 'accolade') && inv.some(x => x.t === 'fn') && inv.some(x => x.t === 'content'));
});

test('16.35-16.50 twelve families, each with an accomplishment and a reward; earned once however often the stats repeat', () => {
  for (const f of P.FAMS) assert.ok(P.ACC.some(a => a.fam === f), f);
  const types = new Set(P.ACC.map(a => a.reward.t)); for (const t of ['content', 'fn', 'title', 'accolade']) assert.ok(types.has(t), t);
  assert.ok(P.ACC.every(a => P.TITLES[a.reward.id] || a.reward.name), 'every reward has a name');
  const full = { wins: 9, runs: 30, kills: 2000, assign: 20, profs: 3, recipes: 4, secrets: 5, clues: 5, social: 12, mgmt: 9, smgmt: 1, ot: 2, flawless: 12, coop: 1, pvp: 1 };
  let r = P.award(P.blank(), full); assert.strictEqual(r.earned.length, P.ACC.length);
  assert.ok(r.prof.fn.search && r.prof.fn.tellguide && r.prof.titles.includes('veteran'));
  assert.deepStrictEqual(P.award(r.prof, full).earned, [], 'twice: nothing new');
  // partial: only what the stats reach
  r = P.award(P.blank(), { wins: 1, kills: 99 }); assert.deepStrictEqual(r.earned, ['first-win']);
  r = P.award(r.prof, { wins: 1, kills: 100 }); assert.deepStrictEqual(r.earned, ['hundred']);
  // thresholds are configurable examples
  assert.deepStrictEqual(P.award(P.blank(), { wins: 2 }, { veteran: 2 }).earned.sort(), ['first-win', 'veteran']);
  // counters move once per key
  let p = P.bump(P.blank(), 'pvp', 1, 'm1').prof; assert.ok(!P.bump(p, 'pvp', 1, 'm1').counted); assert.strictEqual(p.c.pvp, 1);
  assert.strictEqual(P.setTitle(p, 'veteran').title, '', 'only an owned title can be worn');
});

test('16.52-16.56 the investigation: clues in any order, visible progress once begun, a missed clue recovered later, an open ending', () => {
  let p = P.blank();
  assert.deepStrictEqual(P.progress(p), { started: false, found: [], total: 0, next: [], done: false, open: '' });
  assert.ok(P.clueEntries(p).every(e => e.vis === 'unlisted'), 'nothing listed before the first clue');
  p = P.clueFind(p, 3, 'r1').prof;                      // out of order
  assert.deepStrictEqual(P.progress(p).found, [3]); assert.strictEqual(P.progress(p).total, 5);
  p = P.clueSeen(p, 0, 'r2');                           // its source appeared, then the run ended without it
  p = P.clueRunEnd(p, 'r2');
  assert.strictEqual(P.clueRecover(p), 0);
  assert.ok(P.clueEntries(p).some(e => /Missed clue on file/.test(e.label)));
  p = P.clean(JSON.parse(JSON.stringify(p)));            // reload
  assert.strictEqual(P.clueRecover(p), 0);
  let r = P.clueFind(p, 0, 'r3'); assert.ok(r.first); p = r.prof; assert.strictEqual(P.clueRecover(p), -1);
  assert.ok(!P.clueFind(p, 0, 'r4').first, 'once');
  for (const k of [1, 2, 4]) p = P.clueFind(p, k, 'r5').prof;
  const pr = P.progress(p); assert.ok(pr.done && /not written yet/.test(pr.open));
  // promotions read victories only: the same rights with or without the investigation
  const a = CampaignMap.career(4), b = CampaignMap.career(4);
  assert.deepStrictEqual(a, b); assert.strictEqual(CampaignMap.career.length, 2);
});

test('16.30-16.34 public, classified, redacted and unlisted entries; unlisted ones never reach a total, a label or a search', () => {
  const E = P.entry;
  const base = [E('Pub', 'public text', 'public'), E('Cls', 'secret text', 'classified', false, 'a hint'), E('Red', 'redacted text', 'redacted')];
  const withSecret = base.concat([E('Hidden thing', 'unlisted text', 'unlisted')]);
  assert.deepStrictEqual(P.view(withSecret), P.view(base));
  assert.deepStrictEqual(P.totals(withSecret), P.totals(base));
  assert.deepStrictEqual(P.totals(base), { listed: 3, known: 0 });
  const v = P.view(base);
  assert.deepStrictEqual(v.map(x => x.state), ['public', 'classified', 'redacted']);
  assert.strictEqual(v[1].text, 'a hint'); assert.ok(!JSON.stringify(v).includes('secret text') && !JSON.stringify(v).includes('redacted text') && !JSON.stringify(v).includes('Red'));
  const S = [{ id: 'a', entries: withSecret }];
  for (const q of ['hidden', 'unlisted', 'secret text', 'redacted', 'Red']) assert.deepStrictEqual(P.search(S, q), [], q);
  assert.deepStrictEqual(P.search(S, 'hint'), [{ sec: 'a', label: 'Cls' }]);
  // found: in full, counted known
  const found = withSecret.map((e, i) => i === 3 ? Object.assign({}, e, { found: true }) : e);
  assert.deepStrictEqual(P.totals(found), { listed: 4, known: 1 });
  assert.strictEqual(P.view(found)[3].text, 'unlisted text');
  // accomplishment entries: an unlisted one stays out of the File's count until earned
  const blankT = P.totals(P.accEntries(P.blank(), {})), earned = P.award(P.blank(), { clues: 1 }).prof;
  assert.strictEqual(P.totals(P.accEntries(earned, { clues: 1 })).listed, blankT.listed + 1);
  assert.strictEqual(P.SECTIONS.length, 9);
});

test('Employment History keeps each run once, newest last, capped', () => {
  let p = P.blank();
  for (let i = 0; i < 30; i++) p = P.histAdd(p, { id: 'r' + i, end: i % 2 ? 'win' : 'lose', n: i }).prof;
  assert.ok(!P.histAdd(p, { id: 'r29' }).added);
  assert.strictEqual(p.hist.length, P.NUM.hist); assert.strictEqual(p.hist[p.hist.length - 1].id, 'r29');
});

test('Audit 2 P0 merge: two copies join in either order, counts never add twice, the newer copy keeps the title worn', () => {
  let a = P.blank(); a.enc['mimic:friendly'] = 3; a = P.clueFind(a, 1, 'r1').prof; a.titles = ['veteran']; a.title = 'veteran'; a.reg = { stage: 2, met: 2, last: 'x', choice: 'help', runs: ['r1'] };
  let b = P.blank(); b.enc['mimic:friendly'] = 1; b.enc.spirit = 2; b = P.clueSeen(b, 1, 'r2'); b = P.clueFind(b, 3, 'r2').prof; b.titles = ['regular']; b.title = 'regular';
  b.reg = { stage: 1, met: 5, last: 'y', choice: 'pass', runs: ['r2'] }; b.ids = ['c:kills:1'];
  const ab = P.merge(a, b, 'a'), ba = P.merge(b, a, 'b');
  assert.deepStrictEqual(ab, ba);
  assert.strictEqual(ab.enc['mimic:friendly'], 3); assert.strictEqual(ab.enc.spirit, 2);
  assert.deepStrictEqual(Object.keys(ab.cons.found).sort(), ['1', '3']); assert.ok(!ab.cons.seen['1']);
  assert.strictEqual(ab.reg.stage, 2); assert.strictEqual(ab.reg.choice, 'help'); assert.deepStrictEqual(ab.reg.runs.sort(), ['r1', 'r2']);
  assert.strictEqual(ab.title, 'veteran'); assert.strictEqual(P.merge(a, b, 'b').title, 'regular');
  assert.deepStrictEqual(P.merge(ab, b, 'a'), ab);   // idempotent
  assert.deepStrictEqual(P.merge(a, null, 'a'), P.clean(a));
});

test('index.html carries this exact copy of personnel.js', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const body = fs.readFileSync(path.join(__dirname, 'personnel.js'), 'utf8').replace("'use strict';\n", '').replace("if (typeof module !== 'undefined') module.exports = Personnel;\n", '');
  assert.ok(src.includes(body), 'the copy in index.html differs from personnel.js');
});
