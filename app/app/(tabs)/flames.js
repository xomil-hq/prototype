import React from 'react';
import { Screen, T, Sheet } from '../../src/ui';
import { C } from '../../src/theme';

// TODO: Friends, collections, rewards and gifting screens (Figma section 09) - backend models still to add.
export default function Flames() {
  return <Screen bg={C.y300}><Sheet><T color={C.p700} size={16}>Your Flames — friends and rewards are coming next.</T></Sheet></Screen>;
}
