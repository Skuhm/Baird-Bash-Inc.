# Online PvP networking

This build adds to Codex's online PvP (`chatgpt/pvp-foundation`). The match rules and invasion rules are
unchanged; `tests/battle-equiv.cjs` replays long random matches through the old and new rule code and checks
every tick is identical.

## How a match is connected

- One host runs the real match at 60 ticks a second. Up to three guests join with the room code.
- Each guest keeps one link to the host, chosen in this order:
  1. WebRTC straight between the two devices,
  2. WebRTC through a TURN server (PeerJS's public TURN over UDP and TCP, or your own, see below),
  3. the backup relay (public MQTT brokers), when the devices cannot reach each other at all.
- A WebRTC link has two lanes. The reliable lane carries the lobby, picks, gold, tickets and notices. The
  fast lane never resends and never waits, and carries inputs and positions, so a lost packet never holds up
  the next one.
- Devices find each other through the free PeerJS link server (0.peerjs.com). If it cannot be reached, or
  has not answered within 8 s, the room opens over the backup relay instead, and keeps trying the link server
  in the background so direct links come up once it is back.
- Both sides ping once a second. A link quiet for 4 s is treated as gone and the guest dials again at once.
  While on the relay, the guest keeps trying WebRTC every 15 s and moves over when it works.

## Sync and lag

- Guests send their inputs 30 times a second (15 on the relay), each packet repeating the last 6 to 8 inputs,
  so a lost packet loses nothing.
- Each guest input moves that guest's hero exactly one step on the host, in order. A late input holds the hero
  for a tick; a bunch of late inputs is played two a tick. So the host ends up exactly where the guest's own
  screen predicted, and guests almost never see their hero corrected.
- Guests move their own hero the moment they press, using the same `steer` code the host runs, and replay any
  inputs the host has not confirmed yet each time an update arrives.
- Everyone else is drawn a little in the past, between two host updates, so motion is smooth through jitter.
  The delay adapts to the connection (50 to 200 ms).
- Sword swings are judged against where the guest saw its targets when it swung (up to 250 ms back).
  Shots are not rewound: they fly on the host from where the shooter is.
- The host sends each guest only the world that guest is looking at, about 30 times a second (10 on the relay),
  at about 0.3 to 1 KB each. Gold, tickets, picks and notices go only when they change.

## Reconnecting

- A seat belongs to a token kept in the browser tab. A guest that drops, or reloads the page and presses Join
  again, gets the same seat back. Its hero holds still while it is gone; after 15 s it is eliminated (the rule
  Codex's build already had).
- The host saves the match in the tab once a second. If the host reloads within 90 s, the Online menu shows
  "Resume hosting match …" and the guests reconnect on their own. Guests wait up to 30 s for the host.
- The host keeps running the match while its tab is in the background.

## Your own TURN server

Some networks (strict company or school Wi-Fi, some mobile carriers) block WebRTC except through TURN. The
public PeerJS TURN server is shared and can be slow. To use your own, run in the browser console on each device:

```js
localStorage.setItem("bbi-turn", JSON.stringify([{ urls: "turn:your.server:3478", username: "u", credential: "p" }]))
```

## Testing

Run from the repo root.

```sh
node --test tests/authority.cjs tests/battle-equiv.cjs invasion-rules.test.cjs arena-rules.test.cjs
node pvp-test.cjs
# needs jsdom@24 and three@0.128.0 in NODE_PATH
node tests/net-stress.cjs          # every mode, bad links, TURN, relay only, drops, reloads, link server down
node tests/solo-smoke.cjs          # single player: a run and a practice room in every zone, no page errors
node tests/coop-charms.cjs 4        # campaign co-op on 4 phones: charms, charm counters and power caps agree, fingerprints match
node tests/online-bots.cjs           # Play with Friends! menu, and bots in empty Online PvP seats: every mode plays out alone
node tests/net-probe.cjs index.html 60 10 0.02   # input response and smoothness on one link
```

`tests/net-lab.cjs` boots full copies of the game in jsdom and joins them through a simulated internet with
latency, jitter, loss and cut links. It is a model: real NATs, real TURN servers and real phones still need a
real test.
