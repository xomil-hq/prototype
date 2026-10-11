import React from 'react';
import { View, Pressable } from 'react-native';
import { Screen, H, T, Sheet, Card } from '../../src/ui';
import { C } from '../../src/theme';

export default function Flames() {
  return <Screen bg={C.y300}><View style={{ gap: 16 }}>
    <H size={34} color={C.maroon}>Your Flames</H>
    <Sheet><T size={14} color={C.p700} style={{ textAlign: 'left', marginBottom: 12 }}>Friends</T>
      <View style={{ gap: 10 }}>
        {['Shreya', 'Ananya', 'Rohan'].map((name, i) => (
          <Pressable key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center' }}>
              <H size={18} color={C.maroon}>{name[0]}</H>
            </View>
            <View style={{ flex: 1 }}><T med color={C.p700} style={{ textAlign: 'left' }}>{name}</T><T size={11} color={C.p700} style={{ textAlign: 'left' }}>{i + 1} shared experience{i ? 's' : ''}</T></View>
            <T size={12} color={C.p700}>View</T>
          </Pressable>
        ))}
      </View>
    </Sheet>
    <Card dark style={{ gap: 10 }}><T size={14} style={{ textAlign: 'left' }}>Rewards</T><H size={28} style={{ textAlign: 'left' }}>Invite your people</H><T size={13} style={{ textAlign: 'left' }}>Bring a friend to the table and earn a Flame reward.</T></Card>
  </View></Screen>;
}
