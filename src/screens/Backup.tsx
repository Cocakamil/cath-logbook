import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { makeBackup, restoreBackup } from '../backup';
import { messageOf, useLogbook } from '../logbook';
import { backupDue, isVideo, isoDate, mediaWords, parseDate, showDate, type LastBackup } from '../model';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Banner, Button, Divider, Row, Section, SwitchRow, T, useAsk } from '../ui';

const KEY = 'cathlog-last-backup';
function last(): LastBackup | null {
  try {
    const v = localStorage.getItem(KEY);
    if (!v) return null;
    // versions before 1.7 kept only the date
    return v.startsWith('{') ? JSON.parse(v) as LastBackup : { at: parseDate(v).toISOString(), cases: 0 };
  } catch { return null; }
}
const mark = (v: LastBackup) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* only a reminder */ } };
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const NO_VIDEOS = 'cathlog-backup-no-videos';
const skipVideos = () => { try { return localStorage.getItem(NO_VIDEOS) === '1'; } catch { return false; } };
/** On the phone the name never changes, so the new file can take the place of the old one. A file without videos never replaces one with them. */
const fileName = (leftOut: number) => (store.backupReminder ? `cath-logbook-backup${leftOut ? '-no-videos' : ''}.json` : `cath-logbook-backup-${isoDate(new Date())}.json`);

function useBackup() {
  const ask = useAsk();
  const { cases, settings, confirmed } = useLogbook();
  const [making, setMaking] = useState(false);
  const [step, setStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [when, setWhen] = useState(last);

  const make = async () => {
    setMaking(true); setError(null); setDone(null); setStep('');
    try {
      const at = new Date().toISOString(); // before reading: a case saved meanwhile counts as changed since
      const b = await makeBackup(store, cases, settings, (n, all) => setStep(`${n} of ${all}`), !skipVideos());
      const size = b.file.size >= 1e6 ? `${(b.file.size / 1e6).toFixed(1)} MB` : `${Math.ceil(b.file.size / 1e3)} KB`;
      const old = last();
      const advice = !store.backupReminder ? 'The file is not locked, so keep it somewhere private, such as Files.'
        : !old ? 'Choose “Save to Files”, then a folder in iCloud Drive. If that folder already holds an older backup, restore it first: replacing it could lose its cases. The file is not locked, so keep it private.'
          : b.cases < old.cases ? `Your last backup had ${plural(old.cases, 'case')}. If you did not delete any, do not replace the old file: restore it first.`
            : b.unreadable ? 'Keep the old file too, because it may still hold what is missing here.'
              : 'Choose “Save to Files”, then the same folder in iCloud Drive. If iPhone asks, tap Replace.';
      // Saving needs a fresh tap: iPhone refuses to open its share sheet after a long preparation.
      ask({
        title: 'Backup ready',
        message: `${plural(b.cases, 'case')}${b.videos ? ', ' : ' and '}${mediaWords(b.photos, b.videos)}, ${size}.${b.leftOut ? ` ${plural(b.leftOut, 'video')} left out.` : ''}${b.unreadable ? ` ${plural(b.unreadable, 'photo or video').replace('photo or videos', 'photos or videos')} could not be read and ${b.unreadable === 1 ? 'is' : 'are'} not in it.` : ''} ${advice}`,
        options: [{ label: 'Save backup', icon: 'export', run: () => {
          store.saveFile(fileName(b.leftOut), b.file)
            .then((ok) => { if (ok) { mark({ at, cases: b.cases }); setWhen(last()); setDone('Backup saved.'); } })
            .catch((e) => setError(messageOf(e)));
        } }],
      });
    } catch (e) { setError(messageOf(e)); }
    setMaking(false);
  };
  return { make, making, step, error, setError, done, setDone, when, refresh: () => setWhen(last()) };
}

export function BackupSection() {
  const t = useTheme();
  const { cases, settings, confirmed } = useLogbook();
  const { make, making, step, error, setError, done, setDone, when } = useBackup();
  const [restoring, setRestoring] = useState(false);
  const [videos, setVideos] = useState(() => !skipVideos());
  const withVideos = (on: boolean) => { try { if (on) localStorage.removeItem(NO_VIDEOS); else localStorage.setItem(NO_VIDEOS, '1'); setVideos(on); } catch { /* stays as it was */ } };
  const some = cases.some((c) => c.photos.some(isVideo));

  const restore = async () => {
    setError(null); setDone(null);
    const file = await store.pickBackup();
    if (!file) return;
    setRestoring(true);
    try {
      const r = await restoreBackup(store, file, cases, settings);
      setDone([`${plural(r.added, 'case')} added`, r.updated ? `${r.updated} updated` : '', r.skipped ? `${r.skipped} already up to date` : '', `${mediaWords(r.photos, r.videos)} restored`, r.missing ? `${r.missing} missing from the file` : ''].filter(Boolean).join(', ') + '.');
    } catch (e) { setError(messageOf(e)); }
    setRestoring(false);
  };
  return (
    <>
      {error ? <Banner>{error}</Banner> : null}
      <Section title="Backup" note={`One file with your cases and photos${store.canVideo ? ', and your videos' : ''}. Restoring adds what is missing and never removes a case.${store.backupReminder ? ' The app reminds you every month if anything changed. Save it to the same iCloud Drive folder each time.' : ''}`}>
        {when ? <><Row label="Last backup" value={showDate(isoDate(new Date(when.at)))} /><Divider /></> : null}
        {some ? <><SwitchRow label="Include videos" sub="Videos make the file much larger" value={videos} onChange={withVideos} /><Divider /></> : null}
        <Button icon="export" label={making && step ? `Preparing, ${step}` : 'Make a backup'} disabled={!cases.length || !confirmed || restoring} busy={making} onPress={() => void make()} />
        <Divider />
        <Button label="Restore from a backup" disabled={!confirmed || making} busy={restoring} onPress={() => void restore()} />
        {done ? <><Divider /><View accessibilityRole="alert" style={{ padding: 14 }}><T kind="sub" color={t.second} style={{ textAlign: 'center' }}>{done}</T></View></> : null}
      </Section>
    </>
  );
}

/** Shown where the phone holds the only copy. */
export function BackupReminder({ focused }: { focused: boolean }) {
  const t = useTheme();
  const { cases, confirmed } = useLogbook();
  const { make, making, step, error, when, refresh } = useBackup();
  useEffect(() => { if (focused) refresh(); }, [focused]);
  if (!store.backupReminder || !confirmed || !backupDue(cases, when)) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: t.tint, borderRadius: 14, marginHorizontal: 16, marginTop: 14, padding: 14, paddingBottom: 4 }}>
      <T kind="headline">{when ? 'Monthly backup' : 'Make your first backup'}</T>
      <T kind="sub" color={t.second}>{when ? `Your last backup was on ${showDate(isoDate(new Date(when.at)))}. Save a new one in place of the old file.` : 'Your cases exist only on this iPhone. Save a copy in iCloud Drive.'}</T>
      {error ? <T kind="sub" color={t.danger}>{error}</T> : null}
      <Button icon="export" label={making && step ? `Preparing, ${step}` : 'Back up now'} busy={making} onPress={() => void make()} />
    </View>
  );
}
