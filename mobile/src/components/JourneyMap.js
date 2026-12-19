import React from 'react';
import MapView, { Marker, Polyline } from 'react-native-maps';

export default function JourneyMap({ route, position, dest, destination, style }) {
  return (
      <MapView
        style={style}
        initialRegion={{
          latitude: (position.latitude + dest.latitude) / 2,
          longitude: (position.longitude + dest.longitude) / 2,
          latitudeDelta: Math.max(0.05, Math.abs(dest.latitude - position.latitude) * 1.6),
          longitudeDelta: Math.max(0.05, Math.abs(dest.longitude - position.longitude) * 1.6),
        }}
      >
        <Polyline coordinates={route} strokeColor="#39F27A" strokeWidth={4} />
        <Marker coordinate={dest} title="Destination" description={destination} pinColor="#B5F7C9" />
        <Marker coordinate={position} title="You" description="Latest position" pinColor="#39F27A" />
      </MapView>
  );
}
