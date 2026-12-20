// Golden Ridge Courier: tuning numbers for one sortie.
// The valley run is 8 rings over about 3.6 km of terrain, then a grass strip.
export const STEP = 1 / 60;
export const BEST_KEY = 'golden-ridge-courier-best';

// Flight envelope.
export const SPEED_MIN = 18; // below this the Kestrel stalls and sinks
export const SPEED_MAX = 95;
export const THROTTLE_MIN = 0;
export const THROTTLE_MAX = 1;
export const PITCH_MAX = 0.38; // radians of climb/descent the stick commands
export const BANK_MAX = 0.65; // radians of bank the stick commands
export const TURN_RATE = 0.007; // heading change per bank radian per speed unit

// The course.
export const RING_COUNT = 8;
export const RING_RADIUS = 24;
export const COURSE_START_Z = 420;
export const COURSE_STEP_Z = 340;
export const RUNWAY_Z = 3600;
export const RUNWAY_LENGTH = 220;
export const RUNWAY_HALF_WIDTH = 14;
export const VALLEY_HALF_WIDTH = 150; // soft corridor; mountains rise beyond it

// Scoring and fuel.
export const RING_POINTS = 100;
export const LANDING_POINTS = 500;
export const FUEL_START = 100;
export const FUEL_DRAIN = 0.55; // per second at full throttle
export const TIME_LIMIT = 240; // seconds; the mail must arrive today

// Events the world reports from step().
export const EVENT_NONE = 0;
export const EVENT_RING = 1;
export const EVENT_LAND = 2;
export const EVENT_CRASH = 4;
export const EVENT_OVER = 8;
export const EVENT_FUEL_LOW = 16;
