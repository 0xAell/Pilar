# Pilar

Lightweight pixel-art Farcaster mini app with a realtime shared world.

Technical highlights
- FID-scoped home plot seeded with an obelisk tile cluster.
- Client: vanilla canvas renderer + HUD; no framework.
- Server: Node.js HTTP + WebSocket with in-memory world, mail, notifications.
- Mail is in-app only; optional in-app toasts.
- Walk past the edge of the visible neighbourhood. The compass still knows how many steps lead home. Tap it once per step to return. Movement follows confirmed positions, with a short landing ripple and grass that bends at your feet. Reduced motion keeps the view still.
- Run `npm test` for motion and navigation, then `npm run test:jillclimb` after the [one-time engine setup](tools/jillclimb/README.md).

Project layout
- public: static canvas client (Firebase Hosting root)
- apps/server: node server (http + ws), in-memory state

Running
1. npm install
2. npm run dev
3. open http://localhost:3000/?fid=1234
4. move with WASD/Arrows or tap; place a tile with B or the HUD button

Notes
- State is in memory and resets on restart.
- FID is read from the query string (placeholder for auth).
- Static hosting falls back to an offline demo if WebSocket is unavailable.

[Jillclimb replay · Plot placement and nearby neighbours](tools/jillclimb/README.md)
