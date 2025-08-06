import { create } from 'zustand';
import { produce } from 'immer';
import { differenceInDays, startOfDay } from 'date-fns';
import { User } from '@supabase/supabase-js';
import { LanguageCode, DEFAULT_LANGUAGE } from '@/lib/languages';
import { UserProgressAPI } from '@/lib/api/user-progress-api';
import { LessonProgressAPI } from '@/lib/api/lesson-progress-api';
import { UserLessonProgressService } from '@/lib/services/user-lesson-progress-db';
import { AnonymousUserService, type AnonymousUser } from '@/lib/services/anonymous-user-service';

// Keep your existing interfaces and types
export interface Quest {
    id: string;
    type: 'completeLessons' | 'earnXP';
    description: string;
    goal: number;
    currentProgress: number;
    reward: number;
    gemReward: number;
    isCompleted: boolean;
    isClaimed: boolean;
}

export interface ShopItem {
    id: string;
    name: string;
    description: string;
    price: number;
    actionType: 'activateBoost' | 'addSkips';
    actionValue: number;
    durationMinutes?: number;
}

export interface LastLessonResult {
    lessonId: string | null;
    baseXpEarned: number;
    bonusXpEarned: number;
    gemsEarned: number;
    multiplierApplied: number;
    exercises?: any[]; // Store exercises for vocabulary extraction
}

export interface UserProgressState {
    // Auth State
    user: User | null;
    anonymousUser: AnonymousUser | null;
    isLoading: boolean;

    // Core Progress State
    username: string | null;
    selectedLanguage: LanguageCode;
    totalXP: number;
    streak: number;
    lastCompletedDate: string | null;
    dailyProgress: number;
    isWordBankEnabled: boolean;
    gems: number;
    availableSkips: number;

    // Lesson Progress (cached from API)
    lessonProgress: {
      [courseCode: string]: {
        completedIds: string[];
        unlockedIds: string[];
      }
    };

    // Boost State
    activeBoostMultiplier: number;
    boostEndTime: number | null;

    // Quest State
    dailyQuests: Quest[];
    lessonsCompletedToday: number;
    xpEarnedToday: number;
    lastQuestResetDate: string | null;

    // Lesson Result State
    lastLessonResult: LastLessonResult | null;

    // Dev Mode
    devMode: boolean;

    // Actions
    setUser: (user: User | null) => void;
    loadInitialData: () => Promise<void>;
    _updateDatabaseProgress: (data: any) => Promise<void>;
    
    // Other actions
    setUsername: (username: string) => void;
    addXP: (baseAmount: number, source: 'lesson' | 'quest' | 'shop') => void;
    addGems: (amount: number) => void;
    updateDailyProgress: (xpEarned: number) => void;
    checkAndManageStreak: (completionDate: Date) => void;
    toggleWordBank: () => void;
    checkAndResetQuests: () => void;
    completeLessonToday: () => void;
    _updateQuestProgress: () => void;
    claimQuestReward: (questId: string) => void;
    spendGems: (amount: number) => boolean;
    addSkips: (amount: number) => void;
    useSkip: () => boolean;
    activateBoost: (multiplier: number, durationMinutes: number) => void;
    recordLastLessonResult: (result: Omit<LastLessonResult, 'bonusXpEarned' | 'multiplierApplied'>) => void;
    clearLastLessonResult: () => void;
    _clearExpiredBoost: () => void;
    setSelectedLanguage: (lang: LanguageCode) => Promise<void>;
    markLessonCompleted: (lessonId: string, lang: LanguageCode) => Promise<void>;
    unlockLesson: (lessonId: string, lang: LanguageCode) => Promise<void>;
    toggleDevMode: () => void;
    unlockAllLessons: () => void;
    _loadLessonProgress: (courseCode: string) => Promise<void>;
    getCompletedLessons: (lang: LanguageCode) => string[];
    getUnlockedLessons: (lang: LanguageCode) => string[];
    isLessonUnlocked: (lessonId: string, lang: LanguageCode) => boolean;
    isLessonCompleted: (lessonId: string, lang: LanguageCode) => boolean;
}

