type Employee = {
  id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  department_id: string | null;
  position_id: string | null;
  hire_date: string;
  employment_status: string | null;
  salary: number | null;
  photo_url: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  status: string | null;
  created_at: string | null;
  updated_at: string | null;
  national_id: string | null;
  gender: string | null;
  date_of_birth: string | null;
  kra_pin: string | null;
  nssf_no: string | null;
  shif_no: string | null;
};

type Department = {
  id: string;
  name: string;
  description?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  employees?: Employee[]; // If you include employees in your query
};

type LeaveData = {
  id: string;
  created_at: string;
  status: string;
  employees: {
    first_name: string;
    last_name: string;
  };
};



export type { Employee, Department, LeaveData };