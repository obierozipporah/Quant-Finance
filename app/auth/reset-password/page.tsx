import ResetPasswordForm from '../../../components/auth/ResetPasswordForm'
import Link from 'next/link'
import { Logo } from '@/components/logo'

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Main header with logo */}
        <div className="flex justify-center">
          <Link
            href="#"
            aria-label="home"
            className="flex items-center space-x-2"
          >
            <Logo />
          </Link>
        </div>
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Reset Your Password
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Enter your new password below
          </p>
        </div>
        <ResetPasswordForm />
      </div>
    </div>
  )
}