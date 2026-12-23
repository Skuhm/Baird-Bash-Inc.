// How a test's walk eases onto a mark when the page draws slowly (Testing 1 Round 8, priority 4). Used by tests/rt/t1-hint-stick.cjs (real
// touch contacts and the desktop's input, full WebGL) and by tests/gate-walk.cjs (the same decisions, game step by game step).
//
// The Round 7 steer measured the way covered between two decisions but forgot it at every new leg (it began again at 0.35), and read the
// distance and the position in two separate calls while the hero walked on. At 1280x800 the first command of "toward gate stop1" was full
// stick from 2.9 away; one decision later the hero stood past the line (z -6.10), and what was left of the walk let go 1.0857 from the mark
// (the Round 7 retest, four runs alike). Here:
//   - what is remembered is the game time between two decisions, for the whole page and not for one leg, and it starts slow (0.8 s, the
//     retest's own pace at 400 ms a frame), so the first command of a leg is never a guess that the page is fast;
//   - a command covers at most half the way left at that pace;
//   - close to the mark (NEAR_BY, or whenever a decision would carry the hero over a third of the way) the stick is pushed for one drawn frame
//     and let go: at most 6 game steps, whatever the machine;
//   - the caller lets go at the mark, waits until the hero stands still, reads where that is, and goes on if it is not the mark.
// Only the test's thumb changes: the hero's speed, the collisions, the gates and the distance a check allows are the game's and the test's own.
"use strict";
const SPEED = 5.4, NEAR_BY = 1.7, SLOW = 0.8, FRAME = 0.1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function pace() { return { dt: SLOW, push: FRAME, speed: SPEED, n: 0 }; }
/* what one decision really took: dt game seconds, `way` covered at stick k, pushed (one frame) or held */
function seen(p, dt, way, k, pushed) {
  if (!(dt >= 0)) return p;
  p.n++;
  if (pushed) p.push = clamp(Math.max(dt, p.push * 0.8), 1 / 60, 1.5); else p.dt = clamp(Math.max(dt, p.dt * 0.7), 1 / 60, 3);
  if (!pushed && dt > 0.05 && k > 0.5) p.speed = clamp(Math.max(p.speed, way / dt / k), SPEED, 12);
  return p;
}
function decide(p, dist) {
  const reach = p.speed * p.dt;
  if (dist < NEAR_BY || dist < reach / 3) return { push: true, k: clamp(dist / (2 * p.speed * p.push), 0.2, 1) };
  return { push: false, k: clamp(dist / (2 * reach), 0.15, 1) };
}
module.exports = { pace, seen, decide, SPEED, NEAR_BY };
