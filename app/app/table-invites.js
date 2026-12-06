import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, TitleBar } from '../src/ui';
import TableInvites from '../src/TableInvites';
import { C } from '../src/theme';

// Table invites from your Flames, to accept or decline.
export default function TableInvitesScreen() {
  const router = useRouter();
  return (
    <Screen bg={C.bg}><View style={{ gap: 18 }}>
      <TitleBar title={'Table\nInvites'} onClose={() => router.back()} />
      <TableInvites />
    </View></Screen>
  );
}
