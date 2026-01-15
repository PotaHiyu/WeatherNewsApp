import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const Tab = createBottomTabNavigator();

function HomeScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>天気予報</Text>
      <Text style={styles.subtitle}>ホーム画面</Text>
    </View>
  );
}

function DataScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>データ/統計</Text>
      <Text style={styles.subtitle}>統計画面</Text>
    </View>
  );
}

function CameraScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>カメラ</Text>
      <Text style={styles.subtitle}>カメラ画面</Text>
    </View>
  );
}

function RewardScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>ポイント/リワード</Text>
      <Text style={styles.subtitle}>リワード画面</Text>
    </View>
  );
}

function ProfileScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>プロフィール</Text>
      <Text style={styles.subtitle}>設定画面</Text>
    </View>
  );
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
      <StatusBar style='auto' />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home';

            if (route.name === 'Home') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Data') {
              iconName = focused ? 'stats-chart' : 'stats-chart-outline';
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
          component={HomeScreen}
          options={{ tabBarLabel: 'ホーム' }}
        />
        <Tab.Screen
          name="Data"
          component={DataScreen}
          options={{ tabBarLabel: 'データ' }}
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
          }}
        />
        <Tab.Screen
          name="Reward"
          component={RewardScreen}
          options={{ tabBarLabel: 'リワード'}}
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
    justifyContent: 'center',
    alignItems: 'center',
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