// Helper functions remain the same
const getInitialLocalState = (): Partial<UserProgressState> => {
    if (typeof window === 'undefined') {
        return {};
    }
    try {
        const localData = localStorage.getItem('anonymousUserProgress');
        if (localData) {
            console.log("Loading anonymous progress from localStorage");
            return JSON.parse(localData);
        }
    } catch (e) {
        console.error("Failed to load anonymous progress from localStorage", e);
    }
    console.log("No anonymous progress found in localStorage, using defaults.");
    return {};
};

const saveLocalState = (state: Partial<UserProgressState>) => {
    if (typeof window !== 'undefined') {
        try {
            const { user, isLoading, dailyQuests, dailyProgress, lessonsCompletedToday, xpEarnedToday, lastQuestResetDate, lastLessonResult, ...progressToSave } = state as UserProgressState;
            localStorage.setItem('anonymousUserProgress', JSON.stringify(progressToSave));
            console.log("Saved anonymous progress to localStorage");
        } catch (e) {
            console.error("Failed to save anonymous progress to localStorage", e);
        }
    }
};

const defaultState = {
    username: null as string | null,
    selectedLanguage: DEFAULT_LANGUAGE,
    totalXP: 0,
    streak: 0,
    lastCompletedDate: null as string | null,
    dailyProgress: 0,
    isWordBankEnabled: true,
    gems: 0,
    availableSkips: 0,
    activeBoostMultiplier: 1,
    boostEndTime: null as number | null,
    dailyQuests: [] as Quest[],
    lessonsCompletedToday: 0,
    xpEarnedToday: 0,
    lastQuestResetDate: null as string | null,
    lastLessonResult: null as LastLessonResult | null,
    lessonProgress: {},
    devMode: false,
};

