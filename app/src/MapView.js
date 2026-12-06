import React from 'react';
import { Platform, Image } from 'react-native';
import { C, R } from './theme';

// A map: an interactive <iframe> on the web (`embed`), a picture on phones (`image`), otherwise `fallback`.
export default function MapView({ embed, image, label, height = 300, fallback = null }) {
  const box = { width: '100%', height, borderRadius: R.m, backgroundColor: C.s2 };
  if (Platform.OS === 'web' && embed) {
    return React.createElement('iframe', {
      src: embed, title: label, loading: 'lazy', allowFullScreen: true, referrerPolicy: 'no-referrer-when-downgrade',
      style: { ...box, border: 0, display: 'block' },
    });
  }
  if (image) return <Image source={{ uri: image }} accessibilityLabel={label} resizeMode="cover" style={box} />;
  return fallback;
}
