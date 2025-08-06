"use client"

import Link from "next/link"
import { ArrowLeft, Check, Star } from "lucide-react"
import { Button } from "@/components/ui/button"

// Force dynamic rendering
export const dynamic = 'force-dynamic'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { motion } from "framer-motion"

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
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
}

export default function ReviewPage() {
  const vocabularyItems = [
    { italian: "Ciao", english: "Hello", mastered: true },
    { italian: "Grazie", english: "Thank you", mastered: true },
    { italian: "Per favore", english: "Please", mastered: false },
    { italian: "Buongiorno", english: "Good morning", mastered: true },
    { italian: "Buonasera", english: "Good evening", mastered: false },
    { italian: "Arrivederci", english: "Goodbye", mastered: false },
    { italian: "Sì", english: "Yes", mastered: true },
    { italian: "No", english: "No", mastered: true },
    { italian: "Scusa", english: "Sorry", mastered: false },
    { italian: "Prego", english: "You're welcome", mastered: false },
  ]

  return (
    <motion.div
      className="min-h-screen bg-background text-foreground"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="bg-background/80 backdrop-blur-sm p-4 border-b border-border sticky top-0 z-10">
        <div className="container mx-auto max-w-3xl">
          <div className="flex items-center">
            <Link href="/">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </motion.div>
            </Link>
            <motion.h1
              className="text-xl font-bold ml-4"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              Basics 1 - Review
            </motion.h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Your Progress</CardTitle>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 10 }}
                >
                  <Badge variant="secondary" className="flex items-center gap-1 px-3 py-1.5">
                    <Star className="h-4 w-4 text-amber-500" />
                    <span>6/10 Mastered</span>
                  </Badge>
                </motion.div>
              </div>
              <CardDescription>Review these words and phrases to strengthen your Italian vocabulary.</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/practice">
                <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                  <Button className="w-full" size="lg">
                    Practice Weak Words
                  </Button>
                </motion.div>
              </Link>
            </CardContent>
          </Card>
        </motion.div>

        <motion.h2
          className="text-lg font-bold mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Vocabulary
        </motion.h2>
        <motion.div className="grid gap-3" variants={container} initial="hidden" animate="show">
          {vocabularyItems.map((vocabItem, index) => (
            <motion.div key={index} variants={item}>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-lg">{vocabItem.italian}</p>
                      <p className="text-muted-foreground">{vocabItem.english}</p>
                    </div>
                    {vocabItem.mastered ? (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 10 }}
                      >
                        <Badge variant="outline" className="flex items-center gap-1 border-green-500 text-green-500">
                          <Check className="h-4 w-4" />
                          <span>Mastered</span>
                        </Badge>
                      </motion.div>
                    ) : (
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Button variant="outline" size="sm">
                          Practice
                        </Button>
                      </motion.div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </main>
    </motion.div>
  )
}
