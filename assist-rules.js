'use strict';
// Accessibility and family co-op rules (BBI-Accessibility-and-Family-Coop.md, V, Dec 23). Pure rules: no DOM, no game globals.
// Three separate things, never mixed (section 2, 4 and 8 of the brief):
//   a personal PROFILE   how much help one player gets with their own hero. Saved on their device, private, never shown to others.
//   the party's RULES    what the group shares: recovery, retries, deadlines, pace. The host (or the solo player) picks them.
//   a match POLICY       which gameplay assists a PvP match allows. Everyone in the match plays by it.
// effective() combines them: the match policy first, then the party's rules, then the player's own profile.
// No profile (or the Standard preset) and the 'classic' rules are the game as it was: every number below is then neutral.
const AssistRules = (() => {
  const VERSION = 1;
  // One setting per line: k its key, n its name, o the option names, v the values, group for the settings screen, d what it does.
  // The order is the save order: only ever add at the end.
  const SET = [
    { k: 'atk', n: 'Automatic attacks', o: ['Off', 'On'], v: [0, 1], group: 'fight', d: 'Your hero attacks what is in reach. You choose where to go.' },
    { k: 'wpn', n: 'Smart weapon', o: ['Off', 'On'], v: [0, 1], group: 'fight', d: 'Swings up close and shoots from afar, only at what can be hurt.' },
    { k: 'aim', n: 'Enhanced aim', o: ['Off', 'On'], v: [0, 1], group: 'fight', d: 'Swings and shots turn to the foe in the way you steer.' },
    { k: 'combo', n: 'Combo assist', o: ['Off', 'On'], v: [0, 1], group: 'fight', d: 'Hold ATTACK and the three swings follow each other. No fast tapping.' },
    { k: 'buf', n: 'Early presses', o: ['Normal', 'Forgiving', 'Very forgiving'], v: [0, 0.15, 0.3], group: 'fight', d: 'A press that comes a moment too early still counts.', unit: 's' },
    { k: 'dodge', n: 'Automatic dodge', o: ['Off', 'Partial', 'On'], v: [0, 1, 2], group: 'move', d: 'Dashes when a hit is about to land and there is a safe spot. Partial: only for marked attacks.' },
    { k: 'haz', n: 'Hazard avoidance', o: ['Off', 'Partial', 'On'], v: [0, 1, 2], group: 'move', d: 'Bends your path around danger and ledges. Partial: only for danger you can see marked.' },
    { k: 'jump', n: 'Automatic jumping', o: ['Off', 'On'], v: [0, 1], group: 'move', d: 'Hops gaps and low walls when you walk at them.' },
    { k: 'beat', n: 'Steps on the beat', o: ['Off', 'On'], v: [0, 1], group: 'move', d: 'In the Drum Vaults, hold a direction and every step lands on the beat.' },
    { k: 'guide', n: 'Objective guidance', o: ['Off', 'On'], v: [0, 1], group: 'see', d: 'An arrow and a few words say what this room wants.' },
    { k: 'pick', n: 'Automatic pickups', o: ['Off', 'On'], v: [0, 1], group: 'move', d: 'Gold, hearts and gems come to you from farther away.' },
    { k: 'prot', n: 'Damage protection', o: ['Off', '15%', '30%', '45%', '60%', '80%', '100%'], v: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1], group: 'safe', d: 'How much of each hit is taken away.' },
    { k: 'grace', n: 'Protection after a hit', o: ['Normal', 'Extended', 'Generous'], v: [1, 1.5, 2.25], group: 'safe', d: 'How long you are safe after a hit.', unit: 'x' },
    { k: 'knock', n: 'Knockback', o: ['Normal', 'Reduced', 'Disabled'], v: [1, 0.4, 0], group: 'safe', d: 'How far a hit pushes you.' },
    { k: 'rev', n: 'Automatic recovery', o: ['Off', 'On'], v: [0, 1], group: 'safe', d: 'You get back up on your own, when the recovery rules allow it.' },
    { k: 'recs', n: 'Upgrade recommendations', o: ['Off', 'On'], v: [0, 1], group: 'see', d: 'Marks the card that fits your build and says why. You still choose.' },
    { k: 'abil', n: 'Automatic abilities', o: ['Off', 'On'], v: [0, 1], group: 'fight', d: 'Uses the dash for attacks when it is free and safe.' },
    { k: 'scarce', n: 'Use scarce items too', o: ['Never', 'Allowed'], v: [0, 1], group: 'fight', d: 'Lets automatic abilities spend things you only have a few of, like Blanks.' },
    { k: 'catch', n: 'Catch up on your own', o: ['Off', 'On'], v: [0, 1], group: 'team', d: 'Brings you back to your buddy when you fall far behind in the same room.' },
    { k: 'pull', n: 'Buddy may pull you out', o: ['Never', 'Ask me', 'Always'], v: [0, 1, 2], group: 'team', d: 'An emergency rescue moves you next to your buddy.' },
    { k: 'carry', n: 'Riding together', o: ['Ask me', 'Say yes to my buddy'], v: [0, 1], group: 'team', d: 'What happens when a teammate asks to ride with you or to carry you.' },
    { k: 'inp', n: 'Ways to play', o: ['All controls', 'Just move', 'One button with a buddy', 'Single switch'], v: [0, 1, 2, 3], group: 'input', d: 'Play with fewer inputs. Menus work with the same control.' },
    { k: 'scan', n: 'Scanning speed', o: ['Slow', 'Medium', 'Fast'], v: [2, 1.3, 0.8], group: 'input', d: 'Single switch: how long each choice stays marked.', unit: 's' },
    { k: 'hold', n: 'Hold buttons', o: ['Hold', 'Tap on, tap off', 'Holds by itself'], v: [0, 1, 2], group: 'input', d: 'How a held ATTACK works.' },
  ];
  const IX = {}; SET.forEach((s, i) => { IX[s.k] = i; });
  // The four presets of section 2, as option numbers. Anything a row leaves out is option 0 (the game's own behaviour); pull starts at Ask me
  const BASE = { pull: 1, scan: 1 };
  const PRESETS = {
    full: { n: 'Full Assist', d: 'You choose where to go. The game fights, dodges and keeps you out of trouble.',
      s: { atk: 1, wpn: 1, aim: 1, combo: 1, buf: 2, dodge: 2, haz: 2, jump: 1, beat: 1, guide: 1, pick: 1, prot: 4, grace: 2, knock: 1, rev: 1, recs: 1, catch: 1, pull: 2, carry: 1 } },
    guided: { n: 'Guided', d: 'You steer and time the big moments. The game keeps swinging and shows the way.',
      s: { atk: 1, wpn: 1, aim: 1, combo: 1, buf: 1, dodge: 1, haz: 2, jump: 1, beat: 1, guide: 1, pick: 1, prot: 2, grace: 1, recs: 1, catch: 1 } },
    light: { n: 'Light Assist', d: 'You do the fighting. Aim, pickups and guidance help a little.',
      s: { aim: 1, buf: 1, haz: 1, guide: 1, pick: 1 } },
    standard: { n: 'Standard', d: 'The game as it is, with no added help.', s: {} },
  };
  const PRESET_IDS = ['full', 'guided', 'light', 'standard'];
  function preset(id) { const P = PRESETS[id] || PRESETS.standard, o = {}; for (const s of SET) o[s.k] = P.s[s.k] !== undefined ? P.s[s.k] : BASE[s.k] || 0; return o; }
  function clean(o) {   // any object, an old save or nothing: a whole profile, every unknown value back to the game's own behaviour
    const r = {}; for (const s of SET) { const x = o && typeof o === 'object' ? o[s.k] : undefined; r[s.k] = Number.isInteger(x) && x >= 0 && x < s.o.length ? x : BASE[s.k] || 0; }
    return r;
  }
  function presetOf(p) { const c = clean(p); return PRESET_IDS.find(id => { const q = preset(id); return SET.every(s => s.group === 'input' || s.k === 'carry' || s.k === 'pull' || q[s.k] === c[s.k]); }) || 'custom'; }   // how you press buttons and what buddies may do don't change which preset it is
  const val = (p, k) => { const s = SET[IX[k]]; return s.v[(p && p[k]) | 0] !== undefined ? s.v[(p && p[k]) | 0] : s.v[0]; };
  function lineOf(k, i) { const s = SET[IX[k]]; return s.o[i | 0] + (s.unit === 's' && s.v[i | 0] ? ' (' + s.v[i | 0] + ' s)' : s.unit === 'x' && s.v[i | 0] !== 1 ? ' (' + s.v[i | 0] + ' times)' : s.k === 'knock' && s.v[i | 0] === 0.4 ? ' (40%)' : ''); }
  function anyHelp(p) { const c = clean(p), q = preset('standard'); return SET.some(s => s.group !== 'team' && s.k !== 'scan' && c[s.k] !== q[s.k]); }

  // The party's rules (section 4). rec names the recovery preset. 99 = no limit. In a preset row:
  //   lan   a knocked-out player becomes a Spirit Lantern (0: the old way, down until the room ends)
  //   shel  voluntary shelter        resc  rescues per player per room by a teammate     auto  seconds until automatic rescue (0: off)
  //   amax  automatic rescues per player per room      pig  riding and other buddy moves     spir  uses of each spirit action per room (99: only the cooldown)
  //   wipe  room retries per run after everyone falls   hp   share of health on a rescue      safe  seconds of protection after it
  //   team  team hits and helper switches
  const REC = {
    classic: { n: 'Room end', d: 'As before: a knocked-out player gets back up when the room ends.', lan: 0, shel: 0, resc: 0, auto: 0, amax: 0, pig: 0, spir: 0, wipe: 0, hp: 0.3, safe: 1.5, team: 0 },
    standard: { n: 'Standard lanterns', d: 'A knocked-out player floats as a lantern. A teammate can save each player once a room.', lan: 1, shel: 0, resc: 1, auto: 0, amax: 0, pig: 0, spir: 2, wipe: 0, hp: 0.3, safe: 1.5, team: 0 },
    assisted: { n: 'Assisted', d: 'Rescues, shelter, riding together and a slow automatic rescue. Two room retries.', lan: 1, shel: 1, resc: 3, auto: 9, amax: 2, pig: 1, spir: 99, wipe: 2, hp: 0.4, safe: 2, team: 1 },
    family: { n: 'Family', d: 'Nobody is out for long. Rescues have no limit, and a lost room starts again.', lan: 1, shel: 1, resc: 99, auto: 4, amax: 99, pig: 1, spir: 99, wipe: 99, hp: 0.5, safe: 2.5, team: 1 },
  };
  const REC_IDS = ['classic', 'standard', 'assisted', 'family'];
  const PARTY = [
    { k: 'rec', n: 'Recovery', o: REC_IDS.map(id => REC[id].n), d: 'What happens when someone falls.' },
    { k: 'shel', n: 'Shelter in a lantern', o: ['As recovery says', 'Off', 'On'], d: 'A player can ride out a hard moment as a lantern and keeps their health.' },
    { k: 'pig', n: 'Riding together', o: ['As recovery says', 'Off', 'On'], d: 'Riding on a teammate, holding hands and other buddy moves.' },
    { k: 'lives', n: 'Shared lives', o: ['Not used', '3', '5', '9'], v: [0, 3, 5, 9], d: 'One pool for the whole run. Every rescue in a room takes one.' },
    { k: 'time', n: 'Room time', o: ['Normal', '+25%', '+50%', 'No limit'], v: [1, 1.25, 1.5, 0], d: 'More time where a clock can beat you. Survive rooms stay as long as they are.' },
    { k: 'pace', n: 'Game speed', o: ['100%', '90%', '75%', '50%'], v: [1, 0.9, 0.75, 0.5], d: 'Everything slows down together: foes, beats and you.' },
    { k: 'fail', n: 'A lost room', o: ['Costs health', 'Try it again', 'Go on'], d: 'Standard costs 20 HP and the reward. Try again starts the room over. Go on keeps your health; the room still counts as lost.' },
    { k: 'solo', n: 'Solo recovery', o: ['Off', 'Twice a room', 'No limit'], v: [0, 2, 99], d: 'Playing alone: get back up on your own when Automatic recovery is on.' },
  ];
  const PIX = {}; PARTY.forEach((s, i) => { PIX[s.k] = i; });
  function party(o) { const r = {}; for (const s of PARTY) { const x = o && typeof o === 'object' ? o[s.k] : undefined; r[s.k] = Number.isInteger(x) && x >= 0 && x < s.o.length ? x : 0; } return r; }
  const isClassic = o => PARTY.every(s => !party(o)[s.k]);
  // the numbers the game reads
  function rules(o) {
    const c = party(o), R = Object.assign({}, REC[REC_IDS[c.rec]]); delete R.n; delete R.d;
    R.id = REC_IDS[c.rec];
    if (c.shel) R.shel = c.shel === 2 && R.lan ? 1 : 0;
    if (c.pig) R.pig = c.pig === 2 ? 1 : 0;
    const pv = k => PARTY[PIX[k]].v[c[k]];
    R.lives = R.lan ? pv('lives') : 0; R.time = pv('time'); R.pace = pv('pace'); R.fail = c.fail; R.solo = pv('solo');
    return R;
  }
  // what the lobby shows before play: the effective limits in plain words
  function rulesText(o, many) {
    const R = rules(o), t = [], n = (k, one, more) => k >= 99 ? 'no limit' : k + ' ' + (k === 1 ? one : more);
    if (many !== false) {
      if (!R.lan) t.push('Knocked out: back up when the room ends, with 30% health');
      else {
        t.push('Knocked out: a lantern until a teammate touches or hits it (' + (R.resc >= 99 ? 'no limit' : n(R.resc, 'time', 'times') + ' per player each room') + '), back with ' + Math.round(R.hp * 100) + '% health and ' + R.safe + ' s of protection');
        t.push(R.auto ? 'Automatic rescue after ' + R.auto + ' s for players who turn it on (' + (R.amax >= 99 ? 'no limit' : n(R.amax, 'time', 'times') + ' each room') + ')' : 'No automatic rescue: a teammate has to help');
        t.push('Shelter: ' + (R.shel ? 'on' : 'off') + '. Riding together: ' + (R.pig ? 'on' : 'off'));
        if (R.lives) t.push(R.lives + ' shared lives for the run');
      }
      t.push('Everyone falls: ' + (R.wipe >= 99 ? 'the room starts again' : R.wipe ? 'the room starts again, ' + n(R.wipe, 'time', 'times') + ' a run' : 'the run ends'));
    } else if (R.solo) t.push('Back up on your own: ' + (R.solo >= 99 ? 'no limit' : R.solo + ' times a room') + ', when Automatic recovery is on');
    if (R.time !== 1) t.push(R.time ? 'Room clocks last ' + Math.round((R.time - 1) * 100) + '% longer' : 'No room clocks');
    if (R.pace !== 1) t.push('Game speed ' + Math.round(R.pace * 100) + '%');
    if (R.fail) t.push(R.fail === 1 ? 'A lost room starts again' : 'A lost room costs no health');
    return t;
  }

  // PvP (section 8). A match says up front which gameplay assists it allows; the rest are off for everyone in it.
  // Accessibility that decides nothing (remapping, text, colours, sound, the ways to press a button) is never limited.
  const POLICY_GROUPS = [
    { bit: 1, k: 'fight', n: 'Aim and attack help', keys: ['atk', 'wpn', 'aim', 'combo', 'buf', 'abil', 'scarce'] },
    { bit: 2, k: 'move', n: 'Movement help', keys: ['haz', 'jump', 'beat', 'pick'] },
    { bit: 4, k: 'dodge', n: 'Automatic dodge', keys: ['dodge'] },
    { bit: 8, k: 'safe', n: 'Damage protection', keys: ['prot', 'grace', 'knock'] },
  ];
  const POLICY = [
    { id: 'balanced', n: 'Balanced', d: 'The same rules for everyone: no gameplay help.', mask: 0 },
    { id: 'casual', n: 'Casual', d: 'The host picks which help is allowed.', mask: 3 },
    { id: 'open', n: 'Unrestricted', d: 'Every kind of help is allowed.', mask: 15 },
  ];
  function policy(o) { const id = Number.isInteger(o && o.id) && o.id >= 0 && o.id < 3 ? o.id : 0; return { id, mask: id === 1 ? (Number.isInteger(o.mask) ? o.mask & 15 : 3) : POLICY[id].mask }; }
  function policyText(o) { const P = policy(o), g = POLICY_GROUPS.filter(x => P.mask & x.bit).map(x => x.n.toLowerCase()); return POLICY[P.id].n + ': ' + (g.length ? g.join(', ') + ' allowed for everyone' : 'no gameplay help for anyone'); }

  // The one place where the three meet. mode: 'solo', 'coop', 'pvp' or 'practice'. Nothing here writes to the saved profile.
  function effective(profile, mode, partyRules, matchPolicy) {
    const e = clean(profile);
    if (mode === 'pvp') {
      const m = policy(matchPolicy).mask, off = preset('standard');
      for (const G of POLICY_GROUPS) if (!(m & G.bit)) for (const k of G.keys) e[k] = off[k];
      e.rev = 0; e.catch = 0; e.pull = 0; e.carry = 0;   // no co-op rescue in a match
    } else if (mode === 'coop') { if (!rules(partyRules).auto) e.rev = 0; }
    else if (mode === 'solo') { if (!rules(partyRules).solo) e.rev = 0; }
    return e;
  }
  // what the shared game needs to know about one hero: nothing about why, only the numbers. Neutral = null
  function simOf(e) {
    const s = { dr: val(e, 'prot'), gr: val(e, 'grace'), kn: val(e, 'knock'), rv: val(e, 'rev'), mg: val(e, 'pick'), bf: val(e, 'buf'), pl: val(e, 'pull'), cy: val(e, 'carry') };
    return s;
  }
  // a profile's shared part and the party's rules travel as short strings of option numbers
  const SIMK = ['prot', 'grace', 'knock', 'rev', 'pick', 'buf', 'pull', 'carry'];
  const packSim = e => 'a' + SIMK.map(k => (e[k] | 0).toString(36)).join('');
  function readSim(t) { if (typeof t !== 'string' || t[0] !== 'a' || t.length !== SIMK.length + 1) return null; const e = {}; SIMK.forEach((k, i) => { e[k] = parseInt(t[i + 1], 36); }); return simOf(clean(e)); }
  const packParty = o => { const c = party(o); return 'p' + PARTY.map(s => c[s.k].toString(36)).join(''); };
  function readParty(t) { if (typeof t !== 'string' || t[0] !== 'p' || t.length !== PARTY.length + 1) return party(null); const o = {}; PARTY.forEach((s, i) => { o[s.k] = parseInt(t[i + 1], 36); }); return party(o); }

  // Saving: { v, cur, prev, party, seen, no }. An older, newer or broken save keeps what can be read and is otherwise Standard
  function load(text) {
    let o = null; try { o = JSON.parse(text || 'null'); } catch (e) { o = null; }
    const ok = o && typeof o === 'object' && !Array.isArray(o);
    return { v: VERSION, cur: clean(ok ? o.cur : null), prev: ok && o.prev ? clean(o.prev) : null, party: party(ok ? o.party : null),
      off: ok && o.off && typeof o.off === 'object' && !Array.isArray(o.off) ? Object.assign({}, o.off) : {}, auto: ok && o.auto === 1 ? 1 : 0, quiet: ok && o.quiet === 1 ? 1 : 0, soloSet: ok && o.soloSet === 1 ? 1 : 0 };
  }
  const save = o => JSON.stringify({ v: VERSION, cur: o.cur, prev: o.prev, party: o.party, off: o.off, auto: o.auto, quiet: o.quiet, soloSet: o.soloSet ? 1 : 0 });

  // All the numbers to tune after playtests, in one place (section 4, "Tuning still to test")
  const TUNE = Object.freeze({
    rescueWait: 0.8,       // seconds as a lantern before a teammate's touch counts, so nobody pops up in the same hit
    rescueR: 0.95,         // how close a touch is
    lanSpeed: 6.2,         // lantern speed
    shelMin: 1, shelCd: 8, shelSafe: 1, shelLong: 3,   // shelter: shortest stay, wait before the next one, protection on leaving (only after a stay of shelLong)
    safeTry: 0.25,         // seconds between looks for a safe place to come back
    soloWait: 2.5, soloHp: 0.4, soloSafe: 2,           // solo recovery
    retryHp: 0.6,          // a retried room starts with at least this much health
    spirit: Object.freeze({ light: 9, draw: 9, shield: 10, fetch: 8, cheer: 10, guide: 6 }),   // cooldown of each spirit action
    lightT: 5, lightDmg: 1.1, drawT: 3, shieldHp: 14, shieldT: 7, cheerT: 5, cheerDmg: 1.1, cheerSpd: 1.08, fetchR: 4.5,
    rideShield: 8,         // cooldown of a passenger's shield
    pullCd: 12, pullAsk: 3, teleCd: 8, teleFar: 7, askT: 12, giftT: 15, helpT: 5,
    teamWin: 1.2, teamDmg: 1.2, teamCd: 1.5,           // a team hit: two heroes hit the same foe within teamWin seconds
    guard: 0.5,            // a guardian takes this share of a buddy's hit
    switchT: 0.9, switchCd: 25, switchStun: 3,         // a helper switch
    dodgeLead: 0.3, dodgeGap: 0.7,                     // automatic dodge: how late, and the shortest time between two
    steerT: 0.75,          // how far ahead hazard avoidance looks
    pushT: 0.6,            // keep steering at a ledge this long and the ledge guard lets go
  });

  // Section 7: private suggestions. n: how many times within s seconds. set: what an accepted suggestion turns on
  const ADAPT = [
    { id: 'fall', n: 3, s: 150, why: 'You fell a few times.', offer: 'Turn on ledge help and automatic jumping?', set: { haz: 2, jump: 1 } },
    { id: 'miss', n: 14, s: 60, why: 'Many swings and shots missed.', offer: 'Turn on enhanced aim?', set: { aim: 1 } },
    { id: 'beat', n: 10, s: 60, why: 'The beat is slipping away.', offer: 'Turn on steps on the beat?', set: { beat: 1 } },
    { id: 'shot', n: 5, s: 75, why: 'A lot of shots are hitting you.', offer: 'Turn on automatic dodge?', set: { dodge: 2 } },
    { id: 'lost', n: 2, s: 120, why: 'You keep losing your team.', offer: 'Turn on catching up on your own?', set: { catch: 1 }, coop: true },
    { id: 'time', n: 2, s: 600, why: 'The clock ran out twice.', offer: 'Give rooms 25% more time?', party: { time: 1 } },
    { id: 'card', n: 3, s: 900, why: 'Upgrade choices take a while.', offer: 'Mark the card that fits your build?', set: { recs: 1 } },
  ];
  const ADAPT_GAP = 90, ADAPT_QUIET = 3;   // seconds between two suggestions; a kind that was dismissed this often is never offered again
  function adaptNew() { return { ev: {}, last: -1e9 }; }
  // note one difficulty. Returns the suggestion to show now, or null. cur: the profile, off: { id: times dismissed }
  function adaptNote(st, id, t, cur, off, o) {
    o = o || {};
    const A = ADAPT.find(a => a.id === id); if (!A) return null;
    const l = (st.ev[id] || []).filter(x => t - x < A.s && x <= t); l.push(t); st.ev[id] = l.slice(-40);
    if (l.length < A.n || o.quiet || (off && (off[id] | 0) >= ADAPT_QUIET) || t - st.last < ADAPT_GAP || (A.coop && !o.coop)) return null;
    if (A.set && Object.keys(A.set).every(k => (cur[k] | 0) >= A.set[k])) return null;   // that help is already on
    if (A.party && (o.pvp || (o.party && Object.keys(A.party).every(k => (o.party[k] | 0) >= A.party[k])))) return null;
    if (o.pvp && A.set) return null;
    st.last = t; st.ev[id] = [];
    return A;
  }
  // accepting only ever raises help; nothing here can lower it
  function adaptApply(cur, A) { const r = clean(cur); if (A && A.set) for (const k in A.set) r[k] = Math.max(r[k], A.set[k]); return clean(r); }

  return { VERSION, SET, PRESETS, PRESET_IDS, preset, clean, presetOf, val, lineOf, anyHelp, REC, REC_IDS, PARTY, party, isClassic, rules, rulesText,
    POLICY, POLICY_GROUPS, policy, policyText, effective, simOf, packSim, readSim, packParty, readParty, load, save, TUNE, ADAPT, ADAPT_GAP, ADAPT_QUIET, adaptNew, adaptNote, adaptApply };
})();
if (typeof module !== 'undefined') module.exports = AssistRules;
