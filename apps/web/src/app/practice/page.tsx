'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Mic, PenTool, BookOpen, Route, BarChart3, Trophy, Globe, Zap, Sparkles, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUserProgressStore } from '@/store/user-progress';
import { getLanguageName } from '@/lib/languages';

const practiceFeatures = [
  {
    id: 'ai-roleplay',
    title: 'AI Roleplay Conversations',
    description: 'Practice real-life scenarios with AI in cafés, shops, and more',
    icon: MessageSquare,
    color: 'text-accent-teal',
    bgColor: 'bg-accent-teal/10',
    href: '/practice/ai-roleplay',
    available: true
  },
  {
    id: 'pronunciation',
    title: 'Pronunciation Coach',
    description: 'Perfect your accent with AI-powered speech recognition and feedback',
    icon: Mic,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-600/10',
    href: '/practice/pronunciation',
    available: true
  },
  {
    id: 'writing',
    title: 'Smart Writing Assistant',
    description: 'Get real-time help composing texts, emails, and essays',
    icon: PenTool,
    color: 'text-accent-green',
    bgColor: 'bg-accent-green/10',
    href: '/practice/writing',
    available: true
  },
  {
    id: 'stories',
    title: 'AI Story Generator',
    description: 'Read custom stories tailored to your level with comprehension questions',
    icon: BookOpen,
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-600/10',
    href: '/practice/stories',
    available: true
  },
  {
    id: 'daily-challenges',
    title: 'Daily AI Challenges',
    description: 'Personalized daily exercises based on your progress',
    icon: Trophy,
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-600/10',
    href: '/practice/daily-challenges',
    available: false
  },
  {
    id: 'culture',
    title: 'Cultural Context Assistant',
    description: 'Learn when and how to use phrases culturally appropriately',
    icon: Globe,
    color: 'text-pink-600 dark:text-pink-400',
    bgColor: 'bg-pink-600/10',
    href: '/practice/culture',
    available: true
  }
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function PracticePage() {
  const { selectedLanguage } = useUserProgressStore();
  const targetLang = getLanguageName(selectedLanguage);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">AI Practice Hub</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Advanced {targetLang} practice with AI
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <Sparkles className="h-3 w-3" />
            9 AI Features
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Hero Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8 sm:mb-10"
        >
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
            Supercharge Your {targetLang} Learning
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Practice with cutting-edge AI tools designed to accelerate your language mastery
          </p>
        </motion.section>

        {/* Features Grid */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
        >
          {practiceFeatures.map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.div key={feature.id} variants={item}>
                <Link href={feature.href}>
                  <Card hover className="h-full cursor-pointer">
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className={`h-12 w-12 rounded-xl ${feature.bgColor} flex items-center justify-center transition-transform group-hover:scale-110`}>
                          <Icon className={`h-6 w-6 ${feature.color}`} />
                        </div>
                        {feature.available && (
                          <Badge variant="secondary" className="rounded-full text-xs">
                            Available
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">
                        {feature.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Tips Section */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="border-accent-teal/20 bg-accent-teal/5 max-w-2xl mx-auto">
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-accent-teal/10 mb-4">
                <Sparkles className="h-6 w-6 text-accent-teal" />
              </div>
              <h3 className="font-semibold mb-2">Pro Tip</h3>
              <p className="text-sm text-muted-foreground">
                Each practice tool adapts to your skill level and learning pace. 
                Start with any feature that interests you - the AI will personalize the experience!
              </p>
            </CardContent>
          </Card>
        </motion.section>
      </main>
    </div>
  );
}
