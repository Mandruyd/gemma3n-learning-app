"use client"

import { motion } from "framer-motion"
import { Check } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button-el"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  PopularBadge,
  PriceDisplay,
  PriceAmount,
  PriceCurrency,
  PricePeriod,
} from "@/components/ui/card-el"

const plans = [
  {
    name: "Free",
    description: "For individuals who want to try out the most advanced AI audio",
    price: 0,
    credits: "10k credits/month",
    features: [
      "Text to Speech",
      "Speech to Text", 
      "Conversational AI",
      "Studio",
      "Automated Dubbing",
      "API access"
    ],
    cta: "Get Started",
    variant: "outline" as const,
  },
  {
    name: "Starter",
    description: "For hobbyists creating projects with AI audio",
    price: 1,
    credits: "30k credits/month",
    discount: "FIRST MONTH 50% OFF",
    features: [
      "Everything in free, plus",
      "Commercial license",
      "Instant Voice Cloning",
      "20 projects in Studio",
      "Dubbing Studio"
    ],
    cta: "Get Started",
    variant: "outline" as const,
  },
  {
    name: "Creator",
    description: "For creators making premium content for global audiences",
    price: 11,
    credits: "100k credits/month",
    discount: "FIRST MONTH 50% OFF",
    features: [
      "Everything in Starter, plus",
      "Professional Voice Cloning",
      "Usage based billing for additional credits",
      "Higher quality audio 192 kbps"
    ],
    popular: true,
    cta: "Get Started",
    variant: "default" as const,
  },
  {
    name: "Pro",
    description: "For creators ramping up their content production",
    price: 99,
    credits: "500k credits/month",
    features: [
      "Everything in Creator, plus",
      "44.1kHz PCM audio output via API"
    ],
    cta: "Get Started",
    variant: "outline" as const,
  }
]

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

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <span className="text-white font-bold">L</span>
            </div>
            <span className="font-semibold">LearningApp</span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link href="/" className="text-sm font-medium hover:text-primary">
              Home
            </Link>
            <Link href="/pricing" className="text-sm font-medium text-primary">
              Pricing
            </Link>
            <Button variant="default" size="sm">
              Sign In
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="container mx-auto px-4"
        >
          <h1 className="text-5xl font-bold tracking-tight mb-4">
            Pricing
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Plans built for creators and businesses of all sizes
          </p>
          
          {/* Billing Toggle */}
          <div className="inline-flex items-center gap-1 p-1 bg-secondary rounded-full">
            <button className="px-4 py-2 min-h-[40px] rounded-full bg-primary text-primary-foreground text-sm font-medium">
              Annual Billing
            </button>
            <button className="px-4 py-2 min-h-[40px] rounded-full text-sm font-medium">
              Monthly
            </button>
          </div>
          <p className="mt-2 text-sm">
            <span className="text-accent-green font-semibold">2 MONTHS FREE</span>
          </p>
        </motion.div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {plans.map((plan) => (
              <motion.div key={plan.name} variants={item}>
                <Card
                  variant={plan.popular ? "highlighted" : "default"}
                  className="h-full flex flex-col relative"
                >
                  {plan.popular && (
                    <PopularBadge>MOST POPULAR</PopularBadge>
                  )}
                  
                  <CardHeader>
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <CardDescription className="text-sm">
                      {plan.description}
                    </CardDescription>
                    <div className="mt-2 text-xs font-semibold">
                      {plan.credits}
                    </div>
                  </CardHeader>
                  
                  <CardContent className="flex-1">
                    {plan.discount && (
                      <p className="text-xs font-semibold text-accent-green mb-2">
                        {plan.discount}
                      </p>
                    )}
                    
                    <PriceDisplay className="mb-6">
                      <PriceCurrency>$</PriceCurrency>
                      <PriceAmount>{plan.price}</PriceAmount>
                      <PricePeriod>per month</PricePeriod>
                    </PriceDisplay>
                    
                    <Button
                      variant={plan.variant}
                      className="w-full mb-6"
                    >
                      {plan.cta}
                    </Button>
                    
                    <ul className="space-y-3">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-accent-green shrink-0 mt-0.5" />
                          <span className={plan.popular ? "text-primary-foreground" : ""}>
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  
                  <CardFooter className="pt-4 border-t">
                    <button className="text-xs font-medium hover:underline">
                      View more
                    </button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Business Section */}
      <section className="py-20 border-t">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h2 className="text-4xl font-bold mb-4">
              Bringing businesses to life with ultra realistic voices
            </h2>
            <p className="text-xl text-muted-foreground mb-8">
              For startups and publishers
            </p>
            
            <div className="grid md:grid-cols-2 gap-8 mt-12">
              <Card hover>
                <CardHeader>
                  <CardTitle>Scale</CardTitle>
                  <CardDescription>For startups and publishers</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm mb-4">2M credits/month + 3 seats</p>
                  <PriceDisplay>
                    <PriceCurrency>$</PriceCurrency>
                    <PriceAmount>330</PriceAmount>
                    <PricePeriod>per month</PricePeriod>
                  </PriceDisplay>
                </CardContent>
              </Card>
              
              <Card hover>
                <CardHeader>
                  <CardTitle>Business</CardTitle>
                  <CardDescription>For rapidly scaling startups and publishers</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm mb-4">11M credits/month + 5 seats</p>
                  <PriceDisplay>
                    <PriceCurrency>$</PriceCurrency>
                    <PriceAmount>1,320</PriceAmount>
                    <PricePeriod>per month</PricePeriod>
                  </PriceDisplay>
                </CardContent>
              </Card>
            </div>
            
            <Card variant="highlighted" className="mt-8 text-left">
              <CardHeader>
                <CardTitle>Enterprise</CardTitle>
                <CardDescription>
                  For enterprises that need volume based discounts and custom terms.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-medium mb-4">
                  Custom number of credits and seats
                </p>
                <Button variant="outline" className="bg-white text-black hover:bg-gray-100">
                  Custom pricing
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
