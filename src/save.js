// localStorage persistence for settings, character, loadout and checkpoint progress.
const K = { settings: 'fl.settings.v1', char: 'fl.char.v1', loadout: 'fl.loadout.v1', save: 'fl.save.v1' };
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? { ...d, ...v } : { ...d }; } catch { return { ...d }; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
export const DEFAULT_SETTINGS = { quality: 'low', resScale: 0.75, shadows: true, reflect: true, fog: 'normal', master: 0.9, sfx: 0.9, amb: 0.8, radio: 0.8, sens: 1.0, touchSize: 1.0, touchOpacity: 0.55, invertY: false, aimAssist: true, laser: true, showFps: false };
export const DEFAULT_CHAR = { mask: 'gp5', filter: 'black', jacket: 'raid', head: 'cap', gloves: 'black', skin: 2 };
export const DEFAULT_LOADOUT = { primary: 'shotgun', sidearm: 'pistol', g1: 'flare', g2: 'medkit' };
export const settings = read(K.settings, DEFAULT_SETTINGS);
export const char = read(K.char, DEFAULT_CHAR);
if (!['cap', 'none'].includes(char.head)) char.head = 'cap'; // the ballistic helmet and jacket hood were removed; old saves fall back to the cap
export const loadout = read(K.loadout, DEFAULT_LOADOUT);
if (loadout.sidearm === 'p45') loadout.sidearm = 'p8'; if (loadout.primary === 'carbine') loadout.primary = 'rifle'; /* guns renamed in v5 */
export const saveSettings = () => write(K.settings, settings);
export const saveChar = () => write(K.char, char);
export const saveLoadout = () => write(K.loadout, loadout);
export const loadProgress = () => { try { const v = JSON.parse(localStorage.getItem(K.save)); return v && typeof v.cp === 'number' ? v : null; } catch { return null; } };
export const saveProgress = (p) => write(K.save, p);
export const clearProgress = () => { try { localStorage.removeItem(K.save); } catch { } };
