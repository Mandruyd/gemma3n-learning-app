'use client';

import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { useUserProgressStore } from '@/store/user-progress';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@/lib/languages';
import { Badge } from '@/components/ui/badge';


export default function LanguageSelectPage() {
    const router = useRouter();
    const selectedLanguage = useUserProgressStore((state) => state.selectedLanguage);
    const setSelectedLanguage = useUserProgressStore((state) => state.setSelectedLanguage);

    const handleLanguageSelect = async (lang: LanguageCode) => {
        await setSelectedLanguage(lang);
        router.push('/');
    };

    // Filter to show only available languages
    const availableLanguages = SUPPORTED_LANGUAGES.filter(lang => lang.available);
    const comingSoonLanguages = SUPPORTED_LANGUAGES.filter(lang => !lang.available);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-muted/40 p-4"
        >
            <Card className="w-full max-w-2xl shadow-xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-center">Select Course Language</CardTitle>
                    <CardDescription className="text-center text-muted-foreground">
                        Choose the language you want to learn.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Available Languages */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        {availableLanguages.map((lang) => (
                            <motion.div 
                                key={lang.code}
                                whileHover={{ scale: 1.02 }} 
                                whileTap={{ scale: 0.98 }}
                            >
                                <Button
                                    variant={selectedLanguage === lang.code ? 'default' : 'outline'}
                                    className={cn(
                                        "w-full justify-between p-6 text-lg min-h-[60px] sm:min-h-[56px] h-auto",
                                        selectedLanguage === lang.code && 'ring-2 ring-primary ring-offset-2 ring-offset-background'
                                    )}
                                    onClick={() => handleLanguageSelect(lang.code as LanguageCode)}
                                >
                                    <span className="flex items-center gap-3">
                                        <span className="text-2xl">{lang.flag}</span>
                                        <div className="text-left">
                                            <div className="font-semibold">{lang.name}</div>
                                            <div className="text-sm text-muted-foreground">{lang.nativeName}</div>
                                        </div>
                                    </span>
                                    {selectedLanguage === lang.code && <Check className="h-5 w-5 text-primary-foreground ml-2" />}
                                </Button>
                            </motion.div>
                        ))}
                    </div>

                    {/* Coming Soon Languages */}
                    {comingSoonLanguages.length > 0 && (
                        <>
                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-background px-2 text-muted-foreground">Coming Soon</span>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 opacity-60">
                                {comingSoonLanguages.map((lang) => (
                                    <div 
                                        key={lang.code}
                                        className="relative"
                                    >
                                        <Button
                                            variant="outline"
                                            className="w-full justify-between p-6 text-lg min-h-[60px] sm:min-h-[56px] h-auto cursor-not-allowed"
                                            disabled
                                        >
                                            <span className="flex items-center gap-3">
                                                <span className="text-2xl grayscale">{lang.flag}</span>
                                                <div className="text-left">
                                                    <div className="font-semibold">{lang.name}</div>
                                                    <div className="text-sm text-muted-foreground">{lang.nativeName}</div>
                                                </div>
                                            </span>
                                            <Badge variant="secondary" className="ml-2">Soon</Badge>
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    <div className="pt-4 text-center thumb-zone">
                        <Button variant="ghost" className="min-h-[44px]" onClick={() => router.back()}>
                            Cancel
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}
