import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image, ScrollView, RefreshControl, TouchableOpacity, Animated, Dimensions } from 'react-native';
import * as Location from 'expo-location';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import PointsDisplay from './PointDisplay';
import { RewardSystem } from './RewardSystem';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface WeatherData {
    lat: number;
    lon: number;
    prefecture?: string;
    city?: string;
    srf: Array<{
        date: string;
        wx: number;
        temp: number;
        prec: number;
        arpress: number;
        wndspd: number;
        wnddir: number;
        rhum: number;
    }>;
}

export default function HomeScreen() {
    const [loading, setLoading] = useState(true);
    const [WeatherData, setWeatherData] = useState<WeatherData | null>(null);
    const [locationInfo, setLocationInfo] = useState<string>('');
    const [error, setError] = useState<string>('');
    const [refreshing, setRefreshing] = useState(false);

    const characterX = useRef(new Animated.Value(SCREEN_WIDTH / 2 - 50)).current;
    const characterY = useRef(new Animated.Value(SCREEN_HEIGHT / 2 - 50)).current;

    const API_KEY = process.env.EXPO_PUBLIC_WEATHERNEWS_API_KEY;
    const API_URL = process.env.EXPO_PUBLIC_WEATHERNEWS_API_URL;
    const ICON_URL = process.env.EXPO_PUBLIC_WEATHERNEWS_ICON_URL;

    const fetchWeather = async () => {
        try {
            setError('');

            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setError('位置情報の許可が必要です');
                setLoading(false);
                return;
            }

            const location = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const { latitude, longitude } = location.coords;

            const geocode = await Location.reverseGeocodeAsync({
                latitude,
                longitude,
            });

            if (geocode.length > 0) {
                const { region, city } = geocode[0];
                setLocationInfo(`${region || ''} ${city || ''}`);
            }

            const response = await fetch(
                `${API_URL}?lat=${latitude}&lon=${longitude}`,
                {
                    headers: {
                        'X-API-Key': API_KEY,
                    },
                }
            );

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();

            if (data.wxdata && data.wxdata.length > 0) {
                const weather = data.wxdata[0];
                setWeatherData(weather);
                await RewardSystem.completeTask(4);
                await RewardSystem.completeTask(12);
                await RewardSystem.completeTask(13);
            } else {
                setError('天気データが取得できませんでした');
            }
        } catch (err) {
            console.error('Error fetching weather:', err);
            setError('天気情報の取得に失敗しました');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchWeather();
        initializeRewards();
        startCharacterMovement();
    }, []);

    const startCharacterMovement = () => {
        const moveCharacter = () => {
            const newX = Math.random() * (SCREEN_WIDTH - 100);
            const newY = Math.random() * (SCREEN_HEIGHT - 300) + 100;

            Animated.sequence([
                Animated.parallel([
                    Animated.timing(characterX, {
                        toValue: newX,
                        duration: 3000 + Math.random() * 2000,
                        useNativeDriver: true,
                    }),
                    Animated.timing(characterY, {
                        toValue: newY,
                        duration: 3000 + Math.random() * 2000,
                        useNativeDriver: true,
                    }),
                ]),
                Animated.delay(1000 + Math.random() * 2000),
            ]).start(() => moveCharacter());
        };

        moveCharacter();
    };

    const initializeRewards = async () => {
        await RewardSystem.checkAndResetTasks();
        await RewardSystem.updateLoginStreak();
        await RewardSystem.completeTask(1);

        const hour = new Date().getHours();
        if (hour < 12) {
            await RewardSystem.completeTask(8);
        } else if (hour >= 17 && hour < 19) {
            await RewardSystem.completeTask(9);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchWeather();
    };

    const getWindDirection = (dir: number): string => {
        const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                            'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
        return directions[dir - 1] || '-';
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2196F3" />
                <Text style={styles.loadingText}>天気情報を取得中...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.centerContainer}>
                <Ionicons name="alert-circle" size={64} color="#FF5252" />
                <Text style={styles.errorText}>{error}</Text>
            </View>
        );
    }

    if (!WeatherData || !WeatherData.srf || WeatherData.srf.length === 0) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.errorText}>天気データがありません</Text>
            </View>
        );
    }

    const currentWeather = WeatherData.srf[0];

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.scrollView}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                <PointsDisplay />

                <View style={styles.weatherCompact}>
                    <View style={styles.weatherCompactContent}>
                        <Image
                            source={{ uri: `${ICON_URL}/${currentWeather.wx}.png`}}
                            style={styles.weatherCompactIcon}
                        />
                        <View style={styles.weatherCompactInfo}>
                            <Text style={styles.weatherCompactTemp}>{currentWeather.temp}°C</Text>
                            <View style={styles.weatherCompactLocation}>
                                <Ionicons name="location" size={12} color="#666" />
                                <Text style={styles.weatherCompactLocationText}>{locationInfo}</Text>
                            </View>
                        </View>
                    </View>
                </View>
            </ScrollView>

            <Animated.View
                style={[
                    styles.character,
                    {
                        transform: [
                            { translateX: characterX },
                            { translateY: characterY },
                        ],
                    },
                ]}
            >
                <Image
                    source={require('./assets/character/sun.png')}
                    style={styles.characterImage}
                    resizeMode="contain"
                />
            </Animated.View>

            <View style={styles.statsCompact}>
                <View style={styles.statsCompactContent}>
                    <View style={styles.statCompactRow}>
                        <Ionicons name="shield" size={16} color="#4CAF50" />
                        <Text style={styles.statCompactText}>Lv.1</Text>
                    </View>
                    <View style={styles.statCompactRow}>
                        <Ionicons name="restaurant" size={16} color="#FF9800" />
                        <View style={styles.statCompactBar}>
                            <View style={[styles.statCompactBarFill, { width: '45%', backgroundColor: '#FF9800' }]} />
                        </View>
                    </View>
                    <View style={[styles.statCompactRow, { marginBottom: 0 }]}>
                        <Ionicons name="happy" size={16} color="#FFD700" />
                        <View style={styles.statCompactBar}>
                            <View style={[styles.statCompactBarFill, { width: '85%', backgroundColor: '#FFD700' }]} />
                        </View>
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollView: {
        flex: 1,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        padding: 20,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#666',
    },
    errorText: {
        marginTop: 16,
        fontSize: 16,
        color: '#FF5252',
        textAlign: 'center',
    },
    weatherCompact: {
        position: 'absolute',
        top: 50,
        right: 20,
        zIndex: 100,
    },
    weatherCompactContent: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 5,
    },
    weatherCompactIcon: {
        width: 40,
        height: 30,
        marginRight: 8,
    },
    weatherCompactInfo: {
        alignItems: 'flex-start',
    },
    weatherCompactTemp: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    weatherCompactLocation: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    weatherCompactLocationText: {
        fontSize: 11,
        color: '#666',
        marginLeft: 2,
    },
    character: {
        position: 'absolute',
        width: 100,
        height: 100,
        zIndex: 50,
    },
    characterImage: {
        width: 100,
        height: 100,
    },
    statsCompact: {
        position: 'absolute',
        bottom: 85,
        right: 16,
        zIndex: 100,
    },
    statsCompactContent: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 6,
        minWidth: 140,
    },
    statCompactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    statCompactText: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#333',
        marginLeft: 8,
    },
    statCompactBar: {
        flex: 1,
        height: 10,
        backgroundColor: '#E0E0E0',
        borderRadius: 5,
        overflow: 'hidden',
        marginLeft: 10,
    },
    statCompactBarFill: {
        height: '100%',
        borderRadius: 5,
    },
});