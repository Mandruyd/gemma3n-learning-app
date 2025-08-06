'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button-el';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card-el';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, BookOpen, MessageSquare, UtensilsCrossed, Search, CheckCircle, Star, Trash2, Library, Filter, Calendar, Clock, Hash, Volume2, Heart, Tag, Globe, BarChart, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSavedContent } from '@/hooks/use-saved-content-query';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { 
  SavedContent, 
  ContentType, 
  CONTENT_TYPES,
  isStoryContent,
  isConversationContent,
  ConversationContent,
  StoryContent
} from '@/types/saved-content';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { AudioPlayer } from '@/components/ui/audio-player';

const contentTypeConfig = {
  story: {
    icon: BookOpen,
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-600/10',
    label: 'Story'
  },
  conversation: {
    icon: MessageSquare,
    color: 'text-accent-teal',
    bgColor: 'bg-accent-teal/10',
    label: 'Conversation'
  },
  recipe: {
    icon: UtensilsCrossed,
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-600/10',
    label: 'Recipe'
  },
  mystery: {
    icon: Search,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-600/10',
    label: 'Mystery'
  },
  grammar: {
    icon: CheckCircle,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-600/10',
    label: 'Grammar'
  }
};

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

export default function SavedContentPage() {
  const [selectedType, setSelectedType] = useState<ContentType | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedContent, setSelectedContent] = useState<SavedContent | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Use the TanStack Query hook with optional content type filter
  const { 
    savedContent, 
    isLoading, 
    deleteContent, 
    toggleFavorite,
    isDeleting 
  } = useSavedContent(selectedType || undefined);

  const filteredContent = savedContent.filter(content => {
    if (selectedType && content.contentType !== selectedType) return false;
    if (showFavoritesOnly && !content.isFavorite) return false;
    return true;
  });


  const getContentPreview = (content: SavedContent) => {
    if (content.contentType === 'story' && isStoryContent(content.content)) {
      // Story content is stored as an array of paragraphs
      const paragraphs = content.content.content;
      if (Array.isArray(paragraphs) && paragraphs.length > 0) {
        // Get the first paragraph and truncate it
        const firstParagraph = paragraphs[0];
        return firstParagraph.length > 100 
          ? firstParagraph.substring(0, 100) + '...' 
          : firstParagraph;
      }
      return 'No preview available';
    } else if (content.contentType === 'conversation' && isConversationContent(content.content)) {
      const messages = content.content.messages || [];
      const firstUserMessage = messages.find((m: any) => m.role === 'user');
      return firstUserMessage?.content || 'No preview available';
    }
    return 'No preview available';
  };

  const handleDelete = (id: string) => {
    setDeletingId(id);
    deleteContent(id);
    // The mutation will handle the loading state
    setTimeout(() => setDeletingId(null), 500);
  };

  const handleViewContent = (content: any) => {
    setSelectedContent(content);
  };

  const renderContentDetails = () => {
    if (!selectedContent) return null;

    switch (selectedContent.contentType) {
      case 'story':
        if (!isStoryContent(selectedContent.content)) {
          return <p className="text-muted-foreground">Invalid story content</p>;
        }
        
        const storyContent = selectedContent.content;
        const paragraphs = storyContent.content;
        
        return (
          <div className="space-y-4">
            {paragraphs && Array.isArray(paragraphs) ? (
              <div className="prose dark:prose-invert max-w-none">
                {paragraphs.map((paragraph: string, idx: number) => (
                  <p key={idx} className="mb-4 text-base leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No story content available</p>
            )}
            {'questions' in storyContent && storyContent.questions && storyContent.questions.length > 0 && (
              <div className="space-y-3 pt-4 border-t">
                <h4 className="font-semibold">Comprehension Questions</h4>
                {storyContent.questions.map((q: any, idx: number) => (
                  <div key={idx} className="space-y-1">
                    <p className="text-sm font-medium">{idx + 1}. {q.question}</p>
                    <p className="text-sm text-muted-foreground">Answer: {q.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'conversation':
        if (!isConversationContent(selectedContent.content)) {
          return <p className="text-muted-foreground">Invalid conversation content</p>;
        }
        
        const conversationContent = selectedContent.content;
        
        return (
          <div className="space-y-3">
            {conversationContent.messages?.map((msg: any, idx: number) => (
              <div
                key={idx}
                className={`p-3 rounded-lg ${
                  msg.role === 'user' 
                    ? 'bg-primary/10 ml-8' 
                    : 'bg-muted mr-8'
                }`}
              >
                <p className="text-xs font-medium mb-1">
                  {msg.role === 'user' ? 'You' : 'AI'}
                </p>
                <p className="text-sm">{msg.content}</p>
                {msg.translation && (
                  <p className="text-xs text-muted-foreground mt-1 italic">
                    {msg.translation}
                  </p>
                )}
              </div>
            ))}
            {'feedback' in conversationContent && conversationContent.feedback && (
              <div className="mt-4 p-3 bg-green-500/10 rounded-lg">
                <p className="text-sm font-medium text-green-700 dark:text-green-400">
                  Feedback
                </p>
                <p className="text-sm mt-1">{conversationContent.feedback}</p>
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className="prose dark:prose-invert max-w-none">
            <pre className="whitespace-pre-wrap">
              {JSON.stringify(selectedContent.content, null, 2)}
            </pre>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background backdrop-blur-md border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/profile">
              <Button variant="ghost" size="icon" className="rounded-full min-h-[44px] min-w-[44px] sm:h-9 sm:w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">My Library</h1>
              <p className="text-sm text-muted-foreground hidden sm:block">
                {savedContent.length} saved {savedContent.length === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className="hidden sm:flex"
            >
              <Star className="h-4 w-4 mr-1" />
              Favorites
            </Button>
            {selectedType && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedType(null)}
              >
                Clear filter
              </Button>
            )}
          </div>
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
            Your Personal Learning Library
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            All your saved stories, conversations, and practice materials in one place
          </p>
        </motion.section>

        {/* Filter Pills */}
        {savedContent.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-wrap gap-2 justify-center mb-8"
          >
            {Object.entries(contentTypeConfig).map(([type, config]) => {
              const count = savedContent.filter(c => c.contentType === type).length;
              if (count === 0) return null;
              
              return (
                <Button
                  key={type}
                  variant={selectedType === type ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedType(selectedType === type ? null : type as ContentType)}
                  className="rounded-full"
                >
                  <config.icon className="h-3 w-3 mr-1" />
                  {config.label} ({count})
                </Button>
              );
            })}
          </motion.div>
        )}

        {/* Content Grid */}
        {!isLoading && filteredContent.length > 0 ? (
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
          >
            {filteredContent.map((content) => {
              const config = contentTypeConfig[content.contentType as keyof typeof contentTypeConfig] || contentTypeConfig.story;
              const Icon = config.icon;
              
              return (
                <motion.div key={content.id} variants={item}>
                  <Card 
                    hover 
                    className="h-full cursor-pointer relative group"
                    onClick={() => handleViewContent(content)}
                  >
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className={`h-12 w-12 rounded-xl ${config.bgColor} flex items-center justify-center transition-transform group-hover:scale-110`}>
                          <Icon className={`h-6 w-6 ${config.color}`} />
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(content.id);
                            }}
                          >
                            <Star 
                              className={`h-4 w-4 ${
                                content.isFavorite 
                                  ? 'fill-yellow-500 text-yellow-500' 
                                  : 'text-muted-foreground'
                              }`} 
                            />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(content.id);
                            }}
                            disabled={deletingId === content.id}
                          >
                            {deletingId === content.id ? (
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                              >
                                <Clock className="h-4 w-4" />
                              </motion.div>
                            ) : (
                              <Trash2 className="h-4 w-4 text-destructive" />
                            )}
                          </Button>
                        </div>
                      </div>
                      <CardTitle className="text-lg line-clamp-2">
                        {content.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
                        {getContentPreview(content)}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(content.createdAt), 'MMM d')}
                        </div>
                        {content.tags && content.tags.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Hash className="h-3 w-3" />
                            {content.tags.length}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        ) : isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <div className="inline-flex items-center justify-center h-24 w-24 rounded-full bg-muted mb-6">
              <Library className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">
              {showFavoritesOnly ? 'No favorites yet' : 'Start building your library!'}
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              {showFavoritesOnly 
                ? 'Mark content as favorite to see it here'
                : 'Save stories, conversations, and practice materials to review them anytime'
              }
            </p>
            <Link href="/practice">
              <Button>
                Explore Practice Features
              </Button>
            </Link>
          </motion.div>
        )}

        {/* Tips Section */}
        {savedContent.length > 0 && (
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-12 text-center"
          >
            <Card className="border-accent-teal/20 bg-accent-teal/5 max-w-2xl mx-auto">
              <CardContent className="p-6 text-center">
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-accent-teal/10 mb-4">
                  <Library className="h-6 w-6 text-accent-teal" />
                </div>
                <h3 className="font-semibold mb-2">Pro Tip</h3>
                <p className="text-sm text-muted-foreground">
                  Use the star icon to mark your favorite content for quick access. 
                  Your saved content is perfect for reviewing what you've learned!
                </p>
              </CardContent>
            </Card>
          </motion.section>
        )}
      </main>

      {/* Enhanced Content Detail Drawer */}
      <Drawer open={!!selectedContent} onOpenChange={() => setSelectedContent(null)}>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {selectedContent && (() => {
                  const config = contentTypeConfig[selectedContent.contentType as keyof typeof contentTypeConfig] || contentTypeConfig.story;
                  const Icon = config.icon;
                  return (
                    <>
                      <div className={`h-10 w-10 rounded-xl ${config.bgColor} flex items-center justify-center`}>
                        <Icon className={`h-5 w-5 ${config.color}`} />
                      </div>
                      <div>
                        <DrawerTitle className="text-xl">{selectedContent.title}</DrawerTitle>
                        <DrawerDescription className="mt-1">
                          Saved on {format(new Date(selectedContent.createdAt), 'MMMM d, yyyy')}
                        </DrawerDescription>
                      </div>
                    </>
                  );
                })()}
              </div>
              <div className="flex items-center gap-2">
                {selectedContent && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleFavorite(selectedContent.id)}
                    >
                      <Heart 
                        className={`h-5 w-5 ${
                          selectedContent.isFavorite 
                            ? 'fill-red-500 text-red-500' 
                            : 'text-muted-foreground'
                        }`} 
                      />
                    </Button>
                    {selectedContent.audioUrls && Object.keys(selectedContent.audioUrls).length > 0 && (
                      <Badge variant="secondary" className="gap-1">
                        <Volume2 className="h-3 w-3" />
                        Audio
                      </Badge>
                    )}
                  </>
                )}
              </div>
            </div>
          </DrawerHeader>

          {/* Metadata Section */}
          {selectedContent && selectedContent.metadata && (
            <div className="px-6 py-3 border-y bg-muted/30">
              <div className="flex flex-wrap gap-4 text-sm">
                {'language' in selectedContent.metadata && (
                  <div className="flex items-center gap-1">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <span className="capitalize">{selectedContent.metadata.language}</span>
                  </div>
                )}
                {'difficulty' in selectedContent.metadata && (
                  <div className="flex items-center gap-1">
                    <BarChart className="h-4 w-4 text-muted-foreground" />
                    <span className="capitalize">{selectedContent.metadata.difficulty}</span>
                  </div>
                )}
                {selectedContent.tags && selectedContent.tags.length > 0 && (
                  <div className="flex items-center gap-1">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedContent.tags.join(', ')}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Audio Player Section */}
          {selectedContent && selectedContent.audioUrls && Object.keys(selectedContent.audioUrls).length > 0 && (
            <div className="px-6 py-4 border-b">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Volume2 className="h-4 w-4" />
                Audio Playback
              </h3>
              {Object.entries(selectedContent.audioUrls).map(([key, url]) => (
                <AudioPlayer
                  key={key}
                  src={url}
                  title={key === 'full' ? 'Full Content' : `Section: ${key}`}
                  className="mb-3 last:mb-0"
                />
              ))}
            </div>
          )}

          {/* Content Section */}
          <div className="px-6 py-4 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 300px)' }}>
            <div className="prose dark:prose-invert max-w-none">
              {renderContentDetails()}
            </div>
          </div>

          {/* Enhanced Footer */}
          <DrawerFooter className="pt-4 border-t">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                {selectedContent && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // TODO: Implement practice again functionality
                        toast.info('Practice again feature coming soon!');
                      }}
                    >
                      <Sparkles className="h-4 w-4 mr-1" />
                      Practice Again
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        handleDelete(selectedContent.id);
                        setSelectedContent(null);
                      }}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
              <DrawerClose asChild>
                <Button variant="outline">Close</Button>
              </DrawerClose>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
