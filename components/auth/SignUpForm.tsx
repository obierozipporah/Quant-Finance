'use client'

import { useState } from 'react'
import { supabase } from '../../utils/supabase/client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Eye, EyeOff } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Logo } from '@/components/logo'

export default function SignUpForm() {
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const router = useRouter()

  // Function to check if email already exists
  const checkEmailExists = async (email: string): Promise<boolean> => {
    try {
      // Query the auth.users table to check if email exists
      const { data, error } = await supabase.rpc('check_email_exists', {
        email_to_check: email
      })
      
      if (error) {
        console.error('Error checking email:', error)
        // Fallback: try to sign in with the email to check existence
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password: 'dummy_password_for_check'
        })
        
        // If error message indicates user not found, email doesn't exist
        return !signInError?.message.includes('Invalid login credentials')
      }
      
      return data || false
    } catch (error) {
      console.error('Error in email check:', error)
      return false
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const confirmPassword = formData.get('confirmPassword') as string

    // Check if passwords match
    if (password !== confirmPassword) {
      toast.error('Passwords do not match', {
        description: 'Please make sure both password fields are identical.',
        action: {
          label: 'Fix',
          onClick: () => document.getElementById('confirmPassword')?.focus(),
        },
      })
      setLoading(false)
      return
    }

    try {
      // Check if email already exists
      const emailExists = await checkEmailExists(email)
      
      if (emailExists) {
        toast.error('The Email already exists', {
          description: 'Please use a different email address or try signing in instead.',
          action: {
            label: 'Sign In',
            onClick: () => router.push('/auth/signin'),
          },
        })
        setLoading(false)
        return
      }

      // Proceed with sign up if email doesn't exist
      const { error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          emailRedirectTo: `${location.origin}/auth/callback`,
        }
      })

      if (error) {
        // Handle specific error cases
        if (error.message.includes('User already registered')) {
          toast.error('The Email already exists', {
            description: 'Please use a different email address or try signing in instead.',
            action: {
              label: 'Sign In',
              onClick: () => router.push('/auth/signin'),
            },
          })
        } else {
          toast.error('Sign Up Failed', {
            description: error.message,
            action: {
              label: 'Retry',
              onClick: () => document.getElementById('email')?.focus(),
            },
          })
        }
        setLoading(false)
        return
      }

      toast.success('Check your email!', {
        description: 'We sent you a confirmation link to verify your account.',
      })
      router.push('/auth/signin')
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      toast.error('An unexpected error occurred', {
        description: 'Please try again later.',
      })
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex items-center justify-center min-h-screen px-4"
    >
      <Card className="w-full max-w-md">
        <motion.div
          whileHover={{ scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 400, damping: 10 }}
        >
          <CardHeader className="flex flex-col items-center space-y-4">
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400 }}
            >
              <Logo className="h-33 w-auto" />
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-bold text-center"
            >
              Create Your Account
            </motion.h1>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="your@email.com"
                  className="mt-1"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Label htmlFor="password">Password</Label>
                <div className="relative mt-1">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <div className="relative mt-1">
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? 'Creating Account...' : 'Sign Up'}
                </Button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="text-center text-sm text-muted-foreground"
              >
                Already have an account?{' '}
                <Link
                  href="/auth/signin"
                  className="font-medium text-primary hover:underline"
                >
                  Sign in
                </Link>
              </motion.div>
            </form>
          </CardContent>
        </motion.div>
      </Card>
    </motion.div>
  )
}
