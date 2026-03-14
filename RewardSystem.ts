import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Task {
    id: number;
    title: string;
    description: string;
    reward: number;
    type: 'daily' | 'weekly';
    progress?: number;
    maxProgress?: number;
    completed: boolean;
    claimed: boolean;
}

export interface UserProgress {
    points: number;
    currentDailyTasks: Task[];
    currentWeeklyTasks: Task[];
    completedTaskIds: number[];
    lastResetDate: string;
    lastWeeklyResetDate: string;
    usedDailyTaskIds: number[];
    usedWeeklyTaskIds: number[];
    loginStreak: number;
    lastLoginDate: string;
    photoLocations: string[];
}

const DAILY_TASKS: Omit<Task, 'completed'>[] = [
    { id: 1, title: '今日初めてのログイン', description: 'アプリを開く', reward: 1, type: 'daily' },
    { id: 2, title: 'カメラで天気を撮影', description: '写真を1枚撮影', reward: 5, type: 'daily', progress: 0, maxProgress: 1 },
    { id: 3, title: '複数地域の天気を撮影', description: '異なる市町村で撮影', reward: 10, type: 'daily', progress: 0, maxProgress: 3 },
    { id: 4, title: 'ホーム画面で天気を確認', description: '天気情報を3回確認', reward: 3, type: 'daily', progress: 0, maxProgress: 3 },
    { id: 5, title: 'プロフィールを確認', description: 'プロフィール画面を開く', reward: 2, type: 'daily' },
    { id: 6, title: '連続ログイン2日目', description: '2日連続でログイン', reward: 5, type: 'daily' },
    { id: 7, title: '連続ログイン3日目', description: '3日連続でログイン', reward: 7, type: 'daily' },
    { id: 8, title: '午前中にログイン', description: '12時までにログイン', reward: 3, type: 'daily' },
    { id: 9, title: '夕方にログイン', description: '17-19時にログイン', reward: 3, type: 'daily' },
    { id: 10, title: '雨の日に撮影', description: '雨天時に撮影', reward: 8, type: 'daily' },
    { id: 11, title: '晴れの日に撮影', description: '晴天時に撮影', reward: 5, type: 'daily' },
    { id: 12, title: '気温を確認', description: '現在の気温をチェック', reward: 2, type: 'daily' },
    { id: 13, title: '風速を確認', description: '現在の風速をチェック', reward: 2, type: 'daily' },
    { id: 14, title: '天気アイコンをタップ', description: '天気アイコンをタップ', reward: 2, type: 'daily' },
    { id: 15, title: 'リワード画面を確認', description: 'リワード画面を開く', reward: 2, type: 'daily' },
];

const WEEKLY_TASKS: Omit<Task, 'completed'>[] = [
    { id: 101, title: '7日連続ログイン', description: '1週間毎日ログイン', reward: 50, type: 'weekly' },
    { id: 102, title: '週に10回撮影', description: '10枚の写真を撮影', reward: 30, type: 'weekly', progress: 0, maxProgress: 10 },
    { id: 103, title: '5つの異なる地域で撮影', description: '5つの市町村で撮影', reward: 40, type: 'weekly', progress: 0, maxProgress: 5 },
    { id: 104, title: 'すべてのデイリータスク達成', description: '1日で全てのデイリータスクをクリア', reward: 100, type: 'weekly' },
];

export class RewardSystem {
    static async getProgress(): Promise<UserProgress> {
        const data = await AsyncStorage.getItem('user_progress');
        if (data) {
            return JSON.parse(data);
        }
        return {
            points: 0,
            currentDailyTasks: [],
            currentWeeklyTasks: [],
            completedTaskIds: [],
            lastResetDate: new Date().toDateString(),
            lastWeeklyResetDate: this.getWeekStart(),
            usedDailyTaskIds: [],
            usedWeeklyTaskIds: [],
            loginStreak: 0,
            lastLoginDate: '',
            photoLocations: [],
        };
    }

    static async saveProgress(progress: UserProgress): Promise<void> {
        await AsyncStorage.setItem('user_progress', JSON.stringify(progress));
    }

    static getWeekStart(): string {
        const now = new Date();
        const day = now.getDay();
        const diff = now.getDate() - day;
        const weekStart = new Date(now.setDate(diff));
        return weekStart.toDateString();
    }

