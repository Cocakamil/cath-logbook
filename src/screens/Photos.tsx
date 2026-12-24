import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, View, useWindowDimensions, type ImageProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Button, Icon, IconButton, Section, T } from '../ui';
import { isVideo } from '../model';
import type { PhotoSource } from '../platform/types';
import { VideoPlayer } from '../VideoPlayer';

/** The phone version reads a photo from its own storage, which takes a moment. */
function Photo({ of, ...rest }: { of: string } & Omit<ImageProps, 'source'>) {
  const read = () => (isVideo(of) ? store.posterUri(of) : store.photoUri(of));
  const [uri, setUri] = useState(() => { const u = read(); return typeof u === 'string' ? u : null; });
  useEffect(() => {
    let live = true;
    Promise.resolve(read()).then((u) => { if (live) setUri(u); }).catch(() => {});
    return () => { live = false; };
  }, [of]);
  return <Image {...rest} source={uri ? { uri } : undefined} />;
}

/** The part of a form where photos and videos are added. */
export function MediaSection({ photos, busy, adding, add, onRemove }: { photos: string[]; busy: boolean; adding: boolean; add: (source: PhotoSource) => void; onRemove: (ref: string) => void }) {
  const t = useTheme();
  const v = store.canVideo;
  const button = (icon: 'camera' | 'video' | 'image', label: string, source: PhotoSource) => <View style={{ flexGrow: 1 }}><Button kind="tinted" icon={icon} label={label} disabled={busy} onPress={() => add(source)} /></View>;
  return (
    <Section title={v ? 'Photos and videos' : 'Photos'} note={v ? 'Check that no name, birth date or hospital number is visible, and that no name is spoken in a video. A video can be up to 100 MB.' : 'Check that no name, birth date or hospital number is visible.'}>
      {photos.length ? <PhotoStrip photos={photos} onRemove={onRemove} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12 }}>
        {button('image', v ? 'Upload photo or video' : 'Upload photo', 'library')}
        {button('camera', 'Take photo', 'camera')}
        {v ? button('video', 'Take video', 'video') : null}
      </View>
      {adding ? <View style={{ paddingBottom: 14 }}><ActivityIndicator color={t.accent} accessibilityLabel={v ? 'Adding photo or video' : 'Adding photo'} /></View> : null}
    </Section>
  );
}

export function PhotoStrip({ photos, onRemove }: { photos: string[]; onRemove?: (ref: string) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 16 }}>
      {photos.map((ref, i) => (
        <View key={ref}>
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Open ${isVideo(ref) ? 'video' : 'photo'} ${i + 1} of ${photos.length}`} onPress={() => setOpen(i)}>
            <Photo of={ref} style={{ width: 92, height: 92, borderRadius: 10, backgroundColor: t.fill }} />
            {isVideo(ref) ? <View style={{ position: 'absolute', left: 29, top: 29, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}><Icon name="play" size={16} color="#fff" /></View> : null}
          </Pressable>
          {onRemove ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${isVideo(ref) ? 'video' : 'photo'} ${i + 1}`} onPress={() => onRemove(ref)} style={{ position: 'absolute', right: -8, top: -8, width: 44, height: 44, alignItems: 'flex-end' }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={13} color={t.card} /></View>
            </Pressable>
          ) : null}
        </View>
      ))}
      {open != null ? <Viewer photos={photos} start={open} close={() => setOpen(null)} /> : null}
    </View>
  );
}

function Viewer({ photos, start, close }: { photos: string[]; start: number; close: () => void }) {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const [at, setAt] = useState(start);
  return (
    <Modal visible animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView horizontal pagingEnabled contentOffset={{ x: start * width, y: 0 }} showsHorizontalScrollIndicator={false}
          ref={(r) => { if (r && at === start) setTimeout(() => r.scrollTo({ x: start * width, animated: false }), 0); }}
          onScroll={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))} scrollEventThrottle={100}>
          {photos.map((ref, i) => (isVideo(ref) ? (
            <View key={ref} style={{ width, justifyContent: 'center' }}>{i === at ? <VideoPlayer of={ref} label={`Video ${i + 1}`} width={width} height={height - inset.top - inset.bottom - 100} /> : null}</View>
          ) : (
            <ScrollView key={ref} maximumZoomScale={5} minimumZoomScale={1} centerContent style={{ width }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
              <Photo of={ref} accessibilityLabel={`Photo ${i + 1}`} resizeMode="contain" style={{ width, height: height - inset.top - inset.bottom - 100 }} />
            </ScrollView>
          )))}
        </ScrollView>
        <View style={{ position: 'absolute', top: inset.top + 4, left: 8, right: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton name="close" label="Close" color="#fff" onPress={close} />
          <T kind="sub" color="#fff">{`${at + 1} of ${photos.length}`}</T>
          <View style={{ width: 44 }} />
        </View>
      </View>
    </Modal>
  );
}
