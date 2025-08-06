"use client"

import Link from "next/link"
import { LucideFlame, Trophy, User, Lock, Info, Gem, LogIn, LogOut, Menu, ChevronRight, Sparkles, Book, Home as HomeIcon, Moon, Sun, X, ShoppingBag } from "lucide-react"
import { motion } from "framer-motion"
import { useState, useEffect } from "react"
import { useUserProgressStore } from "@/store/user-progress"
import SectionDisplayGrid from "@/components/section-display-grid"
import { StickyHeader } from "@/components/sticky-header"

import { Button } from "@/components/ui/button-el"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card-el"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import DailyQuests from "@/components/daily-quests"
import { Section, TranslationPair } from "@/lib/types"
import { useSections } from "@/lib/services/lesson-api"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabaseClient"
import { DevModeHeaderToggle } from "@/components/dev-mode-header-toggle"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { PhraseOfTheDay } from "@/components/phrase-of-the-day"
import { Settings } from "lucide-react"
import { getLanguageDisplayName, hasLessonContent } from "@/lib/language-utils"
import { LanguageCode } from "@/lib/languages"
import { SectionDisplayGridSkeleton } from "@/components/section-display-grid-skeleton"
import { AnimatedNumber } from "@/components/ui/animated-number"
import '@/styles/sticky-sections.css'

// --- Flag Components (Can be moved to a shared location) --- H
const ItalianFlag = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-6 h-4 border border-muted-foreground/50 rounded-sm">
        <rect width="1" height="2" fill="#009246"/>
        <rect width="1" height="2" x="1" fill="#ffffff"/>
        <rect width="1" height="2" x="2" fill="#ce2b37"/>
    </svg>
);

const SpanishFlag = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-6 h-4 border border-muted-foreground/50 rounded-sm">
        <rect width="3" height="2" fill="#c60b1e"/>
        <rect width="3" height="1" y="0.5" fill="#ffc400"/>
    </svg>
    // Note: Simplified Spanish flag
);

const RomanianFlag = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-6 h-4 border border-muted-foreground/50 rounded-sm">
        <rect width="1" height="2" fill="#002B7F"/>
        <rect width="1" height="2" x="1" fill="#FCD116"/>
        <rect width="1" height="2" x="2" fill="#CE1126"/>
    </svg>
);
// --- End Flag Components ---

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
}

