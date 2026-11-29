// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// The palette is a calm low-contrast dusk: indigo sky, warm moon, soft gold motes. As the
// session winds down, `dim` (0 to 1) darkens every colour toward night blue.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moonring: eight petal tiles around the sleeping moon. */
export const RING = {
  slots: 8,
  centreX: 640,
  centreY: 380,
  innerRadius: 128,
  outerRadius: 238,
  /** One step of the ring, in radians: a gentle 45 degrees. */
  stepAngle: Math.PI / 4,
  /** How fast the ring eases toward its target angle (per second). Slow on purpose. */
  ease: 1.6,
};

/** The slots that carry a star mote. Three stars make one session. */
export const STAR_SLOTS = [1, 4, 6];

/** How much of the light is gone when all three stars are resting (0 = bright, 1 = dark). */
export const DIM_PER_STAR = 0.28;
/** Extra dimming once the breathing cue begins. */
export const BREATH_DIM = 0.16;

/** One breath: 4 seconds in, 6 seconds out. Three breaths close the session. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** The hum's volume at the start, and how much of it is left at the end. */
export const HUM = { startGain: 0.05, endGain: 0.012 };

export const PALETTE = {
  skyTop: '#2c3257',
  skyBottom: '#171a2e',
  nightTop: '#0d0f22',
  nightBottom: '#07081a',
  moon: '#f4e3b8',
  moonGlow: '#e8cf96',
  ring: '#3a4066',
  ringEdge: '#565d8a',
  petal: '#4a5178',
  petalLit: '#6b6390',
  mote: '#ffd98a',
  star: '#ffe9a8',
  cradle: '#ffd98a',
  text: '#e9e6f2',
  muted: '#a9a7c2',
  breathCircle: '#8fa3d9',
};

/** The stars scattered across the sky: seeded positions, so every visit looks the same. */
export const SKY_STARS = 70;

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
