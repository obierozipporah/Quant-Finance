'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { toast } from 'sonner';

// Initialize supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
 
);

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallbackRoute?: string;
  allowedRoles?: string[];
  loadingComponent?: React.ReactNode;
}

const AdminProtection: React.FC<ProtectedRouteProps> = ({
  children,
  fallbackRoute = '/',
  allowedRoles = ['admin', 'manager'],
  loadingComponent = <div className="flex items-center justify-center min-h-screen">Loading...</div>,
}) => {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    checkUserAuthorization();

    // Subscribe to auth state changes
    const { data: subscription } = supabase.auth.onAuthStateChange(() => {
      checkUserAuthorization();
    });

    return () => {
      subscription?.subscription?.unsubscribe();
    };
     
  }, []);

  const checkUserAuthorization = async () => {
    setIsAuthorized(null);

    // 1. Check if user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      handleUnauthorized('Please log in to access this page.', '/auth/signin');
      return;
    }

    // 2. Check if user is in public.users (admin/manager)
    const { data: adminUser, error: adminError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    // If found and role is allowed, grant access
    if (adminUser && allowedRoles.includes(adminUser.role)) {
      setIsAuthorized(true);
      return;
    }

    // If not found in users table (adminError.code === 'PGRST116' or adminUser is null), treat as employee
    if ((!adminUser && adminError && adminError.code === 'PGRST116') || (!adminUser && !adminError)) {
      handleUnauthorized('Access denied. Administrative privileges required.', fallbackRoute);
      return;
    }

    // If any other error (e.g. network/db error), show a generic error and redirect
    if (adminError && adminError.code !== 'PGRST116') {
      handleUnauthorized('Failed to verify user role. Please try again.', fallbackRoute);
      return;
    }

    // Fallback: deny access
    handleUnauthorized('Access denied. Administrative privileges required.', fallbackRoute);
  };

  const handleUnauthorized = (message: string, route: string) => {
    toast.error(message, {
      description: 'Redirecting...',
      duration: 3000,
    });
    setIsAuthorized(false);
    setTimeout(() => router.push(route), 1500);
  };

  if (isAuthorized === null) return <>{loadingComponent}</>;

  if (isAuthorized === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-md max-w-md">
          <div className="text-red-500 text-6xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h1>
          <p className="mb-4 text-gray-600">You do not have administrative privileges to access this page.</p>
          <p className="text-sm text-gray-500">Redirecting...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default AdminProtection;