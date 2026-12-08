import NodeCache from 'node-cache';

export const HUBS_CACHE_KEY = 'hubs:all';
export const HUBS_CACHE_TTL_SECONDS = 60;

const appCache = new NodeCache({
  stdTTL: HUBS_CACHE_TTL_SECONDS,
  checkperiod: 60,
  useClones: true,
});

export const getCachedHubs = () => appCache.get(HUBS_CACHE_KEY);

export const setCachedHubs = (hubs) =>
  appCache.set(HUBS_CACHE_KEY, hubs, HUBS_CACHE_TTL_SECONDS);

export const invalidateHubsCache = () => appCache.del(HUBS_CACHE_KEY);

export default appCache;
