'use client';

import { useMapEvents } from 'react-leaflet';

export default function LocationMarker({ onPin }) {
  useMapEvents({
    click(e) {
      onPin({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}
