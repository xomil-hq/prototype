import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialCommunityIcons from '../src/FlamesIcon';
import { Screen, H, T, Panel, Segments, BackBtn } from '../src/ui';
import GiftCard from '../src/GiftCard';
import { api } from '../src/api';
import { GIFT_CARDS } from '../src/data';
import { C, R } from '../src/theme';

const MILESTONES = ['Spark', 'Ember', 'Kindling', 'Blazing', 'Wildfire', 'Inferno'];

// 09.11 Reward Journey - Stickers, 09.12 Gift Cards.
export default function Rewards() {
  const router = useRouter();
  const [tab, setTab] = useState('Stickers'), [r, setR] = useState({ stickers: 0, total: 0 });
  useFocusEffect(useCallback(() => { api('/rewards').then(setR).catch(() => {}); }, []));
  const n = r.stickers, unlocked = Math.floor(r.total / 6);
  return (
    <Screen bg={C.bg}><View style={{ gap: 14 }}>
      <BackBtn bg={C.s2} onPress={() => router.back()} />
      <Panel>
        <Segments options={['Stickers', 'Gift Cards']} value={tab} onChange={setTab} />
        {tab === 'Stickers' ? (<>
          <T size={12} color={C.t2} style={{ textAlign: 'left' }}>6Flames Reward Journey</T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {[0, 1, 2, 3, 4, 5].map(i => (
              <View key={i} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center',
                backgroundColor: i < n ? C.accent : C.s1, opacity: i < n ? 1 : 0.5 }}>
                <MaterialCommunityIcons name={i < n ? 'fire' : 'lock-outline'} size={18} color={C.t1} /></View>))}
          </View>
          <H size={26} color={C.t2}>{n}/6</H>
          <T size={11} color={C.t2}>{n >= 6 ? 'Batch complete! Your gift card is unlocked.' : `${6 - n} sticker${6 - n === 1 ? '' : 's'} remaining in this batch to unlock your gift card.`}</T>
          {n > 0 && (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.s1, borderRadius: R.s, padding: 10 }}>
              <MaterialCommunityIcons name="star-four-points" size={14} color={C.t1} />
              <T size={11} color={C.t1}>You've reached the "{MILESTONES[Math.min(n, 6) - 1]}" milestone! Keep going!</T>
            </View>)}
        </>) : (<>
          <T size={12} color={C.t2} style={{ textAlign: 'left' }}>Offers are automatically applied during checkout for your next event. Choose your preferred gift card below.</T>
          {GIFT_CARDS.map((g, i) => <GiftCard key={g.id} g={g} dim={i >= unlocked + 2} />)}
          <T size={10} color={C.t2}>Complete a sticker batch to unlock more gift cards.</T>
        </>)}
      </Panel>
    </View></Screen>
  );
}
