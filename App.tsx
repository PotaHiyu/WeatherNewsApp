import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const Tab = createBottomTabNavigator();

import HomeScreenComponent from './HomeScreen';
import CameraScreenComponent from './CameraScreen';
import RewardScreenComponent from './RewardScreen';
import ProfileScreenComponent from './ProfileScreen';
import DataScreenComponent from './DataScreen';

function CameraScreen({ navigation }: any) {
  return <CameraScreenComponent navigation={navigation} />;
}

function RewardScreen() {
  return <RewardScreenComponent />;
}

function ProfileScreen() {
  return <ProfileScreenComponent />;
}

function CustomTabBarButton({ children, onPress }: any) {
  return (
    <TouchableOpacity
      style={styles.customButton}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.customButtonInner}>
        {children}
      </View>
    </TouchableOpacity>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home';

            if (route.name === 'Home') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Data') {
              iconName = focused ? 'game-controller' : 'game-controller-outline';
            } else if (route.name === 'Camera') {
              iconName = 'camera';
            } else if (route.name === 'Reward') {
              iconName = focused ? 'trophy' : 'trophy-outline';
            } else if (route.name === 'Profile') {
              iconName = focused ? 'person' : 'person-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#2196F3',
          tabBarInactiveTintColor: 'gray',
          tabBarStyle: styles.tabBar,
          headerShown: false,
        })}
      >
        <Tab.Screen 
          name="Home" 
          component={HomeScreenComponent}
          options={{ tabBarLabel: 'ホーム' }}
        />
        <Tab.Screen
          name="Data"
          component={DataScreenComponent}
          options={{ tabBarLabel: '遊ぶ' }}
        />
        <Tab.Screen
          name="Camera"
          component={CameraScreen}
          options={{
            tabBarLabel: '',
            tabBarIcon: ({ color, size }) => (
              <View style={{ marginTop: 3 }}>
                <Ionicons name="camera" size={30} color="white" />
              </View>
            ),
            tabBarButton: (props) => <CustomTabBarButton {...props} />,
            tabBarStyle: { display: 'none' },
            headerShown: false,
          }}
        />
        <Tab.Screen 
          name="Reward" 
          component={RewardScreen}
          options={{ tabBarLabel: 'リワード' }}
        />
        <Tab.Screen 
          name="Profile" 
          component={ProfileScreen}
          options={{ tabBarLabel: 'プロフィール' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  dataHeader: {
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
  },
  dataTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  actionsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    justifyContent: 'center',
    gap: 20,
  },
  actionCard: {
    width: 160,
    height: 200,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  actionCardText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 12,
  },
  actionCardDesc: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginTop: 4,
  },
  tabBar: {
    position: 'absolute',
    height: 70,
    borderTopWidth: 0,
    elevation: 0,
    backgroundColor: 'white',
    paddingBottom: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  customButton: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  customButtonInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
      },
      android: {
        elevation: 5,
      },
    }),
  },
});