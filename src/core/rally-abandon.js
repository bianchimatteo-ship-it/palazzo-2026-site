// Kept apart from rally-scene.js (the whole rally, loaded when a scene starts): the store needs this one from the first screen, because a scene can be closed at any time, also after a reload.
// The player leaves the stage in the middle: the rally is over with a verdict of its own (the costs are paid, the square remembers).
export function abandonRally(input) {
  const scene = JSON.parse(JSON.stringify(input));
  scene.interrupted = true; scene.status = 'abandoned'; scene.nodeId = 'esito';
  scene.protest = { ...scene.protest, state: scene.protest.state ?? 'abbandono' };
  const performance = 24;
  scene.outcome = { performance, edge: -5.2, audience: scene.audience.mood, protest: 'abbandono', interrupted: true, deltas: { popularity: -1.2, reputation: -1, notoriety: 0.4, consensus: -0.4 }, topics: (scene.used ?? []).map(item => ({ area: item.area, id: item.id, kind: item.kind, score: item.score, line: item.line })), pledge: null, attention: -1.2, coverage: 0.4, best: null, worst: null, summary: `Hai lasciato il comizio a ${scene.place.label} a metà: la piazza se ne è accorta e il racconto non ti aiuta.` };
  return scene;
}
