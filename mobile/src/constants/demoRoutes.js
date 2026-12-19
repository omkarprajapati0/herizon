// DEMO MODE ONLY: labelled simulated route geometry (Bengaluru corridor).
// Used exclusively by the demo scenario controller to simulate GPS playback,
// deviations and stops. Real journeys use device GPS + Directions API geometry.

export const DEMO_START = { latitude: 12.9600, longitude: 77.5900, label: 'Home, Koramangala' };
export const DEMO_DEST = { latitude: 13.0200, longitude: 77.6400, label: 'Office, Manyata Park' };

// Planned corridor points (approximate road-like path).
export const DEMO_ROUTE_POINTS = [
  { latitude: 12.9600, longitude: 77.5900 },
  { latitude: 12.9720, longitude: 77.5960 },
  { latitude: 12.9840, longitude: 77.6020 },
  { latitude: 12.9920, longitude: 77.6080 },
  { latitude: 13.0000, longitude: 77.6140 },
  { latitude: 13.0080, longitude: 77.6220 },
  { latitude: 13.0140, longitude: 77.6300 },
  { latitude: 13.0200, longitude: 77.6400 },
];

// Off-route branch used by the deviation scenario.
export const DEMO_DEVIATION_POINTS = [
  { latitude: 12.9920, longitude: 77.6080 },
  { latitude: 12.9880, longitude: 77.6340 },
  { latitude: 12.9800, longitude: 77.6680 },
  { latitude: 12.9780, longitude: 77.6900 },
];

export const DEMO_TRANSPORT_TYPES = [
  { id: 'uber', label: 'Uber' },
  { id: 'ola', label: 'Ola' },
  { id: 'taxi', label: 'Taxi' },
  { id: 'auto', label: 'Auto' },
  { id: 'bus', label: 'Bus' },
  { id: 'train', label: 'Train' },
  { id: 'other', label: 'Other' },
];
