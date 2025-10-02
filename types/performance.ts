// types/performance.ts
export type PerformanceReview = {
  id: string
  employee_id: string
  employee: {
    first_name: string
    last_name: string
    position?: { title: string }
    department?: { name: string }
  }
  review_period: string
  overall_score: number
  status: 'draft' | 'in_progress' | 'completed'
  reviewer: {
    first_name: string
    last_name: string
  }
  updated_at: string
}

export type Goal = {
  id: string
  employee_id: string
  title: string
  description: string | null
  due_date: string
  progress: number
  status: 'not_started' | 'in_progress' | 'completed' | 'exceeded'
  created_at: string
  updated_at: string
}

export type EmployeeSkill = {
  id: string
  employee_id: string
  skill_id: string
  level: number
  target_level: number
  created_at: string
  updated_at: string
  skill: {
    name: string
    category: string
  }
}