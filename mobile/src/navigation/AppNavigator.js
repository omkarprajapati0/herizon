import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

import Splash from '../screens/Splash';
import Onboarding from '../screens/Onboarding';
import Login from '../screens/Login';
import Register from '../screens/Register';
import ForgotPassword from '../screens/ForgotPassword';
import HomeDashboard from '../screens/HomeDashboard';
import StartJourney from '../screens/StartJourney';
import ActiveJourney from '../screens/ActiveJourney';
import SafetyVerification from '../screens/SafetyVerification';
import EmergencyMode from '../screens/EmergencyMode';
import TrustedContacts from '../screens/TrustedContacts';
import JourneyHistory from '../screens/JourneyHistory';
import IncidentDetails from '../screens/IncidentDetails';
import NotificationCentre from '../screens/NotificationCentre';
import Profile from '../screens/Profile';
import Settings from '../screens/Settings';
import PrivacyPermissions from '../screens/PrivacyPermissions';
import SafetyTips from '../screens/SafetyTips';
import About from '../screens/About';
import SafetyPin from '../screens/SafetyPin';
import DemoPanel from '../screens/DemoPanel';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const tabIcon = (name, size, color) => <Ionicons name={name} size={size} color={color} />;

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: '#5A645D',
        tabBarStyle: {
          backgroundColor: '#0B0F0D',
          borderTopColor: '#1B221D',
          height: 64,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },
      }}
    >
      <Tabs.Screen
        name="HomeTab"
        component={HomeDashboard}
        options={{ title: 'Home', tabBarIcon: ({ color, size }) => tabIcon('shield', size, color) }}
      />
      <Tabs.Screen
        name="JourneysTab"
        component={JourneyHistory}
        options={{ title: 'Journeys', tabBarIcon: ({ color, size }) => tabIcon('map', size, color) }}
      />
      <Tabs.Screen
        name="GuardiansTab"
        component={TrustedContacts}
        options={{ title: 'Guardians', tabBarIcon: ({ color, size }) => tabIcon('people', size, color) }}
      />
      <Tabs.Screen
        name="AlertsTab"
        component={NotificationCentre}
        options={{ title: 'Alerts', tabBarIcon: ({ color, size }) => tabIcon('notifications', size, color) }}
      />
      <Tabs.Screen
        name="ProfileTab"
        component={Profile}
        options={{ title: 'Profile', tabBarIcon: ({ color, size }) => tabIcon('person', size, color) }}
      />
    </Tabs.Navigator>
  );
}

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.bgSecondary,
    primary: colors.accent,
    text: colors.text,
    border: colors.border,
  },
};

export default function AppNavigator({ signedIn, onboarded, onOnboarded }) {
  const [showSplash, setShowSplash] = React.useState(!signedIn);
  React.useEffect(() => {
    if (!showSplash) return;
    const timer = setTimeout(() => setShowSplash(false), 1100);
    return () => clearTimeout(timer);
  }, [showSplash]);

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade_from_bottom',
        }}
      >
        {!signedIn ? (
          <>
            {showSplash ? (
              <Stack.Screen name="Splash" component={Splash} options={{ headerShown: false }} />
            ) : !onboarded && (
              <Stack.Screen name="Onboarding" options={{ headerShown: false }}>
                {() => <Onboarding onOnboarded={onOnboarded} />}
              </Stack.Screen>
            )}
            <Stack.Screen name="Login" component={Login} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={Register} options={{ title: 'Create account' }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPassword} options={{ title: 'Reset password' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="StartJourney" component={StartJourney} options={{ title: 'Start safe journey' }} />
            <Stack.Screen name="ActiveJourney" component={ActiveJourney} options={{ headerShown: false }} />
            <Stack.Screen name="SafetyVerification" component={SafetyVerification} options={{ headerShown: false, presentation: 'transparentModal' }} />
            <Stack.Screen name="EmergencyMode" component={EmergencyMode} options={{ headerShown: false, presentation: 'fullScreenModal' }} />
            <Stack.Screen name="IncidentDetails" component={IncidentDetails} options={{ title: 'Incident timeline' }} />
            <Stack.Screen name="Settings" component={Settings} options={{ title: 'Settings' }} />
            <Stack.Screen name="PrivacyPermissions" component={PrivacyPermissions} options={{ title: 'Privacy & permissions' }} />
            <Stack.Screen name="SafetyTips" component={SafetyTips} options={{ title: 'Safety tips' }} />
            <Stack.Screen name="About" component={About} options={{ title: 'About HERIZON' }} />
            <Stack.Screen name="SafetyPin" component={SafetyPin} options={{ title: 'Safety PIN' }} />
            <Stack.Screen name="DemoPanel" component={DemoPanel} options={{ title: 'Demo scenarios' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
