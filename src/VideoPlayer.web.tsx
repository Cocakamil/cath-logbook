import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { store } from './platform/store';
import { T } from './ui';

/** Reads the video only while it is open, and lets go of it afterwards. */
export function VideoPlayer({ of, label, width, height }: { of: string; label: string; width: number; height: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true, made: string | null = null;
    store.readPhoto(of).then((b) => { if (live) { made = URL.createObjectURL(b); setUrl(made); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [of]);
  if (failed) return <T color="#fff" style={{ textAlign: 'center', padding: 24 }}>This video could not be opened.</T>;
  if (!url) return <ActivityIndicator color="#fff" accessibilityLabel="Opening video" />;
  return <video aria-label={label} src={url} controls playsInline onError={() => setFailed(true)} style={{ width, height, objectFit: 'contain', backgroundColor: '#000' }} />;
}
