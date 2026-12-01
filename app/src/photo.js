import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { api } from './api';

// Lets the user pick a photo, crops it square, shrinks it to 400px JPEG (~30-80 KB) and uploads it.
// Returns the updated user (with a new photoV), or null if they cancelled.
export async function pickAndUploadPhoto() {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Allow access to your photos to add a profile picture.');
  const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (pick.canceled || !pick.assets?.length) return null;
  const a = pick.assets[0];
  // Square centre crop (some platforms ignore allowsEditing), then resize.
  const side = Math.min(a.width || 0, a.height || 0);
  const actions = side ? [{ crop: { originX: Math.floor(((a.width || side) - side) / 2), originY: Math.floor(((a.height || side) - side) / 2), width: side, height: side } }] : [];
  const small = await manipulateAsync(a.uri, [...actions, { resize: { width: 400, height: 400 } }], { compress: 0.75, format: SaveFormat.JPEG, base64: true });
  return api('/me/photo', { method: 'PUT', body: { data: small.base64 } });
}

export const removePhoto = () => api('/me/photo', { method: 'DELETE' });
