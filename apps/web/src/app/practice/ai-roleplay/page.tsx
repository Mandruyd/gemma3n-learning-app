'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MessageSquare, Sparkles, Users, Coffee, ShoppingBag, Plane, Stethoscope, Briefcase, Home, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useUserProgressStore } from '@/store/user-progress';
import { AIConversationExercise } from '@/lib/types';
import AIConversationExerciseComponent from '@/components/exercises/ai-conversation-exercise';
import { getLanguageDisplayName, getRoleplayScenarios, getCountryForLanguage } from '@/lib/language-utils';

interface RoleplayScenario {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  systemPrompt: string;
  suggestedPhrases: string[];
  vocabulary: string[];
}

export default function AIRoleplayPage() {
  const [selectedScenario, setSelectedScenario] = useState<RoleplayScenario | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [customSystemPrompt, setCustomSystemPrompt] = useState('');
  const { selectedLanguage } = useUserProgressStore();

  // Get language-specific scenarios
  const languageScenarios = getRoleplayScenarios(selectedLanguage);
  const languageDisplayName = getLanguageDisplayName(selectedLanguage);
  const countryName = getCountryForLanguage(selectedLanguage);

  // Convert to the format expected by the UI
  const predefinedScenarios: RoleplayScenario[] = [
    {
      id: 'cafe-order',
      title: languageScenarios.cafeOrder.title,
      description: languageScenarios.cafeOrder.description,
      icon: <Coffee className="h-5 w-5" />,
      difficulty: 'beginner',
      category: 'Daily Life',
      systemPrompt: languageScenarios.cafeOrder.systemPrompt,
      suggestedPhrases: languageScenarios.cafeOrder.suggestedPhrases,
      vocabulary: languageScenarios.cafeOrder.vocabulary
    },
    {
      id: 'shopping-clothes',
      title: languageScenarios.shoppingClothes.title,
      description: languageScenarios.shoppingClothes.description,
      icon: <ShoppingBag className="h-5 w-5" />,
      difficulty: 'intermediate',
      category: 'Shopping',
      systemPrompt: languageScenarios.shoppingClothes.systemPrompt,
      suggestedPhrases: languageScenarios.shoppingClothes.suggestedPhrases,
      vocabulary: languageScenarios.shoppingClothes.vocabulary
    },
    {
      id: 'travel-directions',
      title: languageScenarios.askingDirections.title,
      description: languageScenarios.askingDirections.description,
      icon: <Plane className="h-5 w-5" />,
      difficulty: 'beginner',
      category: 'Travel',
      systemPrompt: languageScenarios.askingDirections.systemPrompt,
      suggestedPhrases: languageScenarios.askingDirections.suggestedPhrases,
      vocabulary: languageScenarios.askingDirections.vocabulary
    },
    {
      id: 'doctor-visit',
      title: languageScenarios.doctorVisit.title,
      description: languageScenarios.doctorVisit.description,
      icon: <Stethoscope className="h-5 w-5" />,
      difficulty: 'advanced',
      category: 'Health',
      systemPrompt: languageScenarios.doctorVisit.systemPrompt,
      suggestedPhrases: languageScenarios.doctorVisit.suggestedPhrases,
      vocabulary: languageScenarios.doctorVisit.vocabulary
    },
    {
      id: 'job-interview',
      title: languageScenarios.jobInterview.title,
      description: languageScenarios.jobInterview.description,
      icon: <Briefcase className="h-5 w-5" />,
      difficulty: 'advanced',
      category: 'Professional',
      systemPrompt: languageScenarios.jobInterview.systemPrompt,
      suggestedPhrases: languageScenarios.jobInterview.suggestedPhrases,
      vocabulary: languageScenarios.jobInterview.vocabulary
    }
  ];

  const handleScenarioSelect = (scenario: RoleplayScenario) => {
    setSelectedScenario(scenario);
    setShowCustomForm(false);
  };

  const handleCustomScenario = () => {
    if (!customTitle || !customDescription || !customSystemPrompt) return;

    const customScenario: RoleplayScenario = {
      id: 'custom-' + Date.now(),
      title: customTitle,
      description: customDescription,
      icon: <Sparkles className="h-5 w-5" />,
      difficulty: 'intermediate',
      category: 'Custom',
      systemPrompt: customSystemPrompt,
      suggestedPhrases: [],
      vocabulary: []
    };

    setSelectedScenario(customScenario);
    setShowCustomForm(false);
  };

  const handleComplete = () => {
    setSelectedScenario(null);
    setCustomTitle('');
    setCustomDescription('');
    setCustomSystemPrompt('');
  };

  if (selectedScenario) {
    const exercise: AIConversationExercise = {
      id: selectedScenario.id,
      type: 'aiConversation',
      question: selectedScenario.title,
      context: selectedScenario.description,
      aiContext: selectedScenario.systemPrompt,
      targetLanguage: selectedLanguage || 'it',
      expectedTopics: selectedScenario.vocabulary,
      minResponseLength: 10,
      vocabularyConstraints: selectedScenario.vocabulary.length > 0 ? selectedScenario.vocabulary : undefined,
      title: selectedScenario.title
    };

    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-4xl px-4">
          <header className="py-6 flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedScenario(null)}
              className="rounded-full h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-semibold tracking-tight">{selectedScenario.title}</h1>
            <div className="w-9" />
          </header>

          <AIConversationExerciseComponent
            exercise={exercise}
            onComplete={handleComplete}
            onSkip={handleComplete}
            isWordBankEnabled={false}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/practice">
              <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">AI Roleplay Conversations</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                Practice real-life scenarios with AI
              </p>
            </div>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1 hidden sm:flex items-center gap-1 border-accent-teal text-accent-teal">
            <MessageSquare className="h-3 w-3" />
            {languageDisplayName}
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 max-w-4xl">

        {!showCustomForm ? (
          <>
            <div className="mb-6">
              <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
                <CardContent className="p-6 text-center">
                  <h2 className="text-lg font-semibold mb-2">Choose Your Scenario</h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Select a real-life situation to practice your conversation skills
                  </p>
                  <Button
                    onClick={() => setShowCustomForm(true)}
                    variant="teal"
                    size="default"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Custom Scenario
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {predefinedScenarios.map((scenario) => (
                <Card
                  key={scenario.id}
                  hover
                  className="cursor-pointer transition-all"
                  onClick={() => handleScenarioSelect(scenario)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-xl bg-accent-teal/10 p-2 text-accent-teal flex items-center justify-center">
                          {scenario.icon}
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-lg">{scenario.title}</CardTitle>
                          <CardDescription className="mt-1">
                            {scenario.description}
                          </CardDescription>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          scenario.difficulty === 'beginner' ? 'text-accent-green bg-accent-green/10 border-accent-green/20' :
                          scenario.difficulty === 'intermediate' ? 'text-yellow-600 bg-yellow-600/10 border-yellow-600/20' :
                          'text-red-600 bg-red-600/10 border-red-600/20'
                        }`}
                      >
                        {scenario.difficulty}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{scenario.category}</span>
                      <span className="text-muted-foreground">
                        {scenario.vocabulary.length} key words
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <Card variant="highlighted" className="border-accent-teal/20 bg-accent-teal/5">
            <CardHeader>
              <CardTitle>Create Custom Roleplay Scenario</CardTitle>
              <CardDescription>
                Design your own conversation practice scenario
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Scenario Title</label>
                <Input
                  placeholder="e.g., Booking a Hotel Room"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Input
                  placeholder="e.g., Practice making hotel reservations and asking about amenities"
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <label className="text-sm font-medium">AI Character Instructions</label>
                <Textarea
                  placeholder="e.g., You are a hotel receptionist. Help the guest book a room, discuss prices, amenities, and check-in/out times. Be professional and helpful."
                  value={customSystemPrompt}
                  onChange={(e) => setCustomSystemPrompt(e.target.value)}
                  className="mt-1 rounded-xl"
                  rows={4}
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowCustomForm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCustomScenario}
                  disabled={!customTitle || !customDescription || !customSystemPrompt}
                  className="flex-1"
                  variant="default"
                >
                  Start Custom Roleplay
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
