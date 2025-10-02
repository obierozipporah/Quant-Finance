// utils/fetchEmployee.ts
"use client"

import { createClient } from "@/utils/supabase/client";

export async function fetchCurrentEmployee() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Get the current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Fetch the employee record
  const { data: employee, error } = await supabase
    .from('employees')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error) {
    console.error('Error fetching employee:', error);
    return null;
  }

  return employee;
}