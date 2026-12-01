import { createIconSet } from '@expo/vector-icons';
import glyphMap from './flames-icons.json';

// Material Community icons used by the app, from a ~2 KB font instead of the full 1.3 MB one.
// To add an icon: put its name in ICONS in scripts/subset-icons.py and run `python scripts/subset-icons.py`.
// Usage is the same as MaterialCommunityIcons: <FlamesIcon name="fire" size={20} color="#fff" />
const FlamesIcon = createIconSet(glyphMap, 'flames-icons', require('../assets/fonts/flames-icons.ttf'));
export default FlamesIcon;