export default function Home() {
  const {
    user,
    isLoading: isStoreLoading,
    selectedLanguage,
    totalXP,
    streak,
    gems,
    dailyProgress,
    getCompletedLessons,
    getUnlockedLessons,
    checkAndResetQuests,
    loadInitialData,
    setUser
  } = useUserProgressStore();

  // Use TanStack Query to fetch sections
  const { data: sectionsData, isLoading: isLoadingSections } = useSections(selectedLanguage);
  const sections = sectionsData?.sections || [];

  const [isClientMounted, setIsClientMounted] = useState(false)

  const DAILY_GOAL = 10;

  useEffect(() => {
    setIsClientMounted(true);

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Supabase Auth event:', event, session);
        const currentUser = session?.user ?? null;
        useUserProgressStore.getState().setUser(currentUser);
      }
    );

    supabase.auth.getUser().then(({ data: { user } }) => {
        const store = useUserProgressStore.getState();
        if ((user && user.id !== store.user?.id) || (!user && store.user)) {
             console.log("Initial auth check found change, setting user:", user);
             store.setUser(user);
        } else {
             console.log("Initial auth check - user state unchanged, ensuring data load.");
             if (store.isLoading) {
                store.loadInitialData();
             }
        }
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
      if (!isStoreLoading) {
          checkAndResetQuests();
      }
  }, [isStoreLoading, checkAndResetQuests]);

  const completedLessons = getCompletedLessons(selectedLanguage);
  const unlockedLessons = getUnlockedLessons(selectedLanguage);

  const currentDailyProgressPercent = Math.min((dailyProgress / DAILY_GOAL) * 100, 100);
  const pageTitle = `${getLanguageDisplayName(selectedLanguage)}Lingo`;
  const languageDisplayName = getLanguageDisplayName(selectedLanguage);

  // Don't wait for loading to complete - show page structure immediately
  if (!isClientMounted) {
    return null; // Only wait for client mount to prevent hydration mismatch
  }

  const handleLogout = async () => {
      const { error } = await supabase.auth.signOut();
      if (error) console.error('Error logging out:', error);
  };

  return (
    <motion.div
      className="min-h-screen bg-background text-foreground"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3"
          >
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-base sm:text-lg">
                {selectedLanguage === 'it' ? 'I' : selectedLanguage === 'es' ? 'S' : 'R'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">
              {pageTitle}
            </h1>
          </motion.div>
          
          <div className="flex items-center gap-1 sm:gap-3 md:gap-4">
            {/* Mobile: Only show gems and menu */}
            <div className="flex sm:hidden items-center gap-2">
              <Link href="/shop">
                <Badge variant="outline" className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold border-blue-500 text-blue-600 dark:border-blue-400 dark:text-blue-400">
                  <Gem className="h-2.5 w-2.5" />
                  <AnimatedNumber value={gems} className="text-[10px]" />
                </Badge>
              </Link>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="min-h-[44px] min-w-[44px] sm:h-7 sm:w-7">
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] sm:w-[380px] p-0 flex flex-col [&>button:first-child]:!border-2 [&>button:first-child]:!border-border [&>button:first-child]:!rounded-md">
                  <div className="flex items-center h-[56px] px-6 border-b bg-secondary/5">
                    <SheetTitle className="text-xl font-bold">{pageTitle}</SheetTitle>
                  </div>
                  <nav className="flex flex-col gap-0.5 flex-1 py-4 overflow-y-auto">
                    {/* User Info */}
                    {user && (
                      <div className="pb-3 mb-1 border-b mx-6">
                        <p className="text-sm text-muted-foreground">Signed in as</p>
                        <p className="text-sm font-medium truncate">{user.email}</p>
                      </div>
                    )}
                    
                    {/* Navigation Links */}
                    <Link href="/" className="flex items-center gap-3 py-2.5 px-6 text-sm font-medium hover:bg-secondary/50 transition-colors">
                      <HomeIcon className="h-4 w-4" />
                      Home
                    </Link>
                    
                    <Link href="/reference" className="flex items-center gap-3 py-2.5 px-6 text-sm font-medium hover:bg-secondary/50 transition-colors">
                      <Book className="h-4 w-4" />
                      Reference
                    </Link>
                    
                    <Link href="/practice" className="flex items-center gap-3 py-2.5 px-6 text-sm font-medium hover:bg-secondary/50 transition-colors">
                      <Sparkles className="h-4 w-4" />
                      AI Practice
                    </Link>
                    
                    <Link href="/shop" className="flex items-center gap-3 py-2.5 px-6 text-sm font-medium hover:bg-secondary/50 transition-colors">
                      <ShoppingBag className="h-4 w-4" />
                      Shop
                    </Link>
                    
                    <Link href="/profile" className="flex items-center gap-3 py-2.5 px-6 text-sm font-medium hover:bg-secondary/50 transition-colors">
                      <User className="h-4 w-4" />
                      Profile
                    </Link>
                    
                    <Link href="/settings" className="flex items-center gap-3 py-2.5 px-6 text-sm font-medium hover:bg-secondary/50 transition-colors">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                    
                    {/* Stats */}
                    <div className="py-3 my-2 border-t border-b mx-6 space-y-1">
                      <div className="flex items-center justify-between px-3 py-1">
                        <div className="flex items-center gap-2">
                          <LucideFlame className="h-4 w-4 text-orange-500" />
                          <span className="text-sm font-medium">Streak</span>
                        </div>
                        <span className="text-sm font-bold">{streak} days</span>
                      </div>
                      
                      <Link href="/shop" className="flex items-center justify-between px-3 py-1 hover:bg-secondary rounded-lg transition-colors">
                        <div className="flex items-center gap-2">
                          <Gem className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-medium">Gems</span>
                        </div>
                        <span className="text-sm font-bold">{gems}</span>
                      </Link>
                    </div>
                    
                    {/* Language & Theme */}
                    <div className="space-y-0.5">
                      <Link href="/language-select" className="flex items-center justify-between py-2.5 px-6 hover:bg-secondary/50 transition-colors">
                        <div className="flex items-center gap-3">
                          {selectedLanguage === 'it' ? <ItalianFlag /> : selectedLanguage === 'es' ? <SpanishFlag /> : <RomanianFlag />}
                          <span className="text-sm font-medium">{languageDisplayName}</span>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                      
                      <div className="flex items-center justify-between py-2.5 px-6 hover:bg-secondary/50">
                        <span className="text-sm font-medium">Theme</span>
                        <ThemeToggle />
                      </div>
                      
                      <div className="flex items-center justify-between py-2.5 px-6 hover:bg-secondary/50">
                        <span className="text-sm font-medium">Dev Mode</span>
                        <div className="scale-90">
                          <DevModeHeaderToggle />
                        </div>
                      </div>
                    </div>
                  </nav>
                  
                  {/* Auth - positioned at bottom */}
                  <div className="pt-4 border-t px-6 pb-5">
                    {user ? (
                      <Button 
                        variant="outline" 
                        className="w-full" 
                        onClick={() => {
                          handleLogout();
                          // Close the sheet after logout
                          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
                        }}
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        Sign Out
                      </Button>
                    ) : (
                      <Link href="/auth">
                        <Button variant="default" className="w-full">
                          <LogIn className="h-4 w-4 mr-2" />
                          Sign In
                        </Button>
                      </Link>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            {/* Desktop: Show all items */}
            <div className="hidden sm:flex items-center gap-3 sm:gap-4">
              <Link href="/practice">
                <Button variant="default" size="sm" className="text-sm font-medium flex items-center gap-1">
                  <Sparkles className="h-4 w-4" />
                  AI Practice
                </Button>
              </Link>
              <Link href="/reference">
                <Button variant="ghost" size="sm" className="text-sm font-medium">Reference</Button>
              </Link>
              <Link href="/shop">
                <Button variant="ghost" size="sm" className="text-sm font-medium flex items-center gap-1">
                  <ShoppingBag className="h-4 w-4" />
                  Shop
                </Button>
              </Link>
              <Link href="/settings">
                <TooltipProvider delayDuration={100}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:w-9 sm:h-9">
                        <Settings className="h-5 w-5" />
                        <span className="sr-only">Settings</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p>Settings</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </Link>
              <DevModeHeaderToggle />
              <ThemeToggle />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring" }}>
                <TooltipProvider delayDuration={100}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge variant="secondary" className="rounded-full flex items-center gap-1 px-3 py-1.5 text-sm font-semibold">
                        <LucideFlame className="h-4 w-4 text-orange-500" />
                        <AnimatedNumber value={streak} />
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="bottom"><p>{streak} Day Streak</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </motion.div>
              <Link href="/shop">
                  <TooltipProvider delayDuration={100}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: "spring" }}>
                            <Badge variant="outline" className="rounded-full flex items-center gap-1 px-3 py-1.5 text-sm font-semibold border-accent-teal text-accent-teal hover:bg-accent-teal/10 cursor-pointer transition-colors">
                                <Gem className="h-4 w-4" />
                                <AnimatedNumber value={gems} />
                            </Badge>
                        </motion.div>
                      </TooltipTrigger>
                      <TooltipContent side="bottom"><p>{gems} Gems</p></TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
              </Link>
              <Link href="/language-select">
                  <TooltipProvider delayDuration={100}>
                      <Tooltip>
                          <TooltipTrigger asChild>
                              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                  <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:w-9 sm:h-9">
                                      {selectedLanguage === 'it' ? <ItalianFlag /> : selectedLanguage === 'es' ? <SpanishFlag /> : <RomanianFlag />}
                                      <span className="sr-only">Change Language</span>
                                  </Button>
                              </motion.div>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                              <p>Change Language ({languageDisplayName})</p>
                          </TooltipContent>
                      </Tooltip>
                  </TooltipProvider>
              </Link>
            {user ? (
                 <TooltipProvider delayDuration={100}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                             <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:w-9 sm:h-9" onClick={handleLogout}>
                                <LogOut className="h-5 w-5" />
                                <span className="sr-only">Logout</span>
                             </Button>
                        </TooltipTrigger>
                         <TooltipContent side="bottom">
                            <p>Logout ({user.email})</p>
                         </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
            ) : (
                 <TooltipProvider delayDuration={100}>
                     <Tooltip>
                         <TooltipTrigger asChild>
                            <Link href="/auth">
                                 <Button variant="default" size="sm">
                                     Sign In
                                </Button>
                             </Link>
                         </TooltipTrigger>
                         <TooltipContent side="bottom">
                             <p>Login / Sign Up</p>
                         </TooltipContent>
                     </Tooltip>
                 </TooltipProvider>
            )}
             {user && (
                 <Link href="/profile">
                    <TooltipProvider delayDuration={100}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                    <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:w-9 sm:h-9">
                                    <User className="h-5 w-5" />
                                    <span className="sr-only">Profile</span>
                                    </Button>
                                </motion.div>
                            </TooltipTrigger>
                            <TooltipContent side="bottom"><p>Profile</p></TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </Link>
             )}
            </div>
          </div>
        </div>
      </header>

      {/* --- Main Content Area --- */}
      <main className="relative">
        {/* Quick Stats Section */}
        <section className="bg-secondary/30 border-b">
          <div className="container mx-auto px-4 sm:px-6 py-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="text-center"
              >
                <div className="text-2xl sm:text-3xl font-bold">
                  <AnimatedNumber value={totalXP} />
                </div>
                <div className="text-xs sm:text-sm text-muted-foreground">Total XP</div>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
                className="text-center"
              >
                <div className="text-2xl sm:text-3xl font-bold">
                  <AnimatedNumber value={streak} />
                </div>
                <div className="text-xs sm:text-sm text-muted-foreground">Day Streak</div>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.3 }}
                className="text-center"
              >
                <div className="text-2xl sm:text-3xl font-bold">
                  <AnimatedNumber value={completedLessons.length} />
                </div>
                <div className="text-xs sm:text-sm text-muted-foreground">Lessons Done</div>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.4 }}
                className="text-center"
              >
                <div className="text-2xl sm:text-3xl font-bold">
                  <AnimatedNumber value={gems} />
                </div>
                <div className="text-xs sm:text-sm text-muted-foreground">Gems Earned</div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Content Grid */}
        <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
            {/* Left Sidebar - Sticky */}
            <aside className="lg:col-span-1 space-y-6 lg:sticky lg:top-24 lg:h-fit">
              {/* AI Practice Spotlight Card */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Card hover className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-200/50 dark:border-purple-800/50">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500">
                        <Sparkles className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-base">AI Practice</CardTitle>
                        <CardDescription className="text-xs">
                          Chat with AI tutor
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Link href="/practice">
                      <Button variant="default" className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600">
                        Start Practice
                        <Sparkles className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Daily Progress Card */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <Card hover>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Daily Progress</CardTitle>
                    <CardDescription className="text-xs">
                      {dailyProgress < DAILY_GOAL ? `${DAILY_GOAL - dailyProgress} XP to go` : `Goal achieved! 🎉`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xl font-bold">
                            <AnimatedNumber value={dailyProgress} />
                          </div>
                          <div className="text-xs text-muted-foreground">XP Today</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-accent-teal">
                            <AnimatedNumber value={DAILY_GOAL} />
                          </div>
                          <div className="text-xs text-muted-foreground">Goal</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Progress value={currentDailyProgressPercent} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Daily Goal</span>
                          <span>
                            <AnimatedNumber value={Math.round(currentDailyProgressPercent)} suffix="%" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Daily Quests Card */}
              <DailyQuests />
              
              {/* Phrase of the Day */}
              {selectedLanguage === 'it' && <PhraseOfTheDay />}
            </aside>

            {/* Main Content - Lessons */}
            <section className="lg:col-span-3 space-y-6">
              {/* Continue Learning Section */}
              {unlockedLessons.length > completedLessons.length && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Card hover className="bg-accent-teal/5 border-accent-teal/20">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>Continue Learning</CardTitle>
                          <CardDescription>
                            Lesson {completedLessons.length + 1} of {sections.reduce((acc: number, s: Section) => acc + s.lessonIds.length, 0)}
                          </CardDescription>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-accent-teal">
                            <AnimatedNumber 
                              value={Math.round((completedLessons.length / sections.reduce((acc: number, s: Section) => acc + s.lessonIds.length, 0)) * 100)} 
                              suffix="%" 
                            />
                          </p>
                          <p className="text-xs text-muted-foreground">Complete</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Progress 
                        value={(completedLessons.length / sections.reduce((acc: number, s: Section) => acc + s.lessonIds.length, 0)) * 100}
                        className="h-3 mb-4"
                      />
                      
                      <div className="flex gap-3">
                        <Link href={`/lesson/${unlockedLessons.find((id: string) => !completedLessons.includes(id))}?lang=${selectedLanguage}`} className="flex-1">
                          <Button variant="default" className="w-full">
                            Continue Lesson
                            <ChevronRight className="h-4 w-4 ml-1" />
                          </Button>
                        </Link>
                        <Link href="/practice">
                          <Button variant="outline" size="icon" className="shrink-0 min-h-[44px] min-w-[44px]">
                            <Sparkles className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
              
              {/* Your Lessons Section */}
              <div className="mb-6 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-semibold">Your Lessons</h2>
                    <p className="text-sm text-muted-foreground">
                      {isLoadingSections ? "Loading lessons..." : `${unlockedLessons.length} lessons available`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {completedLessons.length} / {sections.reduce((acc: number, s: Section) => acc + s.lessonIds.length, 0)} completed
                    </Badge>
                  </div>
                </div>
              </div>
              
              <div className="lesson-grid-container pt-6">
                
                {isLoadingSections ? (
                  <motion.div className="space-y-8 mt-6" variants={container} initial="hidden" animate="show">
                    {/* Show 3 skeleton sections while loading */}
                    {[0, 1, 2].map((index) => (
                      <SectionDisplayGridSkeleton
                        key={`skeleton-${index}`}
                        sectionIndex={index}
                        lessonCount={index === 0 ? 6 : 4} // First section typically has more lessons
                      />
                    ))}
                  </motion.div>
                ) : sections.length > 0 ? (
                  <motion.div className="space-y-8 mt-6" variants={container} initial="hidden" animate="show">
                    {sections.map((section: Section, sectionIndex: number) => {
                      const sectionCompleted = section.lessonIds.every(id => completedLessons.includes(id));
                      return (
                        <div key={`${selectedLanguage}-${section.id}`} className="relative">
                          <SectionDisplayGrid
                            section={section}
                            sectionIndex={sectionIndex}
                            unlockedLessons={unlockedLessons}
                            completedLessons={completedLessons}
                            allSections={sections}
                            selectedLanguage={selectedLanguage}
                          />
                        </div>
                      );
                    })}
                  </motion.div>
                ) : (
                  <Card className="border-dashed mt-6">
                    <CardContent className="p-12 text-center">
                      <p className="text-muted-foreground">No lessons available for the selected language.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </motion.div>
  )
}
