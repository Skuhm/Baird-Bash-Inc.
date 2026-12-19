// The pilots' path finder (page code), shared by the jsdom match tests (mw-lab.cjs) and the browser ones (browser-pilot.cjs).
"use strict";
/* a path finder for the pilot that only reads the room (props, pits, room shape): a breadth-first search on a 0.3 grid that returns
   the next point to walk to. It changes nothing in the game. */
const NAV = `window.__free = window.__free || function (x, z) { const r = TUNE.pR + 0.05; if (x < -W + r || x > W - r || z > D - r || z < -D + r) return false;
    for (const pr of g.props) { if (pr.dead || pr.walk) continue; if (pr.stand && pr.h <= ((g.p && g.p.gy) || 0) + 0.05) continue; if (propOverlap(pr, x, z, r)) return false; }
    return !(typeof shapeHit === 'function' && shapeHit(x, z, r)); };
/* hop (Audit 2, low walls): when no walking path exists, a second search may cross low walls and pits (a hop or a dash clears
   them); the answer then carries a third value, true when that crossing is within the next steps, so the pilot hops there */
/* fine (Audit 2 re-audit, duel-browser): when the 0.3 grid finds no way, the search runs again on a 0.1 grid with the hero's own radius
   (plus 0.005), so a gap a hero fits through is not missed (the Crucible's one-hero passage beside its wall, for one); if that finds none
   either, once more with props that break (crates, barrels) counted as passable. The pilot still only reads the room */
window.__nav = window.__nav || function (sx, sz, tx, tz, hop, fine) {
  const step = fine ? 0.1 : 0.3, r = TUNE.pR + (fine ? 0.005 : 0.05), nx = Math.ceil(2 * W / step) + 1, nz = Math.ceil((2 * D + 3) / step) + 1;
  const X = (i) => -W + i * step, Z = (j) => -D - 2 + j * step;
  const gy = (g.p && g.p.gy) || 0;
  const hopAt = (x, z) => { for (const pr of g.props) if (!pr.dead && (pr.hop || pr.pit) && !(pr.stand && pr.h <= gy + 0.05) && propOverlap(pr, x, z, r)) return true; return false; };
  const free = (x, z) => { if (x < -W + r || x > W - r || z > D - r) return false; if (z < -D + r && !(Math.abs(x - tx) < 1.2 && tz < -D)) return false;
    for (const pr of g.props) { if (pr.dead || pr.walk) continue; if (pr.stand && pr.h <= gy + 0.05) continue; if (hop && pr.hop) continue; if (fine === 2 && pr.hp > 0) continue; if (propOverlap(pr, x, z, r)) return false; }
    if (hop) { for (const pr of g.props) if (!pr.dead && pr.shape && propOverlap(pr, x, z, r)) return false; return true; }
    return !(typeof shapeHit === 'function' && shapeHit(x, z, r)); };
  const ci = (x) => Math.max(0, Math.min(nx - 1, Math.round((x + W) / step))), cj = (z) => Math.max(0, Math.min(nz - 1, Math.round((z + D + 2) / step)));
  const s0 = ci(sx) + cj(sz) * nx, t0 = ci(tx) + cj(tz) * nx;
  const prev = new Int32Array(nx * nz).fill(-1), q = [s0]; prev[s0] = s0;
  const ok = new Int8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ok[i + j * nx] = free(X(i), Z(j)) ? 1 : 0;
  ok[t0] = 1; ok[s0] = 1;
  const nb = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let found = false;
  for (let h = 0; h < q.length; h++) { const c = q[h]; if (c === t0) { found = true; break; } const i = c % nx, j = (c - i) / nx;
    for (const [a, b] of nb) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const n = ii + jj * nx;
      if (prev[n] >= 0 || !ok[n]) continue; if (a && b && (!ok[i + a + j * nx] || !ok[i + (j + b) * nx])) continue; prev[n] = c; q.push(n); } }
  if (!found) return hop || fine === 2 ? null : window.__nav(sx, sz, tx, tz, false, fine ? 2 : true);
  const path = []; for (let c = t0; c !== s0; c = prev[c]) path.push(c); path.reverse();
  const k = path[Math.min(path.length - 1, fine ? 5 : 3)]; const i = k % nx;
  /* fine 2: the only way on goes through a crate or another prop that breaks: the third value says one is within the next steps, so
     the pilot swings at it (it breaks props only by hitting them, as a player does) */
  const brkAt = (x, z) => { for (const pr of g.props) if (!pr.dead && pr.hp > 0 && propOverlap(pr, x, z, r + 0.15)) return true; return false; };
  if (fine === 2) { let soon = false; for (let m = 0; m < Math.min(path.length, 5) && !soon; m++) { const c = path[m], ii = c % nx; soon = brkAt(X(ii), Z((c - ii) / nx)); } return [X(i), Z((k - i) / nx), false, soon]; }
  if (!hop) return [X(i), Z((k - i) / nx)];
  let soon = false; for (let m = 0; m < Math.min(path.length, 4) && !soon; m++) { const c = path[m], ii = c % nx; soon = hopAt(X(ii), Z((c - ii) / nx)); }
  return [X(i), Z((k - i) / nx), soon];
};`;
module.exports = { NAV };
