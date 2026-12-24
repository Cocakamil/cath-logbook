import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { useLogbook } from './logbook';
import { Mark } from './Mark';
import { store } from './platform/store';
import { useTheme } from './theme';
import { Button, T } from './ui';

/** Covers the logbook until Face ID or the passcode succeeds, and hides it in the app switcher. */
export function Lock({ children }: { children: ReactNode }) {
  const t = useTheme();
  const { settings, loading } = useLogbook();
  const on = store.canLock && settings.lock;
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  const asking = useRef(false);
  const unlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    try { if (await store.unlock()) setOpen(true); } catch { /* stays locked, the button retries */ }
    asking.current = false;
  }, []);
  // Switching the lock on already required Face ID, so the person stays in.
  const settled = useRef(false);
  useEffect(() => {
    if (loading) return;
    if (!settled.current) { settled.current = true; if (on) void unlock(); else setOpen(true); }
  }, [loading, on]);
  useEffect(() => {
    if (!store.canLock) return;
    const sub = AppState.addEventListener('change', (st) => {
      setAway(st !== 'active');
      if (st === 'background' && on) setOpen(false);
      if (st === 'active' && on) setOpen((o) => { if (!o) void unlock(); return o; });
    });
    return () => sub.remove();
  }, [on, unlock]);
  const covered = store.canLock && (loading || (on && (!open || away)));
  return (
    <View style={{ flex: 1 }}>
      {on && !open ? null : children}
      {covered ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          {on && !open && !loading ? <><Mark height={72} /><T kind="title">Logbook locked</T><Button kind="filled" label="Unlock" onPress={() => void unlock()} /></> : null}
        </View>
      ) : null}
    </View>
  );
}
