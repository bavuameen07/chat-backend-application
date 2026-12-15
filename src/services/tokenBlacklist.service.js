// Simple in-memory JWT blacklist for logout.
// NOTE: This works per process/instance. For multi-instance deployments, use Redis or a DB-backed token blacklist.
const blacklisted = new Map(); // token -> expMs

const cleanup = () => {
  const now = Date.now();
  for (const [token, expMs] of blacklisted.entries()) {
    if (expMs <= now) blacklisted.delete(token);
  }
};

let cleanupTimer = null;
export const startBlacklistCleanup = (intervalMs = 10 * 60 * 1000) => {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(cleanup, intervalMs);
  // Do not keep process alive just for cleanup
  cleanupTimer.unref?.();
};

export const stopBlacklistCleanup = () => {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
};

export const blacklistToken = (token, expSeconds) => {
  if (!token) return;
  const expMs = typeof expSeconds === 'number' ? expSeconds * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000;
  blacklisted.set(token, expMs);
};

export const isTokenBlacklisted = (token) => {
  if (!token) return false;
  const expMs = blacklisted.get(token);
  if (!expMs) return false;
  if (expMs <= Date.now()) {
    blacklisted.delete(token);
    return false;
  }
  return true;
};

export const _resetBlacklistForTests = () => {
  blacklisted.clear();
};
