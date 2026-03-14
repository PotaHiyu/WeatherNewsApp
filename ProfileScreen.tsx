import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import PointsDisplay from './PointDisplay';
import { RewardSystem } from './RewardSystem';

const API_URL = process.env.EXPO_PUBLIC_AUTH_API_URL;

type Screen = 'login' | 'email_input' | 'email_verification' | 'password_setup' | 'code_verification' | 'profile';

interface User {
    id: number;
    username: string;
    email: string;
}

export default function ProfileScreen() {
    const [currentScreen, setCurrentScreen] = useState<Screen>('login');
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(false);
    const pollingInterval = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        checkLoginStatus();
        return () => {
            if (pollingInterval.current) {
                clearInterval(pollingInterval.current);
            }
        };
    }, []);

    const checkLoginStatus = async () => {
        try {
            const token = await AsyncStorage.getItem('auth_token');
            const userStr = await AsyncStorage.getItem('user');
            if (token && userStr) {
                setUser(JSON.parse(userStr));
                setCurrentScreen('profile');
                await RewardSystem.completeTask(5);
            }
        } catch (error) {
            console.error('ログイン状態確認エラー:', error);
        }
    };

    const validateEmail = (email: string) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };

    const validatePassword = (password: string) => {
        if (password.length < 8) return false;
        if (!/[A-Z]/.test(password)) return false;
        if (!/[a-z]/.test(password)) return false;
        if (!/[!@#$%^&*(),.?":{}|<>\-_+=[\]\\/'`~;]/.test(password)) return false;
        return true;
    };

    const sendEmailVerification = async () => {
        if (!validateEmail(email)) {
            Alert.alert('エラー', '有効なメールアドレスを入力してください');
            return;
        }

        setLoading(true);
        try {
            console.log('送信先URL:', `${API_URL}/send-email-verification`);
            console.log('送信データ:', { email, project_name: 'WeathernewsApp' });

            const response = await fetch(`${API_URL}/send-email-verification`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    project_name: 'WeathernewsApp',
                }),
            });

            console.log('レスポンスステータス:', response.status);
            const text = await response.text();
            console.log('レスポンステキスト:', text);

            let data;
            try {
                data = JSON.parse(text);
            } catch (error) {
                console.error('JSON解析エラー:', error);
                Alert.alert('エラー', 'サーバーエラーが発生しました');
                return;
            }

            if (data.success) {
                setCurrentScreen('email_verification');
                startPolling();
            } else {
                Alert.alert('エラー', data.message || 'メール送信に失敗しました');
            }
        } catch (error) {
            console.error('メール送信エラー:', error);
            Alert.alert('エラー', 'メール送信に失敗しました');
        } finally {
            setLoading(false);
        }
    };

    const startPolling = () => {
        let attempts = 0;
        const maxAttempts = 100;

        console.log('ポーリング開始');

        pollingInterval.current = setInterval(async () => {
            attempts++;
            console.log(`ポーリング施行 ${attempts}/${maxAttempts}`);

            if (attempts > maxAttempts) {
                if (pollingInterval.current) {
                    clearInterval(pollingInterval.current);
                }
                Alert.alert('タイムアウト', 'メール認証の確認がタイムアウトしました');
                return;
            }

            try {
                const url = `${API_URL}/check-email-verification?email=${encodeURIComponent(email)}&project_name=WeathernewsApp`;
                console.log('確認URL:', url);

                const response = await fetch(url);
                console.log('確認レスポンスステータス:', response.status);

                const text = await response.text();
                console.log('確認レスポンステキスト:', text);

                const data = JSON.parse(text);
                console.log('確認データ:', data);
                console.log('verified状態:', data.verified);

                if (data.verified === true) {
                    console.log('認証完了!次の画面へ');
                    if (pollingInterval.current) {
                        clearInterval(pollingInterval.current);
                    }
                    setCurrentScreen('password_setup');
                }
            } catch (error) {
                console.error('認証確認エラー:', error);
            }
        }, 3000);
    };

    const setPasswordAndSendCode = async () => {
        if (!username.trim()) {
            Alert.alert('エラー', 'ユーザー名を入力してください');
            return;
        }

        if (!validatePassword(password)) {
            Alert.alert(
                'パスワードエラー',
                'パスワードは8文字以上で、大文字・小文字・記号を含める必要があります'
            );
            return;
        }

        if (password !== passwordConfirm) {
            Alert.alert('エラー', 'パスワードが一致しません');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/set-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    username,
                    password,
                    project_name: 'WeathernewsApp',
                }),
            });

            const data = await response.json();

            if (data.success) {
                setCurrentScreen('code_verification');
            } else {
                Alert.alert('エラー', data.message || 'パスワード設定に失敗しました');
            }
        } catch (error) {
            console.error('パスワード設定エラー:', error);
            Alert.alert('エラー', 'パスワード設定に失敗しました');
        } finally {
            setLoading(false);
        }
    };

    const verifyCode = async () => {
        if (verificationCode.length !== 6) {
            Alert.alert('エラー', '6桁のコードを入力してください');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/verify-code`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    verification_code: verificationCode,
                    project_name: 'WeathernewsApp',
                }),
            });

            const data = await response.json();

            if (data.success && data.token) {
                await AsyncStorage.setItem('auth_token', data.token);
                const userData = { id: 1, username, email };
                await AsyncStorage.setItem('user', JSON.stringify(userData));
                setUser(userData);
                setCurrentScreen('profile');
                Alert.alert('成功', '登録が完了しました！');
            } else {
                Alert.alert('エラー', data.message || 'コード認証に失敗しました');
            }
        } catch (error) {
            console.error('コード認証エラー:', error);
            Alert.alert('エラー', 'コード認証に失敗しました');
        } finally {
            setLoading(false);
        }
    };

    const login = async () => {
        if (!validateEmail(email)) {
            Alert.alert('エラー', '有効なメールアドレスを入力してください');
            return;
        }

        if (!password) {
            Alert.alert('エラー', 'パスワードを入力してください');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    password,
                    project_name: 'WeathernewsApp',
                }),
            });

            const data = await response.json();

            if (data.success && data.token && data.user) {
                await AsyncStorage.setItem('auth_token', data.token);
                await AsyncStorage.setItem('user', JSON.stringify(data.user));
                setUser(data.user);
                setCurrentScreen('profile');
                Alert.alert('成功', 'ログインしました！');
            } else {
                Alert.alert('エラー', data.message || 'ログインに失敗しました');
            }
        } catch (error) {
            console.error('ログインエラー:', error);
            Alert.alert('エラー', 'ログインに失敗しました');
        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        await AsyncStorage.removeItem('auth_token');
        await AsyncStorage.removeItem('user');
        setUser(null);
        setCurrentScreen('login');
        setEmail('');
        setPassword('');
        setPasswordConfirm('');
        setUsername('');
        setVerificationCode('');
    };

    if (currentScreen === 'profile' && user) {
        return (
            <View style={styles.container}>
                <PointsDisplay />
                <View style={styles.profileHeader}>
                    <Ionicons name="person-circle" size={80} color="#2196F3" />
                    <Text style={styles.profileName}>{user.username}</Text>
                    <Text style={styles.profileEmail}>{user.email}</Text>
                </View>
                <TouchableOpacity style={styles.logoutButton} onPress={logout}>
                    <Text style={styles.logoutButtonText}>ログアウト</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (currentScreen === 'login') {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <PointsDisplay />
                <Text style={styles.title}>ログイン</Text>
                <TextInput
                    style={styles.input}
                    placeholder="メールアドレス"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />
                <TextInput
                    style={styles.input}
                    placeholder="パスワード"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />
                <TouchableOpacity
                    style={styles.button}
                    onPress={login}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.buttonText}>ログイン</Text>
                    )}
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.linkButton}
                    onPress={() => setCurrentScreen('email_input')}
                >
                    <Text style={styles.linkText}>新規登録はこちら</Text>
                </TouchableOpacity>
            </ScrollView>
        );
    }

    if (currentScreen === 'email_input') {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>新規登録</Text>
                <Text style={styles.subtitle}>メールアドレスを入力してください</Text>
                <TextInput
                    style={styles.input}
                    placeholder="メールアドレス"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />
                <TouchableOpacity
                    style={styles.button}
                    onPress={sendEmailVerification}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.buttonText}>認証メールを送信</Text>
                    )}
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.linkButton}
                    onPress={() => setCurrentScreen('login')}
                >
                    <Text style={styles.linkText}>ログインはこちら</Text>
                </TouchableOpacity>
            </ScrollView>
        );
    }

    if (currentScreen === 'email_verification') {
        return (
            <View style={styles.container}>
                <View style={styles.centerContent}>
                    <Ionicons name="mail" size={64} color="#2196F3" />
                    <Text style={styles.title}>メールを確認してください</Text>
                    <Text style={styles.subtitle}>
                        {email} に認証メールを送信しました。{'\n'}
                        メール内のリンクをクリックしてください。
                    </Text>
                    <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 20 }} />
                    <Text style={styles.pollingText}>認証を確認中...</Text>
                </View>
            </View>
        );
    }

    if (currentScreen === 'password_setup') {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>アカウント情報設定</Text>
                <TextInput
                    style={styles.input}
                    placeholder="ユーザー名"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                />
                <TextInput
                    style={styles.input}
                    placeholder="パスワード"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />
                <TextInput 
                    style={styles.input}
                    placeholder="パスワード（確認）"
                    value={passwordConfirm}
                    onChangeText={setPasswordConfirm}
                    secureTextEntry
                />
                <Text style={styles.hint}>
                    ※8文字以上、大文字・小文字・記号を含む
                </Text>
                <TouchableOpacity
                    style={styles.button}
                    onPress={setPasswordAndSendCode}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.buttonText}>次へ</Text>
                    )}
                </TouchableOpacity>
            </ScrollView>
        );
    }

    if (currentScreen === 'code_verification') {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>認証コード入力</Text>
                <Text style={styles.subtitle}>
                    {email} に6桁のコードを送信しました
                </Text>
                <TextInput
                    style={styles.input}
                    placeholder="6桁のコード"
                    value={verificationCode}
                    onChangeText={setVerificationCode}
                    keyboardType="number-pad"
                    maxLength={6}
                />
                <TouchableOpacity
                    style={styles.button}
                    onPress={verifyCode}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.buttonText}>登録完了</Text>
                    )}
                </TouchableOpacity>
            </ScrollView>
        );
    }

    return null;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollContent: {
        padding: 20,
        paddingTop: 60,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
        color: '#333',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 24,
    },
    input: {
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 8,
        fontSize: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    hint: {
        fontSize: 14,
        color: '#666',
        marginBottom: 16,
    },
    button: {
        backgroundColor: '#2196F3',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 16,
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    linkButton: {
        padding: 8,
        alignItems: 'center',
    },
    linkText: {
        color: '#2196F3',
        fontSize: 16,
    },
    pollingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#666',
    },
    profileHeader: {
        alignItems: 'center',
        padding: 40,
    },
    profileName: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 16,
        color: '#333',
    },
    profileEmail: {
        fontSize: 16,
        color: '#666',
        marginTop: 8,
    },
    logoutButton: {
        margin: 20,
        padding: 16,
        backgroundColor: '#FF5252',
        borderRadius: 8,
        alignItems: 'center',
    },
    logoutButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});