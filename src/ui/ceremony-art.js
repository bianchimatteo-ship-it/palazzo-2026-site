// The stage of the sequences (core/director.js): the rooms of the Director Mode and of the ceremonies of the regimes. The rooms of the game (room-art.js) are drawn by the game; the four of the
// alternative scenarios — throne room, balcony, barracks, palace — are drawn here in the same SVG language (same stage 640 x 360, same figures, same palette: anthracite, deep green, gold, white,
// a tricolour detail). Nothing here decides anything: it draws the poses that core/director.js gives.
import { actorSvg, crowdSvg, registerStageSetting } from './stage-art.js?v=20261214-20';
import { hasRoom, roomBackdrop, roomFront } from './room-art.js?v=20261214-20';

const R = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tricolour = (x, y) => `<g transform="translate(${x},${y})">${R(0, 0, 10, 4, '#1f8a4c')}${R(10, 0, 10, 4, '#f5f3ec')}${R(20, 0, 10, 4, '#cd2b35')}</g>`;
const column = (x, h = 150) => `${R(x - 9, 60, 18, h, '#d8cfb4')}${R(x - 13, 56, 26, 8, '#b09a5a')}${R(x - 13, 60 + h, 26, 8, '#b09a5a')}`;
const ROOMS = {
  trono: () => `${R(-200, -100, 1040, 330, '#2b3a34')}${R(-200, 214, 1040, 200, '#5a1f2a')}${R(-200, 205, 1040, 10, '#b09a5a')}`
    + `${[40, 160, 480, 600].map(x => column(x)).join('')}`
    + `<g>${R(248, 90, 144, 124, '#7a1f2c')}${R(240, 84, 160, 10, '#b09a5a')}${R(268, 150, 104, 64, '#3b1218')}${R(288, 176, 64, 38, '#b09a5a')}${R(276, 120, 88, 8, '#b09a5a')}</g>`
    + `<g>${R(300, 60, 40, 18, '#b09a5a')}<path d="M300 60l8-14l12 10l12-10l8 14z" fill="#d4b95a"/></g>${tricolour(300, 200)}`,
  balcone: () => `<defs><linearGradient id="bal-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4a5a"/><stop offset="1" stop-color="#e0b27a"/></linearGradient></defs>${R(-200, -100, 1040, 330, 'url(#bal-sky)')}`
    + `${[0, 1, 2, 3, 4, 5, 6].map(i => R(-20 + i * 100, 130 + (i % 3) * 14, 70, 90, '#3a4a52', 'opacity=".55"')).join('')}`
    + `${R(-200, 214, 1040, 200, '#6a5a48')}${R(-200, 205, 1040, 10, '#8a7a62')}${R(60, 150, 520, 60, '#cfc3a2')}${R(60, 150, 520, 8, '#b09a5a')}`
    + `${[100, 190, 280, 370, 460, 550].map(x => R(x, 158, 10, 50, '#b8ab88')).join('')}`
    + `<g>${R(250, 40, 140, 86, '#d8cfb4', 'opacity=".9"')}${R(260, 50, 120, 66, '#2a3a34')}${tricolour(305, 100)}</g>`,
  caserma: () => `${R(-200, -100, 1040, 330, '#1d2622')}${R(-200, 214, 1040, 200, '#2f342c')}${R(-200, 205, 1040, 10, '#4a5240')}`
    + `${R(60, 60, 200, 130, '#26302a')}${R(70, 70, 180, 8, '#4a5240')}${[90, 130, 170, 210].map(x => R(x, 90, 26, 90, '#3a4a3a', 'opacity=".7"')).join('')}`
    + `<g>${R(380, 80, 190, 110, '#323c34')}<path d="M390 120l60-30l60 30z" fill="#4a5240"/><text x="475" y="168" font-size="12" text-anchor="middle" fill="#c4a66a" font-family="Manrope,sans-serif" letter-spacing="2">COMANDO</text></g>`
    + `<g opacity=".8">${R(300, 40, 4, 100, '#9a9a8a')}${R(304, 44, 40, 24, '#6a2a2a')}</g>`,
  palazzo: () => `${R(-200, -100, 1040, 330, '#d6d0be')}${R(-200, 214, 1040, 200, '#7a6a52')}${R(-200, 205, 1040, 10, '#9a8a6a')}`
    + `${[70, 190, 450, 570].map(x => column(x, 140)).join('')}`
    + `<g>${R(230, 80, 180, 130, '#c8bd9a')}${R(246, 96, 148, 90, '#1f4a36')}<g transform="translate(262,104)">${R(0, 0, 36, 56, '#1f8a4c')}${R(36, 0, 36, 56, '#f5f3ec')}${R(72, 0, 36, 56, '#cd2b35')}</g></g>${R(120, 210, 400, 6, '#9a8a6a')}`
};
const FRONTS = { trono: () => R(-200, 330, 1040, 40, '#3b1218', 'opacity=".55"'), balcone: () => `${R(0, 300, 640, 12, '#b8ab88')}${[30, 120, 210, 300, 390, 480, 570].map(x => R(x, 270, 8, 36, '#a8997a')).join('')}`, caserma: () => R(-200, 334, 1040, 40, '#14181a', 'opacity=".5"'), palazzo: () => R(-200, 332, 1040, 40, '#5a4a36', 'opacity=".4"') };
const CROWD_COLOUR = { quiet: '#6a6a60', cheer: '#c4a66a', protest: '#9c2f39' };

registerStageSetting('regia', (scene, stage, node, uid) => {
  const room = scene.room;
  const seeded = { id: scene.id, seed: scene.seed };
  const back = ROOMS[room] ? ROOMS[room]() : hasRoom(room) ? roomBackdrop(room, seeded) : ROOMS.palazzo();
  const front = FRONTS[room] ? FRONTS[room]() : hasRoom(room) ? roomFront(room, seeded) : '';
  const crowdKind = stage.props?.crowd ?? 'none';
  const crowd = crowdKind === 'none' ? '' : `<g class="st-crowd is-${crowdKind === 'cheer' ? 'cheer' : crowdKind === 'protest' ? 'protest' : 'quiet'}" data-crowd opacity=".92">${crowdSvg(`${scene.seed}|folla`, [[300, 0.3, 22], [316, 0.34, 20]], { color: CROWD_COLOUR[crowdKind] ?? '#6a6a60', x0: 10, x1: 630 })}</g>`;
  const members = [...scene.cast].filter(member => stage.poses[member.id]).sort((a, b) => stage.poses[a.id].y - stage.poses[b.id].y);
  const actors = members.map((member, index) => actorSvg(member, stage.poses[member.id], `${uid}a${index}`, { speaking: stage.props?.speaker === member.id })).join('');
  const straps = members.filter(member => stage.poses[member.id].visible && (member.label || member.name) && stage.props?.speaker === member.id).map(member => `<g class="st-straps"><rect x="14" y="316" width="260" height="30" rx="4" fill="#12201a" opacity=".92"/><rect x="14" y="316" width="4" height="30" fill="#c4a66a"/><text x="28" y="329" font-size="11" fill="#f5f3ec" font-family="Manrope,sans-serif" font-weight="700">${esc(member.name)}</text><text x="28" y="341" font-size="9" fill="#c4a66a" font-family="Manrope,sans-serif">${esc(member.label ?? '')}</text></g>`).join('');
  return { body: `<g class="st-room" data-room="${esc(room)}">${back}</g>${crowd}<g class="st-actors">${actors}</g><g class="st-room-front">${front}</g>`, overlay: straps };
});
export const CEREMONY_READY = true;
