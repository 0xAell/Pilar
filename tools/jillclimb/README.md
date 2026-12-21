# Plot placement and nearby neighbours

Move one visitor through eleven offsets around three in-memory plots. Check the square visibility boundary, repeated placement, obelisk protection, mail ownership and notification drains against a fresh native server state on each visit.

The server module runs without a WebSocket, database or external message. A fixed guest clock makes notification timestamps irrelevant. The report counts attempts to build outside the visible home area or on an existing tile.

## Run the check

Use Node 24 from the repository root.

```sh
node tools/jillclimb/engine.mjs --setup
npm run replay:jillclimb
```

Setup verifies the JavaScript wrapper and Wasm from [OpenAI’s Jillclimb demo](https://jillclimb.openai.chatgpt.site/) by SHA-256. Replays use the verified cache offline. Set `JILLCLIMB_DIR` to use a directory containing the exact pinned pair. If either hash changes, stop and review both artifacts. Never commit the binaries or session snapshots.

## Try another decision

Each input gives `dx`, `visible` and the count of `neighbours`. Choose `build`, `move` or `return`. The policy classifies isolated placements. It never sends an instruction to a server.

Save one JavaScript function expression in a separate file such as `../trial.js`.

```js
({visible}) => visible ? 'build' : 'return'
```

Run `npm run replay:jillclimb -- --candidate ../trial.js`. Keep the policy hash and plan hash with the tested Git revision. Changed decisions are reported as differences. A bad action, a mismatched reference result or a resource failure exits nonzero.

Each decision starts from a fresh [Jillclimb](https://github.com/openai/jillclimb) checkpoint. The policy has no host callbacks. Only the trusted adapter and rule sources run in Node. The child process has a 20-second timeout per job and bounded output. The demo reports fuel on return, so the fuel check cannot interrupt a running instruction. Use reviewed local experiments only.
