// Radio-only story: squelch + static + beeps with typed text (no voice, no TTS).
import { RADIO } from './audio.js';
const $ = (id) => document.getElementById(id);
export class Radio {
  constructor() { this.q = []; this.cur = null; this.gap = 0; }
  say(who, text, opts = {}) { this.q.push({ who, text, ...opts }); }
  clear() { this.q = []; if (this.cur) { RADIO.close(); this.cur = null; } $('radio').classList.add('hidden'); }
  get busy() { return !!this.cur || this.q.length > 0; }
  update(dt) {
    if (!this.cur) { this.gap -= dt; if (this.gap > 0 || !this.q.length) return; this.cur = this.q.shift(); this.cur.t = 0; this.cur.shown = 0; RADIO.open(); $('radio').classList.remove('hidden'); $('rWho').textContent = this.cur.who; $('rText').textContent = ''; return; }
    const c = this.cur; c.t += dt; const startDelay = 0.25; const cps = 40;
    const n = Math.min(c.text.length, Math.floor(Math.max(0, c.t - startDelay) * cps));
    if (n > c.shown) { if (Math.floor(n / 3) > Math.floor(c.shown / 3)) RADIO.blip(); c.shown = n; $('rText').textContent = c.text.slice(0, n); }
    const hold = Math.max(2.0, c.text.length / 16) + (c.hold || 0);
    if (n >= c.text.length && c.t > startDelay + c.text.length / cps + hold) { RADIO.close(); c.done && c.done(); this.cur = null; this.gap = 0.45; if (!this.q.length) setTimeout(() => { if (!this.cur) $('radio').classList.add('hidden'); }, 400); }
  }
}
export const LINES = {
  intro: [['DISPATCH', 'Agent, this is Dispatch, Harlow Line command. Radio check, over.'], ['AGENT (YOU)', 'Loud and clear. I\'m in the Harlow St service room.'], ['DISPATCH', 'The river wall failed at 01:50. Three transit workers are still down there. Find them and walk them out to Ferris Ave. FEMA is holding it as a safe haven.'], ['DISPATCH', 'The first recovery team went quiet at the washout. Something in the water. Keep your light on and your weapon up.']],
  platform: [['DISPATCH', 'Last ping from the station agent\'s handheld was this platform. Maria Okafor. Check behind the benches.']],
  survivor1Hint: [['UNKNOWN', '...is someone there? ...please...', { hold: 0.5 }]],
  maria: [['MARIA OKAFOR', 'You\'re real... oh God. Something pulled Carl into the water. It came up from the tracks.'], ['AGENT (YOU)', 'Stay behind me and stay close. Don\'t go near the water edge.'], ['DISPATCH', 'Good work. Head down the end stairs into the downtown tunnel. Car 4417 derailed in there. Jonah Reyes was the conductor.']],
  tunnel1: [['DISPATCH', 'Water\'s knee-deep in the downtown tunnel. Anything moving under it that isn\'t you, shoot it.']],
  deepWarn: [['DISPATCH', 'Track bed washed out ahead. Way too deep to wade. Take the maintenance ladder up to the catwalk.']],
  cp1: [['DISPATCH', 'Emergency box is still on the network. I\'ve got your position. Checkpoint logged.']],
  train: [['DISPATCH', 'That\'s 4417. Off the rails and on its side a little. Reyes was last seen inside.']],
  jonah: [['JONAH REYES', 'Don\'t shine that in my eyes... okay. Okay. I\'ve been hearing it on the roof. Scratching. For hours.'], ['DISPATCH', 'Pump Station 4 is next. The floodgate on the far side is the only way through to Ferris.']],
  cp2: [['DISPATCH', 'Checkpoint logged. Dev Patel runs that pump room. If anyone can open the floodgate, it\'s him.']],
  pumpRoom: [['DISPATCH', 'Stairs up to the mezzanine on your left. The gate release is on the control panel.']],
  dev: [['DEV PATEL', 'Manual release is on the panel by the stairs. Pull it and the gate takes a minute to grind open.'], ['DEV PATEL', 'And agent... stay away from the sump. Something big lives down there.']],
  lever: [['DISPATCH', 'Gate\'s moving. ...Agent, I\'m reading movement in the sump. Something big. Get clear!']],
  gateOpen: [['DEV PATEL', 'Gate\'s open! Go, go, go!']],
  cp3: [['DISPATCH', 'Checkpoint logged. Ferris Ave is four hundred metres straight ahead. Lights will be on.']],
  surge: [['DISPATCH', 'Agent, the upstream wall just gave out. There\'s a surge coming down the tunnel behind you. RUN. Don\'t stop for anything.']],
  havenArrive: [['SGT. OKOYE (FEMA)', 'Lights on you! Agent, get them through the gate. We\'ve got you!']],
  noSurvivors: [['DISPATCH', 'You\'re clear, agent. ...I\'m sorry about the others.']],
  lockerHint: [['DISPATCH', 'Your field locker is behind you. Grab what you need, then the door to the platform.']],
};
Object.assign(LINES, {
  // Chapter 2 — Calder Yard
  y_office: [['DISPATCH', 'Agent, Calder Yard depot. The river came up through the inspection pits. Luis Ortega, yard mechanic, radioed from the wheel shop at the far end.'], ['AGENT (YOU)', 'Copy. Moving through the depot hall.']],
  y_pit: [['DISPATCH', 'Inspection pit ahead, flooded. Stay on the side bench or use the pallets. Something is moving under that water.']],
  y_cp1: [['DISPATCH', 'Checkpoint logged. The yard door is jammed. Get your crowbar on it.']],
  y_yard: [['DISPATCH', 'You\'re out in the storage yard. Floodlight masts are still running on the backup feed.']],
  y_cp2: [['DISPATCH', 'Checkpoint logged. Wheel shop is just past the next door.']],
  y_shop: [['LUIS ORTEGA (RADIO)', 'Hello? Is that... I heard footsteps. I\'m in the wheel shop, behind the lathe. Please hurry.']],
  luis: [['LUIS ORTEGA', 'Thank God. It came up out of the pit two nights ago. I\'ve been up on the wheel racks since.'], ['AGENT (YOU)', 'Stay close. We\'re heading for the interceptor tunnel at the end of the shop.']],
  // Chapter 3 — Deep Pump Station
  p_access: [['DISPATCH', 'Agent, you\'re in the access gallery of the Eastside interceptor. Renee Cole, the pump station engineer, is stuck past the pump hall, in the screen chamber.'], ['AGENT (YOU)', 'Copy. The pumps are dead?'], ['DISPATCH', 'Dead since the river backed up the interceptor. Watch the sump.']],
  p_tunnel: [['DISPATCH', 'You\'re in the interceptor itself. Stay on the side bench. The channel below is still running.']],
  p_cp1: [['DISPATCH', 'Checkpoint logged. Pump hall is through the next door. It\'s jammed.']],
  p_hall: [['DISPATCH', 'Pump hall. Three big sets, none of them turning. The sump in front of the bench is deep.']],
  p_sump: [['RENEE COLE (RADIO)', 'Is someone there? I\'m in the screen chamber, past the pump hall. Please, I can hear it moving in the water.']],
  p_cp2: [['DISPATCH', 'Checkpoint logged. One more door, then the screen chamber.']],
  p_screen: [['DISPATCH', 'Screen chamber. The sluice gate at the far end leads toward Old Mercer Street.']],
  renee: [['RENEE COLE', 'Thank God. The screens jammed and I couldn\'t get the sluice open from this side. I\'ve been up here since last night.'], ['AGENT (YOU)', 'Stay behind me. We\'re going out through the sluice gate.']],
  // Chapter 4 — Old Mercer St
  m_entry: [['DISPATCH', 'Agent, you\'re in the closed street entrance at Old Mercer Street. They bricked up the stair in 1978. Someone\'s been living down here since the flood.'], ['AGENT (YOU)', 'Copy. Going through the old turnstiles to the platform.']],
  m_plat: [['DISPATCH', 'Old Mercer St platform. Power\'s been off for decades, but a few of the old bulbs are still on a tap.']],
  m_cp1: [['DISPATCH', 'Checkpoint logged. There\'s a steel door across the platform ahead. Crowbar it.']],
  m_mid: [['DISPATCH', 'Boarded-up news kiosk on your left. Keep moving. Watch the ceiling: we\'ve had reports of something crawling up there.']],
  m_cp2: [['DISPATCH', 'Checkpoint logged. The next door is timber, braced from the other side. You\'ll have to barge it.']],
  m_camp: [['OWEN BRIGGS (RADIO)', 'Hey... hey! I saw your light. I\'m down at the end of the platform, by my camp. Please don\'t shoot.']],
  owen: [['OWEN BRIGGS', 'I\'ve been sleeping down here for months. Then the water came, and something came with it. I heard it on the tracks every night.'], ['AGENT (YOU)', 'You\'re coming with me. The exit stair at the end is bricked up, but we\'ll find a way.'], ['DISPATCH', 'Copy that. Get him to the end of the platform.']],
  // Chapter 5 — Outfall
  o_entry: [['DISPATCH', 'Agent, you\'re in the outfall service tunnel under Old Mercer Street. It climbs all the way up to the river outfall. Daylight\'s at the top.'], ['AGENT (YOU)', 'Copy. Looking for the maintenance worker first.']],
  o_tunnel: [['DISPATCH', 'Stay on the raised walkway. The channel beside you is still running out to the river.']],
  o_cp1: [['DISPATCH', 'Checkpoint logged. There\'s a steel door ahead. Crowbar it.']],
  o_chamber: [['NADIA SERRANO (RADIO)', 'Hello? I can hear someone on the walkway. I\'m in the gate chamber, by sluice gate two. Please be careful, there\'s something in the channel.']],
  o_cp2: [['DISPATCH', 'Checkpoint logged. One more door, then the tunnel climbs to the surface.']],
  o_rise: [['DISPATCH', 'That\'s daylight ahead, agent. The outfall mouth opens onto the riverbank. Get her up there.']],
  nadia: [['NADIA SERRANO', 'Thank God. I came down to check the sluice when the flood hit, and the gate jammed shut behind me. I\'ve been stuck here since.'], ['AGENT (YOU)', 'You\'re coming with me. We\'re going up to the outfall.'], ['DISPATCH', 'Good. Bring her up to the daylight, agent.']],
});
