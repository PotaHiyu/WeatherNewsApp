import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function DataScreen() {
    const characterX = useRef(new Animated.Value(SCREEN_WIDTH / 2 - 50)).current;

    useEffect(() => {
        startCharacterMovement();
    }, []);

    const startCharacterMovement = () => {
        const moveCharacter = () => {
            const newX = Math.random() * (SCREEN_WIDTH - 100);

            Animated.sequence([
                Animated.timing(characterX, {
                    toValue: newX,
                    duration: 2000 + Math.random() * 2000,
                    useNativeDriver: true,
                }),
                Animated.delay(1000 + Math.random() * 1000),
            ]).start(() => moveCharacter());
        };

        moveCharacter();
    };

    return (
        <View style={styles.screen}>
            <View style={styles.dataHeader}>
                <Text style={styles.dataTitle}>キャラクターと遊ぶ</Text>
            </View>

            <View style={styles.characterArea}>
                <Animated.View
                    style={[
                        styles.character,
                        {
                            transform: [{ translateX: characterX }],
                        },
                    ]}
                >
                    <Image
                        source={require('./assets/character/sun.png')}
                        style={styles.characterImage}
                        resizeMode="contain"
                    />
                </Animated.View>
            </View>

            <View style={styles.actionsGrid}>
                <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#FF9800' }]}>
                    <Ionicons name="restaurant" size={64} color="white" />
                    <Text style={styles.actionCardText}>ごはん</Text>
                    <Text style={styles.actionCardDesc}>空腹を回復</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#FFD700' }]}>
                    <Ionicons name="happy" size={64} color="white" />
                    <Text style={styles.actionCardText}>遊ぶ</Text>
                    <Text style={styles.actionCardDesc}>機嫌UP</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    dataHeader: {
        paddingTop: 60,
        paddingBottom: 20,
        alignItems: 'center',
    },
    dataTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#333',
    },
    characterArea: {
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
    },
    character: {
        position: 'absolute',
        width: 100,
        height: 100,
        bottom: 20,
    },
    characterImage: {
        width: 100,
        height: 100,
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
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 16,
    },
    actionCardDesc: {
        color: 'rgba(255, 255, 255, 0.9)',
        fontSize: 13,
        marginTop: 6,
    },
});
