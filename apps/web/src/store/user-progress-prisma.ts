import { create } from 'zustand';
import { produce } from 'immer';
import { differenceInDays, startOfDay } from 'date-fns';
import { supabase } from '@/lib/supabaseClient';
import { User } from '@supabase/supabase-js';
import { LanguageCode, DEFAULT_LANGUAGE } from '@/lib/languages';
import { UserProgressService } from '@/lib/services/user-progress-db';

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
}

export interface UserProgressState {
    // Auth State
    user: User | null;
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

    // Lesson Progress
    completedLessons_it: string[];
    unlockedLessons_it: string[];
    completedLessons_es: string[];
    unlockedLessons_es: string[];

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
    
    // Other actions remain the same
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
    setSelectedLanguage: (lang: LanguageCode) => void;
    markLessonCompleted: (lessonId: string, lang: LanguageCode) => void;
    unlockLesson: (lessonId: string, lang: LanguageCode) => void;
    toggleDevMode: () => void;
    unlockAllLessons: () => void;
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
    completedLessons_it: [],
    unlockedLessons_it: ['greetings-essentials'],
    completedLessons_es: [],
    unlockedLessons_es: ['basics-1'],
    devMode: false,
};

// Create store with Prisma integration
export const useUserProgressStore = create<UserProgressState>()(
    (set, get) => ({
        // Initial State
        user: null,
        isLoading: true,
        ...defaultState,
        ...((() => {
            const localState = getInitialLocalState();
            if (localState.unlockedLessons_it) {
                localState.unlockedLessons_it = Array.from(new Set([...defaultState.unlockedLessons_it, ...localState.unlockedLessons_it]));
            }
            if (localState.unlockedLessons_es) {
                localState.unlockedLessons_es = Array.from(new Set([...defaultState.unlockedLessons_es, ...localState.unlockedLessons_es]));
            }
            return localState;
        })()),

        // Auth Action
        setUser: (user) => {
            set({ user });
            get().loadInitialData();
        },

        // Data Loading Action - Now using Prisma
        loadInitialData: async () => {
            set({ isLoading: true });
            const currentUser = get().user;

            if (currentUser) {
                console.log(`Fetching progress for user: ${currentUser.id}`);
                try {
                    // Use Prisma service instead of direct Supabase call
                    const data = await UserProgressService.getUserProgress(currentUser.id);

                    if (data) {
                        console.log("Loaded progress from database:", data);
                        set(produce((state: UserProgressState) => {
                            // Map database fields to state (camelCase conversion)
                            state.selectedLanguage = data.selectedLanguage as LanguageCode || defaultState.selectedLanguage;
                            state.totalXP = data.totalXp || defaultState.totalXP;
                            state.gems = data.gems || defaultState.gems;
                            state.streak = data.streak || defaultState.streak;
                            state.lastCompletedDate = data.lastCompletedDate?.toISOString() || defaultState.lastCompletedDate;
                            state.availableSkips = data.availableSkips || defaultState.availableSkips;
                            state.isWordBankEnabled = data.isWordBankEnabled !== undefined ? data.isWordBankEnabled : defaultState.isWordBankEnabled;
                            state.completedLessons_it = data.completedLessonsIt || defaultState.completedLessons_it;
                            
                            const dbUnlockedIt = data.unlockedLessonsIt || [];
                            state.unlockedLessons_it = Array.from(new Set([...defaultState.unlockedLessons_it, ...dbUnlockedIt]));
                            state.completedLessons_es = data.completedLessonsEs || defaultState.completedLessons_es;
                            const dbUnlockedEs = data.unlockedLessonsEs || [];
                            state.unlockedLessons_es = Array.from(new Set([...defaultState.unlockedLessons_es, ...dbUnlockedEs]));
                            
                            state.username = currentUser.email || defaultState.username;
                            state.dailyProgress = defaultState.dailyProgress;
                            state.dailyQuests = defaultState.dailyQuests;
                            state.lessonsCompletedToday = data.lessonsCompletedToday || defaultState.lessonsCompletedToday;
                            state.xpEarnedToday = data.xpEarnedToday || defaultState.xpEarnedToday;
                            state.lastQuestResetDate = defaultState.lastQuestResetDate;
                            state.activeBoostMultiplier = data.activeBoostMultiplier || defaultState.activeBoostMultiplier;
                            state.boostEndTime = data.boostEndTime ? Number(data.boostEndTime) : defaultState.boostEndTime;
                            state.lastLessonResult = defaultState.lastLessonResult;
                        }));
                        get().checkAndResetQuests();
                    } else {
                        // No data found, create initial record
                        console.log("No progress found for user, creating defaults.");
                        set({ ...defaultState, username: currentUser.email });
                        
                        // Create initial user progress with Prisma
                        await UserProgressService.upsertUserProgress(currentUser.id, {
                            selectedLanguage: defaultState.selectedLanguage,
                            totalXp: defaultState.totalXP,
                            gems: defaultState.gems,
                            streak: defaultState.streak,
                            availableSkips: defaultState.availableSkips,
                            isWordBankEnabled: defaultState.isWordBankEnabled,
                            completedLessonsIt: defaultState.completedLessons_it,
                            unlockedLessonsIt: defaultState.unlockedLessons_it,
                            completedLessonsEs: defaultState.completedLessons_es,
                            unlockedLessonsEs: defaultState.unlockedLessons_es,
                        });
                        get().checkAndResetQuests();
                    }
                } catch (error) {
                    console.error("Error loading user progress:", error);
                    set({ ...defaultState, username: currentUser?.email });
                } finally {
                    set({ isLoading: false });
                }
            } else {
                // Anonymous user
                console.log("User is logged out, using anonymous progress.");
                set({ isLoading: false });
                set(produce((state: UserProgressState) => {
                    const localState = getInitialLocalState();
                    state.username = defaultState.username;
                    state.dailyProgress = defaultState.dailyProgress;
                    state.dailyQuests = defaultState.dailyQuests;
                    state.lessonsCompletedToday = defaultState.lessonsCompletedToday;
                    state.xpEarnedToday = defaultState.xpEarnedToday;
                    state.lastQuestResetDate = defaultState.lastQuestResetDate;
                    state.lastLessonResult = defaultState.lastLessonResult;
                    state.selectedLanguage = localState.selectedLanguage || defaultState.selectedLanguage;
                    state.totalXP = localState.totalXP || defaultState.totalXP;
                    state.gems = localState.gems || defaultState.gems;
                    state.streak = localState.streak || defaultState.streak;
                    state.lastCompletedDate = localState.lastCompletedDate || defaultState.lastCompletedDate;
                    state.availableSkips = localState.availableSkips || defaultState.availableSkips;
                    state.isWordBankEnabled = localState.isWordBankEnabled !== undefined ? localState.isWordBankEnabled : defaultState.isWordBankEnabled;
                    state.activeBoostMultiplier = localState.activeBoostMultiplier || defaultState.activeBoostMultiplier;
                    state.boostEndTime = localState.boostEndTime || defaultState.boostEndTime;
                    state.devMode = localState.devMode || defaultState.devMode;
                    state.completedLessons_it = localState.completedLessons_it || defaultState.completedLessons_it;
                    const localUnlockedIt = localState.unlockedLessons_it || [];
                    state.unlockedLessons_it = Array.from(new Set([...defaultState.unlockedLessons_it, ...localUnlockedIt]));
                    state.completedLessons_es = localState.completedLessons_es || defaultState.completedLessons_es;
                    const localUnlockedEs = localState.unlockedLessons_es || [];
                    state.unlockedLessons_es = Array.from(new Set([...defaultState.unlockedLessons_es, ...localUnlockedEs]));
                }));
                get().checkAndResetQuests();
            }
        },

        // Database Update Helper - Now using Prisma
        _updateDatabaseProgress: async (dataToUpdate) => {
            const currentUser = get().user;
            if (!currentUser) {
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
                    completedLessons_it: currentState.completedLessons_it,
                    unlockedLessons_it: currentState.unlockedLessons_it,
                    completedLessons_es: currentState.completedLessons_es,
                    unlockedLessons_es: currentState.unlockedLessons_es,
                    devMode: currentState.devMode,
                });
                return;
            }

            console.log('Updating database progress for user:', currentUser.id, dataToUpdate);
            try {
                // Use Prisma service for database updates
                await UserProgressService.upsertUserProgress(currentUser.id, {
                    selectedLanguage: dataToUpdate.selected_language,
                    totalXp: dataToUpdate.total_xp,
                    gems: dataToUpdate.gems,
                    streak: dataToUpdate.streak,
                    lastCompletedDate: dataToUpdate.last_completed_date ? new Date(dataToUpdate.last_completed_date) : undefined,
                    availableSkips: dataToUpdate.available_skips,
                    isWordBankEnabled: dataToUpdate.is_word_bank_enabled,
                    completedLessonsIt: dataToUpdate.completed_lessons_it,
                    unlockedLessonsIt: dataToUpdate.unlocked_lessons_it,
                    completedLessonsEs: dataToUpdate.completed_lessons_es,
                    unlockedLessonsEs: dataToUpdate.unlocked_lessons_es,
                });
                console.log('Database progress updated successfully.');
            } catch (error) {
                console.error('Error updating database progress:', error);
            }
        },

        // Example of refactored action using Prisma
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
                // Use Prisma increment operation
                UserProgressService.incrementXP(currentUser.id, finalAmount)
                    .then(() => {
                        set(produce((state: UserProgressState) => {
                            state.totalXP += finalAmount;
                            if (source === 'lesson' || source === 'quest') {
                                state.xpEarnedToday += baseAmount;
                            }
                        }));
                    })
                    .catch(error => console.error('Error incrementing XP:', error));
            } else {
                // Anonymous user - just update local state
                set(produce((state: UserProgressState) => {
                    state.totalXP += finalAmount;
                    if (source === 'lesson' || source === 'quest') {
                        state.xpEarnedToday += baseAmount;
                    }
                }));
            }
            get()._updateQuestProgress();
        },

        // Other actions would be refactored similarly...
        // For brevity, I'm showing the pattern with just addXP
        // The rest of the actions follow the same pattern:
        // - Check if user is logged in
        // - Use UserProgressService methods for database operations
        // - Update local state accordingly

        setUsername: (username) => {
            set({ username });
        },

        addGems: (amount) => {
            const currentUser = get().user;
            if (currentUser) {
                UserProgressService.incrementGems(currentUser.id, amount)
                    .then(() => {
                        set(produce((state: UserProgressState) => {
                            state.gems += amount;
                        }));
                    })
                    .catch(error => console.error('Error incrementing gems:', error));
            } else {
                set(produce((state: UserProgressState) => {
                    state.gems += amount;
                }));
            }
            console.log(`Added ${amount} gems.`);
        },

        // Include all other actions from the original store...
        // They would follow the same pattern of using UserProgressService
        // instead of direct Supabase calls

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

            // Update database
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
            // Implementation remains the same as it's local state only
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

        setSelectedLanguage: (lang) => {
            console.log("Setting language to:", lang);
            set({ selectedLanguage: lang });
            if (lang === 'it' || lang === 'es') {
                get()._updateDatabaseProgress({ selected_language: lang });
            }
        },

        markLessonCompleted: (lessonId, lang) => {
            if (lang !== 'it' && lang !== 'es') {
                console.warn(`Language ${lang} not yet supported for lesson progress`);
                return;
            }
            const completedKey = `completedLessons_${lang}` as 'completedLessons_it' | 'completedLessons_es';
            const currentCompleted = get()[completedKey];
            if (!currentCompleted.includes(lessonId)) {
                const newCompleted = [...currentCompleted, lessonId];
                set({ [completedKey]: newCompleted });
                const dbUpdateKey = `completed_lessons_${lang}`;
                get()._updateDatabaseProgress({ [dbUpdateKey]: newCompleted });
            }
        },

        unlockLesson: (lessonId, lang) => {
            if (lang !== 'it' && lang !== 'es') {
                console.warn(`Language ${lang} not yet supported for lesson progress`);
                return;
            }
            const unlockedKey = `unlockedLessons_${lang}` as 'unlockedLessons_it' | 'unlockedLessons_es';
            const currentUnlocked = get()[unlockedKey];
            if (!currentUnlocked.includes(lessonId)) {
                const newUnlocked = [...currentUnlocked, lessonId];
                set({ [unlockedKey]: newUnlocked });
                const dbUpdateKey = `unlocked_lessons_${lang}`;
                get()._updateDatabaseProgress({ [dbUpdateKey]: newUnlocked });
                console.log(`Unlocked lesson ${lessonId} for lang ${lang}`);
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
                completedLessons_it: currentState.completedLessons_it,
                unlockedLessons_it: currentState.unlockedLessons_it,
                completedLessons_es: currentState.completedLessons_es,
                unlockedLessons_es: currentState.unlockedLessons_es,
                devMode: newDevMode,
            });
            
            if (newDevMode) {
                get().unlockAllLessons();
            }
        },

        unlockAllLessons: async () => {
            console.log('Unlocking all lessons in dev mode...');
            const { loadLessonsAndSections } = await import('@/lib/lessons');
            
            const itData = await loadLessonsAndSections('it');
            const esData = await loadLessonsAndSections('es');
            
            const allItLessonIds: string[] = [];
            const allEsLessonIds: string[] = [];
            
            itData.sections.forEach(section => {
                allItLessonIds.push(...section.lessonIds);
            });
            
            esData.sections.forEach(section => {
                allEsLessonIds.push(...section.lessonIds);
            });
            
            set({
                unlockedLessons_it: allItLessonIds,
                unlockedLessons_es: allEsLessonIds
            });
            
            console.log(`Unlocked ${allItLessonIds.length} Italian lessons and ${allEsLessonIds.length} Spanish lessons`);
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
