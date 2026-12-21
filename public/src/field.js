// Presentation operates on copies of confirmed plot positions. One button press
// always corresponds to one normal move, including when a player has wandered
// beyond the range supplied by listNearbySpaces.
export function homeStep(player) {
  const x = player.home.x - player.x;
  const y = player.home.y - player.y;
  const horizontal = Math.abs(x) >= Math.abs(y);
  const dx = horizontal ? Math.sign(x) : 0;
  const dy = horizontal ? 0 : Math.sign(y);
  return { dx, dy, distance: Math.abs(x) + Math.abs(y) };
}

const stride = 172;
export function fromSnapshot(last, player, now) {
  const { x, y, fid } = player;
  const same = last && last.fid === fid;
  if (same && last.x === x && last.y === y) return last;
  const foot = same && Math.abs(last.x - x) + Math.abs(last.y - y) === 1
    ? sample(last, now) : null;
  // Do not animate reconnects or let a burst of queued steps pull the
  // position several cells behind the authoritative build target.
  const walk = foot && Math.abs(foot.x - x) + Math.abs(foot.y - y) <= 2;
  return { x, y, fid, now, start: walk ? foot : null };
}

export function sample(track, now, still = false) {
  const { x, y, start } = track;
  if (!start || still) return { x, y, lift: 0, wave: 0 };
  const elapsed = Math.max(0, now - track.now);
  const t = Math.min(1, elapsed / stride);
  const remaining = 1 - t * t * (3 - 2 * t);
  const ring = (elapsed - stride) / 470;
  return {
    x: x + (start.x - x) * remaining,
    y: y + (start.y - y) * remaining,
    lift: start.lift * (1 - t) + 0.72 * t * (1 - t),
    wave: ring > 0 && ring < 1 ? ring : 0
  };
}

// Each patch is fixed in world space. Only the tips move.
export function patch(i, j) {
  let n = (Math.imul(i, 1376312589) ^ Math.imul(j, 789221)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0;
  n = (n ^ (n >>> 16)) >>> 0;
  return { x:i*4 + (n & 31)/8, y:j*4 + ((n >>> 5) & 31)/8, kind:(n >>> 10) & 7 };
}

export function grassLean(x, y, px, py, seconds, still) {
  if (still) return 0;
  const dx = x - px, dy = y - py;
  const wind = 0.11 * Math.sin(seconds * 1.8 + x * 0.46 - y * 0.65);
  const press = Math.max(0, 1 - (dx * dx + dy * dy) / 10);
  return wind + (dx < 0 ? -1 : 1) * 0.58 * press * press;
}
