/* Testing 1 Round 6 test aid: text ranges with a width but no height.
   The Round 5 retest's Chromium, with the machine's Roboto Bold, reported every line of the hint with its width and zero height at its
   baseline although the words were painted. This aid makes any Chromium do the same: every text range reports each box with its
   width, at its baseline (80 % down its height), with no height. Element boxes are untouched. It is installed before the page's own
   scripts, so the game, the sign audit and the test's own readings all see the same flat boxes. window.__flatRanges counts the boxes
   flattened, so a run can show the condition was in force.
   Use: page.addInitScript(FLAT_AID) or context.addInitScript(FLAT_AID); the browser suites built on tests/rt/lab.cjs and
   tests/rt/t1-stick.cjs install it on every page when FLAT_RANGES=1. Test only: the game never loads it. */
const FLAT_AID = () => {
  const R = Range.prototype, rects = R.getClientRects, box = R.getBoundingClientRect;
  const flat = (q) => new DOMRect(q.x, q.y + q.height * 0.8, q.width, 0);
  window.__flatRanges = 0;
  R.getClientRects = function () { const out = [...rects.call(this)].map((q) => { if (q.width > 0.5 && q.height > 0.5) window.__flatRanges++; return flat(q); }); return Object.assign(out, { item: (i) => out[i] || null }); };
  R.getBoundingClientRect = function () { return flat(box.call(this)); };
};
const FLAT_ON = process.env.FLAT_RANGES === "1";
module.exports = { FLAT_AID, FLAT_ON };
