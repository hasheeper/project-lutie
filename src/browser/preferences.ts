export const defaults = {
  caustics: 0.7, motes: 1, parallax: 0.5, fullscreen: false, raster: true, vivid: false, reducedMotion: false,
  pace: 0.5, autoAdvance: false, dwell: 0.4, largeFont: false, shortSeason: false, autoRecord: true,
  audioMaster: 0.8, audioBgm: 0.7, audioAmbience: 0.6, audioSfx: 0.75, audioVoice: 0.7,
  heartbeatEcho: true, paneFilterVivid: false,
};
export type Settings = typeof defaults;
export type Provider = { id: string; name: string; protocol: 'openai' | 'gemini'; baseUrl: string; apiKey: string; model: string };
export type Binding = { providerId: string; model: string };
export type Role = 'fast' | 'gm' | 'writer';
export type RegexRule = { name: string; pattern: string; replacement: string; enabled: boolean };
export type Config = {
  mode: 'online' | 'offline'; providers: Provider[]; slots: Record<Role, Binding>;
  stylePrompt: string; regexRules: RegexRule[];
};
export const roles: Role[] = ['fast', 'gm', 'writer'];
export function emptyConfig(): Config {
  const blank = () => ({ providerId: '', model: '' });
  return { mode: 'offline', providers: [], slots: { fast: blank(), gm: blank(), writer: blank() }, stylePrompt: '', regexRules: [] };
}
export function validProvider(p: Provider) {
  if (!p || !['gemini', 'openai'].includes(p.protocol) ||
      ![p.id, p.name, p.model, p.apiKey, p.baseUrl].every(v => typeof v === 'string' && v.trim())) return false;
  try {
    const url = new URL(p.baseUrl);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash;
  } catch { return false; }
}
export function validConfig(c: Config) {
  return c && ['online', 'offline'].includes(c.mode) && Array.isArray(c.providers) && c.providers.every(validProvider) &&
    new Set(c.providers.map(p => p.id)).size === c.providers.length && (c.mode === 'offline' || c.providers.length > 0) &&
    roles.every(role => {
      const b = c.slots?.[role];
      return b && typeof b.model === 'string' && (b.providerId === '' || c.providers.some(p => p.id === b.providerId));
    }) && typeof c.stylePrompt === 'string' && Array.isArray(c.regexRules) && c.regexRules.every(r =>
      r && [r.name, r.pattern, r.replacement].every(v => typeof v === 'string') && typeof r.enabled === 'boolean');
}
