/* eslint-disable @typescript-eslint/no-unused-vars */
'use client'
import AdminProtection from '@/prot/prot';
import PasswordProtection from '@/components/password/password';
import { useState, useEffect } from 'react'
import { supabase } from '@/utils/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Download, DollarSign, FileText, Plus, Search, Settings, TrendingUp, Users, Banknote, Trash2, Calendar as CalendarIcon, AlertTriangle } from 'lucide-react'
import { format, startOfMonth, endOfMonth, getDaysInMonth, differenceInCalendarDays } from 'date-fns'
import { toast } from 'sonner'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu'
import { ChevronDown } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

// 2025 Payroll Constants
const PAYROLL_CONSTANTS = {
  NSSF_TIER_I_LIMIT: 8000,
  NSSF_TIER_II_LIMIT: 72000,
  NSSF_RATE: 0.06,
  NSSF_MAX_CONTRIBUTION: 4320,
  SHIF_RATE: 0.0275,
  SHIF_MINIMUM: 300,
  PERSONAL_RELIEF: 2400,
  HOUSING_LEVY: 0.015,
  DEFAULT_DEDUCTION: 0,
  TAX_BRACKETS: [
    { min: 0, max: 24000, rate: 0.10 },
    { min: 24001, max: 32333, rate: 0.25 },
    { min: 32334, max: 500000, rate: 0.30 },
    { min: 500001, max: 800000, rate: 0.325 },
    { min: 800001, max: Infinity, rate: 0.35 }
  ],
}

interface Employee {
  id: string
  first_name: string
  last_name: string
  email: string
  salary: number
  employment_status: string
  department: { name: string } | null
  position: { title: string } | null
  kra_pin?: string
  bank_name?: string
  bank_branch?: string
  bank_account_number?: string
  nssf_no?: string
  shif_no?: string
  national_id?: string
  status: string
}

interface EmployeeExit {
  id: string
  employee_id: string
  exit_type: string
  reason_for_exit: string
  last_working_day: string
  handover_notes?: string
  additional_notes?: string
}

interface PayrollRecord {
  id: string
  employee_id: string
  pay_period_start: string
  pay_period_end: string
  basic_salary: number
  allowances: number
  benefits: number
  deductions: number
  tax: number
  net_salary: number
  status: string
  processed_at: string | null
  employee: Employee
  nssf?: number
  nssf_tier_i?: number
  nssf_tier_ii?: number
  shif?: number
  housing_levy?: number
  is_final_dues?: boolean
}

interface PayrollDeduction {
  id: string
  payroll_id: string
  deduction_type: string
  amount: number
  description: string
}