// Create store with normalized lesson progress
export const useUserProgressStore = create<UserProgressState>()(
    (set, get) => ({
        // Initial State
        user: null,
        anonymousUser: null,
        isLoading: true,
        ...defaultState,
        ...getInitialLocalState(),

        // Auth Action
        setUser: (user) => {
            set({ user });
            // Clear anonymous user when authenticated user is set
            if (user) {
                set({ anonymousUser: null });
            }
        },

        // Data Loading Action
        loadInitialData: async () => {
            set({ isLoading: true });
            const currentUser = get().user;

            if (currentUser) {
                // Authenticated user - load from database
                try {
                    // Wait a bit to ensure auth is properly established
                    await new Promise(resolve => setTimeout(resolve, 100));
                    
                    // Check if we need to migrate anonymous data
                    const anonymousData = AnonymousUserService.prepareDataForMigration(currentUser.id);
                    
                    // Use API instead of direct database call
                    const data = await UserProgressAPI.getUserProgress();

                    if (data) {
                        set(produce((state: UserProgressState) => {
                            // Map database fields to state (camelCase conversion)
                            state.selectedLanguage = data.selectedLanguage as LanguageCode || defaultState.selectedLanguage;
                            state.totalXP = data.totalXp || defaultState.totalXP;
                            state.gems = data.gems || defaultState.gems;
                            state.streak = data.streak || defaultState.streak;
                            state.lastCompletedDate = data.lastCompletedDate || defaultState.lastCompletedDate;
                            state.availableSkips = data.availableSkips || defaultState.availableSkips;
                            state.isWordBankEnabled = data.isWordBankEnabled !== undefined ? data.isWordBankEnabled : defaultState.isWordBankEnabled;
                            
                            state.username = currentUser.email || defaultState.username;
                            state.dailyProgress = defaultState.dailyProgress;
                            state.dailyQuests = defaultState.dailyQuests;
                            state.lessonsCompletedToday = data.lessonsCompletedToday || defaultState.lessonsCompletedToday;
                            state.xpEarnedToday = data.xpEarnedToday || defaultState.xpEarnedToday;
                            state.lastQuestResetDate = defaultState.lastQuestResetDate;
                            state.activeBoostMultiplier = data.activeBoostMultiplier || defaultState.activeBoostMultiplier;
                            state.boostEndTime = data.boostEndTime ? Number(data.boostEndTime) : defaultState.boostEndTime;
                            // Don't reset lastLessonResult - we need it for the completion page
                            // state.lastLessonResult = defaultState.lastLessonResult;
                        }));

                        // Load lesson progress for selected language
                        await get()._loadLessonProgress(get().selectedLanguage);
                        
                        get().checkAndResetQuests();
                    } else {
                        // No data found, check if we have anonymous data to migrate
                        const initialData = anonymousData ? {
                            selectedLanguage: anonymousData.selectedLanguage as LanguageCode,
                            totalXp: anonymousData.totalXP,
                            gems: anonymousData.gems,
                            streak: anonymousData.streak,
                            availableSkips: anonymousData.availableSkips,
                            isWordBankEnabled: anonymousData.isWordBankEnabled,
                        } : {
                            selectedLanguage: defaultState.selectedLanguage,
                            totalXp: defaultState.totalXP,
                            gems: defaultState.gems,
                            streak: defaultState.streak,
                            availableSkips: defaultState.availableSkips,
                            isWordBankEnabled: defaultState.isWordBankEnabled,
                        };

                        set({ ...defaultState, username: currentUser.email });
                        
                        // Try to create initial user progress
                        const created = await UserProgressAPI.upsertUserProgress(initialData);

                        if (created) {
                            // Only proceed if we successfully created the record
                            await UserLessonProgressService.unlockFirstLesson(currentUser.id, defaultState.selectedLanguage);
                            await get()._loadLessonProgress(defaultState.selectedLanguage);
                        }
                        
                        get().checkAndResetQuests();
                    }
                } catch (error: any) {
                    // Only log non-401 errors
                    if (!error.message?.includes('401')) {
                        console.error("Error loading user progress:", error);
                    }
                    set({ ...defaultState, username: currentUser?.email });
                } finally {
                    set({ isLoading: false });
                }
            } else {
                // Anonymous user - use anonymous user service
                set({ isLoading: false });
                
                // Create or get anonymous user
                const anonymousUser = AnonymousUserService.getOrCreateAnonymousUser();
                const userData = AnonymousUserService.getUserData();
                
                set(produce((state: UserProgressState) => {
                    state.anonymousUser = anonymousUser;
                    state.username = anonymousUser.displayName;
                    
                    if (userData) {
                        // Load data from anonymous user service
                        state.selectedLanguage = userData.selectedLanguage as LanguageCode;
                        state.totalXP = userData.totalXP;
                        state.gems = userData.gems;
                        state.streak = userData.streak;
                        state.availableSkips = userData.availableSkips;
                        state.isWordBankEnabled = userData.isWordBankEnabled;
                        
                        // Set up lesson progress
                        state.lessonProgress = {
                            [userData.selectedLanguage]: {
                                completedIds: userData.completedLessons,
                                unlockedIds: userData.unlockedLessons,
                            }
                        };
                    } else {
                        // Fallback to defaults
                        state.selectedLanguage = defaultState.selectedLanguage;
                        state.totalXP = defaultState.totalXP;
                        state.gems = defaultState.gems;
                        state.streak = defaultState.streak;
                        state.availableSkips = defaultState.availableSkips;
                        state.isWordBankEnabled = defaultState.isWordBankEnabled;
                        state.lessonProgress = defaultState.lessonProgress;
                    }
                    
                    // Reset daily/session data
                    state.dailyProgress = defaultState.dailyProgress;
                    state.dailyQuests = defaultState.dailyQuests;
                    state.lessonsCompletedToday = defaultState.lessonsCompletedToday;
                    state.xpEarnedToday = defaultState.xpEarnedToday;
                    state.lastQuestResetDate = defaultState.lastQuestResetDate;
                    state.lastLessonResult = defaultState.lastLessonResult;
                    state.activeBoostMultiplier = defaultState.activeBoostMultiplier;
                    state.boostEndTime = defaultState.boostEndTime;
                    state.devMode = defaultState.devMode;
                }));
                
                get().checkAndResetQuests();
            }
        },

        // Load lesson progress for a specific course
        _loadLessonProgress: async (courseCode: string) => {
            const currentUser = get().user;
            if (!currentUser) return;

            try {
                const progressData = await LessonProgressAPI.getLessonProgress(courseCode);
                set(produce((state: UserProgressState) => {
                    state.lessonProgress[courseCode] = {
                        completedIds: progressData.completedLessonIds,
                        unlockedIds: progressData.unlockedLessonIds
                    };
                }));
            } catch (error) {
                console.error('Error loading lesson progress:', error);
            }
        },

        // Database Update Helper
        _updateDatabaseProgress: async (dataToUpdate) => {
            const currentUser = get().user;
            const anonymousUser = get().anonymousUser;
            
            if (!currentUser && anonymousUser) {
                // Update anonymous user data
                const currentState = get();
                AnonymousUserService.updateUserData({
                    selectedLanguage: currentState.selectedLanguage,
                    totalXP: currentState.totalXP,
                    gems: currentState.gems,
                    streak: currentState.streak,
                    completedLessons: currentState.lessonProgress[currentState.selectedLanguage]?.completedIds || [],
                    unlockedLessons: currentState.lessonProgress[currentState.selectedLanguage]?.unlockedIds || [],
                    isWordBankEnabled: currentState.isWordBankEnabled,
                    availableSkips: currentState.availableSkips,
                });
                return;
            }

            if (!currentUser) {
                // Fallback to localStorage for legacy compatibility
                const currentState = get();
                saveLocalState({
                    selectedLanguage: currentState.selectedLanguage,
                    totalXP: currentState.totalXP,
                    gems: currentState.gems,
                    streak: currentState.streak,
                    lastCompletedDate: currentState.lastCompletedDate,
                    availableSkips: currentState.availableSkips,
                    isWordBankEnabled: currentState.isWordBankEnabled,
                    activeBoostMultiplier: currentState.activeBoostMultiplier,
                    boostEndTime: currentState.boostEndTime,
                    lessonProgress: currentState.lessonProgress,
                    devMode: currentState.devMode,
                });
                return;
            }

            try {
                // Convert snake_case field names to camelCase for API
                const apiData: any = {};
                
                if (dataToUpdate.selected_language !== undefined) {
                    apiData.selectedLanguage = dataToUpdate.selected_language;
                }
                if (dataToUpdate.total_xp !== undefined) {
                    apiData.totalXp = dataToUpdate.total_xp;
                }
                if (dataToUpdate.gems !== undefined) {
                    apiData.gems = dataToUpdate.gems;
                }
                if (dataToUpdate.streak !== undefined) {
                    apiData.streak = dataToUpdate.streak;
                }
                if (dataToUpdate.last_completed_date !== undefined) {
                    apiData.lastCompletedDate = dataToUpdate.last_completed_date;
                }
                if (dataToUpdate.available_skips !== undefined) {
                    apiData.availableSkips = dataToUpdate.available_skips;
                }
                if (dataToUpdate.is_word_bank_enabled !== undefined) {
                    apiData.isWordBankEnabled = dataToUpdate.is_word_bank_enabled;
                }
                
                await UserProgressAPI.upsertUserProgress(apiData);
            } catch (error: any) {
                // Only log non-401 errors
                if (!error.message?.includes('401')) {
                    console.error('Error updating database progress:', error);
                }
            }
        },

        // Lesson progress helpers
        getCompletedLessons: (lang: LanguageCode) => {
            const progress = get().lessonProgress[lang];
            return progress?.completedIds || [];
        },

        getUnlockedLessons: (lang: LanguageCode) => {
            const progress = get().lessonProgress[lang];
            return progress?.unlockedIds || [];
        },

        isLessonUnlocked: (lessonId: string, lang: LanguageCode) => {
            const unlockedIds = get().getUnlockedLessons(lang);
            return unlockedIds.includes(lessonId);
        },

        isLessonCompleted: (lessonId: string, lang: LanguageCode) => {
            const completedIds = get().getCompletedLessons(lang);
            return completedIds.includes(lessonId);
        },

        // Actions
        addXP: (baseAmount, source) => {
            get()._clearExpiredBoost();
            const multiplier = get().activeBoostMultiplier;
            let finalAmount = baseAmount;
            let bonusAmount = 0;

            if (source === 'lesson' && multiplier > 1) {
                bonusAmount = baseAmount * (multiplier - 1);
                finalAmount = baseAmount * multiplier;
                console.log(`Applying ${multiplier}x boost to ${baseAmount} XP. Bonus: ${bonusAmount}`);
            }

            const currentUser = get().user;
            if (currentUser) {
                UserProgressAPI.incrementXP(finalAmount)
                    .then((result) => {
                        if (result !== null) {
                            set(produce((state: UserProgressState) => {
                                state.totalXP += finalAmount;
                                if (source === 'lesson' || source === 'quest') {
                                    state.xpEarnedToday += baseAmount;
                                }
                            }));
                        }
                    })
                    .catch(error => {
                        if (!error.message?.includes('401')) {
                            console.error('Error incrementing XP:', error);
                        }
                    });
            } else {
                set(produce((state: UserProgressState) => {
                    state.totalXP += finalAmount;
                    if (source === 'lesson' || source === 'quest') {
                        state.xpEarnedToday += baseAmount;
                    }
                }));
            }
            get()._updateQuestProgress();
        },

        setUsername: (username) => {
            set({ username });
        },

        addGems: (amount) => {
            const currentUser = get().user;
            if (currentUser) {
                UserProgressAPI.incrementGems(amount)
                    .then((result) => {
                        if (result !== null) {
                            set(produce((state: UserProgressState) => {
                                state.gems += amount;
                            }));
                        }
                    })
                    .catch(error => {
                        if (!error.message?.includes('401')) {
                            console.error('Error incrementing gems:', error);
                        }
                    });
            } else {
                set(produce((state: UserProgressState) => {
                    state.gems += amount;
                }));
            }
            console.log(`Added ${amount} gems.`);
        },

        updateDailyProgress: (xpEarned) => {
            set(produce((state: UserProgressState) => {
                const today = startOfDay(new Date());
                const lastDate = state.lastCompletedDate ? startOfDay(new Date(state.lastCompletedDate)) : null;
                if (!lastDate || differenceInDays(today, lastDate) >= 1) {
                    state.dailyProgress = xpEarned;
                } else {
                    state.dailyProgress += xpEarned;
                }
            }));
        },

        checkAndManageStreak: (completionDate) => {
            const today = startOfDay(completionDate);
            const lastDate = get().lastCompletedDate ? startOfDay(new Date(get().lastCompletedDate!)) : null;

            set(produce((state: UserProgressState) => {
                if (lastDate) {
                    const diff = differenceInDays(today, lastDate);
                    if (diff === 1) {
                        state.streak += 1;
                    } else if (diff > 1) {
                        state.streak = 1;
                    }
                } else {
                    state.streak = 1;
                }
                state.lastCompletedDate = today.toISOString();
            }));

            get()._updateDatabaseProgress({ 
                streak: get().streak, 
                last_completed_date: get().lastCompletedDate 
            });
        },

        toggleWordBank: () => {
            set(produce((state: UserProgressState) => {
                state.isWordBankEnabled = !state.isWordBankEnabled;
            }));
            get()._updateDatabaseProgress({ 
                is_word_bank_enabled: get().isWordBankEnabled 
            });
        },

        checkAndResetQuests: () => {
            const today = startOfDay(new Date()).toISOString();
            const lastReset = get().lastQuestResetDate;

            if (!lastReset || lastReset !== today) {
                console.log("Resetting daily quests state for", today);
                set(produce((state: UserProgressState) => {
                    state.dailyQuests = selectQuests(3);
                    state.lessonsCompletedToday = 0;
                    state.xpEarnedToday = 0;
                    state.lastQuestResetDate = today;
                }));
            } else {
                console.log("Quests already set for today.");
                get()._updateQuestProgress();
            }
        },

        completeLessonToday: () => {
            set(produce((state: UserProgressState) => {
                state.lessonsCompletedToday += 1;
            }));
            get()._updateQuestProgress();
        },

        _updateQuestProgress: () => {
            set(produce((state: UserProgressState) => {
                const lessons = state.lessonsCompletedToday;
                const xp = state.xpEarnedToday;
                state.dailyQuests.forEach(quest => {
                    if (!quest.isCompleted) {
                        if (quest.type === 'completeLessons') {
                            quest.currentProgress = Math.min(lessons, quest.goal);
                        } else if (quest.type === 'earnXP') {
                            quest.currentProgress = Math.min(xp, quest.goal);
                        }
                        if (quest.currentProgress >= quest.goal) {
                            quest.isCompleted = true;
                        }
                    }
                });
            }));
        },

        claimQuestReward: (questId) => {
            let questReward = 0;
            let gemReward = 0;
            set(produce((state: UserProgressState) => {
                const quest = state.dailyQuests.find(q => q.id === questId);
                if (quest && quest.isCompleted && !quest.isClaimed) {
                    quest.isClaimed = true;
                    questReward = quest.reward;
                    gemReward = quest.gemReward;
                    console.log(`Claimed reward for quest ${questId}: ${questReward} XP, ${gemReward} Gems`);
                }
            }));
            if (questReward > 0) {
                get().addXP(questReward, 'quest');
            }
            if (gemReward > 0) {
                get().addGems(gemReward);
            }
        },

        spendGems: (amount) => {
            const currentGems = get().gems;
            if (currentGems >= amount) {
                const newTotalGems = currentGems - amount;
                set({ gems: newTotalGems });
                console.log(`Spent ${amount} gems. Remaining: ${newTotalGems}`);
                get()._updateDatabaseProgress({ gems: newTotalGems });
                return true;
            }
            console.log(`Failed to spend ${amount} gems. Remaining: ${currentGems}`);
            return false;
        },

        addSkips: (amount) => {
            set(produce((state: UserProgressState) => {
                state.availableSkips += amount;
            }));
            console.log(`Added ${amount} skips. Total: ${get().availableSkips}`);
            get()._updateDatabaseProgress({ available_skips: get().availableSkips });
        },

        useSkip: () => {
            const currentSkips = get().availableSkips;
            if (currentSkips > 0) {
                const newTotalSkips = currentSkips - 1;
                set({ availableSkips: newTotalSkips });
                console.log(`Used a skip. Remaining: ${newTotalSkips}`);
                get()._updateDatabaseProgress({ available_skips: newTotalSkips });
                return true;
            }
            console.log("No skips available to use.");
            return false;
        },

        activateBoost: (multiplier, durationMinutes) => {
            const endTime = Date.now() + durationMinutes * 60 * 1000;
            set({ activeBoostMultiplier: multiplier, boostEndTime: endTime });
            console.log(`Activated ${multiplier}x boost for ${durationMinutes} minutes. Ends at: ${new Date(endTime)}`);
        },

        _clearExpiredBoost: () => {
            const endTime = get().boostEndTime;
            if (endTime && Date.now() > endTime) {
                set({ activeBoostMultiplier: 1, boostEndTime: null });
                console.log("XP boost expired.");
            }
        },

        recordLastLessonResult: (result) => {
            get()._clearExpiredBoost();
            const multiplier = get().activeBoostMultiplier;
            const bonusXpEarned = multiplier > 1 ? result.baseXpEarned * (multiplier - 1) : 0;
            set({ lastLessonResult: { ...result, bonusXpEarned, multiplierApplied: multiplier } });
        },

        clearLastLessonResult: () => {
            set({ lastLessonResult: null });
        },

        setSelectedLanguage: async (lang) => {
            console.log("Setting language to:", lang);
            set({ selectedLanguage: lang });
            get()._updateDatabaseProgress({ selected_language: lang });
            
            // Load lesson progress for new language if logged in
            const currentUser = get().user;
            if (currentUser) {
                await get()._loadLessonProgress(lang);
                
                // Special handling for Romanian - unlock first lesson if no progress exists
                if (lang === 'ro') {
                    const currentProgress = get().lessonProgress[lang];
                    if (!currentProgress || currentProgress.unlockedIds.length === 0) {
                        console.log('No Romanian progress found, unlocking first lesson...');
                        try {
                            await UserLessonProgressService.unlockFirstLesson(currentUser.id, lang);
                            // Reload progress to get the newly unlocked lesson
                            await get()._loadLessonProgress(lang);
                        } catch (error) {
                            console.error('Error unlocking first Romanian lesson:', error);
                        }
                    }
                }
                
                // Special handling for Spanish - unlock first lesson if no progress exists
                if (lang === 'es') {
                    const currentProgress = get().lessonProgress[lang];
                    if (!currentProgress || currentProgress.unlockedIds.length === 0) {
                        console.log('No Spanish progress found, unlocking first lesson...');
                        try {
                            await UserLessonProgressService.unlockFirstLesson(currentUser.id, lang);
                            // Reload progress to get the newly unlocked lesson
                            await get()._loadLessonProgress(lang);
                        } catch (error) {
                            console.error('Error unlocking first Spanish lesson:', error);
                        }
                    }
                }
            } else {
                // For anonymous users, unlock first lesson for Romanian by default
                if (lang === 'ro') {
                    const currentProgress = get().lessonProgress[lang];
                    if (!currentProgress || currentProgress.unlockedIds.length === 0) {
                        console.log('Setting up default Romanian lessons for anonymous user...');
                        set(produce((state: UserProgressState) => {
                            if (!state.lessonProgress[lang]) {
                                state.lessonProgress[lang] = {
                                    completedIds: [],
                                    unlockedIds: []
                                };
                            }
                            // Unlock the first lesson for Romanian
                            if (!state.lessonProgress[lang].unlockedIds.includes('common-numbers')) {
                                state.lessonProgress[lang].unlockedIds.push('common-numbers');
                            }
                        }));
                    }
                }
                
                // For anonymous users, unlock first lesson for Spanish by default
                if (lang === 'es') {
                    const currentProgress = get().lessonProgress[lang];
                    if (!currentProgress || currentProgress.unlockedIds.length === 0) {
                        console.log('Setting up default Spanish lessons for anonymous user...');
                        set(produce((state: UserProgressState) => {
                            if (!state.lessonProgress[lang]) {
                                state.lessonProgress[lang] = {
                                    completedIds: [],
                                    unlockedIds: []
                                };
                            }
                            // Unlock the first lesson for Spanish
                            if (!state.lessonProgress[lang].unlockedIds.includes('01-greetings')) {
                                state.lessonProgress[lang].unlockedIds.push('01-greetings');
                            }
                        }));
                    }
                }
            }
        },

        markLessonCompleted: async (lessonId, lang) => {
            const currentUser = get().user;
            if (!currentUser) {
                // Anonymous user - just update local state
                set(produce((state: UserProgressState) => {
                    if (!state.lessonProgress[lang]) {
                        state.lessonProgress[lang] = {
                            completedIds: [],
                            unlockedIds: []
                        };
                    }
                    if (!state.lessonProgress[lang].completedIds.includes(lessonId)) {
                        state.lessonProgress[lang].completedIds.push(lessonId);
                    }
                }));
                return;
            }

            try {
                const result = await LessonProgressAPI.completeLesson(lessonId, lang);
                
                // Update local cache
                set(produce((state: UserProgressState) => {
                    if (!state.lessonProgress[lang]) {
                        state.lessonProgress[lang] = {
                            completedIds: [],
                            unlockedIds: []
                        };
                    }
                    if (!state.lessonProgress[lang].completedIds.includes(lessonId)) {
                        state.lessonProgress[lang].completedIds.push(lessonId);
                    }
                    
                    // If a new lesson was unlocked, add it
                    if (result.nextLessonUnlocked && !state.lessonProgress[lang].unlockedIds.includes(result.nextLessonUnlocked)) {
                        state.lessonProgress[lang].unlockedIds.push(result.nextLessonUnlocked);
                    }
                }));
            } catch (error) {
                console.error('Error marking lesson completed:', error);
            }
        },

        unlockLesson: async (lessonId, lang) => {
            const currentUser = get().user;
            if (!currentUser) {
                // Anonymous user - just update local state
                set(produce((state: UserProgressState) => {
                    if (!state.lessonProgress[lang]) {
                        state.lessonProgress[lang] = {
                            completedIds: [],
                            unlockedIds: []
                        };
                    }
                    if (!state.lessonProgress[lang].unlockedIds.includes(lessonId)) {
                        state.lessonProgress[lang].unlockedIds.push(lessonId);
                    }
                }));
                return;
            }

            try {
                await LessonProgressAPI.unlockLesson(lessonId, lang);
                
                // Update local cache
                set(produce((state: UserProgressState) => {
                    if (!state.lessonProgress[lang]) {
                        state.lessonProgress[lang] = {
                            completedIds: [],
                            unlockedIds: []
                        };
                    }
                    if (!state.lessonProgress[lang].unlockedIds.includes(lessonId)) {
                        state.lessonProgress[lang].unlockedIds.push(lessonId);
                    }
                }));
            } catch (error) {
                console.error('Error unlocking lesson:', error);
            }
        },

        toggleDevMode: () => {
            const newDevMode = !get().devMode;
            set({ devMode: newDevMode });
            console.log(`Dev mode ${newDevMode ? 'enabled' : 'disabled'}`);
            
            const currentState = get();
            saveLocalState({
                selectedLanguage: currentState.selectedLanguage,
                totalXP: currentState.totalXP,
                gems: currentState.gems,
                streak: currentState.streak,
                lastCompletedDate: currentState.lastCompletedDate,
                availableSkips: currentState.availableSkips,
                isWordBankEnabled: currentState.isWordBankEnabled,
                activeBoostMultiplier: currentState.activeBoostMultiplier,
                boostEndTime: currentState.boostEndTime,
                lessonProgress: currentState.lessonProgress,
                devMode: newDevMode,
            });
            
            if (newDevMode) {
                get().unlockAllLessons();
            }
        },

        unlockAllLessons: async () => {
            console.log('Unlocking all lessons in dev mode...');
            
            try {
                // Fetch lessons from database
                const selectedLang = get().selectedLanguage;
                const response = await fetch(`/api/sections/${selectedLang}`);
                const data = await response.json();
                
                const allLessonIds: string[] = [];
                
                if (data.sections) {
                    data.sections.forEach((section: any) => {
                        allLessonIds.push(...section.lessonIds);
                    });
                }
                
                // Update local state
                set(produce((state: UserProgressState) => {
                    if (!state.lessonProgress[selectedLang]) {
                        state.lessonProgress[selectedLang] = {
                            completedIds: [],
                            unlockedIds: []
                        };
                    }
                    state.lessonProgress[selectedLang].unlockedIds = allLessonIds;
                }));
                
                console.log(`Unlocked ${allLessonIds.length} ${selectedLang} lessons in dev mode`);
            } catch (error) {
                console.error('Error unlocking all lessons:', error);
            }
        },
    })
);

// Helper function for generating quests
const selectQuests = (count: number): Quest[] => {
    const allPossibleQuests: Omit<Quest, 'currentProgress' | 'isCompleted' | 'isClaimed'>[] = [
        { id: 'lessons-1', type: 'completeLessons', description: 'Complete 1 lesson', goal: 1, reward: 5, gemReward: 1 },
        { id: 'lessons-3', type: 'completeLessons', description: 'Complete 3 lessons', goal: 3, reward: 15, gemReward: 3 },
        { id: 'xp-10', type: 'earnXP', description: 'Earn 10 XP', goal: 10, reward: 5, gemReward: 1 },
        { id: 'xp-20', type: 'earnXP', description: 'Earn 20 XP', goal: 20, reward: 10, gemReward: 2 },
        { id: 'xp-30', type: 'earnXP', description: 'Earn 30 XP', goal: 30, reward: 15, gemReward: 3 },
    ];
    
    const shuffled = [...allPossibleQuests].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count).map(q => ({
        ...q,
        currentProgress: 0,
        isCompleted: false,
        isClaimed: false,
    }));
};
