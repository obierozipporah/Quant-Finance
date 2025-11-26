'use client'

import Link from 'next/link'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, ArrowLeft, LogIn } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect } from 'react'
import { toast } from 'sonner'

export default function AuthCodeErrorPage() {
  useTheme()

  useEffect(() => {
    // Show success toast when component mounts
    toast.success('Authentication Successful!', {
      description: 'Your identity has been verified and access has been granted.',
      duration: 4000,
    })
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Logo */}
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <Logo className="h-29 w-auto" />
          </div>
        </div>

        {/* Success Card */}
        <Card className="shadow-lg border-0 bg-card text-card-foreground">
          <CardHeader className="space-y-4 text-center">
            <div className="flex justify-center">
              <div className="rounded-full bg-green-100 p-3 dark:bg-green-900/20">
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
              Authentication Successful
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              Great! You have been successfully authenticated and can now proceed.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Success Features */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-sm text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Your identity has been verified</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Access granted to your account</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>You can now continue using the application</span>
              </div>
            </div>

            {/* Important Notice */}
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm text-amber-800 dark:text-amber-300 text-center font-medium">
                ⏳ KINDLY WAIT FOR HR TO LINK YOUR EMPLOYEE ACCOUNT
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button asChild className="w-full gap-2" size="lg">
                <Link href="/">
                  <ArrowLeft className="h-4 w-4" />
                  Back to main page
                </Link>
              </Button>

              <Button asChild variant="outline" className="w-full gap-2" size="lg">
                <Link href="/auth/signin">
                  <LogIn className="h-4 w-4" />
                  Back to Sign In
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>Need help? Contact support</p>
        </div>
      </div>
    </div>
  )
}
