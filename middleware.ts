import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Routes that admin users are allowed to access
const ADMIN_ALLOWED_ROUTES = [
  '/dashboard/admin',
  '/personal_info',
  '/admin',
  '/departments',
  '/employees/t2',
  '/org_structure',
  '/ind_perf',
  '/performance/t2',
  '/leave',
  '/attendance/t2',
  '/training',
  '/reports',
  '/deductions',
  '/chat',
  '/auth/signin',
  '/recruitment/application_portal',
  '/recruitment/application_tracking',
  '/recruitment/onboarding',
  '/recruitment/reports',
  '/gen_reports',
  '/ai_analytics',
  '/ai_analytics/t2'
]

// Routes that employees (non-admin users) are allowed to access
const EMPLOYEE_ALLOWED_ROUTES = [
  '/dashboard/emp',
  '/personal_info',
  '/ind_perf',
  '/leave',
  '/chat',
  '/auth/signin',
  '/recruitment/application_portal/t2'
]

// Routes that don't require authentication
const UNPROTECTED_ROUTES = [
  '/',
  '/auth/signin',
  '/auth/signup',
  '/auth/reset-password',
  '/auth/callback',
  '/auth/verify'
]

async function createSupabaseClient(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  return { supabase, response }
}

function isUnprotectedRoute(pathname: string): boolean {
  return UNPROTECTED_ROUTES.some(route => 
    pathname === route || pathname.startsWith(route)
  )
}

function isAdminAllowedRoute(pathname: string): boolean {
  return ADMIN_ALLOWED_ROUTES.some(route => 
    pathname === route || pathname.startsWith(route)
  )
}

function isEmployeeAllowedRoute(pathname: string): boolean {
  return EMPLOYEE_ALLOWED_ROUTES.some(route => 
    pathname === route || pathname.startsWith(route)
  )
}

async function getUserRole(supabase: any, userId: string) {
  try {
    // First check if user is admin/manager in users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single()

    // If user exists in users table and has admin/manager role
    if (userData && !userError && (userData.role === 'admin' || userData.role === 'manager')) {
      return 'admin'
    }

    // If not in users table or not admin/manager, check if they're an employee
    const { data: employeeData, error: employeeError } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', userId)
      .single()

    // If user exists in employees table
    if (employeeData && !employeeError) {
      return 'employee'
    }

    // User doesn't exist in either table
    return null
  } catch (error) {
    console.error('Error fetching user role:', error)
    return null
  }
}

export async function middleware(request: NextRequest) {
  const { supabase, response } = await createSupabaseClient(request)
  const pathname = request.nextUrl.pathname
  
  try {
    // Refresh session
    await supabase.auth.getSession()

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    // Handle unauthenticated users
    if (!user || authError) {
      // Allow access to unprotected routes
      if (isUnprotectedRoute(pathname)) {
        return response
      }
      
      // Redirect to sign in for protected routes
      return NextResponse.redirect(new URL('/auth/signin', request.url))
    }

    // Get user role
    const userRole = await getUserRole(supabase, user.id)

    // If user has no valid role, sign them out and redirect
    if (!userRole) {
      await supabase.auth.signOut()
      return NextResponse.redirect(new URL('/auth/signin', request.url))
    }

   

   
    // Handle route protection based on role
    if (!isUnprotectedRoute(pathname)) {
      if (userRole === 'admin') {
        // Admin users can only access admin allowed routes
        if (!isAdminAllowedRoute(pathname)) {
          return NextResponse.redirect(new URL('/dashboard/admin', request.url))
        }
        return response
      }

      if (userRole === 'employee') {
        // Employee users can only access employee allowed routes
        if (!isEmployeeAllowedRoute(pathname)) {
          // Redirect unauthorized employees back to their dashboard
          return NextResponse.redirect(new URL('/dashboard/emp', request.url))
        }
        return response
      }
    }

    return response
  } catch (error) {
    console.error('Middleware error:', error)
    // In case of critical error, redirect to signin
    return NextResponse.redirect(new URL('/auth/signin', request.url))
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

