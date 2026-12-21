// The Round 4 retest's exact probe (BBI-Testing-1-Round-4-Retest.md, T1-06), run against B_DUEL (default tests/rt/b-duel.cjs)
const src = require('node:fs').readFileSync(process.env.B_DUEL || 'tests/rt/b-duel.cjs', 'utf8')
const part = (a,b) => src.slice(src.indexOf(a), src.indexOf(b))
const probe = eval('(async (fault) => {' +
  part('async function matchedMove', 'async function soloFor') +
  part('const guard =', 'async function duel(') + `
  let n = 0
  const SPOTS = 'spots', SPOT = 'spot', FOES = 'foes'
  const still = async () => {}, note = () => {}, until = async () => {}
  const L = {frame:async () => 1, atF:async () => {
    if (++n === 3 && fault) throw Error('timeout at third placement')
  }}
  const J = async (p,e) => e === SPOTS ? [[1,0,[4]],[2,0,[4]],[3,0,[4]]] :
    e === FOES ? [] : e === SPOT ? {x:0,z:0} : 0
  const checks = [], check = (id,name,pass) => checks.push(pass)
  const mm = await guard(() => matchedMove(0,1,'probe',[]), {ok:false,tries:[]})
  moveCheck('probe',mm,{same:true})
  return [n,mm,checks]
})`)
Promise.all([probe(false), probe(true)]).then(x => console.log(JSON.stringify(x)))
