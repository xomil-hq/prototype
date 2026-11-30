import { Platform, useWindowDimensions } from 'react-native';

// Below DESKTOP_MIN the app uses the mobile design exactly as drawn in Figma.
// At or above it (web on a laptop/desktop) the layout widens: sidebar navigation,
// wider page containers, multi-column grids and slightly larger type.
export const DESKTOP_MIN = 900;

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= DESKTOP_MIN;
  return {
    desktop, width, height,
    scale: desktop ? 1.12 : 1, // type scale on desktop
    cols: desktop ? (width >= 1400 ? 3 : 2) : 1, // card grid columns
  };
}
