const WEATHER_SEQUENCE = [
  { type: "clear", duration: 78 },
  { type: "wind", duration: 66 },
  { type: "rain", duration: 82 },
  { type: "storm", duration: 48 },
  { type: "clear", duration: 92 },
  { type: "wind", duration: 58 },
  { type: "rain", duration: 72 }
];

export function createEnvironmentState() {
  return { elapsed: 0, weatherIndex: 0, weatherRemaining: WEATHER_SEQUENCE[0].duration, weather: "clear" };
}

export function updateEnvironment(state, dt) {
  if (!state || !Number.isFinite(dt) || dt <= 0) return state?.environment || createEnvironmentState();
  const environment = state.environment && typeof state.environment === "object"
    ? state.environment
    : (state.environment = createEnvironmentState());
  environment.elapsed = Math.max(0, Number(environment.elapsed) || 0) + Math.min(dt, 0.25);
  environment.weatherIndex = Math.max(0, Math.floor(Number(environment.weatherIndex) || 0)) % WEATHER_SEQUENCE.length;
  environment.weatherRemaining = Number.isFinite(Number(environment.weatherRemaining))
    ? Math.max(0, Number(environment.weatherRemaining))
    : WEATHER_SEQUENCE[environment.weatherIndex].duration;
  environment.weatherRemaining -= Math.min(dt, 0.25);
  let transitions = 0;
  while (environment.weatherRemaining <= 0 && transitions < WEATHER_SEQUENCE.length) {
    environment.weatherIndex = (environment.weatherIndex + 1) % WEATHER_SEQUENCE.length;
    const next = WEATHER_SEQUENCE[environment.weatherIndex];
    environment.weather = next.type;
    environment.weatherRemaining += next.duration;
    transitions += 1;
  }
  environment.weather = WEATHER_SEQUENCE[environment.weatherIndex].type;
  return environment;
}

export function getDaylight(environment) {
  const elapsed = Math.max(0, Number(environment?.elapsed) || 0);
  const phase = (elapsed % 240) / 240;
  return Math.max(0.12, Math.min(1, 0.56 + 0.44 * Math.cos((phase - 0.5) * Math.PI * 2)));
}
