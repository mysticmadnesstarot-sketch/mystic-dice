/**
 * Built-in tactile tarot spread templates rendered as subtle translucent ghost slots
 * on the 3D velvet cloth. Every card drawn, thrown, jumped, or picked from a fan
 * automatically lands in the next open slot (including 90° crossing slots).
 */
export const SPREADS = [
  {
    id: 'free',
    name: 'Free Table',
    shortName: 'Free',
    description: 'Open velvet cloth with freeform placement',
    slots: [],
    camera: { zoomDesktop: 1, zoomPortrait: 1, panX: 0, panY: 0 },
  },
  {
    id: 'single',
    name: 'Single Pull',
    shortName: '1 Card',
    description: 'One focused draw in the heart of the table',
    slots: [
      { label: 'Focus', x: 0, y: -1.15, rot: 0 },
    ],
    camera: { zoomDesktop: 1, zoomPortrait: 1, panX: 0, panY: 0 },
  },
  // Set out by the app for today's featured deck; it has no button in the spread menu.
  {
    id: 'daily',
    name: 'Card of the Day',
    shortName: 'Today',
    description: 'One card from today\u2019s featured deck',
    slots: [
      { label: 'Card of the Day', x: 0, y: -1.15, rot: 0 },
    ],
    camera: { zoomDesktop: 1, zoomPortrait: 1, panX: 0, panY: 0 },
  },
  {
    id: 'three-card',
    name: 'Three-Card',
    shortName: '3 Cards',
    description: 'Past · Present · Future',
    slots: [
      { label: 'Past', x: -1.82, y: -1.15, rot: 0 },
      { label: 'Present', x: 0, y: -1.15, rot: 0 },
      { label: 'Future', x: 1.82, y: -1.15, rot: 0 },
    ],
    camera: { zoomDesktop: 0.96, zoomPortrait: 0.78, panX: 0, panY: -0.35 },
  },
  {
    id: 'five-cross',
    name: 'Five-Card Cross',
    shortName: '5 Cross',
    description: 'Present · Past · Future · Crown · Foundation',
    slots: [
      { label: 'Present', x: 0, y: -3.55, rot: 0 },
      { label: 'Past', x: -2.15, y: -3.55, rot: 0 },
      { label: 'Future', x: 2.15, y: -3.55, rot: 0 },
      { label: 'Crown', x: 0, y: -0.95, rot: 0 },
      { label: 'Foundation', x: 0, y: -6.15, rot: 0 },
    ],
    camera: { zoomDesktop: 0.64, zoomPortrait: 0.56, panX: 0, panY: -2.65 },
  },
  {
    id: 'celtic-cross',
    name: 'Celtic Cross',
    shortName: '10 Celtic',
    description: 'Classic 10-card cross with physical 90° crossing card',
    slots: [
      { label: 'Heart', x: -1.65, y: -3.55, rot: 0 },
      { label: 'Crossing', x: -1.65, y: -3.55, rot: Math.PI * 0.5 },
      { label: 'Root', x: -1.65, y: -6.25, rot: 0 },
      { label: 'Past', x: -4.05, y: -3.55, rot: 0 },
      { label: 'Crown', x: -1.65, y: -0.85, rot: 0 },
      { label: 'Near Future', x: 0.75, y: -3.55, rot: 0 },
      { label: 'Self', x: 3.35, y: -7.25, rot: 0 },
      { label: 'Environment', x: 3.35, y: -4.75, rot: 0 },
      { label: 'Hopes & Fears', x: 3.35, y: -2.25, rot: 0 },
      { label: 'Outcome', x: 3.35, y: 0.25, rot: 0 },
    ],
    camera: { zoomDesktop: 0.54, zoomPortrait: 0.45, panX: -0.35, panY: -2.95 },
  },
  // Midwinter only (public/table/twelve.js): a month to each night, clockwise round the mat.
  {
    id: 'twelve-nights',
    name: 'Twelve Nights',
    shortName: 'Nights',
    description: 'A card for each month of the coming year',
    slots: Object.assign([
      { label: 'January', x: -2.55, y: 0.3, rot: 0 },
      { label: 'February', x: -0.85, y: 0.3, rot: 0 },
      { label: 'March', x: 0.85, y: 0.3, rot: 0 },
      { label: 'April', x: 2.55, y: 0.3, rot: 0 },
      { label: 'May', x: 2.55, y: -2.45, rot: 0 },
      { label: 'June', x: 2.55, y: -5.2, rot: 0 },
      { label: 'July', x: 2.55, y: -7.95, rot: 0 },
      { label: 'August', x: 0.85, y: -7.95, rot: 0 },
      { label: 'September', x: -0.85, y: -7.95, rot: 0 },
      { label: 'October', x: -2.55, y: -7.95, rot: 0 },
      { label: 'November', x: -2.55, y: -5.2, rot: 0 },
      { label: 'December', x: -2.55, y: -2.45, rot: 0 },
    ], { cloth: ['#151b33', '#eadfbd'], title: 'Twelve Nights' }),
    camera: { zoomDesktop: 0.41, zoomPortrait: 0.58, panX: 0, panY: -3.3 },
  },
];

export function getSpreadById(id) {
  return SPREADS.find((s) => s.id === id) || SPREADS[0];
}
