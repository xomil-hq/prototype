import { Alert as RNAlert, Platform } from 'react-native';

// React Native's Alert.alert does nothing on web. This drop-in uses the browser's
// alert/confirm there, so error messages and confirmations still reach the user.
export const Alert = {
  alert(title, message, buttons) {
    if (Platform.OS !== 'web') return RNAlert.alert(title, message, buttons);
    const text = [title, message].filter(Boolean).join('\n\n');
    if (!buttons || buttons.length < 2) { window.alert(text); buttons?.[0]?.onPress?.(); return; }
    const ok = buttons.find(b => b.style !== 'cancel' && b !== buttons[0]) || buttons[buttons.length - 1];
    const cancel = buttons.find(b => b !== ok);
    (window.confirm(text) ? ok : cancel)?.onPress?.();
  },
};
