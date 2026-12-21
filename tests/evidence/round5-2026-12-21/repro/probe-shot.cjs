// Shot-history probe: shotRetry with a completed void try, then an exception on the second try (B_DUEL selects the driver)
const src = require('node:fs').readFileSync(process.env.B_DUEL || 'tests/rt/b-duel.cjs', 'utf8')
const part = (a,b) => src.slice(src.indexOf(a), src.indexOf(b))
const probe = eval('(async (fault) => {' + part('  async function shotRetry', '  /* ---- movement') + part('const guard =', 'async function duel(') + `
  let n = 0
  const one = async (k) => { n++; if (fault && k === 1) throw Error('timeout in the second shot window'); return { valid: false, fs: [], sum: { unconfirmed: [{ f: 9 }], unknown: [] }, spot: { x: k, z: 0, heading: 4 } } }
  const r = await guard(() => shotRetry(one), NOSHOT)
  return [n, r.sum.tries || null, r.sum.error || r.error || null]
})`)
Promise.all([probe(false), probe(true)]).then(x => console.log(JSON.stringify(x)))
