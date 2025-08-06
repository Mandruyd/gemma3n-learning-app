"use client"

import Link from "next/link"
import { 
  ArrowLeft, Award, Calendar, LucideFlame, Settings, Trophy, LogOut, LogIn, 
  User, Clock, BookOpen, Target, TrendingUp, Star, Zap, Brain, Users, 
  ChevronLeft, Gem, ArrowRight
} from "lucide-react"
import { Button } from "@/components/ui/button-el"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card-el"
import { Progress } from "@/components/ui/progress"
import { motion } from "framer-motion"
import { useUserProgressStore } from "@/store/user-progress"
import { getLanguageDisplayName } from '@/lib/language-utils';
import { useAchievementsStore } from "@/store/achievements"
import { supabase } from "@/lib/supabaseClient"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, subDays, differenceInDays } from "date-fns"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { cn } from "@/lib/utils"
import { useCurrentUser, useUserDisplay } from "@/hooks/use-current-user"

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
}

const item = {
  hidden: { opacity: 0, scale: 0.95 },
  show: { opacity: 1, scale: 1 },
}

export default function ProfilePage() {
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const currentUser = useCurrentUser()
  const userDisplay = useUserDisplay()
  
  const { 
    user, 
    anonymousUser,
    username, 
    totalXP, 
    streak, 
    gems,
    getCompletedLessons,
    selectedLanguage,
    lastCompletedDate,
    dailyQuests,
    lessonsCompletedToday,
    xpEarnedToday
  } = useUserProgressStore()
  
  const languageDisplayName = getLanguageDisplayName(selectedLanguage);
  
  const { achievements } = useAchievementsStore()
  const unlockedAchievements = achievements.filter(a => a.unlocked)
  const completedLessons = getCompletedLessons(selectedLanguage)
  const totalLessonsCompleted = completedLessons.length

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await supabase.auth.signOut()
      router.push('/')
    } catch (error) {
      console.error('Error signing out:', error)
    } finally {
      setSigningOut(false)
    }
  }

  const getLevel = () => {
    if (totalLessonsCompleted < 5) return { name: "Beginner", progress: (totalLessonsCompleted / 5) * 100 }
    if (totalLessonsCompleted < 15) return { name: "Elementary", progress: ((totalLessonsCompleted - 5) / 10) * 100 }
    if (totalLessonsCompleted < 30) return { name: "Intermediate", progress: ((totalLessonsCompleted - 15) / 15) * 100 }
    return { name: "Advanced", progress: 100 }
  }

  const level = getLevel()

  return (
    <motion.div
      className="min-h-screen bg-background text-foreground"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-background/80 border-b">
        <div className="container mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                className="rounded-full"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Profile</h1>
                  <p className="text-sm text-muted-foreground">Your learning dashboard</p>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push('/settings')}
              className="rounded-full"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content - Bento Grid Layout */}
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4 auto-rows-[120px]"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {/* User Profile Card - Large */}
          <motion.div 
            variants={item} 
            className="col-span-1 md:col-span-2 lg:col-span-2 row-span-2"
          >
            <Card className="h-full bg-gradient-to-br from-accent-teal/5 to-accent-green/5 border-accent-teal/20" hover>
              <CardContent className="p-6 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    <motion.div
                      className="w-16 h-16 bg-gradient-to-br from-accent-teal to-accent-green rounded-full flex items-center justify-center text-primary-foreground text-2xl font-bold shadow-lg"
                      whileHover={{ scale: 1.05, rotate: 5 }}
                    >
                      {currentUser ? userDisplay.initials : <User className="h-8 w-8" />}
                    </motion.div>
                    <div className="flex-1">
                      <h2 className="text-xl font-bold truncate">{currentUser?.displayName || "Guest"}</h2>
                      <p className="text-muted-foreground text-sm">
                        {languageDisplayName} Student
                      </p>
                      {currentUser?.isAnonymous && (
                        <p className="text-xs text-muted-foreground mt-1">
                          ID: {currentUser.id.slice(-8)} {/* Show last 8 digits for privacy */}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {/* Level Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Level</span>
                      <span className="text-sm font-bold text-accent-teal">{level.name}</span>
                    </div>
                    <Progress value={level.progress} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{totalLessonsCompleted} lessons</span>
                      <span>{unlockedAchievements.length} achievements</span>
                    </div>
                  </div>
                </div>
                
                {currentUser && !currentUser.isAnonymous ? (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="w-full mt-4"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    {signingOut ? "Signing out..." : "Sign Out"}
                  </Button>
                ) : (
                  <Button 
                    variant="teal" 
                    size="sm"
                    onClick={() => router.push('/auth')}
                    className="w-full mt-4"
                  >
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign In
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Streak Card */}
          <motion.div variants={item} className="col-span-1">
            <Card className="h-full bg-gradient-to-br from-orange-500/10 to-orange-500/5 border-orange-500/20" hover>
              <CardContent className="p-4 h-full flex flex-col items-center justify-center text-center">
                <LucideFlame className="h-8 w-8 text-orange-500 mb-2" />
                <div className="text-3xl font-bold text-orange-500">
                  <AnimatedNumber value={streak} />
                </div>
                <p className="text-xs text-muted-foreground">Day Streak</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* XP Card */}
          <motion.div variants={item} className="col-span-1">
            <Card className="h-full bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20" hover>
              <CardContent className="p-4 h-full flex flex-col items-center justify-center text-center">
                <Trophy className="h-8 w-8 text-purple-500 mb-2" />
                <div className="text-3xl font-bold text-purple-500">
                  <AnimatedNumber value={totalXP} />
                </div>
                <p className="text-xs text-muted-foreground">Total XP</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Gems Card */}
          <motion.div variants={item} className="col-span-1 md:col-span-2">
            <Card className="h-full bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20" hover>
              <CardContent className="p-4 h-full flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Gems Balance</p>
                  <div className="text-3xl font-bold text-blue-500">
                    <AnimatedNumber value={gems} />
                  </div>
                </div>
                <Gem className="h-12 w-12 text-blue-500/20" />
              </CardContent>
            </Card>
          </motion.div>

          {/* Weekly Goals - Wide */}
          <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-3 row-span-2">
            <Card className="h-full" hover>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5 text-orange-500" />
                  Weekly Goals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm">Complete 7 Lessons</span>
                    <span className="text-sm text-accent-teal font-medium">5/7</span>
                  </div>
                  <Progress value={71} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm">Earn 100 XP</span>
                    <span className="text-sm text-accent-teal font-medium">{Math.min(totalXP, 100)}/100</span>
                  </div>
                  <Progress value={Math.min(100, totalXP)} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm">Maintain Streak</span>
                    <span className={cn(
                      "text-sm font-medium",
                      streak > 0 ? "text-green-500" : "text-muted-foreground"
                    )}>
                      {streak > 0 ? '✓' : '○'}
                    </span>
                  </div>
                  <Progress value={streak > 0 ? 100 : 0} className="h-2" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Activity Calendar - Tall */}
          <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-3 row-span-3">
            <Card className="h-full overflow-hidden" hover>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-purple-500" />
                  Activity This Month
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-2 overflow-y-auto">
                <div className="grid grid-cols-7 gap-1">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                    <div key={i} className="text-center text-xs font-medium text-muted-foreground p-1">
                      {day}
                    </div>
                  ))}
                  {(() => {
                    const now = new Date()
                    const monthStart = startOfMonth(now)
                    const monthEnd = endOfMonth(now)
                    const days = eachDayOfInterval({ start: monthStart, end: monthEnd })
                    const startPadding = monthStart.getDay()
                    
                    return [...Array(startPadding).fill(null), ...days].map((day, i) => {
                      if (!day) return <div key={`empty-${i}`} />
                      
                      const isToday = isSameDay(day, now)
                      const lastCompleted = lastCompletedDate ? new Date(lastCompletedDate) : null
                      const hasActivity = lastCompleted && day <= now && 
                        differenceInDays(lastCompleted, day) < streak && 
                        differenceInDays(now, day) < streak
                      
                      const intensity = isToday && lessonsCompletedToday > 0 
                        ? Math.min(4, lessonsCompletedToday)
                        : hasActivity 
                          ? Math.min(4, Math.floor(Math.random() * 3) + 1)
                          : 0
                      
                      return (
                        <motion.div
                          key={day.toISOString()}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: i * 0.005 }}
                          className={cn(
                            "aspect-square rounded flex items-center justify-center text-xs font-medium",
                            "transition-all cursor-pointer",
                            isToday && "ring-2 ring-accent-teal ring-offset-1",
                            intensity === 0 && "bg-muted hover:bg-muted/80",
                            intensity === 1 && "bg-green-200 dark:bg-green-900/50 text-green-900 dark:text-green-100",
                            intensity === 2 && "bg-green-300 dark:bg-green-800/50 text-green-900 dark:text-green-100",
                            intensity === 3 && "bg-green-400 dark:bg-green-700/50 text-green-900 dark:text-green-100",
                            intensity >= 4 && "bg-green-500 dark:bg-green-600/50 text-white"
                          )}
                          whileHover={{ scale: 1.1, zIndex: 10 }}
                          title={`${format(day, 'MMM d')}${isToday && lessonsCompletedToday > 0 ? `: ${lessonsCompletedToday} lesson${lessonsCompletedToday !== 1 ? 's' : ''}` : ''}`}
                        >
                          {format(day, 'd')}
                        </motion.div>
                      )
                    })
                  })()}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Today's Stats */}
          <motion.div variants={item} className="col-span-1">
            <Card className="h-full" hover>
              <CardContent className="p-4 h-full flex flex-col justify-center">
                <Zap className="h-6 w-6 text-yellow-500 mb-2" />
                <p className="text-xs text-muted-foreground">Today's XP</p>
                <p className="text-2xl font-bold">
                  <AnimatedNumber value={xpEarnedToday || 0} />
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Perfect Lessons */}
          <motion.div variants={item} className="col-span-1">
            <Card className="h-full" hover>
              <CardContent className="p-4 h-full flex flex-col justify-center">
                <Star className="h-6 w-6 text-amber-500 mb-2" />
                <p className="text-xs text-muted-foreground">Perfect</p>
                <p className="text-2xl font-bold">
                  <AnimatedNumber value={Math.round(totalLessonsCompleted * 0.7)} />
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Study Time */}
          <motion.div variants={item} className="col-span-1">
            <Card className="h-full" hover>
              <CardContent className="p-4 h-full flex flex-col justify-center">
                <Clock className="h-6 w-6 text-blue-500 mb-2" />
                <p className="text-xs text-muted-foreground">Study Time</p>
                <p className="text-2xl font-bold">
                  <AnimatedNumber value={Math.round(totalLessonsCompleted * 15)} />m
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* My Library Card */}
          <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-2">
            <Card 
              className="h-full group cursor-pointer"
              hover 
              onClick={() => router.push('/profile/saved')}
            >
              <CardContent className="p-6 h-full flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-purple-500/10 p-3 rounded-xl">
                    <BookOpen className="h-6 w-6 text-purple-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold">My Library</h3>
                    <p className="text-sm text-muted-foreground">Saved content</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>
          </motion.div>

          {/* My Vocabulary Card */}
          <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-2">
            <Card 
              className="h-full group cursor-pointer"
              hover 
              onClick={() => router.push('/profile/vocabulary')}
            >
              <CardContent className="p-6 h-full flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-green-500/10 p-3 rounded-xl">
                    <Brain className="h-6 w-6 text-green-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Vocabulary</h3>
                    <p className="text-sm text-muted-foreground">Review words</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>
          </motion.div>

          {/* Words Learned */}
          <motion.div variants={item} className="col-span-1 md:col-span-2">
            <Card className="h-full bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20" hover>
              <CardContent className="p-4 h-full flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Words Learned</p>
                  <div className="text-3xl font-bold text-green-500">
                    <AnimatedNumber value={totalLessonsCompleted * 8} />
                  </div>
                </div>
                <BookOpen className="h-12 w-12 text-green-500/20" />
              </CardContent>
            </Card>
          </motion.div>

          {/* Community Card */}
          <motion.div variants={item} className="col-span-1 md:col-span-2">
            <Card className="h-full" hover>
              <CardContent className="p-6 h-full flex flex-col items-center justify-center text-center">
                <Users className="h-12 w-12 text-muted-foreground mb-3" />
                <h3 className="font-medium mb-1">Learning Community</h3>
                <p className="text-xs text-muted-foreground mb-3">
                  Connect with fellow learners
                </p>
                <Button variant="outline" size="sm" disabled>
                  Coming Soon
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Learning Insights - Wide */}
          <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-6">
            <Card className="h-full" hover>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Brain className="h-5 w-5 text-blue-500" />
                  Learning Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-blue-500/10 p-2 rounded-lg">
                      <TrendingUp className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">You're on fire!</h4>
                      <p className="text-xs text-muted-foreground">
                        Your pace increased by 20% this week.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="bg-purple-500/10 p-2 rounded-lg">
                      <Brain className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">Vocabulary Growth</h4>
                      <p className="text-xs text-muted-foreground">
                        {totalLessonsCompleted * 8} new words learned!
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="bg-green-500/10 p-2 rounded-lg">
                      <Clock className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">Best Time</h4>
                      <p className="text-xs text-muted-foreground">
                        You excel during evening sessions.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Achievements */}
          {unlockedAchievements.length > 0 && (
            <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4">
              <Card className="h-full" hover>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    Recent Achievements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {unlockedAchievements.slice(0, 3).map((achievement) => (
                      <motion.div 
                        key={achievement.id}
                        className="flex items-center gap-3 min-w-[200px] p-3 rounded-lg bg-muted/50"
                        whileHover={{ scale: 1.02 }}
                      >
                        <div className="bg-amber-500/10 p-2 rounded-lg text-xl">
                          {achievement.icon}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-sm">{achievement.title}</h3>
                          <p className="text-xs text-muted-foreground">{achievement.description}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  {achievements.length > 3 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full mt-2"
                      onClick={() => router.push('/achievements')}
                    >
                      View All Achievements
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}


          {/* Sign In Prompt for Anonymous Users */}
          {currentUser?.isAnonymous && (
            <motion.div variants={item} className="col-span-1 md:col-span-2 lg:col-span-4 xl:col-span-6">
              <Card className="h-full bg-gradient-to-br from-accent-teal/10 to-accent-green/10 border-accent-teal/20" hover>
                <CardContent className="p-6 text-center">
                  <h3 className="font-bold text-lg mb-2">Save Your Progress Forever</h3>
                  <p className="text-muted-foreground mb-4">
                    You're currently using the app as <strong>{currentUser.displayName}</strong>. 
                    Sign up to save your progress across devices and unlock more features!
                  </p>
                  <Button variant="teal" onClick={() => router.push('/auth')}>
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign In or Create Account
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </main>
    </motion.div>
  )
}
