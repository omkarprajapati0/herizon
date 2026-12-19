import React from 'react';
import { View, Text } from 'react-native';

export default function JourneyMap({ route, position, dest, destination, style }) {
  const points = [...route, position, dest];
  const xs = points.map(p => p.longitude);
  const ys = points.map(p => p.latitude);
  const west = Math.min(...xs);
  const north = Math.max(...ys);
  const scale = Math.min(320 / (Math.max(...xs) - west || 1e-6),
    160 / (north - Math.min(...ys) || 1e-6));
  const x = p => 180 + (p.longitude - (west + Math.max(...xs)) / 2) * scale;
  const y = p => 100 + ((north + Math.min(...ys)) / 2 - p.latitude) * scale;

  return (
    <View style={[style, { backgroundColor: '#10241f', alignItems: 'center' }]}>
      <Text style={{ color: '#b5f7c9', marginTop: 12 }}>Route preview · Green shows your position</Text>
      <svg viewBox="0 0 360 200" style={{ width: '100%', flex: 1, minHeight: 0 }}
        role="img" aria-label={`Route to ${destination}`}>
        <polyline points={route.map(p => [x(p), y(p)].join(',')).join(' ')}
          fill="none" stroke="#56b98a" strokeWidth="3" />
        <circle cx={x(dest)} cy={y(dest)} r="9" fill="white"><title>{destination}</title></circle>
        <circle cx={x(position)} cy={y(position)} r="6" fill="#39f27a" stroke="#10241f"><title>You</title></circle>
      </svg>
    </View>
  );
}
