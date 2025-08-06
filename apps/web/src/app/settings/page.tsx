'use client';

// Force this page to be dynamically rendered
export const dynamic = 'force-dynamic';

import { useSettingsStore } from '@/store/settings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Button } from '@/components/ui/button-el';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { useState, useEffect } from 'react';
import { 
  Settings, 
  Sun, 
  Moon, 
  Monitor,
  Brain,
  Eye,
  Globe,
  Bell,
  Type,
  ChevronLeft,
  Bot,
  Volume2,
  Check,
  RefreshCw,
  HelpCircle,
  Play
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useOnboarding } from '@/hooks/use-onboarding';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from '@/lib/utils';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function SettingsPage() {
  const router = useRouter();
  const { resetOnboarding } = useOnboarding();
  const { theme, setTheme } = useTheme();
  const {
    difficulty,
    vocabularyConstraints,
    showHints,
    autoTranslate,
    fontSize,
    showTypingIndicator,
    dailyGoal,
    reminderEnabled,
    reminderTime,
    selectedModel,
    autoSaveChats,
    setDifficulty,
    toggleVocabularyConstraints,
    toggleShowHints,
    toggleAutoTranslate,
    setFontSize,
    toggleTypingIndicator,
    setDailyGoal,
    toggleReminder,
    setReminderTime,
    setSelectedModel,
    toggleAutoSaveChats,
  } = useSettingsStore();

  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);

  const difficultyDescriptions = {
    beginner: "Strict vocabulary limits, more hints, slower pace",
    intermediate: "Moderate vocabulary, some hints, normal pace",
    advanced: "Full vocabulary, minimal hints, natural pace"
  };

  const fontSizeClasses = {
    small: 'text-sm',
    medium: 'text-base',
    large: 'text-lg'
  };

  // Load available models when component mounts
  useEffect(() => {
    setLoadingModels(true);
    
    // Fetch models from the API
    fetch(`/api/ai/models?provider=ollama`)
      .then(response => response.json())
      .then(data => {
        if (data.models && Array.isArray(data.models)) {
          setAvailableModels(data.models);
          
          // Set default model if none selected
          if (!selectedModel && data.models.length > 0) {
            setSelectedModel(data.models[0]);
          }
        } else {
          console.error('Invalid response format:', data);
          setAvailableModels([]);
        }
      })
      .catch(error => {
        console.error('Failed to load models:', error);
        setAvailableModels([]);
      })
      .finally(() => {
        setLoadingModels(false);
      });
  }, [selectedModel, setSelectedModel]);  return (
    <motion.div
      className="min-h-screen bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="container mx-auto py-8 px-4 max-w-3xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-4 mb-8"
        >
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
              <Settings className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Settings</h1>
              <p className="text-sm text-muted-foreground">Customize your learning experience</p>
            </div>
          </div>
        </motion.div>

        <motion.div 
          className="space-y-6"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {/* Learning Settings */}
          <motion.div variants={item}>
            <Card hover>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <Brain className="h-5 w-5 text-purple-500" />
                  </div>
                  Learning Preferences
                </CardTitle>
                <CardDescription>Adjust how you want to learn</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Difficulty */}
                <div>
                  <Label className="text-base font-medium mb-3 block">Difficulty Level</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(['beginner', 'intermediate', 'advanced'] as const).map((level) => (
                      <motion.button
                        key={level}
                        onClick={() => setDifficulty(level)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={cn(
                          "relative p-4 min-h-[60px] sm:min-h-[56px] rounded-xl border-2 transition-all duration-300",
                          difficulty === level 
                            ? 'border-accent-teal bg-accent-teal/10 shadow-lg' 
                            : 'border-border hover:border-accent-teal/50 hover:shadow-md'
                        )}
                      >
                        {difficulty === level && (
                          <div className="absolute top-2 right-2">
                            <div className="h-6 w-6 rounded-full bg-accent-teal flex items-center justify-center">
                              <Check className="h-4 w-4 text-white" />
                            </div>
                          </div>
                        )}
                        <div className="text-left">
                          <div className="font-semibold capitalize mb-1">{level}</div>
                          <div className="text-xs text-muted-foreground">
                            {difficultyDescriptions[level]}
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-4">
                  {[
                    {
                      label: "Vocabulary Constraints",
                      description: "Limit AI to lesson vocabulary only",
                      value: vocabularyConstraints,
                      toggle: toggleVocabularyConstraints
                    },
                    {
                      label: "Show Hints",
                      description: "Display helpful hints during exercises",
                      value: showHints,
                      toggle: toggleShowHints
                    },
                    {
                      label: "Auto-Translate",
                      description: "Automatically show translations in conversations",
                      value: autoTranslate,
                      toggle: toggleAutoTranslate
                    }
                  ].map((setting) => (
                    <div 
                      key={setting.label}
                      className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <div>
                        <Label className="text-base cursor-pointer">{setting.label}</Label>
                        <p className="text-sm text-muted-foreground">
                          {setting.description}
                        </p>
                      </div>
                      <Button
                        variant={setting.value ? "teal" : "outline"}
                        size="sm"
                        onClick={setting.toggle}
                        className="min-w-[60px]"
                      >
                        {setting.value ? "On" : "Off"}
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Daily Goal */}
                <div>
                  <Label className="text-base font-medium mb-3 block">
                    Daily Goal (minutes)
                  </Label>
                  <div className="flex gap-2">
                    {[15, 30, 45, 60].map((minutes) => (
                      <Button
                        key={minutes}
                        variant={dailyGoal === minutes ? "teal" : "outline"}
                        onClick={() => setDailyGoal(minutes)}
                        className="flex-1"
                      >
                        {minutes}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Display Settings */}
          <motion.div variants={item}>
            <Card hover>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Eye className="h-5 w-5 text-blue-500" />
                  </div>
                  Display Settings
                </CardTitle>
                <CardDescription>Customize the app appearance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Theme */}
                <div>
                  <Label className="text-base font-medium mb-3 block">Theme</Label>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      variant={theme === 'light' ? "teal" : "outline"}
                      onClick={() => setTheme('light')}
                    >
                      <Sun className="h-4 w-4 mr-2" />
                      Light
                    </Button>
                    <Button
                      variant={theme === 'dark' ? "teal" : "outline"}
                      onClick={() => setTheme('dark')}
                    >
                      <Moon className="h-4 w-4 mr-2" />
                      Dark
                    </Button>
                    <Button
                      variant={theme === 'system' ? "teal" : "outline"}
                      onClick={() => setTheme('system')}
                    >
                      <Monitor className="h-4 w-4 mr-2" />
                      System
                    </Button>
                  </div>
                </div>

              
              </CardContent>
            </Card>
          </motion.div>

          {/* AI Settings */}
          <motion.div variants={item}>
            <Card hover>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <Bot className="h-5 w-5 text-purple-500" />
                  </div>
                  AI Settings
                </CardTitle>
                <CardDescription>Configure AI behavior</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* AI Provider */}
                <div>
                  <Label className="text-base font-medium mb-2 block">AI Provider</Label>
                  <p className="text-sm text-muted-foreground mb-4">
                    Using Ollama for local AI model inference
                  </p>
                  <div className="flex justify-center">
                    <Button
                      variant="teal"
                      className="text-sm min-w-[120px]"
                      disabled
                    >
                      Ollama
                    </Button>
                  </div>
                  
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20"
                  >
                    <div className="flex items-start gap-2">
                      <div className="h-5 w-5 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <div className="h-2 w-2 rounded-full bg-amber-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-amber-700 dark:text-amber-300 mb-1">
                          Local Model Selected
                        </p>
                        <p className="text-xs text-amber-600 dark:text-amber-400">
                          Make sure your Ollama server is running. Run `ollama serve` to start.
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  {/* Model Selection */}
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, delay: 0.1 }}
                    className="mt-4"
                  >
                    <Label className="text-sm font-medium mb-2 block">Select Model</Label>
                    <div className="flex items-center gap-2">
                      <Select
                        value={selectedModel || ''}
                        onValueChange={setSelectedModel}
                        disabled={loadingModels}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder={loadingModels ? "Loading models..." : "Select a model"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Available Models</SelectLabel>
                            {availableModels.map((model) => (
                              <SelectItem key={model} value={model}>
                                {model}
                              </SelectItem>
                            ))}
                            {availableModels.length === 0 && !loadingModels && (
                              <SelectItem value="" disabled>No models available</SelectItem>
                            )}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setLoadingModels(true);
                          fetch(`/api/ai/models?provider=ollama`)
                            .then(response => response.json())
                            .then(data => {
                              if (data.models && Array.isArray(data.models)) {
                                setAvailableModels(data.models);
                              } else {
                                console.error('Invalid response format:', data);
                                setAvailableModels([]);
                              }
                            })
                            .catch(error => {
                              console.error('Failed to refresh models:', error);
                              setAvailableModels([]);
                            })
                            .finally(() => {
                              setLoadingModels(false);
                            });
                        }}
                        disabled={loadingModels}
                      >
                        {loadingModels ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Choose the specific model to use with Ollama
                    </p>
                  </motion.div>
                </div>                {/* Auto-save chats */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div>
                    <Label className="text-base cursor-pointer">Auto-save Chats</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically save conversations after each message
                    </p>
                  </div>
                  <Button
                    variant={autoSaveChats ? "teal" : "outline"}
                    size="sm"
                    onClick={toggleAutoSaveChats}
                    className="min-w-[60px]"
                  >
                    {autoSaveChats ? "On" : "Off"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Help & Support */}
          <motion.div variants={item}>
            <Card hover>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <HelpCircle className="h-5 w-5 text-purple-500" />
                  </div>
                  Help & Support
                </CardTitle>
                <CardDescription>Get help and replay tours</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div>
                    <Label className="text-base cursor-pointer">App Tour</Label>
                    <p className="text-sm text-muted-foreground">
                      Replay the onboarding tutorial to learn about features
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetOnboarding}
                    className="min-w-[100px] gap-2"
                  >
                    <Play className="h-4 w-4" />
                    Replay Tour
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Notifications */}
          <motion.div variants={item}>
            <Card hover>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                    <Bell className="h-5 w-5 text-orange-500" />
                  </div>
                  Notifications
                </CardTitle>
                <CardDescription>Manage your reminders</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div>
                    <Label className="text-base cursor-pointer">Daily Reminders</Label>
                    <p className="text-sm text-muted-foreground">
                      Get reminded to practice
                    </p>
                  </div>
                  <Button
                    variant={reminderEnabled ? "teal" : "outline"}
                    size="sm"
                    onClick={toggleReminder}
                    className="min-w-[60px]"
                  >
                    {reminderEnabled ? "On" : "Off"}
                  </Button>
                </div>

                {reminderEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Label className="text-base font-medium mb-2 block">
                      Reminder Time
                    </Label>
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="w-full p-3 border-2 rounded-xl hover:border-accent-teal/50 focus:border-accent-teal focus:outline-none transition-colors bg-background"
                    />
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Save Message */}
          <motion.div 
            variants={item}
            className="text-center py-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-teal/10 text-accent-teal">
              <Check className="h-4 w-4" />
              <span className="text-sm font-medium">All settings are saved automatically</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
