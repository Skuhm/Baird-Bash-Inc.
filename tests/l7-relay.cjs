// Optional local MQTT fallback for mixed-style Chromium labs without ICE candidates.
// Set L7_RELAY=1. Only the broker URL changes in the game under test.
module.exports = async port => {
  if (!process.env.L7_RELAY) return 'const RELAYS = [];';
  const aedes = require('aedes')();
  const server = require('http').createServer();
  require('websocket-stream').createServer({server}, aedes.handle);
  await new Promise(resolve=>server.listen(port, '127.0.0.1', resolve));
  return 'const RELAYS = ["ws://127.0.0.1:' + port + '/mqtt"];';
};
// Optional stress runner for software rendering. Execute the same scene updates
// every frame and only reduce GPU submissions. Never used for performance data.
module.exports.sample = async page=>{
 const every=Number(process.env.L7_SAMPLE||1);
 if(every>1)await page.evaluate(n=>__T.ev(`(()=>{
 const draw=renderer.render.bind(renderer);
 let i=0;
 renderer.render=(...args)=>{if(args[0]===scene)i++;if(i%${n}===0)return draw(...args)};
 })()`),every);
};
