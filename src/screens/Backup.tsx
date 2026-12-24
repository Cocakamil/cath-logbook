import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { makeBackup, restoreBackup } from '../backup';
import { messageOf, useLogbook } from '../logbook';
import { isoDate, parseDate, showDate } from '../model';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Banner, Button, Divider, Section, T, useAsk } from '../ui';

const KEY = 'cathlog-last-backup';
const last = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const mark = () => { try { localStorage.setItem(KEY, isoDate(new Date())); } catch { /* only a reminder */ } };
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function BackupSection() {
  const t = useTheme();
  const ask = useAsk();
  const { cases, settings, confirmed } = useLogbook();
  const [busy, setBusy] = useState<'make' | 'restore' | null>(null);
  const [step, setStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [when, setWhen] = useState(last);

  const make = async () => {
    setBusy('make'); setError(null); setDone(null); setStep('');
    try {
      const b = await makeBackup(store, cases, settings, (n, all) => setStep(`${n} of ${plural(all, 'photo')}`));
      const size = b.file.size > 1e6 ? `${(b.file.size / 1e6).toFixed(1)} MB` : `${Math.ceil(b.file.size / 1e3)} KB`;
      // Saving needs a fresh tap: iPhone refuses to open its share sheet after a long preparation.
      ask({
        title: 'Backup ready',
        message: `${plural(b.cases, 'case')} and ${plural(b.photos, 'photo')}, ${size}.${b.unreadable ? ` ${plural(b.unreadable, 'photo')} could not be read and ${b.unreadable === 1 ? 'is' : 'are'} not in it.` : ''} The file is not locked, so keep it somewhere private, such as Files.`,
        options: [{ label: 'Save backup', icon: 'export', run: () => {
          store.saveFile(`cath-logbook-backup-${isoDate(new Date())}.json`, b.file)
            .then((ok) => { if (ok) { mark(); setWhen(last()); setDone('Backup saved.'); } })
            .catch((e) => setError(messageOf(e)));
        } }],
      });
    } catch (e) { setError(messageOf(e)); }
    setBusy(null);
  };
  const restore = async () => {
    setError(null); setDone(null);
    const file = await store.pickBackup();
    if (!file) return;
    setBusy('restore');
    try {
      const r = await restoreBackup(store, file, cases, settings);
      setDone([`${plural(r.added, 'case')} added`, r.updated ? `${r.updated} updated` : '', r.skipped ? `${r.skipped} already up to date` : '', `${plural(r.photos, 'photo')} restored`, r.missingPhotos ? `${plural(r.missingPhotos, 'photo')} missing from the file` : ''].filter(Boolean).join(', ') + '.');
    } catch (e) { setError(messageOf(e)); }
    setBusy(null);
  };
  return (
    <>
      {error ? <Banner>{error}</Banner> : null}
      <Section title="Backup" note={`One file with every case and photo. Restoring adds what is missing and never removes a case.${when ? ` Last backup from this device: ${showDate(when)}.` : ''}`}>
        <Button icon="export" label={busy === 'make' && step ? `Preparing, ${step}` : 'Make a backup'} disabled={!cases.length || !confirmed || busy === 'restore'} busy={busy === 'make'} onPress={() => void make()} />
        <Divider />
        <Button label="Restore from a backup" disabled={!confirmed || busy === 'make'} busy={busy === 'restore'} onPress={() => void restore()} />
        {done ? <><Divider /><View accessibilityRole="alert" style={{ padding: 14 }}><T kind="sub" color={t.second} style={{ textAlign: 'center' }}>{done}</T></View></> : null}
      </Section>
    </>
  );
}

/** Shown where the phone holds the only copy: after three cases with no backup, then every two weeks. */
export function BackupReminder({ count, focused }: { count: number; focused: boolean }) {
  const [when, setWhen] = useState(last);
  useEffect(() => { if (focused) setWhen(last()); }, [focused]);
  if (!store.backupReminder || !count) return null;
  const days = when ? Math.round((Date.now() - parseDate(when).getTime()) / 864e5) : null;
  if (days == null ? count < 3 : days < 14) return null;
  return <Banner>{`${days == null ? 'Your cases have no backup yet.' : `Your last backup was ${days} days ago.`} They exist only on this iPhone. Make a backup in Settings.`}</Banner>;
}
