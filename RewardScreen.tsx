import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RewardSystem, Task, UserProgress } from './RewardSystem';

export default function RewardScreen() {
    const [progress, setProgress] = useState<UserProgress | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadProgress();
        completeViewTask();
    }, []);

    const loadProgress = async () => {
        const data = await RewardSystem.checkAndResetTasks();
        setProgress(data);
    };

    const completeViewTask = async () => {
        await RewardSystem.completeTask(15);
        loadProgress();
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadProgress();
        setRefreshing(false);
    };

    if (!progress) {
        return (
            <View style={styles.container}>
                <Text>読み込み中...</Text>
            </View>
        );
    }

    const handleClaimReward = async (taskId: number) => {
        await RewardSystem.claimReward(taskId);
        await loadProgress();
    };

    const renderTask = (task: Task) => {
        const progressText = task.maxProgress
            ? `(${task.progress || 0}/${task.maxProgress})`
            : '';

        return (
            <View
                key={task.id}
                style={[styles.taskCard, task.claimed && styles.taskCompleted]}
            >
                <View style={styles.taskHeader}>
                    <View style={styles.taskIcon}>
                        {task.claimed ? (
                            <Ionicons name="checkmark-circle" size={24} color="#999" />
                        ) : task.completed ? (
                            <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                        ) : (
                            <Ionicons name="ellipse-outline" size={24} color="#999" />
                        )}
                    </View>
                    <View style={styles.taskContent}>
                        <Text style={[styles.taskTitle, task.claimed && styles.taskTitleCompleted]}>
                            {task.title} {progressText}
                        </Text>
                        <Text style={styles.taskDescription}>{task.description}</Text>
                    </View>
                    <View style={styles.rewardBadge}>
                        <Ionicons name="star" size={16} color="#FFD700" />
                        <Text style={styles.rewardText}>{task.reward}</Text>
                    </View>
                </View>
                {task.maxProgress && !task.completed && (
                    <View style={styles.progressBar}>
                        <View
                            style={[
                                styles.progressFill,
                                { width: `${((task.progress || 0) / task.maxProgress) * 100}%` }
                            ]}
                        />
                    </View>
                )}
                {task.completed && !task.claimed && (
                    <TouchableOpacity
                        style={styles.claimButton}
                        onPress={() => handleClaimReward(task.id)}
                    >
                        <Ionicons name="gift" size={20} color="white" />
                        <Text style={styles.claimButtonText}>受け取る</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
        >
            <View style={styles.header}>
                <View style={styles.pointsCard}>
                    <Ionicons name="star" size={32} color="#FFD700" />
                    <Text style={styles.pointsText}>{progress.points}</Text>
                    <Text style={styles.pointsLabel}>ポイント</Text>
                </View>
                <View style={styles.streakCard}>
                    <Ionicons name="flame" size={32} color="#FF5722" />
                    <Text style={styles.streakText}>{progress.loginStreak}</Text>
                    <Text style={styles.streakLabel}>連続ログイン</Text>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>デイリータスク</Text>
                {progress.currentDailyTasks.map(renderTask)}
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>ウィークリータスク</Text>
                {progress.currentWeeklyTasks.map(renderTask)}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        flexDirection: 'row',
        padding: 16,
        paddingTop: 60,
        gap: 12,
    },
    pointsCard: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    pointsText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 8,
    },
    pointsLabel: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    streakCard: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    streakText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 8,
    },
    streakLabel: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    section: {
        padding: 16,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 12,
    },
    taskCard: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    taskCompleted: {
        opacity: 0.6,
        backgroundColor: '#f0f0f0',
    },
    taskHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    taskIcon: {
        marginRight: 12,
    },
    taskContent: {
        flex: 1,
    },
    taskTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    taskTitleCompleted: {
        textDecorationLine: 'line-through',
        color: '#999',
    },
    taskDescription: {
        fontSize: 14,
        color: '#666',
    },
    rewardBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF9E6',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        gap: 4,
    },
    rewardText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#F9A825',
    },
    progressBar: {
        height: 6,
        backgroundColor: '#E0E0E0',
        borderRadius: 3,
        marginTop: 12,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#2196F3',
        borderRadius: 3,
    },
    claimButton: {
        marginTop: 12,
        backgroundColor: '#4CAF50',
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    claimButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});