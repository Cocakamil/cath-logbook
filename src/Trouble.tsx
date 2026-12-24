import { Component, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from './theme';
import { Button, T } from './ui';

/** Instead of an empty white screen when something unexpected goes wrong. Nothing saved is touched. */
export class Trouble extends Component<{ children: ReactNode }, { failed: boolean; round: number }> {
  state = { failed: false, round: 0 };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <Message again={() => this.setState((s) => ({ failed: false, round: s.round + 1 }))} />;
    return <View key={this.state.round} style={{ flex: 1 }}>{this.props.children}</View>;
  }
}
function Message({ again }: { again: () => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="alert" style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', padding: 32, gap: 12 }}>
      <T kind="title" header style={{ textAlign: 'center' }}>Something went wrong</T>
      <T color={t.second} style={{ textAlign: 'center' }}>Your saved cases have not been changed. Open the logbook again. If this keeps happening, do not delete the app, because that deletes your cases.</T>
      <Button kind="filled" label="Open again" onPress={again} />
    </View>
  );
}
