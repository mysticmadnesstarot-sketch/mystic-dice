import assert from 'node:assert';
import { spreadMarkers } from '../../public/sky/astrolabe.js';

// Planets crowded around 0° Aries must stay beside where they really are.
const away = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
for (const lons of [[280, 190, 265, 240, 150, 128, 8, 62, 3, 305], [358, 1, 3, 8, 12], [355, 2], [0]]) {
  for (const { b, drawLon } of spreadMarkers(lons.map((lon) => ({ lon })), 11.5)) assert(away(drawLon, b.lon) < 30, `${b.lon} drawn at ${drawLon}`);
}
console.log('wheel spread ok');
