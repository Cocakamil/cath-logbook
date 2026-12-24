import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Trouble } from './src/Trouble';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock } from './src/Lock';
import { LogbookProvider } from './src/logbook';
import type { Routes } from './src/nav';
import { store } from './src/platform/store';
import { Install } from './src/screens/Install';
import { CaseScreen } from './src/screens/CaseDetail';
import { CasesScreen } from './src/screens/Cases';
import { EditScreen } from './src/screens/Edit';
import { QuickScreen } from './src/screens/Quick';
import { SettingsScreen } from './src/screens/Settings';
import { SummaryScreen } from './src/screens/Summary';
import { useTheme } from './src/theme';
import { AskProvider, Icon } from './src/ui';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<Routes>();

function Tabs() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: t.accent, tabBarInactiveTintColor: t.second, tabBarStyle: { height: 56 + inset.bottom, backgroundColor: t.card, borderTopColor: t.line }, tabBarLabelPosition: 'below-icon', tabBarLabelStyle: { lineHeight: 15 } }}>
      <Tab.Screen name="Cases" component={CasesScreen} options={{ tabBarIcon: ({ color }) => <Icon name="list" color={color} /> }} />
      <Tab.Screen name="Totals" component={SummaryScreen} options={{ tabBarIcon: ({ color }) => <Icon name="chart" color={color} /> }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: ({ color }) => <Icon name="gear" color={color} /> }} />
    </Tab.Navigator>
  );
}

export default function App() {
  const t = useTheme();
  const base = t.dark ? DarkTheme : DefaultTheme;
  if (!store.installed) return <SafeAreaProvider><Install /></SafeAreaProvider>;
  return (
    <SafeAreaProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Trouble><LogbookProvider>
        <Lock>
          <AskProvider>
            <NavigationContainer documentTitle={{ enabled: false }} theme={{ ...base, colors: { ...base.colors, primary: t.accent, background: t.bg, card: t.card, text: t.ink, border: t.line } }}>
              <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Tabs" component={Tabs} />
                <Stack.Screen name="Case" component={CaseScreen} />
                <Stack.Screen name="Quick" component={QuickScreen} options={{ presentation: 'modal', gestureEnabled: false }} />
                <Stack.Screen name="Edit" component={EditScreen} options={{ presentation: 'modal', gestureEnabled: false }} />
              </Stack.Navigator>
            </NavigationContainer>
          </AskProvider>
        </Lock>
      </LogbookProvider></Trouble>
    </SafeAreaProvider>
  );
}