export default function PayrollPage() {
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [terminatedEmployees, setTerminatedEmployees] = useState<Employee[]>([])
  const [deductions, setDeductions] = useState<PayrollDeduction[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollRecord | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to?: Date | undefined }>({ from: undefined, to: undefined })
  const [isProcessing, setIsProcessing] = useState(false)
  const [isBulkProcessing, setIsBulkProcessing] = useState(false)
  const [isFinalDuesProcessing, setIsFinalDuesProcessing] = useState(false)
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([])
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [terminatedEmployeeSearch, setTerminatedEmployeeSearch] = useState('')
  const [singleEmployeeSearch, setSingleEmployeeSearch] = useState('')
  const [deletePayrollId, setDeletePayrollId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selectedTerminatedEmployee, setSelectedTerminatedEmployee] = useState<Employee | null>(null)
  const [employeeExit, setEmployeeExit] = useState<EmployeeExit | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const [newPayroll, setNewPayroll] = useState({
    employee_id: '',
    pay_period_start: '',
    pay_period_end: '',
    basic_salary: 0,
    allowances: 0,
    benefits: 0,
    deductions: 0,
    tax: 0,
    nssf: 0,
    nssf_tier_i: 0,
    nssf_tier_ii: 0,
    shif: 0,
    housing_levy: 0,
    allowances_description: '',
    benefits_description: '',
    deductions_description: ''
  })

  const [bulkPayroll, setBulkPayroll] = useState({
    pay_period_start: '',
    pay_period_end: '',
    allowances: 0,
    benefits: 0,
    deductions: 0,
    allowances_description: '',
    benefits_description: '',
    deductions_description: ''
  })

  const [finalDues, setFinalDues] = useState({
    employee_id: '',
    last_working_day: '',
    pay_period_start: '',
    pay_period_end: '',
    days_worked: 0,
    basic_salary: 0,
    prorated_basic: 0,
    allowances: 0,
    benefits: 0,
    deductions: 0,
    tax: 0,
    nssf: 0,
    nssf_tier_i: 0,
    nssf_tier_ii: 0,
    shif: 0,
    housing_levy: 0,
    allowances_description: '',
    benefits_description: '',
    deductions_description: ''
  })

  useEffect(() => {
    fetchPayrollData()
    fetchEmployees()
    fetchTerminatedEmployees()
  }, [])

  const fetchPayrollData = async () => {
    try {
      const { data, error } = await supabase
        .from('payroll')
        .select(`
          *,
          employee:employees(
            id,
            first_name,
            last_name,
            email,
            salary,
            employment_status,
            status,
            department:departments!employees_department_id_fkey(name),
            position:positions!employees_position_id_fkey(title),
            kra_pin,
            bank_name,
            bank_branch,
            bank_account_number,
            nssf_no,
            shif_no,
            national_id
          )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPayrollRecords(data || [])
    } catch (error) {
      console.error('Error fetching payroll data:', error)
      toast.error('Failed to fetch payroll data')
    } finally {
      setLoading(false)
    }
  }

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select(`
          id,
          first_name,
          last_name,
          email,
          salary,
          employment_status,
          status,
          department:departments!employees_department_id_fkey(name),
          position:positions!employees_position_id_fkey(title),
          kra_pin,
          bank_name,
          bank_branch,
          bank_account_number,
          nssf_no,
          shif_no,
          national_id
        `)
        .eq('status', 'active')

      if (error) throw error
      setEmployees(
        (data || []).map((emp: any) => ({
          ...emp,
          department: emp.department ? (Array.isArray(emp.department) ? emp.department[0] : emp.department) : null,
          position: emp.position ? (Array.isArray(emp.position) ? emp.position[0] : emp.position) : null,
        }))
      )
    } catch (error) {
      console.error('Error fetching employees:', error)
      toast.error('Failed to fetch employees')
    }
  }

  const fetchTerminatedEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select(`
          id,
          first_name,
          last_name,
          email,
          salary,
          employment_status,
          status,
          department:departments!employees_department_id_fkey(name),
          position:positions!employees_position_id_fkey(title),
          kra_pin,
          bank_name,
          bank_branch,
          bank_account_number,
          nssf_no,
          shif_no,
          national_id
        `)
        .eq('status', 'terminated')

      if (error) throw error
      setTerminatedEmployees(
        (data || []).map((emp: any) => ({
          ...emp,
          department: emp.department ? (Array.isArray(emp.department) ? emp.department[0] : emp.department) : null,
          position: emp.position ? (Array.isArray(emp.position) ? emp.position[0] : emp.position) : null,
        }))
      )
    } catch (error) {
      console.error('Error fetching terminated employees:', error)
      toast.error('Failed to fetch terminated employees')
    }
  }

  const fetchDeductions = async (payrollId: string) => {
    try {
      const { data, error } = await supabase
        .from('payroll_deductions')
        .select('*')
        .eq('payroll_id', payrollId)

      if (error) throw error
      setDeductions(data || [])
    } catch (error) {
      console.error('Error fetching deductions:', error)
      toast.error('Failed to fetch deductions')
    }
  }

  const fetchEmployeeExit = async (employeeId: string) => {
    try {
      const { data, error } = await supabase
        .from('employee_exits')
        .select('*')
        .eq('employee_id', employeeId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (error) throw error
      setEmployeeExit(data)
      if (data) {
        const lastDay = new Date(data.last_working_day)
        const monthStart = startOfMonth(lastDay)
        const monthEnd = endOfMonth(lastDay)
        const daysInMonth = getDaysInMonth(lastDay)
        const daysWorked = differenceInCalendarDays(lastDay, monthStart) + 1
        const employee = terminatedEmployees.find(emp => emp.id === employeeId)
        const basic = employee?.salary || 0
        const proratedBasic = (basic / daysInMonth) * daysWorked

        setFinalDues(prev => ({
          ...prev,
          employee_id: employeeId,
          last_working_day: data.last_working_day,
          pay_period_start: format(monthStart, 'yyyy-MM-dd'),
          pay_period_end: data.last_working_day,
          days_worked: daysWorked,
          basic_salary: basic,
          prorated_basic: proratedBasic,
        }))
      }
    } catch (error) {
      console.error('Error fetching employee exit:', error)
      toast.error('Failed to fetch employee exit details')
    }
  }

  const calculateTax = (taxablePay: number) => {
    let tax = 0
    let remainingIncome = taxablePay

    for (const bracket of PAYROLL_CONSTANTS.TAX_BRACKETS) {
      if (remainingIncome <= 0) break

      const bracketAmount = Math.min(
        remainingIncome,
        bracket.max === Infinity ? remainingIncome : bracket.max - bracket.min + 1
      )

      tax += bracketAmount * bracket.rate
      remainingIncome -= bracketAmount
    }

    tax = Math.max(0, tax - PAYROLL_CONSTANTS.PERSONAL_RELIEF)
    return tax
  }

  const calculateDeductions = (grossPay: number) => {
    const tierI = Math.min(grossPay, PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT) * PAYROLL_CONSTANTS.NSSF_RATE
    const tierII = grossPay > PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT
      ? Math.min(grossPay - PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT, PAYROLL_CONSTANTS.NSSF_TIER_II_LIMIT - PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT) * PAYROLL_CONSTANTS.NSSF_RATE
      : 0
    const nssf = Math.min(tierI + tierII, PAYROLL_CONSTANTS.NSSF_MAX_CONTRIBUTION)
    const shif = Math.max(grossPay * PAYROLL_CONSTANTS.SHIF_RATE, PAYROLL_CONSTANTS.SHIF_MINIMUM)
    const housingLevy = grossPay * PAYROLL_CONSTANTS.HOUSING_LEVY

    return { nssf, nssf_tier_i: tierI, nssf_tier_ii: tierII, shif, housing_levy: housingLevy }
  }

  const calculateNetSalary = (payrollData: typeof newPayroll | typeof finalDues) => {
    const basic_salary = 'prorated_basic' in payrollData ? payrollData.prorated_basic : payrollData.basic_salary
    const { allowances, benefits, deductions } = payrollData
    const grossSalary = basic_salary + allowances + benefits
    const { nssf, nssf_tier_i, nssf_tier_ii, shif, housing_levy } = calculateDeductions(grossSalary)
    const taxablePay = grossSalary - deductions - nssf - shif - housing_levy
    const tax = calculateTax(taxablePay)
    const totalDeductions = deductions + PAYROLL_CONSTANTS.DEFAULT_DEDUCTION + tax + nssf + shif + housing_levy
    const netSalary = grossSalary - totalDeductions

    return {
      netSalary,
      tax,
      nssf,
      nssf_tier_i,
      nssf_tier_ii,
      shif,
      housing_levy,
      totalDeductions,
      grossSalary,
      taxablePay
    }
  }

  const generatePayslipHTML = (payrollRecord: PayrollRecord) => {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payslip - ${payrollRecord.employee.first_name} ${payrollRecord.employee.last_name}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
      max-width: 800px;
      margin-left: auto;
      margin-right: auto;
      padding: 1rem;
    }
    .container {
      background: white;
      padding: 2rem;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      border: 1px solid #ddd;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
      color: #333;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .employee-info {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .info-item {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px dotted #ddd;
      padding: 0.3rem 0;
    }
    .info-label {
      font-weight: bold;
    }
    .earnings, .deductions {
      margin-bottom: 2rem;
    }
    .section-title {
      background-color: #f0f0f0;
      padding: 0.5rem;
      font-weight: bold;
      border-left: 4px solid #333;
      margin-bottom: 1rem;
    }
    .earnings-table, .deductions-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 1rem;
    }
    .earnings-table th, .earnings-table td,
    .deductions-table th, .deductions-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .earnings-table th, .deductions-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .summary {
      margin-top: 2rem;
      border-top: 2px solid #333;
      padding-top: 1rem;
    }
    .net-pay {
      font-size: 1.3rem;
      font-weight: bold;
      color: #2e7d32;
      text-align: right;
      margin-top: 1rem;
    }
    .bank-details {
      margin-top: 1.5rem;
      padding: 1rem;
      background-color: #f8f9fa;
      border-radius: 4px;
      border: 1px solid #dee2e6;
    }
    .bank-details-title {
      font-weight: bold;
      margin-bottom: 0.5rem;
    }
    .bank-details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.5rem;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
      .container {
        box-shadow: none;
        border: none;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>PAYSLIP ${payrollRecord.is_final_dues ? '(Final Dues)' : ''}</h1>
      <h2>${format(new Date(payrollRecord.pay_period_start), 'MMMM yyyy')}</h2>
    </div>

    <div class="company-info">
      <p><strong>Newark Frontiers</strong></p>
      <p>Nairobi, Kenya</p>
      <p>Employer PIN: P051XXXXXX</p>
    </div>

    <div class="employee-info">
      <div>
        <div class="info-item">
          <span class="info-label">Employee Name:</span>
          <span>${payrollRecord.employee.first_name} ${payrollRecord.employee.last_name}</span>
        </div>
        <div class="info-item">
          <span class="info-label">National ID:</span>
          <span>${payrollRecord.employee.national_id || 'N/A'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Department:</span>
          <span>${payrollRecord.employee.department?.name || 'N/A'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">NSSF No:</span>
          <span>${payrollRecord.employee.nssf_no || 'N/A'}</span>
        </div>
      </div>
      <div>
        <div class="info-item">
          <span class="info-label">Pay Period:</span>
          <span>${format(new Date(payrollRecord.pay_period_start), 'dd MMM yyyy')} - ${format(new Date(payrollRecord.pay_period_end), 'dd MMM yyyy')}</span>
        </div>
        <div class="info-item">
          <span class="info-label">KRA PIN:</span>
          <span>${payrollRecord.employee.kra_pin || 'N/A'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Position:</span>
          <span>${payrollRecord.employee.position?.title || 'N/A'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">SHIF No:</span>
          <span>${payrollRecord.employee.shif_no || 'N/A'}</span>
        </div>
      </div>
    </div>

    <div class="earnings">
      <div class="section-title">EARNINGS</div>
      <table class="earnings-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Amount (KSh)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Basic Salary</td>
            <td>${payrollRecord.basic_salary.toLocaleString('en-KE')}</td>
          </tr>
          ${payrollRecord.allowances > 0 ? `
          <tr>
            <td>Allowances</td>
            <td>${payrollRecord.allowances.toLocaleString('en-KE')}</td>
          </tr>
          ` : ''}
          ${payrollRecord.benefits > 0 ? `
          <tr>
            <td>Benefits</td>
            <td>${payrollRecord.benefits.toLocaleString('en-KE')}</td>
          </tr>
          ` : ''}
          <tr class="total-row">
            <td><strong>Total Earnings</strong></td>
            <td><strong>${(payrollRecord.basic_salary + payrollRecord.allowances + payrollRecord.benefits).toLocaleString('en-KE')}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="deductions">
      <div class="section-title">DEDUCTIONS</div>
      <table class="deductions-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Amount (KSh)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>PAYE Tax</td>
            <td>${payrollRecord.tax.toLocaleString('en-KE')}</td>
          </tr>
          <tr>
            <td>NSSF Contribution</td>
            <td>${(payrollRecord.nssf || 0).toLocaleString('en-KE')}</td>
          </tr>
          <tr>
            <td>SHIF Contribution</td>
            <td>${(payrollRecord.shif || 0).toLocaleString('en-KE')}</td>
          </tr>
          <tr>
            <td>Housing Levy</td>
            <td>${(payrollRecord.housing_levy || 0).toLocaleString('en-KE')}</td>
          </tr>
          ${payrollRecord.deductions > 0 ? `
          <tr>
            <td>Other Deductions</td>
            <td>${payrollRecord.deductions.toLocaleString('en-KE')}</td>
          </tr>
          ` : ''}
          <tr class="total-row">
            <td><strong>Total Deductions</strong></td>
            <td><strong>${((payrollRecord.deductions || 0) + (payrollRecord.tax || 0) + (payrollRecord.nssf || 0) + (payrollRecord.shif || 0) + (payrollRecord.housing_levy || 0)).toLocaleString('en-KE')}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="summary">
      <div class="net-pay">
        NET PAY: KSh ${payrollRecord.net_salary.toLocaleString('en-KE')}
      </div>
    </div>

    <div class="bank-details">
      <div class="bank-details-title">Bank Payment Details</div>
      <div class="bank-details-grid">
        <div>
          <span class="info-label">Bank Name:</span>
          <span>${payrollRecord.employee.bank_name || 'Not Provided'}</span>
        </div>
        <div>
          <span class="info-label">Branch:</span>
          <span>${payrollRecord.employee.bank_branch || 'Not Provided'}</span>
        </div>
        <div>
          <span class="info-label">Account Number:</span>
          <span>${payrollRecord.employee.bank_account_number || 'Not Provided'}</span>
        </div>
        <div>
          <span class="info-label">Payment Method:</span>
          <span>${payrollRecord.employee.bank_account_number ? 'Bank Transfer' : 'Cash/Other'}</span>
        </div>
      </div>
    </div>

    <div class="footer">
      <p>Generated on ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
      <p>This is a computer generated payslip and does not require a signature</p>
    </div>
  </div>
</body>
</html>
    `
  }

  const generateBankTransferReport = () => {
    const filtered = filteredPayroll

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bank Transfer Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .bank-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .bank-table th, .bank-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .bank-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>BANK TRANSFER REPORT</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="bank-table">
    <thead>
      <tr>
        <th>Employee</th>
        <th>National ID</th>
        <th>Bank Name</th>
        <th>Branch</th>
        <th>Account Number</th>
        <th>Net Pay (KSh)</th>
        <th>Payment Reference</th>
      </tr>
    </thead>
    <tbody>
      ${filtered.map(record => `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.employee.bank_name || 'N/A'}</td>
          <td>${record.employee.bank_branch || 'N/A'}</td>
          <td>${record.employee.bank_account_number || 'N/A'}</td>
          <td>${record.net_salary.toLocaleString('en-KE')}</td>
          <td>SAL-${record.employee.id.substring(0, 8)}-${format(new Date(record.pay_period_start), 'MMyy')}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td colspan="5">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</td>
        <td></td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Bank_Transfer_Report_${format(new Date(), 'yyyy-MM-dd')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Bank transfer report generated successfully!')
  }

  const downloadAllPayslips = async () => {
    try {
      if (filteredPayroll.length === 0) {
        toast.warning('No payroll records to download')
        return
      }

      toast.info(`Preparing ${filteredPayroll.length} payslips for download...`)

      const zip = new JSZip()
      const folder = zip.folder('payslips')

      filteredPayroll.forEach(record => {
        const payslipContent = generatePayslipHTML(record)
        const filename = `Payslip_${record.employee.first_name}_${record.employee.last_name}_${format(new Date(record.pay_period_start), 'MMMM_yyyy')}.html`
        folder?.file(filename, payslipContent)
      })

      const content = await zip.generateAsync({ type: 'blob' })
      saveAs(content, `payslips_${format(new Date(), 'yyyy-MM-dd')}.zip`)

      toast.success(`Successfully downloaded ${filteredPayroll.length} payslips`)
    } catch (error) {
      console.error('Error downloading payslips:', error)
      toast.error('Failed to download payslips')
    }
  }

  const generatePayrollSummaryReport = () => {
    const filtered = filteredPayroll

    const byDepartment = filtered.reduce((acc, record) => {
      const dept = record.employee.department?.name || 'No Department'
      if (!acc[dept]) {
        acc[dept] = {
          count: 0,
          totalBasic: 0,
          totalAllowances: 0,
          totalBenefits: 0,
          totalTax: 0,
          totalNSSF: 0,
          totalSHIF: 0,
          totalHousingLevy: 0,
          totalOtherDeductions: 0,
          totalNet: 0
        }
      }
      acc[dept].count++
      acc[dept].totalBasic += record.basic_salary
      acc[dept].totalAllowances += record.allowances
      acc[dept].totalBenefits += record.benefits
      acc[dept].totalTax += record.tax || 0
      acc[dept].totalNSSF += record.nssf || 0
      acc[dept].totalSHIF += record.shif || 0
      acc[dept].totalHousingLevy += record.housing_levy || 0
      acc[dept].totalOtherDeductions += record.deductions || 0
      acc[dept].totalNet += record.net_salary
      return acc
    }, {} as Record<string, any>)

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payroll Summary Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .summary-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .summary-table th, .summary-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .summary-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .payment-methods {
      margin-top: 2rem;
      padding: 1rem;
      background-color: #f8f9fa;
      border-radius: 4px;
    }
    .payment-methods-title {
      font-weight: bold;
      margin-bottom: 0.5rem;
    }
    .payment-methods-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }
    .payment-method-item {
      display: flex;
      justify-content: space-between;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>PAYROLL SUMMARY REPORT</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="summary-table">
    <thead>
      <tr>
        <th>Department</th>
        <th>Employees</th>
        <th>Basic Salary</th>
        <th>Allowances</th>
        <th>Benefits</th>
        <th>PAYE Tax</th>
        <th>NSSF</th>
        <th>SHIF</th>
        <th>Housing Levy</th>
        <th>Other Deductions</th>
        <th>Net Pay</th>
      </tr>
    </thead>
    <tbody>
      ${Object.entries(byDepartment).map(([dept, data]) => `
        <tr>
          <td>${dept}</td>
          <td>${data.count}</td>
          <td>${data.totalBasic.toLocaleString('en-KE')}</td>
          <td>${data.totalAllowances.toLocaleString('en-KE')}</td>
          <td>${data.totalBenefits.toLocaleString('en-KE')}</td>
          <td>${data.totalTax.toLocaleString('en-KE')}</td>
          <td>${data.totalNSSF.toLocaleString('en-KE')}</td>
          <td>${data.totalSHIF.toLocaleString('en-KE')}</td>
          <td>${data.totalHousingLevy.toLocaleString('en-KE')}</td>
          <td>${data.totalOtherDeductions.toLocaleString('en-KE')}</td>
          <td>${data.totalNet.toLocaleString('en-KE')}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td>Total</td>
        <td>${filtered.length}</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.allowances, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.benefits, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.tax || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.nssf || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.shif || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.housing_levy || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.deductions || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</td>
      </tr>
    </tbody>
  </table>

  <div class="payment-methods">
    <div class="payment-methods-title">Payment Methods Summary</div>
    <div class="payment-methods-grid">
      <div class="payment-method-item">
        <span>Bank Transfers:</span>
        <span>${filtered.filter(r => r.employee.bank_account_number).length} employees</span>
      </div>
      <div class="payment-method-item">
        <span>Other Methods:</span>
        <span>${filtered.filter(r => !r.employee.bank_account_number).length} employees</span>
      </div>
      <div class="payment-method-item">
        <span>Total Bank Transfer Amount:</span>
        <span>KSh ${filtered.filter(r => r.employee.bank_account_number).reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</span>
      </div>
      <div class="payment-method-item">
        <span>Total Other Methods Amount:</span>
        <span>KSh ${filtered.filter(r => !r.employee.bank_account_number).reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</span>
      </div>
    </div>
  </div>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Payroll_Summary_Report_${format(new Date(), 'yyyy-MM-dd')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Payroll summary report generated successfully!')
  }

  const generateDetailedPayrollReport = () => {
    const filtered = filteredPayroll

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Detailed Payroll Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .detailed-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .detailed-table th, .detailed-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .detailed-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>DETAILED PAYROLL REPORT</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="detailed-table">
    <thead>
      <tr>
        <th>Employee</th>
        <th>National ID</th>
        <th>Department</th>
        <th>Position</th>
        <th>Basic Salary</th>
        <th>Allowances</th>
        <th>Benefits</th>
        <th>PAYE Tax</th>
        <th>NSSF</th>
        <th>SHIF</th>
        <th>Housing Levy</th>
        <th>Other Deductions</th>
        <th>Net Pay</th>
        <th>Bank Details</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${filtered.map(record => `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.employee.department?.name || 'N/A'}</td>
          <td>${record.employee.position?.title || 'N/A'}</td>
          <td>${record.basic_salary.toLocaleString('en-KE')}</td>
          <td>${record.allowances.toLocaleString('en-KE')}</td>
          <td>${record.benefits.toLocaleString('en-KE')}</td>
          <td>${(record.tax || 0).toLocaleString('en-KE')}</td>
          <td>${(record.nssf || 0).toLocaleString('en-KE')}</td>
          <td>${(record.shif || 0).toLocaleString('en-KE')}</td>
          <td>${(record.housing_levy || 0).toLocaleString('en-KE')}</td>
          <td>${(record.deductions || 0).toLocaleString('en-KE')}</td>
          <td>${record.net_salary.toLocaleString('en-KE')}</td>
          <td>
            ${record.employee.bank_name ? `
              ${record.employee.bank_name}<br/>
              ${record.employee.bank_branch || ''}<br/>
              ${record.employee.bank_account_number || ''}
            ` : 'N/A'}
          </td>
          <td>${record.status}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td colspan="4">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.allowances, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.benefits, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.tax || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.nssf || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.shif || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.housing_levy || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.deductions || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</td>
        <td colspan="2"></td>
      </tr>
    </tbody>
  </table>

  <div class="payment-methods">
    <div class="payment-methods-title">Payment Methods Summary</div>
    <div class="payment-methods-grid">
      <div class="payment-method-item">
        <span>Bank Transfers:</span>
        <span>${filtered.filter(r => r.employee.bank_account_number).length} employees</span>
      </div>
      <div class="payment-method-item">
        <span>Other Methods:</span>
        <span>${filtered.filter(r => !r.employee.bank_account_number).length} employees</span>
      </div>
      <div class="payment-method-item">
        <span>Total Bank Transfer Amount:</span>
        <span>KSh ${filtered.filter(r => r.employee.bank_account_number).reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</span>
      </div>
      <div class="payment-method-item">
        <span>Total Other Methods Amount:</span>
        <span>KSh ${filtered.filter(r => !r.employee.bank_account_number).reduce((sum, r) => sum + r.net_salary, 0).toLocaleString('en-KE')}</span>
      </div>
    </div>
  </div>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Detailed_Payroll_Report_${format(new Date(), 'yyyy-MM-dd')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Detailed payroll report generated successfully!')
  }

  const generateNSSFReport = (tier: 'full' | 'tier1' | 'tier2' = 'full') => {
    const filtered = filteredPayroll

    const title = tier === 'tier1' ? 'NSSF TIER I CONTRIBUTION REPORT' : tier === 'tier2' ? 'NSSF TIER II CONTRIBUTION REPORT' : 'NSSF CONTRIBUTION REPORT'
    let tableHeaders = ''
    if (tier === 'full') {
      tableHeaders = `
      <th>Employee</th>
      <th>National ID</th>
      <th>KRA PIN</th>
      <th>NSSF No</th>
      <th>Basic Salary</th>
      <th>Tier I (6%)</th>
      <th>Tier II (6%)</th>
      <th>Employee Total</th>
      <th>Employer Total</th>
      <th>Grand Total</th>
      `
    } else {
      tableHeaders = `
      <th>Employee</th>
      <th>National ID</th>
      <th>KRA PIN</th>
      <th>NSSF No</th>
      <th>Basic Salary</th>
      <th>${tier.toUpperCase()} (6%)</th>
      <th>Employer ${tier.toUpperCase()}</th>
      <th>Total ${tier.toUpperCase()}</th>
      `
    }

    const tableRows = filtered.map(record => {
      const employerNSSF = record.nssf || 0 // Employer matches employee contribution
      if (tier === 'full') {
        return `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.employee.kra_pin || 'N/A'}</td>
          <td>${record.employee.nssf_no || 'N/A'}</td>
          <td>${record.basic_salary.toLocaleString('en-KE')}</td>
          <td>${(record.nssf_tier_i || 0).toLocaleString('en-KE')}</td>
          <td>${(record.nssf_tier_ii || 0).toLocaleString('en-KE')}</td>
          <td>${(record.nssf || 0).toLocaleString('en-KE')}</td>
          <td>${employerNSSF.toLocaleString('en-KE')}</td>
          <td>${((record.nssf || 0) + employerNSSF).toLocaleString('en-KE')}</td>
        </tr>
        `
      } else {
        const amount = tier === 'tier1' ? (record.nssf_tier_i || 0) : (record.nssf_tier_ii || 0)
        const employerAmount = amount // Match
        return `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.employee.kra_pin || 'N/A'}</td>
          <td>${record.employee.nssf_no || 'N/A'}</td>
          <td>${record.basic_salary.toLocaleString('en-KE')}</td>
          <td>${amount.toLocaleString('en-KE')}</td>
          <td>${employerAmount.toLocaleString('en-KE')}</td>
          <td>${(amount + employerAmount).toLocaleString('en-KE')}</td>
        </tr>
        `
      }
    }).join('')

    let totalRow = ''
    if (tier === 'full') {
      const totalEmployee = filtered.reduce((sum, r) => sum + (r.nssf || 0), 0)
      const totalEmployer = totalEmployee // Match
      totalRow = `
      <tr class="total-row">
        <td colspan="4">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.nssf_tier_i || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.nssf_tier_ii || 0), 0).toLocaleString('en-KE')}</td>
        <td>${totalEmployee.toLocaleString('en-KE')}</td>
        <td>${totalEmployer.toLocaleString('en-KE')}</td>
        <td>${(totalEmployee + totalEmployer).toLocaleString('en-KE')}</td>
      </tr>
      `
    } else {
      const totalAmount = filtered.reduce((sum, r) => sum + (tier === 'tier1' ? (r.nssf_tier_i || 0) : (r.nssf_tier_ii || 0)), 0)
      const totalEmployer = totalAmount
      totalRow = `
      <tr class="total-row">
        <td colspan="4">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary, 0).toLocaleString('en-KE')}</td>
        <td>${totalAmount.toLocaleString('en-KE')}</td>
        <td>${totalEmployer.toLocaleString('en-KE')}</td>
        <td>${(totalAmount + totalEmployer).toLocaleString('en-KE')}</td>
      </tr>
      `
    }

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .nssf-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .nssf-table th, .nssf-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .nssf-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${title}</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="nssf-table">
    <thead>
      <tr>
        ${tableHeaders}
      </tr>
    </thead>
    <tbody>
      ${tableRows}
      ${totalRow}
    </tbody>
  </table>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const filename = tier === 'tier1' ? `NSSF_Tier_I_Report_${format(new Date(), 'yyyy-MM-dd')}.html` : tier === 'tier2' ? `NSSF_Tier_II_Report_${format(new Date(), 'yyyy-MM-dd')}.html` : `NSSF_Report_${format(new Date(), 'yyyy-MM-dd')}.html`

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success(`${tier.toUpperCase()} NSSF report generated successfully!`)
  }

  const generateSHIFReport = () => {
    const filtered = filteredPayroll

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SHIF Contribution Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .shif-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .shif-table th, .shif-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .shif-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>SHIF CONTRIBUTION REPORT</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="shif-table">
    <thead>
      <tr>
        <th>Employee</th>
        <th>National ID</th>
        <th>SHIF No</th>
        <th>Basic Salary</th>
        <th>Contribution Rate (2.75%)</th>
        <th>Minimum (KSh 300)</th>
        <th>Actual SHIF Contribution</th>
      </tr>
    </thead>
    <tbody>
      ${filtered.map(record => `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.employee.shif_no || 'N/A'}</td>
          <td>${record.basic_salary.toLocaleString('en-KE')}</td>
          <td>${(record.basic_salary * 0.0275).toLocaleString('en-KE')}</td>
          <td>300.00</td>
          <td>${(record.shif || 0).toLocaleString('en-KE')}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td colspan="3">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.basic_salary * 0.0275), 0).toLocaleString('en-KE')}</td>
        <td>${(300 * filtered.length).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.shif || 0), 0).toLocaleString('en-KE')}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `SHIF_Report_${format(new Date(), 'yyyy-MM-dd')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('SHIF report generated successfully!')
  }

  const generateHousingLevyReport = () => {
    const filtered = filteredPayroll

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Housing Levy Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .housing-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .housing-table th, .housing-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .housing-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>HOUSING LEVY REPORT</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="housing-table">
    <thead>
      <tr>
        <th>Employee</th>
        <th>National ID</th>
        <th>Basic Salary</th>
        <th>Levy Rate (1.5%)</th>
        <th>Housing Levy</th>
      </tr>
    </thead>
    <tbody>
      ${filtered.map(record => `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.basic_salary.toLocaleString('en-KE')}</td>
          <td>1.5%</td>
          <td>${(record.housing_levy || 0).toLocaleString('en-KE')}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td colspan="2">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary, 0).toLocaleString('en-KE')}</td>
        <td></td>
        <td>${filtered.reduce((sum, r) => sum + (r.housing_levy || 0), 0).toLocaleString('en-KE')}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Housing_Levy_Report_${format(new Date(), 'yyyy-MM-dd')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Housing Levy report generated successfully!')
  }

  const generatePAYEReport = () => {
    const filtered = filteredPayroll

    const reportContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PAYE Tax Report</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 2rem;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      border-bottom: 2px solid #333;
      padding-bottom: 1rem;
    }
    .header h1 {
      font-size: 1.5rem;
      margin-bottom: 0.5rem;
    }
    .header h2 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
      color: #555;
    }
    .company-info {
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .report-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .paye-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    .paye-table th, .paye-table td {
      border: 1px solid #ddd;
      padding: 0.5rem;
      text-align: left;
    }
    .paye-table th {
      background-color: #f5f5f5;
    }
    .total-row {
      font-weight: bold;
      background-color: #f9f9f9;
    }
    .footer {
      margin-top: 2rem;
      text-align: center;
      font-size: 0.8rem;
      color: #777;
      border-top: 1px solid #ddd;
      padding-top: 1rem;
    }
    @media print {
      body {
        margin: 0;
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>PAYE TAX REPORT</h1>
    <h2>${format(new Date(), 'MMMM yyyy')}</h2>
  </div>

  <div class="company-info">
    <p><strong>Newark Frontiers</strong></p>
    <p>Nairobi, Kenya</p>
    <p>Generated on: ${format(new Date(), 'dd MMM yyyy HH:mm')}</p>
  </div>

  <div class="report-info">
    <div>
      <strong>Period:</strong> ${filtered.length > 0 ?
        `${format(new Date(filtered[0].pay_period_start), 'dd MMM yyyy')} - ${format(new Date(filtered[0].pay_period_end), 'dd MMM yyyy')}` :
        'N/A'}
    </div>
    <div>
      <strong>Total Employees:</strong> ${filtered.length}
    </div>
    <div>
      <strong>Status Filter:</strong> ${statusFilter === 'all' ? 'All' : statusFilter}
    </div>
  </div>

  <table class="paye-table">
    <thead>
      <tr>
        <th>Employee</th>
        <th>National ID</th>
        <th>KRA PIN</th>
        <th>Gross Pay</th>
        <th>Taxable Pay</th>
        <th>Tax Charged</th>
        <th>Personal Relief</th>
        <th>PAYE Tax</th>
      </tr>
    </thead>
    <tbody>
      ${filtered.map(record => {
          const grossPay = record.basic_salary + record.allowances + record.benefits
          const taxablePay = grossPay - record.deductions - (record.nssf || 0) - (record.shif || 0) - (record.housing_levy || 0)
          const personalRelief = 2400
          const payeTax = Math.max(0, record.tax - personalRelief)

          return `
        <tr>
          <td>${record.employee.first_name} ${record.employee.last_name}</td>
          <td>${record.employee.national_id || 'N/A'}</td>
          <td>${record.employee.kra_pin || 'N/A'}</td>
          <td>${grossPay.toLocaleString('en-KE')}</td>
          <td>${taxablePay.toLocaleString('en-KE')}</td>
          <td>${(record.tax || 0).toLocaleString('en-KE')}</td>
          <td>${personalRelief.toLocaleString('en-KE')}</td>
          <td>${payeTax.toLocaleString('en-KE')}</td>
        </tr>
        `
        }).join('')}
      <tr class="total-row">
        <td colspan="3">Total</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary + r.allowances + r.benefits, 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + r.basic_salary + r.allowances + r.benefits - r.deductions - (r.nssf || 0) - (r.shif || 0) - (r.housing_levy || 0), 0).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + (r.tax || 0), 0).toLocaleString('en-KE')}</td>
        <td>${(2400 * filtered.length).toLocaleString('en-KE')}</td>
        <td>${filtered.reduce((sum, r) => sum + Math.max(0, (r.tax || 0) - 2400), 0).toLocaleString('en-KE')}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <p>This is a computer generated report</p>
  </div>
