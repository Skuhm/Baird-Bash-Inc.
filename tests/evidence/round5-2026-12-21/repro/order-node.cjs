// net-lab's ordered-channel scheduling, verbatim logic: does delivery follow send order?
let tail = 0, out = [], n = 0;
const lat = 80, jit = 60;
const send = (i) => { const t = Math.max(1, lat + (Math.random() * 2 - 1) * jit); const at = Date.now() + t; tail = Math.max(tail, at); setTimeout(() => out.push(i), tail - Date.now()); };
const iv = setInterval(() => { for (let k = 0; k < 3; k++) send(n++); if (n >= 1500) { clearInterval(iv); setTimeout(() => { let inv = 0; for (let i = 1; i < out.length; i++) if (out[i] < out[i - 1]) inv++; console.log("node net-lab ordered channel: " + out.length + " delivered, " + inv + " out of send order"); }, 600); } }, 2);
