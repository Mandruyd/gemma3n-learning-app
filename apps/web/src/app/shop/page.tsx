'use client';

import { useUserProgressStore } from "@/store/user-progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card-el";
import { Button } from "@/components/ui/button-el";
import { Badge } from "@/components/ui/badge";
import { 
    Gem, ShoppingBag, CheckCircle, XCircle, Clock, Shield, Sparkles, 
    ArrowLeft, Zap, Star, History, Timer, Gift, ChevronLeft 
} from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import type { ShopItemWithMetadata } from "@/lib/services/shop-db";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { getShopItemIconName, getShopItemColor, mapIconName } from '@repo/utils';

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

export default function ShopPage() {
    const router = useRouter();
    const gems = useUserProgressStore((state) => state.gems);
    const activeBoostMultiplier = useUserProgressStore((state) => state.activeBoostMultiplier);
    const boostEndTime = useUserProgressStore((state) => state.boostEndTime);
    
    const [shopItems, setShopItems] = useState<ShopItemWithMetadata[]>([]);
    const [loading, setLoading] = useState(true);
    const [purchasing, setPurchasing] = useState<string | null>(null);
    const [purchaseStatus, setPurchaseStatus] = useState<{ [key: string]: 'success' | 'error' | null }>({});
    const [error, setError] = useState<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');

    // Load shop items from API
    useEffect(() => {
        fetchShopItems();
    }, []);

    const fetchShopItems = async () => {
        try {
            const response = await fetch('/api/shop/items');
            if (!response.ok) throw new Error('Failed to load shop items');
            const data = await response.json();
            setShopItems(data.data.items);
        } catch (error) {
            console.error('Error loading shop items:', error);
            setError('Failed to load shop items');
        } finally {
            setLoading(false);
        }
    };

    const handlePurchase = async (item: ShopItemWithMetadata) => {
        if (purchasing) return;
        
        setPurchasing(item.id);
        try {
            const response = await fetch('/api/shop/purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ itemId: item.id })
            });

            const data = await response.json();
            
            if (response.ok) {
                setPurchaseStatus(prev => ({ ...prev, [item.id]: 'success' }));
                // Refresh the page to update local state
                window.location.reload();
            } else {
                setPurchaseStatus(prev => ({ ...prev, [item.id]: 'error' }));
            }
        } catch (error) {
            console.error('Purchase error:', error);
            setPurchaseStatus(prev => ({ ...prev, [item.id]: 'error' }));
        } finally {
            setPurchasing(null);
            setTimeout(() => setPurchaseStatus(prev => ({ ...prev, [item.id]: null })), 3000);
        }
    };

    const formatTimeRemaining = (endTime: number) => {
        const remaining = endTime - Date.now();
        if (remaining <= 0) return null;
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    // Create icon mapping for shop items
    const iconLibrary = { Zap, Shield, Sparkles, Star, Gift };
    
    const getItemIcon = (itemType: string) => {
        const iconName = getShopItemIconName(itemType);
        const IconComponent = mapIconName(iconName, iconLibrary, Gift);
        return <IconComponent className="h-6 w-6" />;
    };

    const getItemColor = getShopItemColor;

    const categorizedItems = {
        'power-ups': shopItems.filter(item => item.itemType === 'boost' || item.itemType === 'skip'),
        'cosmetics': shopItems.filter(item => item.itemType === 'cosmetic'),
        'premium': shopItems.filter(item => item.itemType === 'premium')
    };

    // Get displayed items based on selected category
    const displayedItems = selectedCategory === 'all' 
        ? shopItems 
        : categorizedItems[selectedCategory as keyof typeof categorizedItems] || [];

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col items-center gap-4"
                >
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-accent-teal to-accent-green animate-pulse" />
                    <p className="text-muted-foreground animate-pulse">Loading shop...</p>
                </motion.div>
            </div>
        );
    }

    return (
        <motion.div
            className="min-h-screen bg-background"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
        >
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-lg bg-background/80 border-b">
                <div className="container mx-auto max-w-6xl px-4 py-4">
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
                                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-accent-teal/20 to-accent-green/20 flex items-center justify-center">
                                    <ShoppingBag className="h-6 w-6 text-accent-teal" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold">Shop</h1>
                                    {activeBoostMultiplier > 1 && boostEndTime && (
                                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                                            <Timer className="h-3 w-3" />
                                            Boost active: {formatTimeRemaining(boostEndTime)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                            <Button
                                variant="outline"
                                size="sm"
                                className="hidden sm:flex items-center gap-2"
                                onClick={() => router.push('/profile')}
                            >
                                <History className="h-4 w-4" />
                                Purchase History
                            </Button>
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="flex items-center gap-1.5 px-4 py-2 bg-accent-teal/10 rounded-full border border-accent-teal/20"
                            >
                                <Gem className="h-5 w-5 text-accent-teal" />
                                <span className="font-bold text-lg">
                                    <AnimatedNumber value={gems} />
                                </span>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto max-w-6xl px-4 py-8">
                {error ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <Card hover className="text-center py-12">
                            <CardContent>
                                <p className="text-muted-foreground mb-4">{error}</p>
                                <Button variant="teal" onClick={fetchShopItems}>
                                    Try Again
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                ) : (
                    <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                    >
                        {/* Category Selection */}
                        <motion.div variants={item} className="flex flex-wrap justify-center gap-2 mb-8">
                            {[
                                { value: 'all', label: 'All Items', icon: <ShoppingBag className="h-4 w-4" /> },
                                { value: 'power-ups', label: 'Power-ups', icon: <Zap className="h-4 w-4" /> },
                                { value: 'cosmetics', label: 'Cosmetics', icon: <Sparkles className="h-4 w-4" /> },
                                { value: 'premium', label: 'Premium', icon: <Star className="h-4 w-4" /> }
                            ].map((category) => (
                                <Button
                                    key={category.value}
                                    variant={selectedCategory === category.value ? 'teal' : 'outline'}
                                    onClick={() => setSelectedCategory(category.value)}
                                    className="min-w-[120px]"
                                >
                                    {category.icon}
                                    {category.label}
                                </Button>
                            ))}
                        </motion.div>

                        {/* Items Grid */}
                        <motion.div 
                            variants={container}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                        >
                            <AnimatePresence mode="popLayout">
                                {displayedItems.map((shopItem: ShopItemWithMetadata, index: number) => (
                                    <motion.div
                                        key={shopItem.id}
                                        layout
                                        variants={item}
                                        initial="hidden"
                                        animate="show"
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.3, delay: index * 0.05 }}
                                    >
                                        <Card 
                                            hover 
                                            className={cn(
                                                "h-full flex flex-col",
                                                purchaseStatus[shopItem.id] === 'success' && "ring-2 ring-green-500",
                                                purchaseStatus[shopItem.id] === 'error' && "ring-2 ring-destructive"
                                            )}
                                        >
                                            <CardHeader>
                                                <div className="flex items-start justify-between mb-3">
                                                    <motion.div 
                                                        className={cn(
                                                            "p-3 rounded-xl",
                                                            getItemColor(shopItem.itemType)
                                                        )}
                                                        whileHover={{ scale: 1.1, rotate: 5 }}
                                                        whileTap={{ scale: 0.9 }}
                                                    >
                                                        {getItemIcon(shopItem.itemType)}
                                                    </motion.div>
                                                    {shopItem.metadata?.isNew && (
                                                        <Badge variant="secondary" className="bg-accent-teal text-white">
                                                            New
                                                        </Badge>
                                                    )}
                                                </div>
                                                <CardTitle className="text-xl">{shopItem.name}</CardTitle>
                                                <CardDescription className="text-sm">
                                                    {shopItem.description}
                                                </CardDescription>
                                            </CardHeader>
                                            
                                            <CardContent className="flex-1">
                                                {shopItem.metadata?.features && (
                                                    <ul className="text-sm text-muted-foreground space-y-2">
                                                        {(shopItem.metadata.features as string[]).map((feature, i) => (
                                                            <motion.li 
                                                                key={i} 
                                                                className="flex items-center gap-2"
                                                                initial={{ opacity: 0, x: -10 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                transition={{ delay: 0.1 * i }}
                                                            >
                                                                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                                                                {feature}
                                                            </motion.li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </CardContent>
                                            
                                            <CardFooter className="pt-4 border-t">
                                                <div className="w-full space-y-3">
                                                    <div className="flex justify-between items-center">
                                                        <div className="flex items-center gap-2">
                                                            <Gem className="h-5 w-5 text-accent-teal" />
                                                            <span className="font-bold text-xl">
                                                                <AnimatedNumber value={shopItem.price} />
                                                            </span>
                                                        </div>
                                                        {shopItem.metadata?.originalPrice && (
                                                            <div className="text-right">
                                                                <span className="text-sm text-muted-foreground line-through">
                                                                    {shopItem.metadata.originalPrice}
                                                                </span>
                                                                <Badge variant="destructive" className="ml-2">
                                                                    Sale
                                                                </Badge>
                                                            </div>
                                                        )}
                                                    </div>
                                                    
                                                    <Button
                                                        className="w-full"
                                                        onClick={() => handlePurchase(shopItem)}
                                                        disabled={
                                                            gems < shopItem.price || 
                                                            purchasing === shopItem.id ||
                                                            !!purchaseStatus[shopItem.id]
                                                        }
                                                        variant={
                                                            purchaseStatus[shopItem.id] === 'success' ? 'green' : 
                                                            purchaseStatus[shopItem.id] === 'error' ? 'destructive' : 
                                                            gems < shopItem.price ? 'outline' : 'teal'
                                                        }
                                                    >
                                                        {purchasing === shopItem.id ? (
                                                            <motion.div 
                                                                className="h-4 w-4 rounded-full border-2 border-current border-t-transparent"
                                                                animate={{ rotate: 360 }}
                                                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                            />
                                                        ) : purchaseStatus[shopItem.id] === 'success' ? (
                                                            <>
                                                                <CheckCircle className="h-4 w-4 mr-2" />
                                                                Purchased!
                                                            </>
                                                        ) : purchaseStatus[shopItem.id] === 'error' ? (
                                                            <>
                                                                <XCircle className="h-4 w-4 mr-2" />
                                                                Failed
                                                            </>
                                                        ) : gems < shopItem.price ? (
                                                            <>
                                                                <XCircle className="h-4 w-4 mr-2" />
                                                                Not Enough Gems
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShoppingBag className="h-4 w-4 mr-2" />
                                                                Purchase
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            </CardFooter>
                                        </Card>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </motion.div>
                        
                        {displayedItems.length === 0 && (
                            <motion.div variants={item}>
                                <Card hover className="text-center py-12 mt-8">
                                    <CardContent>
                                        <div className="h-16 w-16 rounded-2xl bg-muted mx-auto mb-4 flex items-center justify-center">
                                            <ShoppingBag className="h-8 w-8 text-muted-foreground" />
                                        </div>
                                        <p className="text-muted-foreground">
                                            No items available in this category yet.
                                        </p>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        )}

                        {/* Earn More Gems CTA */}
                        <motion.div variants={item} className="mt-12">
                            <Card 
                                hover 
                                className="bg-gradient-to-r from-accent-teal/10 to-accent-green/10 border-accent-teal/20"
                            >
                                <CardContent className="text-center py-8">
                                    <h3 className="text-xl font-bold mb-2">Need More Gems?</h3>
                                    <p className="text-muted-foreground mb-4">
                                        Complete lessons and daily quests to earn more gems!
                                    </p>
                                    <div className="flex gap-3 justify-center">
                                        <Button variant="teal" onClick={() => router.push('/')}>
                                            <Star className="h-4 w-4 mr-2" />
                                            Start Learning
                                        </Button>
                                        <Button variant="outline" onClick={() => router.push('/practice')}>
                                            <Sparkles className="h-4 w-4 mr-2" />
                                            Practice
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </motion.div>
                )}
            </main>
        </motion.div>
    );
}
