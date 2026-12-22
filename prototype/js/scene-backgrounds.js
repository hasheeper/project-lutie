import { DESTINATIONS, OUTING_MODES } from './runtime/game/outings.js';

export const sceneArt = {
  pool: new URL('../../references/game-hud/Koma-3-deep-bay.webp', import.meta.url).href,
  bedroom: new URL('../../references/game-hud/backgrounds/room-bedroom.webp', import.meta.url).href,
  wetdeck: new URL('../../references/game-hud/backgrounds/room-wetdeck.webp', import.meta.url).href,
  office: new URL('../../references/game-hud/backgrounds/room-office.webp', import.meta.url).href,
  living: new URL('../../references/game-hud/shore-living.webp', import.meta.url).href,
  dining: new URL('../../references/game-hud/shore-dining.webp', import.meta.url).href,
  support: new URL('../../references/game-hud/shore-support.webp', import.meta.url).href,
  street: new URL('../../references/game-hud/backgrounds/outing-street.webp', import.meta.url).href,
  shoal: new URL('../../references/game-hud/backgrounds/outing-shoal.webp', import.meta.url).href,
  institute: new URL('../../references/game-hud/backgrounds/outing-institute.webp', import.meta.url).href,
};
export const openingArt = {
  infant: new URL('../../references/game-hud/opening/opening-infant.webp', import.meta.url).href,
  blueprint: new URL('../../references/game-hud/opening/opening-blueprint.webp', import.meta.url).href,
};
export const endingArt = {
  'still-water': new URL('../../references/game-hud/endings/ending-still-water.webp', import.meta.url).href,
  afterglow: new URL('../../references/game-hud/endings/ending-afterglow.webp', import.meta.url).href,
  lamplight: new URL('../../references/game-hud/endings/ending-lamplight.webp', import.meta.url).href,
  'fog-sea': new URL('../../references/game-hud/endings/ending-fog-sea.webp', import.meta.url).href,
  'wild-memory': new URL('../../references/game-hud/endings/ending-wild-memory.webp', import.meta.url).href,
};
const decodedArt = new Map();
export function preloadArt(url) {
  if (!url) return Promise.resolve();
  if (decodedArt.has(url)) return decodedArt.get(url);
  const img = new Image();
  img.src = url;
  const ready = img.decode().catch(() => {});
  decodedArt.set(url, ready);
  return ready;
}
export const guestArt = {
  researcher: new URL('../../references/game-hud/guests/researcher.webp', import.meta.url).href,
  courier: new URL('../../references/game-hud/guests/courier.webp', import.meta.url).href,
  vendor: new URL('../../references/game-hud/guests/vendor.webp', import.meta.url).href,
  felinid: new URL('../../references/game-hud/guests/felinid.webp', import.meta.url).href,
  envoy: new URL('../../references/game-hud/guests/envoy.webp', import.meta.url).href,
};
export const placeNames = { pool:'主水池', wetdeck:'浅水平台', bedroom:'卧室', office:'错层观察室', support:'维生与培育区', living:'客厅', dining:'餐厨',
  ...DESTINATIONS };

export function cameraKey(location) {
  return location?.room ?? location?.dest ?? 'pool';
}
export function cameraPlace(entry) {
  const key = cameraKey(entry.location), outing = entry.outing;
  const context = outing ? OUTING_MODES[outing.mode] + ' · ' + placeNames[outing.dest]
    : key === 'pool' ? '观察窗' : '设施内';
  const windowShot = entry.location?.kind === 'window' && (entry.room !== 'pool' || (entry.replaySummary ?? entry.replay)?.sceneId.startsWith('wane-'));
  return { place:windowShot ? '观察窗' : placeNames[key], context };
}
