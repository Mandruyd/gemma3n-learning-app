"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-el"
import { Button } from "@/components/ui/button-el"
import { useCurrentUser, useUserDisplay } from "@/hooks/use-current-user"
import { useUserProgressStore } from "@/store/user-progress"
import { User, RefreshCw, Plus, Minus } from "lucide-react"
import { motion } from "framer-motion"

export default function AnonymousUserTestPage() {
  const [mounted, setMounted] = useState(false)
  const currentUser = useCurrentUser()
  const userDisplay = useUserDisplay()
  const { totalXP, gems, addXP, addGems } = useUserProgressStore()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div>Loading...</div>
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-3xl font-bold mb-2">Anonymous User Demo</h1>
          <p className="text-muted-foreground">
            Test the large user ID generation for anonymous users
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* User Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Current User
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {currentUser ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                      {userDisplay.initials}
                    </div>
                    <div>
                      <p className="font-medium">{currentUser.displayName}</p>
                      <p className="text-sm text-muted-foreground">
                        {currentUser.isAnonymous ? 'Anonymous User' : 'Authenticated User'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">User ID:</span>
                      <code className="bg-muted px-2 py-1 rounded text-xs">
                        {currentUser.isAnonymous 
                          ? `${currentUser.id.slice(0, 8)}...${currentUser.id.slice(-4)}`
                          : currentUser.id.slice(0, 8) + '...'
                        }
                      </code>
                    </div>
                    
                    {currentUser.isAnonymous && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Full ID:</span>
                          <code className="bg-muted px-2 py-1 rounded text-xs">
                            {currentUser.id}
                          </code>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">ID Length:</span>
                          <span>{currentUser.id.length} digits</span>
                        </div>
                      </>
                    )}

                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Created:</span>
                      <span>{new Date(currentUser.createdAt).toLocaleDateString()}</span>
                    </div>

                    {currentUser.email && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Email:</span>
                        <span>{currentUser.email}</span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground">No user loaded</p>
              )}
            </CardContent>
          </Card>

          {/* Progress Demo */}
          <Card>
            <CardHeader>
              <CardTitle>Progress Test</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{totalXP}</p>
                  <p className="text-sm text-muted-foreground">XP</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-yellow-600">{gems}</p>
                  <p className="text-sm text-muted-foreground">Gems</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addXP(10, 'quest')}
                    className="flex-1"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add 10 XP
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addGems(5)}
                    className="flex-1"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add 5 Gems
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  {currentUser?.isAnonymous 
                    ? 'Progress saved to local storage'
                    : 'Progress saved to database'
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* User Type Info */}
        <Card>
          <CardHeader>
            <CardTitle>Anonymous User System</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-medium mb-2">How it works:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Large 16-digit IDs for anonymous users</li>
                  <li>• First 10 digits: timestamp for uniqueness</li>
                  <li>• Last 6 digits: random number</li>
                  <li>• Progress stored locally until sign-up</li>
                  <li>• Data migrates to database on authentication</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium mb-2">Benefits:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Immediate app usage without sign-up</li>
                  <li>• Unique user identification</li>
                  <li>• Seamless data migration</li>
                  <li>• Privacy-friendly approach</li>
                  <li>• Lower barrier to entry</li>
                </ul>
              </div>
            </div>

            {currentUser?.isAnonymous && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm">
                  <strong>You're using an anonymous account!</strong> Your progress is being saved locally. 
                  Sign up to save your progress across devices and unlock more features.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Refresh Data */}
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Page
          </Button>
        </div>
      </div>
    </div>
  )
}