    static async checkAndResetTasks(): Promise<UserProgress> {
        const progress = await this.getProgress();
        const today = new Date().toDateString();
        const currentWeek = this.getWeekStart();

        if (progress.lastResetDate !== today) {
            progress.currentDailyTasks = this.selectDailyTasks(progress.usedDailyTaskIds);
            progress.completedTaskIds = progress.completedTaskIds.filter(id => id >= 100);
            progress.lastResetDate = today;
            progress.photoLocations = [];

            if (progress.usedDailyTaskIds.length >= DAILY_TASKS.length) {
                progress.usedDailyTaskIds = [];
            }
        }

        if (progress.lastWeeklyResetDate !== currentWeek) {
            progress.currentWeeklyTasks = this.selectWeeklyTasks(progress.usedWeeklyTaskIds);
            progress.completedTaskIds = progress.completedTaskIds.filter(id => id < 100);
            progress.lastWeeklyResetDate = currentWeek;

            if (progress.usedWeeklyTaskIds.length >= WEEKLY_TASKS.length) {
                progress.usedWeeklyTaskIds = [];
            }
        }

        if (progress.currentDailyTasks.length === 0) {
            progress.currentDailyTasks = this.selectDailyTasks(progress.usedDailyTaskIds);
        }

        if (progress.currentWeeklyTasks.length === 0) {
            progress.currentWeeklyTasks = this.selectWeeklyTasks(progress.usedWeeklyTaskIds);
        }

        await this.saveProgress(progress);
        return progress;
    }

    static selectDailyTasks(usedIds: number[]): Task[] {
        const loginTask = DAILY_TASKS.find(t => t.id === 1);
        const availableTasks = DAILY_TASKS.filter(t => t.id !== 1 && !usedIds.includes(t.id));

        const shuffled = [...availableTasks].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 2);

        const tasks = loginTask ? [{ ...loginTask, completed: false, claimed: false }, ...selected.map(t => ({ ...t, completed: false, claimed: false }))] : selected.map(t => ({ ...t, completed: false, claimed: false }));

        return tasks;
    }

    static selectWeeklyTasks(usedIds: number[]): Task[] {
        const availableTasks = WEEKLY_TASKS.filter(t => !usedIds.includes(t.id));
        const shuffled = [...availableTasks].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, 1).map(t => ({ ...t, completed: false, claimed: false }));
    }

    static async completeTask(taskId: number, additionalProgress?: number): Promise<UserProgress> {
        const progress = await this.getProgress();

        const task = [...progress.currentDailyTasks, ...progress.currentWeeklyTasks].find(t => t.id === taskId);
        if (!task || task.completed) {
            return progress;
        }

        if (task.maxProgress) {
            task.progress = (task.progress || 0) + (additionalProgress || 1);

            if (task.progress >= task.maxProgress) {
                task.completed = true;
                progress.completedTaskIds.push(taskId);

                if (task.type === 'daily') {
                    progress.usedDailyTaskIds.push(taskId);
                } else {
                    progress.usedWeeklyTaskIds.push(taskId);
                }
            }
        } else {
            task.completed = true;
            progress.completedTaskIds.push(taskId);

            if (task.type === 'daily') {
                progress.usedDailyTaskIds.push(taskId);
            } else {
                progress.usedWeeklyTaskIds.push(taskId);
            }
        }

        await this.saveProgress(progress);
        return progress;
    }

    static async claimReward(taskId: number): Promise<UserProgress> {
        const progress = await this.getProgress();

        const task = [...progress.currentDailyTasks, ...progress.currentWeeklyTasks].find(t => t.id === taskId);
        if (!task || !task.completed || task.claimed) {
            return progress;
        }

        task.claimed = true;
        progress.points += task.reward;

        await this.saveProgress(progress);
        return progress;
    }

    static async updateLoginStreak(): Promise<number> {
        const progress = await this.getProgress();
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();

        if (progress.lastLoginDate === today) {
            return progress.loginStreak;
        }

        if (progress.lastLoginDate === yesterday) {
            progress.loginStreak += 1;
        } else if (progress.lastLoginDate !== today) {
            progress.loginStreak = 1;
        }

        progress.lastLoginDate = today;
        await this.saveProgress(progress);

        const streak = progress.loginStreak;
            if (streak === 2) await this.completeTask(6);
            if (streak === 3) await this.completeTask(7);
            if (streak >= 7) await this.completeTask(101);

        return streak;
    }

    static async addPhotoLocation(city: string): Promise<void> {
        const progress = await this.getProgress();
    
        if (!progress.photoLocations.includes(city)) {
            progress.photoLocations.push(city);
    
            const task3 = progress.currentDailyTasks.find(t => t.id === 3);
            if (task3 && !task3.completed) {
                await this.completeTask(3);
            }
        
            const task103 = progress.currentWeeklyTasks.find(t => t.id === 103);
            if (task103 && !task103.completed) {
                await this.completeTask(103);
            }
        }
    
        await this.completeTask(2);
        await this.completeTask(102);
        await this.saveProgress(progress);
    }
}