import React, { useState, useRef, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ActivityIndicator } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RewardSystem } from './RewardSystem';


export default function CameraScreen({ navigation }: any) {
    const [facing, setFacing] = useState<CameraType>('back');
    const [permission, requestPermission] = useCameraPermissions();
    const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
    const [isRecording, setIsRecording] = useState(false);
    const [capturedMedia, setCapturedMedia] = useState<string | null>(null);
    const [isCameraReady, setIsCameraReady] = useState(false);
    const [recentPhotos, setRecentPhotos] = useState<string[]>([]);
    const [saveToLibrary, setSaveToLibrary] = useState(true);
    const [viewingPhoto, setViewingPhoto] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const cameraRef = useRef<CameraView>(null);
    const [isTakingPicture, setIsTakingPicture] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [weatherResult, setWeatherResult] = useState<string | null>(null);
    const [locationData, setLocationData] = useState<any>(null);
    const [showPreview, setShowPreview] = useState(false);
    const [userId, setUserId] = useState<number | null>(null);

    useEffect(() => {
        checkLocationPermission();
        loadUserId();
    }, []);

    const loadUserId = async () => {
        try {
            const userStr = await AsyncStorage.getItem('user');
            if (userStr) {
                const user = JSON.parse(userStr);
                setUserId(user.id);
            }
        } catch (error) {
            console.error('ユーザーID取得エラー:', error);
        }
    };

    const checkLocationPermission = async () => {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert(
                '位置情報が必要です',
                'カメラを使用するには位置情報を有効にしてください',
                [
                    { text: 'キャンセル', style: 'cancel' },
                    {
                        text: '設定',
                        onPress: async () => {
                        await Location.requestForegroundPermissionsAsync();
                        },
                    },
                ]
            );
        }
    };

    const getLocationData = async () => {
        try {
            const { status } = await Location.getForegroundPermissionsAsync();
            if (status !== 'granted') {
                throw new Error('位置情報の許可がありません');
            }

            const location = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High,
            });

            const { latitude, longitude } = location.coords;

            const geocode = await Location.reverseGeocodeAsync({
                latitude,
                longitude,
            });

            let prefecture = '';
            let city = '';
            if (geocode.length > 0) {
                prefecture = geocode[0].region || '';
                city = geocode[0].city || '';
            }

            return {
                latitude,
                longitude,
                prefecture,
                city,
                accuracy: location.coords.accuracy,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error('位置情報取得エラー:', error);
            throw error;
        }
    };

    if (!permission) {
        return <View style={styles.container} />;
    }

    if (!permission.granted) {
        return (
            <View style={styles.container}>
                <View style={styles.permissionContainer}>
                    <Ionicons name="camera-outline" size={64} color="#666" />
                    <Text style={styles.message}>カメラの使用許可が必要です</Text>
                    <TouchableOpacity style={styles.button} onPress={requestPermission}>
                        <Text style={styles.buttonText}>許可する</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    const toggleCameraFacing = () => {
        setFacing(current => (current === 'back' ? 'front' : 'back'));
    };

    const takePicture = async () => {
        if (!cameraRef.current) return;
        if (isTakingPicture || isRecording) return;

        setIsTakingPicture(true);
        setIsProcessing(true);

        try {
            const locData = await getLocationData();
            setLocationData(locData);

            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.8,
                skipProcessing: true,
            });

            if (!photo) {
                setIsTakingPicture(false);
                setIsProcessing(false);
                return;
            }

            setViewingPhoto(photo.uri);
            setShowPreview(true);
            setIsTakingPicture(false);
            setIsProcessing(false);

            if (saveToLibrary) {
                if (!mediaPermission?.granted) {
                    const { status } = await requestMediaPermission();
                    if (status !== 'granted') {
                        return;
                    }
                }

                try {
                    await MediaLibrary.saveToLibraryAsync(photo.uri);
                } catch (saveError) {
                    console.log('保存エラー:', saveError);
                }
            }

            await RewardSystem.completeTask(2);
            if (locData.city) {
                await RewardSystem.addPhotoLocation(locData.city);
            }
        } catch (error: any) {
            console.error('写真撮影エラー:', error);
            Alert.alert('エラー', '写真の撮影に失敗しました');
            setIsTakingPicture(false);
            setIsProcessing(false);
        }
    };

    const sendPhotoToServer = async () => {
        if (!viewingPhoto || !locationData) {
            Alert.alert('エラー', '送信する写真または位置情報がありません');
            return;
        }

        if (!userId) {
            Alert.alert('エラー', 'ユーザー情報が見つかりません。ログインしてください。');
            return;
        }

        setIsSending(true);
        setWeatherResult(null);

        try {
            const formData = new FormData();

            const filename = viewingPhoto.split('/').pop() || 'photo.jpg';
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';

            formData.append('photo', {
                uri: viewingPhoto,
                name: filename,
                type: type,
            } as any);

            formData.append('latitude', locationData.latitude.toString());
            formData.append('longitude', locationData.longitude.toString());
            formData.append('prefecture', locationData.prefecture);
            formData.append('city', locationData.city);
            formData.append('timestamp', locationData.timestamp);
            formData.append('user_id', String(userId));

            const apiUrl = process.env.EXPO_PUBLIC_WEATHER_PREDICTION_API_URL;

            const response = await fetch(apiUrl, {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`サーバーエラー: ${response.status}`);
            }

            const result = await response.json();

            setWeatherResult(result.weather || result.prediction);
            Alert.alert(
                '天気予測完了',
                `予測結果: ${result.weather || result.prediction}`,
                [
                    {
                        text: 'OK',
                        onPress: () => {
                            setShowPreview(false);
                            setViewingPhoto(null);
                            setWeatherResult(null);
                            setLocationData(null);
                        }
                    }
                ]
            );
        } catch (error) {
            console.error('送信エラー:', error);
            Alert.alert('エラー', '写真の送信に失敗しました');
        } finally {
            setIsSending(false);
        }
    };

    const startRecording = async () => {
        console.log('録画開始試行 - カメラ準備状態:', isCameraReady);
        
        if (!cameraRef.current) {
            Alert.alert('エラー', 'カメラが見つかりません');
            return;
        }
        
        if (isRecording) {
            Alert.alert('エラー', 'すでに録画中です');
            return;
        }
        
        if (!isCameraReady) {
            Alert.alert('お待ちください', 'カメラの準備中です');
            return;
        }

        try {
            await getLocationData();

            await new Promise(resolve => setTimeout(resolve, 1000));

            setIsRecording(true);
            
            console.log('録画を開始します...');
            const video = await cameraRef.current.recordAsync();
            console.log('録画完了:', video);

            if (!video) return;

            if (!mediaPermission?.granted) {
                const { status } = await requestMediaPermission();
                if (status !== 'granted') {
                    Alert.alert('エラー', '動画を保存するには許可が必要です');
                    return;
                }
            }

            await MediaLibrary.saveToLibraryAsync(video.uri);

            const locationData = await getLocationData();
            console.log('撮影データ:', {
                type: 'video',
                uri: video.uri,
                location: locationData,
            });

            Alert.alert('成功', '動画を保存しました');
        } catch (error) {
            console.error('動画撮影エラー:', error);
            Alert.alert('エラー', '動画の撮影に失敗しました');
        } finally {
            setIsRecording(false);
        }
    };

    const stopRecording = () => {
        if (!cameraRef.current || !isRecording) return;
        cameraRef.current.stopRecording();
    };

    return (
        <View style={styles.container}>
            <CameraView 
                style={styles.camera} 
                facing={facing} 
                ref={cameraRef} 
                onCameraReady={() => {
                    console.log('カメラ準備完了');
                    setIsCameraReady(true);
                }}
            />

            <View style={styles.overlay}>
                <View style={styles.topControls}>
                    <View style={styles.topLeft}>
                        <TouchableOpacity
                            style={styles.backButton}
                            onPress={() => navigation.navigate('Home')}
                        >
                            <Ionicons name="arrow-back" size={24} color="white" />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.saveToggle}
                            onPress={() => setSaveToLibrary(!saveToLibrary)}
                        >
                            <Ionicons
                                name={saveToLibrary ? "save" : "save-outline"}
                                size={20}
                                color="white"
                            />
                            <Text style={styles.saveText}>
                                {saveToLibrary ? '保存' : '非保存'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity style={styles.controlButton} onPress={toggleCameraFacing}>
                        <Ionicons name="camera-reverse" size={32} color="white" />
                    </TouchableOpacity>
                </View>
                
                <View style={styles.bottomControls}>
                    {recentPhotos.length > 0 && (
                        <TouchableOpacity 
                            style={styles.recentPhotoContainer}
                            onPress={() => setViewingPhoto(recentPhotos[0])}
                        >
                            <Image 
                                source={{ uri: recentPhotos[0] }} 
                                style={styles.recentPhoto}
                            />
                        </TouchableOpacity>
                    )}

                    <View style={styles.captureContainer}>
                        <TouchableOpacity
                            style={styles.captureButton}
                            onPress={takePicture}
                            disabled={isRecording}
                        >
                            <View style={[styles.captureButtonInner, isRecording && styles.disabled]} />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={[styles.recordButton, isRecording && styles.recordingButton]}
                        onPress={isRecording ? stopRecording : startRecording}
                        onLongPress={startRecording}
                    >
                        <Ionicons
                            name={isRecording ? 'stop-circle' : 'videocam'}
                            size={32}
                            color="white"
                        />
                    </TouchableOpacity>
                </View>

                {isRecording && (
                    <View style={styles.recordingIndicator}>
                        <View style={styles.recordingDot} />
                        <Text style={styles.recordingText}>録画中</Text>
                    </View>
                )}

                {isProcessing && (
                    <View style={styles.processingIndicator}>
                        <Text style={styles.processingText}>位置情報を取得中...</Text>
                    </View>
                )}
            </View>

            {showPreview && viewingPhoto && (
                <View style={styles.previewContainer}>
                    <Image source={{ uri: viewingPhoto }} style={styles.preview} />

                    <View style={styles.previewControls}>
                        <TouchableOpacity
                            style={styles.previewCloseButton}
                            onPress={() => {
                                setShowPreview(false);
                                setViewingPhoto(null);
                                setWeatherResult(null);
                                setLocationData(null);
                            }}
                        >
                            <Ionicons name="close" size={28} color="white" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.previewBottomBar}>
                        {weatherResult && (
                            <View style={styles.weatherResultContainer}>
                                <Ionicons name="partly-sunny" size={24} color="white" />
                                <Text style={styles.weatherResultText}>{weatherResult}</Text>
                            </View>
                        )}

                        <View style={styles.previewActions}>
                            <TouchableOpacity
                                style={[styles.previewButton, styles.retakeButton]}
                                onPress={() => {
                                    setShowPreview(false);
                                    setViewingPhoto(null);
                                    setWeatherResult(null);
                                    setLocationData(null);
                                }}
                            >
                                <Ionicons name="camera" size={24} color="white" />
                                <Text style={styles.previewButtonText}>撮り直す</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.previewButton, styles.sendButton, isSending && styles.disabledButton]}
                                onPress={sendPhotoToServer}
                                disabled={isSending}
                            >
                                {isSending ? (
                                    <ActivityIndicator color="white" />
                                ) : (
                                    <>
                                        <Ionicons name="send" size={24} color="white" />
                                        <Text style={styles.previewButtonText}>送信</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
    },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    message: {
        fontSize: 18,
        color: '#666',
        textAlign: 'center',
        marginTop: 16,
        marginBottom: 24,
    },
    button: {
        backgroundColor: '#2196F3',
        paddingHorizontal: 32,
        paddingVertical: 12,
        borderRadius: 8,
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        pointerEvents: 'box-none',
    },
    topControls: {
        position: 'absolute',
        top: 50,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        zIndex: 1,
    },
    topLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 22,
        gap: 6,
    },
    saveText: {
        color: 'white',
        fontSize: 13,
        fontWeight: 'bold',
    },
    controlButton: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    bottomControls: {
        position: 'absolute',
        bottom: 40,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingHorizontal: 40,
    },
    recentPhotoContainer: {
        position: 'absolute',
        left: 40,
        bottom: 0,
    },
    recentPhoto: {
        width: 60,
        height: 60,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: 'white',
    },
    captureContainer: {
        flex: 1,
        alignItems: 'center',
    },
    captureButton: {
        width: 70,
        height: 70,
        borderRadius: 35,
        borderWidth: 5,
        borderColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
    },
    captureButtonInner: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'white',
    },
    recordButton: {
        position: 'absolute',
        right: 40,
        bottom: 5,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: 'rgba(255, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recordingButton: {
        backgroundColor: 'rgba(255, 0, 0, 1)',
    },
    disabled: {
        opacity: 0.3,
    },
    recordingIndicator: {
        position: 'absolute',
        top: 60,
        left: 20,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
    },
    recordingDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: 'red',
        marginRight: 8,
    },
    recordingText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
    processingIndicator: {
        position: 'absolute',
        top: 110,
        left: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
    },
    processingText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
    previewContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'black',
        justifyContent: 'center',
        alignItems: 'center',
    },
    preview: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        right: 20,
    },
    previewControls: {
        position: 'absolute',
        top: 50,
        right: 20,
    },
    previewCloseButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewBottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        paddingBottom: 40,
        paddingTop: 20,
        paddingHorizontal: 20,
    },
    weatherResultContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        gap: 10,
    },
    weatherResultText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    previewActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        gap: 12,
    },
    previewButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
    },
    retakeButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    sendButton: {
        backgroundColor: '#2196F3',
    },
    disabledButton: {
        opacity: 0.5,
    },
    previewButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});