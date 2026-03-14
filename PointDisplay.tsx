import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RewardSystem } from './RewardSystem';

export default function PointsDisplay() {
    const [points, setPoints] = useState(0);

    useEffect(() => {
        loadPoints();
        const interval = setInterval(loadPoints, 3000);
        return () => clearInterval(interval);
    }, []);

    const loadPoints = async () => {
        const progress = await RewardSystem.getProgress();
        setPoints(progress.points);
    };

    return (
        <View style={styles.container}>
            <Ionicons name="star" size={20} color="#FFD700" />
            <Text style={styles.points}>{points}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 50,
        left: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 5,
        zIndex: 1000,
        gap: 6,
    },
    points: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
});