</body>
</html>
    `

    const blob = new Blob([reportContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `PAYE_Report_${format(new Date(), 'yyyy-MM-dd')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('PAYE report generated successfully!')
  }

  const processPayroll = async () => {
    setIsProcessing(true)
    try {
      if (!newPayroll.employee_id || !newPayroll.pay_period_start || !newPayroll.pay_period_end) {
        toast.error('Please fill in all required fields')
        return
      }

      const { data: existing, error: checkError } = await supabase
        .from('payroll')
        .select('id')
        .eq('employee_id', newPayroll.employee_id)
        .eq('pay_period_start', newPayroll.pay_period_start)
        .eq('pay_period_end', newPayroll.pay_period_end)
        .maybeSingle()

      if (checkError) {
        console.error('Check existing error:', checkError.message)
        throw checkError
      }
      if (existing) {
        toast.error('Payroll for this employee and period already exists!')
        return
      }

      const calculations = calculateNetSalary(newPayroll)

      const payrollInsert = {
        employee_id: newPayroll.employee_id,
        pay_period_start: newPayroll.pay_period_start,
        pay_period_end: newPayroll.pay_period_end,
        basic_salary: newPayroll.basic_salary,
        allowances: newPayroll.allowances,
        benefits: newPayroll.benefits,
        deductions: newPayroll.deductions + PAYROLL_CONSTANTS.DEFAULT_DEDUCTION,
        tax: calculations.tax,
        net_salary: calculations.netSalary,
        status: 'processed',
        processed_at: new Date().toISOString(),
        nssf: calculations.nssf,
        nssf_tier_i: calculations.nssf_tier_i,
        nssf_tier_ii: calculations.nssf_tier_ii,
        shif: calculations.shif,
        housing_levy: calculations.housing_levy,
        gross_salary: calculations.grossSalary,
        taxable_pay: calculations.taxablePay,
        is_final_dues: false
      }

      const { data, error } = await supabase
        .from('payroll')
        .insert([payrollInsert])
        .select()

      if (error) {
        console.error('Payroll insert error:', error.message)
        throw error
      }

      if (!data || data.length === 0) {
        throw new Error('No data returned from payroll insert')
      }

      const deductionsToInsert = [
        { payroll_id: data[0].id, deduction_type: 'nssf_tier_i', amount: calculations.nssf_tier_i, description: 'NSSF Tier I Contribution' },
        { payroll_id: data[0].id, deduction_type: 'nssf_tier_ii', amount: calculations.nssf_tier_ii, description: 'NSSF Tier II Contribution' },
        { payroll_id: data[0].id, deduction_type: 'shif', amount: calculations.shif, description: 'SHIF Contribution' },
        { payroll_id: data[0].id, deduction_type: 'housing_levy', amount: calculations.housing_levy, description: 'Housing Levy' },
        { payroll_id: data[0].id, deduction_type: 'tax', amount: calculations.tax, description: 'PAYE Tax' },
        // 'default' is not allowed by the DB check; map company default fee to 'other'
        { payroll_id: data[0].id, deduction_type: 'other', amount: PAYROLL_CONSTANTS.DEFAULT_DEDUCTION, description: 'Default deduction' }
      ].filter(d => Number(d.amount) > 0)

      if (newPayroll.deductions > 0) {
        deductionsToInsert.push({
          payroll_id: data[0].id,
          deduction_type: 'other',
          amount: newPayroll.deductions,
          description: newPayroll.deductions_description || 'Other Deductions'
        })
      }

      if (newPayroll.allowances > 0) {
        deductionsToInsert.push({
          payroll_id: data[0].id,
          deduction_type: 'allowance',
          amount: newPayroll.allowances,
          description: newPayroll.allowances_description || 'Allowances'
        })
      }

      if (newPayroll.benefits > 0) {
        deductionsToInsert.push({
          payroll_id: data[0].id,
          deduction_type: 'benefit',
          amount: newPayroll.benefits,
          description: newPayroll.benefits_description || 'Benefits'
        })
      }

      // final sanitize before insert
      const sanitizedDeductions = deductionsToInsert.filter(d => d && Number.isFinite(Number(d.amount)) && Number(d.amount) > 0)

      const { error: deductionsError } = await supabase
        .from('payroll_deductions')
        .insert(sanitizedDeductions)

      if (deductionsError) {
        console.error('Deductions insert error:', deductionsError)
        throw deductionsError
      }

      setNewPayroll({
        employee_id: '',
        pay_period_start: '',
        pay_period_end: '',
        basic_salary: 0,
        allowances: 0,
        benefits: 0,
        deductions: 0,
        tax: 0,
        nssf: 0,
        nssf_tier_i: 0,
        nssf_tier_ii: 0,
        shif: 0,
        housing_levy: 0,
        allowances_description: '',
        benefits_description: '',
        deductions_description: ''
      })

      await fetchPayrollData()
      toast.success('Payroll processed successfully!')
    } catch (error: any) {
      console.error('Detailed error processing payroll:', error.message || error)
      toast.error('Failed to process payroll. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const processBulkPayroll = async () => {
    setIsBulkProcessing(true)
    try {
      if (selectedEmployees.length === 0) {
        toast.error('Please select at least one employee')
        return
      }

      if (!bulkPayroll.pay_period_start || !bulkPayroll.pay_period_end) {
        toast.error('Please select pay period dates')
        return
      }

      const payrollsToInsert: any[] = []

      for (const employeeId of selectedEmployees) {
        const { data: existing, error: checkError } = await supabase
          .from('payroll')
          .select('id')
          .eq('employee_id', employeeId)
          .eq('pay_period_start', bulkPayroll.pay_period_start)
          .eq('pay_period_end', bulkPayroll.pay_period_end)
          .maybeSingle()

        if (checkError) {
          console.error('Check existing error for bulk:', checkError.message)
          throw checkError
        }
        if (existing) {
          toast.warning(`Payroll already exists for employee ${employeeId} in this period. Skipping.`)
          continue
        }

        const employee = employees.find(emp => emp.id === employeeId)
        if (!employee) continue

        const basicSalary = employee.salary || 0
        const grossSalary = basicSalary + bulkPayroll.allowances + bulkPayroll.benefits
        const { nssf, nssf_tier_i, nssf_tier_ii, shif, housing_levy } = calculateDeductions(grossSalary)
        const taxablePay = grossSalary - bulkPayroll.deductions - nssf - shif - housing_levy
        const tax = calculateTax(taxablePay)
        const totalDeductions = bulkPayroll.deductions + PAYROLL_CONSTANTS.DEFAULT_DEDUCTION + tax + nssf + shif + housing_levy
        const netSalary = grossSalary - totalDeductions

        payrollsToInsert.push({
          employee_id: employeeId,
          pay_period_start: bulkPayroll.pay_period_start,
          pay_period_end: bulkPayroll.pay_period_end,
          basic_salary: basicSalary,
          allowances: bulkPayroll.allowances,
          benefits: bulkPayroll.benefits,
          deductions: bulkPayroll.deductions + PAYROLL_CONSTANTS.DEFAULT_DEDUCTION,
          tax,
          net_salary: netSalary,
          status: 'processed',
          processed_at: new Date().toISOString(),
          nssf,
          nssf_tier_i,
          nssf_tier_ii,
          shif,
          housing_levy,
          gross_salary: grossSalary,
          taxable_pay: taxablePay,
          is_final_dues: false
        })
      }

      if (payrollsToInsert.length === 0) {
        toast.warning('No new payrolls to process')
        return
      }

      const { data: insertedPayrolls, error: payrollError } = await supabase
        .from('payroll')
        .insert(payrollsToInsert)
        .select()

      if (payrollError) {
        console.error('Bulk payroll insert error:', payrollError.message)
        throw payrollError
      }

      if (!insertedPayrolls || insertedPayrolls.length === 0) {
        throw new Error('No data returned from bulk payroll insert')
      }

      const deductionsToInsert = insertedPayrolls.flatMap(payroll => {
        const deductionsList = [
          { payroll_id: payroll.id, deduction_type: 'nssf_tier_i', amount: payroll.nssf_tier_i, description: 'NSSF Tier I Contribution' },
          { payroll_id: payroll.id, deduction_type: 'nssf_tier_ii', amount: payroll.nssf_tier_ii, description: 'NSSF Tier II Contribution' },
          { payroll_id: payroll.id, deduction_type: 'shif', amount: payroll.shif, description: 'SHIF Contribution' },
          { payroll_id: payroll.id, deduction_type: 'housing_levy', amount: payroll.housing_levy, description: 'Housing Levy' },
          { payroll_id: payroll.id, deduction_type: 'tax', amount: payroll.tax, description: 'PAYE Tax' },
          // map default deduction to allowed 'other'
          { payroll_id: payroll.id, deduction_type: 'other', amount: PAYROLL_CONSTANTS.DEFAULT_DEDUCTION, description: 'Default deduction' }
        ].filter(d => Number(d.amount) > 0)

        if (payroll.deductions - PAYROLL_CONSTANTS.DEFAULT_DEDUCTION > 0) {
          deductionsList.push({
            payroll_id: payroll.id,
            deduction_type: 'other',
            amount: payroll.deductions - PAYROLL_CONSTANTS.DEFAULT_DEDUCTION,
            description: bulkPayroll.deductions_description || 'Other Deductions'
          })
        }

        if (payroll.allowances > 0) {
          deductionsList.push({
            payroll_id: payroll.id,
            deduction_type: 'allowance',
            amount: payroll.allowances,
            description: bulkPayroll.allowances_description || 'Allowances'
          })
        }

        if (payroll.benefits > 0) {
          deductionsList.push({
            payroll_id: payroll.id,
            deduction_type: 'benefit',
            amount: payroll.benefits,
            description: bulkPayroll.benefits_description || 'Benefits'
          })
        }

        return deductionsList
      })

      const { error: deductionsError } = await supabase
        .from('payroll_deductions')
        .insert(deductionsToInsert)

      if (deductionsError) {
        console.error('Bulk deductions insert error:', deductionsError.message)
        throw deductionsError
      }

      setSelectedEmployees([])
      setBulkPayroll({
        pay_period_start: '',
        pay_period_end: '',
        allowances: 0,
        benefits: 0,
        deductions: 0,
        allowances_description: '',
        benefits_description: '',
        deductions_description: ''
      })

      await fetchPayrollData()
      toast.success(`Successfully processed payroll for ${insertedPayrolls.length} employees!`)
    } catch (error: any) {
      console.error('Detailed error processing bulk payroll:', error.message || error)
      toast.error('Failed to process bulk payroll. Please try again.')
    } finally {
      setIsBulkProcessing(false)
    }
  }

  const processFinalDues = async () => {
    setIsFinalDuesProcessing(true)
    try {
      if (!finalDues.employee_id || !finalDues.pay_period_start || !finalDues.pay_period_end || !finalDues.last_working_day) {
        toast.error('Please fill in all required fields')
        return
      }

      const { data: existing, error: checkError } = await supabase
        .from('payroll')
        .select('id')
        .eq('employee_id', finalDues.employee_id)
        .eq('pay_period_start', finalDues.pay_period_start)
        .eq('pay_period_end', finalDues.pay_period_end)
        .maybeSingle()

      if (checkError) {
        console.error('Check existing error for final dues:', checkError.message)
        throw checkError
      }
      if (existing) {
        toast.error('Final dues for this employee and period already processed!')
        return
      }

      const calculations = calculateNetSalary(finalDues)

      const payrollInsert = {
        employee_id: finalDues.employee_id,
        pay_period_start: finalDues.pay_period_start,
        pay_period_end: finalDues.pay_period_end,
        basic_salary: finalDues.prorated_basic,
        allowances: finalDues.allowances,
        benefits: finalDues.benefits,
        deductions: finalDues.deductions + PAYROLL_CONSTANTS.DEFAULT_DEDUCTION,
        tax: calculations.tax,
        net_salary: calculations.netSalary,
        status: 'processed',
        processed_at: new Date().toISOString(),
        nssf: calculations.nssf,
        nssf_tier_i: calculations.nssf_tier_i,
        nssf_tier_ii: calculations.nssf_tier_ii,
        shif: calculations.shif,
        housing_levy: calculations.housing_levy,
        gross_salary: calculations.grossSalary,
        taxable_pay: calculations.taxablePay,
        is_final_dues: true
      }

      const { data, error } = await supabase
        .from('payroll')
        .insert([payrollInsert])
        .select()

      if (error) {
        console.error('Final dues insert error:', error.message)
        throw error
      }

      if (!data || data.length === 0) {
        throw new Error('No data returned from final dues insert')
      }

      const deductionsToInsert = [
        { payroll_id: data[0].id, deduction_type: 'nssf_tier_i', amount: calculations.nssf_tier_i, description: 'NSSF Tier I Contribution (Prorated)' },
        { payroll_id: data[0].id, deduction_type: 'nssf_tier_ii', amount: calculations.nssf_tier_ii, description: 'NSSF Tier II Contribution (Prorated)' },
        { payroll_id: data[0].id, deduction_type: 'shif', amount: calculations.shif, description: 'SHIF Contribution (Prorated)' },
        { payroll_id: data[0].id, deduction_type: 'housing_levy', amount: calculations.housing_levy, description: 'Housing Levy (Prorated)' },
        { payroll_id: data[0].id, deduction_type: 'tax', amount: calculations.tax, description: 'PAYE Tax (Prorated)' },
        { payroll_id: data[0].id, deduction_type: 'other', amount: PAYROLL_CONSTANTS.DEFAULT_DEDUCTION, description: 'Default deduction' }
      ].filter(d => Number(d.amount) > 0)

      if (finalDues.deductions > 0) {
        deductionsToInsert.push({
          payroll_id: data[0].id,
          deduction_type: 'other',
          amount: finalDues.deductions,
          description: finalDues.deductions_description || 'Other Deductions'
        })
      }

      if (finalDues.allowances > 0) {
        deductionsToInsert.push({
          payroll_id: data[0].id,
          deduction_type: 'allowance',
          amount: finalDues.allowances,
          description: finalDues.allowances_description || 'Allowances'
        })
      }

      if (finalDues.benefits > 0) {
        deductionsToInsert.push({
          payroll_id: data[0].id,
          deduction_type: 'benefit',
          amount: finalDues.benefits,
          description: finalDues.benefits_description || 'Benefits'
        })
      }

      const sanitizedFinalDeductions = deductionsToInsert.filter(d => d && Number.isFinite(Number(d.amount)) && Number(d.amount) > 0)

      const { error: deductionsError } = await supabase
        .from('payroll_deductions')
        .insert(sanitizedFinalDeductions)

      if (deductionsError) {
        console.error('Final dues deductions insert error:', deductionsError)
        throw deductionsError
      }

      setFinalDues({
        employee_id: '',
        last_working_day: '',
        pay_period_start: '',
        pay_period_end: '',
        days_worked: 0,
        basic_salary: 0,
        prorated_basic: 0,
        allowances: 0,
        benefits: 0,
        deductions: 0,
        tax: 0,
        nssf: 0,
        nssf_tier_i: 0,
        nssf_tier_ii: 0,
        shif: 0,
        housing_levy: 0,
        allowances_description: '',
        benefits_description: '',
        deductions_description: ''
      })
      setSelectedTerminatedEmployee(null)
      setEmployeeExit(null)

      await fetchPayrollData()
      toast.success('Final dues processed successfully!')
    } catch (error: any) {
      console.error('Detailed error processing final dues:', error.message || error)
      toast.error('Failed to process final dues. Please try again.')
    } finally {
      setIsFinalDuesProcessing(false)
    }
  }

  const toggleEmployeeSelection = (employeeId: string) => {
    setSelectedEmployees(prev =>
      prev.includes(employeeId)
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    )
  }

  const selectAllEmployees = () => {
    if (selectedEmployees.length === employees.length) {
      setSelectedEmployees([])
    } else {
      setSelectedEmployees(employees.map(emp => emp.id))
    }
  }

  const generateP9Form = async (payrollRecord: PayrollRecord) => {
    try {
      const { data: annualData, error } = await supabase
        .from('payroll')
        .select('*')
        .eq('employee_id', payrollRecord.employee_id)
        .gte('pay_period_start', `${new Date().getFullYear()}-01-01`)
        .lte('pay_period_end', `${new Date().getFullYear()}-12-31`)

      if (error) throw error

      const monthlyCalculations = Array.from({ length: 12 }, (_, index) => {
        const monthData = annualData.find(record => new Date(record.pay_period_start).getMonth() === index)
        return monthData ? {
          basicSalary: monthData.basic_salary || 0,
          allowances: monthData.allowances || 0,
          benefits: monthData.benefits || 0,
          nssf: monthData.nssf || 0,
          paye: monthData.tax || 0,
          month: index + 1
        } : {
          basicSalary: 0,
          allowances: 0,
          benefits: 0,
          nssf: 0,
          paye: 0,
          month: index + 1
        }
      })

      const annualTotals = monthlyCalculations.reduce((acc, calc) => ({
        basicSalary: acc.basicSalary + calc.basicSalary,
        allowances: acc.allowances + calc.allowances,
        benefits: acc.benefits + calc.benefits,
        nssf: acc.nssf + calc.nssf,
        paye: acc.paye + calc.paye
      }), { basicSalary: 0, allowances: 0, benefits: 0, nssf: 0, paye: 0 })

      const p9Content = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>P9A Form - ${payrollRecord.employee.first_name} ${payrollRecord.employee.last_name}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 2rem; font-size: 12px; line-height: 1.4; max-width: 1200px; margin-left: auto; margin-right: auto; padding: 1rem; }
    .container { background: white; padding: 2rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { text-align: center; margin-bottom: 2rem; font-weight: bold; }
    .header h1 { font-size: 1.2rem; margin-bottom: 0.5rem; color: #333; }
    .header h2 { font-size: 1rem; margin-bottom: 0.5rem; color: #555; }
    .company-info { text-align: center; margin-bottom: 1.5rem; }
    .info-section { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 2rem; }
    .info-item { display: flex; align-items: center; gap: 0.5rem; }
    .signature-line { border-bottom: 1px solid black; flex-grow: 1; min-width: 150px; }
    .p9-table { width: 100%; border-collapse: collapse; margin-bottom: 2rem; font-size: 10px; }
    .p9-table th, .p9-table td { border: 1px solid black; padding: 6px 8px; text-align: center; vertical-align: middle; }
    .p9-table th { background-color: #f0f0f0; font-weight: bold; font-size: 8px; line-height: 1.2; }
    .p9-table .month-col { width: 8%; text-align: left; padding-left: 8px; }
    .p9-table .amount-col { width: 7%; text-align: right; padding-right: 6px; }
    .p9-table .total-row { font-weight: bold; background-color: #f8f8f8; }
    .footer-totals { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin: 2rem 0; font-weight: bold; font-size: 11px; }
    .important-notes { margin-top: 2rem; font-size: 10px; line-height: 1.6; }
    .notes-title { font-weight: bold; margin-bottom: 0.5rem; }
    .generated-info { margin-top: 2rem; text-align: center; font-size: 10px; color: #666; }
    .bank-details { margin-top: 1rem; padding: 1rem; background-color: #f8f9fa; border-radius: 4px; border: 1px solid #dee2e6; font-size: 11px; }
    .bank-details-title { font-weight: bold; margin-bottom: 0.5rem; }
    .bank-details-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; }
    @media print {
      .container { box-shadow: none; padding: 0; }
      body { margin: 0; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>P9A DOMESTIC TAXES DEPARTMENT</h1>
      <h2>TAX DEDUCTION CARD YEAR: 2025</h2>
    </div>

    <div class="company-info">
      <p><strong>Newark Frontiers</strong></p>
      <p>Nairobi, Kenya</p>
      <p>Employer PIN: P051XXXXXX</p>
    </div>

    <div class="info-section">
      <div><span>Employers Name:</span><span class="signature-line">Newark Frontiers</span></div>
      <div><span>Employer's PIN:</span><span class="signature-line"></span></div>
      <div><span>Employee's Main Name:</span><span class="signature-line">${payrollRecord.employee.first_name} ${payrollRecord.employee.last_name}</span></div>
      <div><span>Employee's PIN:</span><span class="signature-line">${payrollRecord.employee.kra_pin || ''}</span></div>
      <div><span>Employee's Other Names:</span><span class="signature-line"></span></div>
    </div>

    <table class="p9-table">
      <thead>
        <tr>
          <th rowspan="3" class="month-col">MONTH</th>
          <th rowspan="3">Basic Salary<br/>Kshs.<br/>(A)</th>
          <th colspan="3">Benefits<br/>Non-Cash<br/>Kshs.</th>
          <th rowspan="3">Total Gross<br/>Pay<br/>Kshs.<br/>(D)</th>
          <th rowspan="3">Owner-<br/>Occupied<br/>Interest<br/>Kshs.<br/>(F)</th>
          <th rowspan="3">Retirement<br/>Contribution<br/> & Owner<br/>Occupied<br/>Interest<br/>Kshs.<br/>(G)</th>
          <th rowspan="3">Chargeable<br/>Pay<br/>Kshs.<br/>(H)</th>
          <th rowspan="3">Tax<br/>Charged<br/>Kshs.<br/>(J)</th>
          <th rowspan="3">Personal<br/>Relief<br/>+ Insurance<br/>Relief<br/>Kshs.<br/>(K)</th>
          <th rowspan="3">PAYE Tax<br/>(J-K)<br/>Kshs.<br/>(L)</th>
        </tr>
        <tr>
          <th>E1<br/>30% of A</th>
          <th>E2<br/>Actual</th>
          <th>E3<br/>Fixed</th>
        </tr>
        <tr>
          <th>Value of<br/>Quarters<br/>Kshs.</th>
          <th>Amount of<br/>Interest<br/>Kshs.</th>
          <th>The lowest of<br/>E added to F<br/>Defined Contribution<br/>Retirement Scheme<br/>Kshs.</th>
        </tr>
      </thead>
      <tbody>
        ${monthlyCalculations.map((calc, index) => {
          const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
          const grossPay = calc.basicSalary + calc.allowances + calc.benefits
          const chargeablePay = grossPay - calc.nssf
          const personalRelief = 2400
          const payeTax = Math.max(0, calc.paye - personalRelief)
          const valueOfQuarters = 0 // Assume 0 for simplicity
          const interestAmount = 0 // Assume 0
          const retirementContribution = calc.nssf
          return `
            <tr>
              <td class="month-col">${monthNames[index]}</td>
              <td class="amount-col">${calc.basicSalary.toLocaleString('en-KE')}</td>
              <td class="amount-col">${(calc.basicSalary * 0.3).toLocaleString('en-KE')}</td>
              <td class="amount-col">${calc.benefits.toLocaleString('en-KE')}</td>
              <td class="amount-col">${valueOfQuarters.toLocaleString('en-KE')}</td>
              <td class="amount-col">${grossPay.toLocaleString('en-KE')}</td>
              <td class="amount-col">${interestAmount.toLocaleString('en-KE')}</td>
              <td class="amount-col">${retirementContribution.toLocaleString('en-KE')}</td>
              <td class="amount-col">${chargeablePay.toLocaleString('en-KE')}</td>
              <td class="amount-col">${calc.paye.toLocaleString('en-KE')}</td>
              <td class="amount-col">${personalRelief.toLocaleString('en-KE')}</td>
              <td class="amount-col">${payeTax.toLocaleString('en-KE')}</td>
            </tr>
          `
        }).join('')}
        <tr class="total-row">
          <td class="month-col">TOTALS</td>
          <td class="amount-col">${annualTotals.basicSalary.toLocaleString('en-KE')}</td>
          <td class="amount-col">${(annualTotals.basicSalary * 0.3).toLocaleString('en-KE')}</td>
          <td class="amount-col">${annualTotals.benefits.toLocaleString('en-KE')}</td>
          <td class="amount-col">${(0).toLocaleString('en-KE')}</td>
          <td class="amount-col">${(annualTotals.basicSalary + annualTotals.allowances + annualTotals.benefits).toLocaleString('en-KE')}</td>
          <td class="amount-col">${(0).toLocaleString('en-KE')}</td>
          <td class="amount-col">${annualTotals.nssf.toLocaleString('en-KE')}</td>
          <td class="amount-col">${(annualTotals.basicSalary + annualTotals.allowances + annualTotals.benefits - annualTotals.nssf).toLocaleString('en-KE')}</td>
          <td class="amount-col">${annualTotals.paye.toLocaleString('en-KE')}</td>
          <td class="amount-col">${(2400 * 12).toLocaleString('en-KE')}</td>
          <td class="amount-col">${Math.max(0, annualTotals.paye - (2400 * 12)).toLocaleString('en-KE')}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer-totals">
      <div>TOTAL CHARGEABLE PAY (COL. H) Kshs. ${(annualTotals.basicSalary + annualTotals.allowances + annualTotals.benefits - annualTotals.nssf).toLocaleString('en-KE')}</div>
      <div>TOTAL TAX (COL. L) Kshs. ${Math.max(0, annualTotals.paye - (2400 * 12)).toLocaleString('en-KE')}</div>
    </div>

    <div class="bank-details">
      <div class="bank-details-title">Bank Payment Details</div>
      <div class="bank-details-grid">
        <div><span>Bank Name:</span><span>${payrollRecord.employee.bank_name || 'Not Provided'}</span></div>
        <div><span>Branch:</span><span>${payrollRecord.employee.bank_branch || 'Not Provided'}</span></div>
        <div><span>Account Number:</span><span>${payrollRecord.employee.bank_account_number || 'Not Provided'}</span></div>
        <div><span>Payment Method:</span><span>${payrollRecord.employee.bank_account_number ? 'Bank Transfer' : 'Cash/Other'}</span></div>
      </div>
    </div>

    <div class="important-notes">
      <div class="notes-title">IMPORTANT</div>
      <div>1. Use P9A</div>
      <div style="margin-left: 1rem;">
        (a) For all liable employees and where director/employee received benefits in addition to cash emoluments.<br/>
        (b) Where an employee is eligible to deduction on owner occupier interest.
      </div>
      <div>2. Allowable interest in respect of any month must not exceed Kshs. 25,000/= or Kshs. 300,000 per year.</div>
      <div style="font-style: italic; margin-top: 1rem;">
        (See back of this card for further information required by the Department)
      </div>
    </div>

    <div class="generated-info">
      <p>Generated on: ${format(new Date(), 'dd/MM/yyyy HH:mm:ss')}</p>
      <p>Employee ID: ${payrollRecord.employee.national_id || payrollRecord.employee.id}</p>
    </div>
  </div>
</body>
</html>
      `

      const blob = new Blob([p9Content], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `P9_${payrollRecord.employee.first_name}_${payrollRecord.employee.last_name}_${new Date().getFullYear()}.html`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('P9 form generated successfully!')
    } catch (error: any) {
      console.error('Error generating P9:', error.message || error)
      toast.error('Error generating P9 form')
    }
  }

  const generatePayslip = (payrollRecord: PayrollRecord) => {
    const payslipContent = generatePayslipHTML(payrollRecord)
    const blob = new Blob([payslipContent], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Payslip_${payrollRecord.employee.first_name}_${payrollRecord.employee.last_name}_${format(new Date(payrollRecord.pay_period_start), 'MMMM_yyyy')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Payslip generated successfully!')
  }

  const handleDeletePayroll = async (payrollId: string) => {
    setIsDeleting(true)
    try {
      const { error: deductionsError } = await supabase
        .from('payroll_deductions')
        .delete()
        .eq('payroll_id', payrollId)

      if (deductionsError) throw deductionsError

      const { error } = await supabase
        .from('payroll')
        .delete()
        .eq('id', payrollId)

      if (error) throw error

      setDeletePayrollId(null)
      fetchPayrollData()
      toast.success('Payroll deleted successfully!')
    } catch (error: any) {
      console.error('Error deleting payroll:', error.message || error)
      toast.error('Failed to delete payroll')
    } finally {
      setIsDeleting(false)
    }
  }

  const filteredEmployees = employees.filter(emp =>
    `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(employeeSearch.toLowerCase()) ||
    (emp.email || '').toLowerCase().includes(employeeSearch.toLowerCase())
  )

  const filteredTerminatedEmployees = terminatedEmployees.filter(emp =>
    `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(terminatedEmployeeSearch.toLowerCase()) ||
    (emp.email || '').toLowerCase().includes(terminatedEmployeeSearch.toLowerCase())
  )

  const uniqueDepartments = [...new Set(payrollRecords.map(record => record.employee.department?.name || 'No Department'))]

  const filteredPayroll = payrollRecords.filter(record => {
    const firstName = record.employee.first_name || '';
    const lastName = record.employee.last_name || '';
    const email = record.employee.email || '';
    const matchesSearch =
      firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || (statusFilter === 'final_dues' ? record.is_final_dues : record.status === statusFilter);

    const matchesDepartment = departmentFilter === 'all' || record.employee.department?.name === departmentFilter;

    const startDate = new Date(record.pay_period_start)
    const endDate = new Date(record.pay_period_end)
    const matchesDate = (!dateRange.from || startDate >= dateRange.from) &&
                        (!dateRange.to || endDate <= dateRange.to);

    return matchesSearch && matchesStatus && matchesDepartment && matchesDate;
  })

  const paginatedPayroll = filteredPayroll.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const totalPages = Math.ceil(filteredPayroll.length / pageSize)

  const totalPayroll = filteredPayroll.reduce((sum, record) => sum + record.net_salary, 0)
  const processedPayroll = filteredPayroll.filter(record => record.status === 'processed').length
  const pendingPayroll = filteredPayroll.filter(record => record.status === 'draft').length
  const finalDuesCount = filteredPayroll.filter(record => record.is_final_dues).length

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-indigo-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-blue-600"></div>
      </div>
    )
  }

  return (
    <PasswordProtection>
      <div className="container mx-auto px-4 py-8 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-indigo-900 min-h-screen">
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">Payroll Management</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Streamlined payroll processing, reporting, and final dues management</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={downloadAllPayslips}
                variant="outline"
                className="border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full flex items-center gap-2 px-4 py-2"
                disabled={filteredPayroll.length === 0}
              >
                <Download className="h-4 w-4" />
                All Payslips
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full flex items-center gap-2 px-4 py-2">
                    <FileText className="h-4 w-4" />
                    Reports
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-blue-200 dark:border-blue-800 rounded-xl shadow-xl">
                  <DropdownMenuLabel className="text-blue-700 dark:text-blue-300">Payroll Reports</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-blue-100 dark:bg-blue-900" />
                  <DropdownMenuItem
                    onClick={generatePayrollSummaryReport}
                    className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Summary Report
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={generateDetailedPayrollReport}
                    className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Detailed Report
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={generateBankTransferReport}
                    className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md"
                  >
                    <Banknote className="mr-2 h-4 w-4" />
                    Bank Transfer
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={generatePAYEReport}
                    className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    PAYE Report
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md">
                      <FileText className="mr-2 h-4 w-4" />
                      NSSF Reports
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="w-48 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-blue-200 dark:border-blue-800 rounded-xl shadow-xl ml-2">
                      <DropdownMenuItem onClick={() => generateNSSFReport('full')} className="hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md">
                        Full NSSF
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => generateNSSFReport('tier1')} className="hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md">
                        Tier I
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => generateNSSFReport('tier2')} className="hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md">
                        Tier II
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuItem
                    onClick={generateSHIFReport}
                    className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    SHIF Report
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={generateHousingLevyReport}
                    className="text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer rounded-md"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Housing Levy
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <AdminProtection>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-4 py-2 flex items-center gap-2 transition-colors shadow-md">
                      <Plus className="h-4 w-4" />
                      Bulk Process
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[80vw] max-h-[80vh] overflow-y-auto bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl p-6 shadow-2xl border border-indigo-200 dark:border-indigo-800">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">Bulk Payroll Processing</DialogTitle>
                      <DialogDescription className="text-gray-600 dark:text-gray-400">
                        Process payroll for multiple active employees at once
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6 mt-6">
                      <Tabs defaultValue="details" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger value="details">Payroll Details</TabsTrigger>
                          <TabsTrigger value="employees">Select Employees</TabsTrigger>
                        </TabsList>
                        <TabsContent value="details" className="space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Pay Period Start</Label>
                              <Input
                                type="date"
                                value={bulkPayroll.pay_period_start}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, pay_period_start: e.target.value }))}
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Pay Period End</Label>
                              <Input
                                type="date"
                                value={bulkPayroll.pay_period_end}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, pay_period_end: e.target.value }))}
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Allowances (KSh)</Label>
                              <Input
                                type="number"
                                value={bulkPayroll.allowances}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, allowances: Number(e.target.value) }))}
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition"
                              />
                              <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                              <Textarea
                                value={bulkPayroll.allowances_description}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, allowances_description: e.target.value }))}
                                placeholder="Allowances description"
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition h-24"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Benefits (KSh)</Label>
                              <Input
                                type="number"
                                value={bulkPayroll.benefits}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, benefits: Number(e.target.value) }))}
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition"
                              />
                              <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                              <Textarea
                                value={bulkPayroll.benefits_description}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, benefits_description: e.target.value }))}
                                placeholder="Benefits description"
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition h-24"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Other Deductions (KSh)</Label>
                              <Input
                                type="number"
                                value={bulkPayroll.deductions}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, deductions: Number(e.target.value) }))}
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition"
                              />
                              <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                              <Textarea
                                value={bulkPayroll.deductions_description}
                                onChange={(e) => setBulkPayroll(prev => ({ ...prev, deductions_description: e.target.value }))}
                                placeholder="Deductions description"
                                className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition h-24"
                              />
                            </div>
                          </div>
                        </TabsContent>
                        <TabsContent value="employees" className="space-y-4">
                          <div className="flex justify-between items-center">
                            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Select Employees ({selectedEmployees.length} selected)</Label>
                            <Button variant="link" onClick={selectAllEmployees} className="text-indigo-600 dark:text-indigo-400 hover:underline">
                              {selectedEmployees.length === employees.length ? 'Deselect All' : 'Select All'}
                            </Button>
                          </div>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                              placeholder="Search employees..."
                              value={employeeSearch}
                              onChange={(e) => setEmployeeSearch(e.target.value)}
                              className="pl-10 mb-4 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 transition"
                            />
                          </div>
                          <div className="border border-indigo-200 dark:border-indigo-800 rounded-xl max-h-[40vh] overflow-y-auto shadow-inner">
                            <Table>
                              <TableHeader className="sticky top-0 bg-blue-50 dark:bg-indigo-900/50 z-10">
                                <TableRow>
                                  <TableHead className="w-12">Select</TableHead>
                                  <TableHead>Employee</TableHead>
                                  <TableHead>Department</TableHead>
                                  <TableHead>Basic Salary</TableHead>
                                  <TableHead>Bank Details</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {filteredEmployees.map(employee => (
                                  <TableRow key={employee.id} className="hover:bg-blue-50 dark:hover:bg-indigo-900/50 transition">
                                    <TableCell>
                                      <Checkbox
                                        checked={selectedEmployees.includes(employee.id)}
                                        onCheckedChange={() => toggleEmployeeSelection(employee.id)}
                                      />
                                    </TableCell>
                                    <TableCell className="font-medium">{employee.first_name} {employee.last_name}</TableCell>
                                    <TableCell>{employee.department?.name || 'N/A'}</TableCell>
                                    <TableCell>KSh {employee.salary?.toLocaleString() || '0'}</TableCell>
                                    <TableCell>
                                      {employee.bank_name ? (
                                        <div className="text-xs space-y-0.5">
                                          <div className="font-medium">{employee.bank_name}</div>
                                          <div>{employee.bank_branch}</div>
                                          <div>{employee.bank_account_number}</div>
                                        </div>
                                      ) : (
                                        <span className="text-gray-400 text-xs italic">No bank details</span>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </TabsContent>
                      </Tabs>
                      <div className="flex justify-end gap-3">
                        <Button
                          variant="outline"
                          onClick={() => setSelectedEmployees([])}
                          className="border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full px-4 py-2"
                        >
                          Clear Selection
                        </Button>
                        <Button
                          onClick={processBulkPayroll}
                          disabled={isBulkProcessing || selectedEmployees.length === 0}
                          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4 py-2 disabled:opacity-50 flex items-center gap-2"
                        >
                          {isBulkProcessing ? 'Processing...' : `Process ${selectedEmployees.length} Employees`}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4 py-2 flex items-center gap-2 transition-colors shadow-md">
                      <Plus className="h-4 w-4" />
                      Single Process
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl p-6 shadow-2xl border border-blue-200 dark:border-blue-800">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">Single Payroll Processing</DialogTitle>
                      <DialogDescription className="text-gray-600 dark:text-gray-400">
                        Process payroll for an individual active employee
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6 mt-6">
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Employee</Label>
                        {/* Search input for employee filter */}
                        <div className="relative mb-2">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <Input
                            placeholder="Search employee by name or email..."
                            value={singleEmployeeSearch}
                            onChange={(e) => setSingleEmployeeSearch(e.target.value)}
                            className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                          />
                        </div>
                        <Select value={newPayroll.employee_id} onValueChange={(value) => {
                          const employee = employees.find(emp => emp.id === value)
                          if (employee) {
                            setNewPayroll(prev => ({
                              ...prev,
                              employee_id: value,
                              basic_salary: employee.salary || 0,
                            }))
                          }
                        }}>
                          <SelectTrigger className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition">
                            <SelectValue placeholder="Select employee" />
                          </SelectTrigger>
                          <SelectContent className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-gray-200 dark:border-gray-600 rounded-xl max-h-60 overflow-y-auto">
                            {employees
                              .filter(emp =>
                                `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(singleEmployeeSearch.toLowerCase()) ||
                                (emp.email || '').toLowerCase().includes(singleEmployeeSearch.toLowerCase())
                              )
                              .map(employee => (
                                <SelectItem key={employee.id} value={employee.id} className="hover:bg-blue-100 dark:hover:bg-blue-900/50">
                                  {employee.first_name} {employee.last_name} - {employee.department?.name || 'N/A'}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Basic Salary (KSh)</Label>
                        <Input
                          type="number"
                          value={newPayroll.basic_salary}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, basic_salary: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</Label>
                          <Input
                            type="date"
                            value={newPayroll.pay_period_start}
                            onChange={(e) => setNewPayroll(prev => ({ ...prev, pay_period_start: e.target.value }))}
                            className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                          />
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">End Date</Label>
                          <Input
                            type="date"
                            value={newPayroll.pay_period_end}
                            onChange={(e) => setNewPayroll(prev => ({ ...prev, pay_period_end: e.target.value }))}
                            className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Allowances (KSh)</Label>
                        <Input
                          type="number"
                          value={newPayroll.allowances}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, allowances: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                        />
                        <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                        <Textarea
                          value={newPayroll.allowances_description}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, allowances_description: e.target.value }))}
                          placeholder="Allowances description"
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition h-20"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Benefits (KSh)</Label>
                        <Input
                          type="number"
                          value={newPayroll.benefits}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, benefits: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                        />
                        <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                        <Textarea
                          value={newPayroll.benefits_description}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, benefits_description: e.target.value }))}
                          placeholder="Benefits description"
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition h-20"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Other Deductions (KSh)</Label>
                        <Input
                          type="number"
                          value={newPayroll.deductions}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, deductions: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
                        />
                        <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                        <Textarea
                          value={newPayroll.deductions_description}
                          onChange={(e) => setNewPayroll(prev => ({ ...prev, deductions_description: e.target.value }))}
                          placeholder="Deductions description"
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 transition h-20"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        {[
                          { label: 'NSSF Tier I', value: calculateDeductions(newPayroll.basic_salary + newPayroll.allowances + newPayroll.benefits).nssf_tier_i },
                          { label: 'NSSF Tier II', value: calculateDeductions(newPayroll.basic_salary + newPayroll.allowances + newPayroll.benefits).nssf_tier_ii },
                          { label: 'SHIF', value: calculateDeductions(newPayroll.basic_salary + newPayroll.allowances + newPayroll.benefits).shif },
                          { label: 'Housing Levy', value: calculateDeductions(newPayroll.basic_salary + newPayroll.allowances + newPayroll.benefits).housing_levy }
                        ].map(({ label, value }) => (
                          <Card key={label} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl shadow-inner">
                            <Label className="text-sm text-gray-700 dark:text-gray-300">{label}</Label>
                            <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">KSh {value.toLocaleString()}</div>
                          </Card>
                        ))}
                      </div>
                      <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-xl font-bold text-gray-900 dark:text-white">
                          Net Salary: KSh {calculateNetSalary(newPayroll).netSalary.toLocaleString()}
                        </div>
                        <Button
                          onClick={processPayroll}
                          disabled={isProcessing}
                          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6 py-3 shadow-md flex items-center gap-2"
                        >
                          {isProcessing ? 'Processing...' : 'Process Payroll'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-red-600 hover:bg-red-700 text-white rounded-full px-4 py-2 flex items-center gap-2 transition-colors shadow-md">
                      <AlertTriangle className="h-4 w-4" />
                      Final Dues
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl p-6 shadow-2xl border border-red-200 dark:border-red-800">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">Process Final Dues</DialogTitle>
                      <DialogDescription className="text-gray-600 dark:text-gray-400">
                        Process prorated payroll for terminated employees based on days worked
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6 mt-6">
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Terminated Employee</Label>
                        <Select value={finalDues.employee_id} onValueChange={(value) => {
                          setFinalDues(prev => ({ ...prev, employee_id: value }))
                          fetchEmployeeExit(value)
                          const employee = terminatedEmployees.find(emp => emp.id === value)
                          setSelectedTerminatedEmployee(employee || null)
                        }}>
                          <SelectTrigger className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition">
                            <SelectValue placeholder="Select terminated employee" />
                          </SelectTrigger>
                          <SelectContent className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-gray-200 dark:border-gray-600 rounded-xl max-h-60 overflow-y-auto">
                            {terminatedEmployees.map(employee => (
                              <SelectItem key={employee.id} value={employee.id} className="hover:bg-red-50 dark:hover:bg-red-900/50">
                                {employee.first_name} {employee.last_name} - {employee.department?.name || 'N/A'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {employeeExit && (
                        <div className="bg-red-50 dark:bg-red-900/50 p-4 rounded-xl">
                          <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Last Working Day</Label>
                          <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">{format(new Date(employeeExit.last_working_day), 'dd MMM yyyy')}</div>
                          <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Days Worked</Label>
                          <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">{finalDues.days_worked}</div>
                        </div>
                      )}
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Prorated Basic Salary (KSh)</Label>
                        <Input
                          type="number"
                          value={finalDues.prorated_basic}
                          disabled
                          className="mt-1 bg-gray-100 dark:bg-gray-600 border-gray-200 dark:border-gray-600 rounded-lg"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</Label>
                          <Input
                            type="date"
                            value={finalDues.pay_period_start}
                            disabled
                            className="mt-1 bg-gray-100 dark:bg-gray-600 border-gray-200 dark:border-gray-600 rounded-lg"
                          />
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">End Date</Label>
                          <Input
                            type="date"
                            value={finalDues.pay_period_end}
                            disabled
                            className="mt-1 bg-gray-100 dark:bg-gray-600 border-gray-200 dark:border-gray-600 rounded-lg"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Allowances (KSh)</Label>
                        <Input
                          type="number"
                          value={finalDues.allowances}
                          onChange={(e) => setFinalDues(prev => ({ ...prev, allowances: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition"
                        />
                        <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                        <Textarea
                          value={finalDues.allowances_description}
                          onChange={(e) => setFinalDues(prev => ({ ...prev, allowances_description: e.target.value }))}
                          placeholder="Allowances description"
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition h-20"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Benefits (KSh)</Label>
                        <Input
                          type="number"
                          value={finalDues.benefits}
                          onChange={(e) => setFinalDues(prev => ({ ...prev, benefits: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition"
                        />
                        <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                        <Textarea
                          value={finalDues.benefits_description}
                          onChange={(e) => setFinalDues(prev => ({ ...prev, benefits_description: e.target.value }))}
                          placeholder="Benefits description"
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition h-20"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Other Deductions (KSh)</Label>
                        <Input
                          type="number"
                          value={finalDues.deductions}
                          onChange={(e) => setFinalDues(prev => ({ ...prev, deductions: Number(e.target.value) }))}
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition"
                        />
                        <Label className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">Description</Label>
                        <Textarea
                          value={finalDues.deductions_description}
                          onChange={(e) => setFinalDues(prev => ({ ...prev, deductions_description: e.target.value }))}
                          placeholder="Deductions description"
                          className="mt-1 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 transition h-20"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        {[
                          { label: 'NSSF Tier I', value: finalDues.nssf_tier_i },
                          { label: 'NSSF Tier II', value: finalDues.nssf_tier_ii },
                          { label: 'SHIF', value: finalDues.shif },
                          { label: 'Housing Levy', value: finalDues.housing_levy }
                        ].map(({ label, value }) => (
                          <Card key={label} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl shadow-inner">
                            <Label className="text-sm text-gray-700 dark:text-gray-300">{label}</Label>
                            <div className="text-lg font-semibold text-gray-900 dark:text-white mt-1">KSh {value.toLocaleString()}</div>
                          </Card>
                        ))}
                      </div>
                      <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-xl font-bold text-gray-900 dark:text-white">
                          Net Salary: KSh {calculateNetSalary(finalDues).netSalary.toLocaleString()}
                        </div>
                        <Button
                          onClick={processFinalDues}
                          disabled={isFinalDuesProcessing || !employeeExit}
                          className="bg-red-600 hover:bg-red-700 text-white rounded-full px-6 py-3 shadow-md flex items-center gap-2"
                        >
                          {isFinalDuesProcessing ? 'Processing...' : 'Process Final Dues'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </AdminProtection>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { title: 'Total Payroll', value: `KSh ${totalPayroll.toLocaleString()}`, desc: 'Filtered total', icon: DollarSign, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400' },
              { title: 'Processed', value: processedPayroll, desc: 'Completed', icon: TrendingUp, color: 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400' },
              { title: 'Pending', value: pendingPayroll, desc: 'Awaiting', icon: Settings, color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900 dark:text-yellow-400' },
              { title: 'Final Dues', value: finalDuesCount, desc: 'Terminated', icon: AlertTriangle, color: 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400' }
            ].map(({ title, value, desc, icon: Icon, color }) => (
              <Card key={title} className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-xl hover:shadow-2xl transition-all rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <CardHeader className="flex flex-row items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                  <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</CardTitle>
                  <div className={`${color} p-2 rounded-full`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-xl rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-transparent border-gray-200 dark:border-gray-600 rounded-full focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-transparent border-gray-200 dark:border-gray-600 rounded-full focus:ring-2 focus:ring-blue-500 transition">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-gray-200 dark:border-gray-600 rounded-xl">
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="processed">Processed</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="final_dues">Final Dues</SelectItem>
                </SelectContent>
              </Select>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="bg-transparent border-gray-200 dark:border-gray-600 rounded-full focus:ring-2 focus:ring-blue-500 transition">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-gray-200 dark:border-gray-600 rounded-xl max-h-60 overflow-y-auto">
                  <SelectItem value="all">All Departments</SelectItem>
                  {uniqueDepartments.map(dept => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal bg-transparent border-gray-200 dark:border-gray-600 rounded-full focus:ring-2 focus:ring-blue-500 transition",
                      !dateRange.from && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Pay Period Range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-white/95 dark:bg-gray-800/95 backdrop-blur-md border-gray-200 dark:border-gray-600 rounded-xl" align="start">
                  <Calendar
                    mode="range"
                    selected={dateRange}
                    onSelect={(range) => setDateRange(range ?? { from: undefined, to: undefined })}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </Card>

          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-xl rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-100 dark:bg-blue-900/50">
                    <TableHead>Employee</TableHead>
                    <TableHead>National ID</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Basic</TableHead>
                    <TableHead>Allowances</TableHead>
                    <TableHead>Deductions</TableHead>
                    <TableHead>Net Salary</TableHead>
                    <TableHead>Bank</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPayroll.map((record) => (
                    <TableRow key={record.id} className="hover:bg-blue-50/50 dark:hover:bg-blue-900/30 transition">
                      <TableCell>
                        <div className="font-medium">{record.employee.first_name} {record.employee.last_name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{record.employee.email}</div>
                      </TableCell>
                      <TableCell>{record.employee.national_id || 'N/A'}</TableCell>
                      <TableCell className="text-sm">
                        {format(new Date(record.pay_period_start), 'MMM dd')} - {format(new Date(record.pay_period_end), 'MMM dd, yy')}
                      </TableCell>
                      <TableCell>KSh {record.basic_salary.toLocaleString()}</TableCell>
                      <TableCell>KSh {record.allowances.toLocaleString()}</TableCell>
                      <TableCell>KSh {((record.deductions || 0) + (record.tax || 0) + (record.nssf || 0) + (record.shif || 0) + (record.housing_levy || 0)).toLocaleString()}</TableCell>
                      <TableCell className="font-medium text-green-600 dark:text-green-400">
                        KSh {record.net_salary.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {record.employee.bank_name ? (
                          <div className="text-xs space-y-0.5">
                            <div className="font-medium">{record.employee.bank_name}</div>
                            <div>{record.employee.bank_branch || 'N/A'}</div>
                            <div>{record.employee.bank_account_number || 'N/A'}</div>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs italic">No details</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={cn(
                            record.status === 'paid' && 'bg-green-500/20 text-green-700 dark:bg-green-500/20 dark:text-green-300',
                            record.status === 'processed' && 'bg-blue-500/20 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
                            record.status === 'draft' && 'bg-yellow-500/20 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300',
                            record.is_final_dues && 'bg-red-500/20 text-red-700 dark:bg-red-500/20 dark:text-red-300',
                            'rounded-full px-3 py-1 font-medium'
                          )}
                        >
                          {record.is_final_dues ? 'Final Dues' : record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => generateP9Form(record)}
                            className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full p-2"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => generatePayslip(record)}
                            className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full p-2"
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedPayroll(record)
                              fetchDeductions(record.id)
                            }}
                            className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full p-2"
                          >
                            <Settings className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeletePayrollId(record.id)}
                            className="text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full p-2"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {paginatedPayroll.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No payroll records found matching your filters
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            <Pagination className="mt-4">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      if (currentPage > 1) setCurrentPage(currentPage - 1)
                    }}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <PaginationItem key={page}>
                    <PaginationLink 
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        setCurrentPage(page)
                      }}
                      isActive={currentPage === page}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext 
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      if (currentPage < totalPages) setCurrentPage(currentPage + 1)
                    }}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </Card>

          {deletePayrollId && (
            <Dialog open={!!deletePayrollId} onOpenChange={() => setDeletePayrollId(null)}>
              <DialogContent className="sm:max-w-md bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl p-6 shadow-2xl border border-red-200 dark:border-red-800">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold text-red-700 dark:text-red-400 flex items-center gap-2">
                    <Trash2 className="h-5 w-5" /> Confirm Deletion
                  </DialogTitle>
                  <DialogDescription className="text-gray-600 dark:text-gray-400 mt-2">
                    This action cannot be undone. Are you sure you want to delete this payroll record?
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="mt-6 flex flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setDeletePayrollId(null)}
                    className="border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full px-4 py-2"
                    disabled={isDeleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleDeletePayroll(deletePayrollId)}
                    className="bg-red-600 hover:bg-red-700 text-white rounded-full px-4 py-2 flex items-center gap-2"
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {selectedPayroll && (
            <Dialog open={!!selectedPayroll} onOpenChange={() => setSelectedPayroll(null)}>
              <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl p-6 shadow-2xl border border-blue-200 dark:border-blue-800">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                    Payroll Details for {selectedPayroll.employee.first_name} {selectedPayroll.employee.last_name}
                  </DialogTitle>
                  <DialogDescription className="text-gray-600 dark:text-gray-400 mt-1">
                    Period: {format(new Date(selectedPayroll.pay_period_start), 'MMM dd, yyyy')} - {format(new Date(selectedPayroll.pay_period_end), 'MMM dd, yyyy')}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <Card className="bg-gray-50/50 dark:bg-gray-700/50 rounded-xl p-4 shadow-inner">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Earnings</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700 dark:text-gray-300">Basic Salary</span>
                        <span className="font-medium">KSh {selectedPayroll.basic_salary.toLocaleString()}</span>
                      </div>
                      {selectedPayroll.allowances > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-700 dark:text-gray-300">Allowances</span>
                          <span className="font-medium">KSh {selectedPayroll.allowances.toLocaleString()}</span>
                        </div>
                      )}
                      {selectedPayroll.benefits > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-700 dark:text-gray-300">Benefits</span>
                          <span className="font-medium">KSh {selectedPayroll.benefits.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-medium pt-2 border-t border-gray-200 dark:border-gray-700 text-sm">
                        <span>Gross Pay</span>
                        <span>KSh {(selectedPayroll.basic_salary + selectedPayroll.allowances + selectedPayroll.benefits).toLocaleString()}</span>
                      </div>
                    </div>
                  </Card>
                  <Card className="bg-gray-50/50 dark:bg-gray-700/50 rounded-xl p-4 shadow-inner">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Deductions</h3>
                    <div className="space-y-3">
                      {[
                        { label: 'PAYE Tax', value: selectedPayroll.tax || 0 },
                        { label: 'NSSF', value: selectedPayroll.nssf || 0 },
                        { label: 'SHIF', value: selectedPayroll.shif || 0 },
                        { label: 'Housing Levy', value: selectedPayroll.housing_levy || 0 },
                        { label: 'Other', value: selectedPayroll.deductions || 0 }
                      ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between text-sm">
                          <span className="text-gray-700 dark:text-gray-300">{label}</span>
                          <span className="font-medium">KSh {value.toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="flex justify-between font-medium pt-2 border-t border-gray-200 dark:border-gray-700 text-sm">
                        <span>Total Deductions</span>
                        <span>KSh {((selectedPayroll.deductions || 0) + (selectedPayroll.tax || 0) + (selectedPayroll.nssf || 0) + (selectedPayroll.shif || 0) + (selectedPayroll.housing_levy || 0)).toLocaleString()}</span>
                      </div>
                    </div>
                  </Card>
                </div>
                <Card className="mt-6 bg-green-50/50 dark:bg-green-900/30 rounded-xl p-4 shadow-inner">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span className="text-gray-900 dark:text-white">Net Salary</span>
                    <span className="text-green-600 dark:text-green-400">KSh {selectedPayroll.net_salary.toLocaleString()}</span>
                  </div>
                </Card>
                <Card className="mt-6 bg-gray-50/50 dark:bg-gray-700/50 rounded-xl p-4 shadow-inner">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Bank Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="text-gray-700 dark:text-gray-300">Bank Name</Label>
                      <div className="font-medium mt-1">{selectedPayroll.employee.bank_name || 'N/A'}</div>
                    </div>
                    <div>
                      <Label className="text-gray-700 dark:text-gray-300">Branch</Label>
                      <div className="font-medium mt-1">{selectedPayroll.employee.bank_branch || 'N/A'}</div>
                    </div>
                    <div>
                      <Label className="text-gray-700 dark:text-gray-300">Account Number</Label>
                      <div className="font-medium mt-1">{selectedPayroll.employee.bank_account_number || 'N/A'}</div>
                    </div>
                    <div>
                      <Label className="text-gray-700 dark:text-gray-300">Method</Label>
                      <div className="font-medium mt-1">{selectedPayroll.employee.bank_account_number ? 'Bank Transfer' : 'Cash/Other'}</div>
                    </div>
                  </div>
                </Card>
                <div className="flex justify-end gap-3 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => generateP9Form(selectedPayroll)}
                    className="border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full px-4 py-2 flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    P9 Form
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => generatePayslip(selectedPayroll)}
                    className="border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full px-4 py-2 flex items-center gap-2"
                  >
                    <FileText className="h-4 w-4" />
                    Payslip
                  </Button>
                  <Button
                    onClick={() => setSelectedPayroll(null)}
                    className="bg-gray-600 hover:bg-gray-700 text-white rounded-full px-4 py-2"
                  >
                    Close
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
    </PasswordProtection>
  )
}
