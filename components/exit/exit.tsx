import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Search, UserMinus, UserPlus, AlertTriangle, CheckCircle, Clock, Filter, Eye, FileText, Download, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Employee {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    photo_url?: string;
    status: string;
    hire_date: string;
    position_id?: string;
    department_id?: string;
    created_at: string;
    updated_at: string;
    positions?: { title: string };
    departments?: { name: string };
}

interface ExitFormData {
    reason: string;
    exit_type: 'voluntary' | 'involuntary' | 'retirement' | 'layoff';
    last_working_day: Date;
    notes: string;
    handover_notes: string;
}

interface ReonboardFormData {
    new_position_id?: string;
    new_department_id?: string;
    start_date: Date;
    notes: string;
    salary?: number;
}

interface ExitRecord {
    id: string;
    employee_id: string;
    exit_type: string;
    reason_for_exit: string;
    last_working_day: string;
    handover_notes?: string;
    additional_notes?: string;
    created_at: string;
}

interface ReonboardingRecord {
    id: string;
    employee_id: string;
    reonboarding_notes?: string;
    reonboarded_at: string;
    created_at: string;
}

const ExitManagement: React.FC = () => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'terminated'>('all');
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [exitDialogOpen, setExitDialogOpen] = useState(false);
    const [reonboardDialogOpen, setReonboardDialogOpen] = useState(false);
    const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
    const [positions, setPositions] = useState<{ id: string; title: string }[]>([]);
    const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
    const [exitRecords, setExitRecords] = useState<ExitRecord[]>([]);
    const [reonboardingRecords, setReonboardingRecords] = useState<ReonboardingRecord[]>([]);

    const [exitForm, setExitForm] = useState<ExitFormData>({
        reason: '',
        exit_type: 'voluntary',
        last_working_day: new Date(),
        notes: '',
        handover_notes: ''
    });

    const [reonboardForm, setReonboardForm] = useState<ReonboardFormData>({
        start_date: new Date(),
        notes: '',
    });

    useEffect(() => {
        fetchEmployees();
        fetchPositions();
        fetchDepartments();
        if (selectedEmployee) {
            fetchExitRecords(selectedEmployee.id);
            fetchReonboardingRecords(selectedEmployee.id);
        }
    }, [selectedEmployee]);

    useEffect(() => {
        filterEmployees();
    }, [employees, searchTerm, statusFilter]);

    const fetchEmployees = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('employees')
                .select(`
                    *,
                    positions:positions!employees_position_id_fkey(title),
                    departments:departments!employees_department_id_fkey(name)
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setEmployees(data || []);
        } catch (error) {
            console.error('Error fetching employees:', error);
            toast.error('Failed to load employees');
        } finally {
            setLoading(false);
        }
    };

    const fetchPositions = async () => {
        try {
            const { data, error } = await supabase
                .from('positions')
                .select('id, title')
                .order('title');

            if (error) throw error;
            setPositions(data || []);
        } catch (error) {
            console.error('Error fetching positions:', error);
        }
    };

    const fetchDepartments = async () => {
        try {
            const { data, error } = await supabase
                .from('departments')
                .select('id, name')
                .order('name');

            if (error) throw error;
            setDepartments(data || []);
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    };

    const fetchExitRecords = async (employeeId: string) => {
        try {
            const { data, error } = await supabase
                .from('employee_exits')
                .select('*')
                .eq('employee_id', employeeId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setExitRecords(data || []);
        } catch (error) {
            console.error('Error fetching exit records:', error);
        }
    };

    const fetchReonboardingRecords = async (employeeId: string) => {
        try {
            const { data, error } = await supabase
                .from('employee_reonboardings')
                .select('*')
                .eq('employee_id', employeeId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setReonboardingRecords(data || []);
        } catch (error) {
            console.error('Error fetching reonboarding records:', error);
        }
    };

    const filterEmployees = () => {
        let filtered = employees;

        // Filter by status
        if (statusFilter !== 'all') {
            filtered = filtered.filter(emp => emp.status === statusFilter);
        }

        // Filter by search term
        if (searchTerm) {
            const search = (searchTerm || '').toLowerCase();
            filtered = filtered.filter(emp =>
                (
                    ((emp.first_name || '') + ' ' + (emp.last_name || '')).toLowerCase().includes(search)
                ) ||
                ((emp.email || '').toLowerCase().includes(search))
            );
        }

        setFilteredEmployees(filtered);
    };

    const handleExitEmployee = async () => {
        if (!selectedEmployee) return;

        try {
            // Update employee status
            const { error: employeeError } = await supabase
                .from('employees')
                .update({
                    status: 'terminated',
                    updated_at: new Date().toISOString()
                })
                .eq('id', selectedEmployee.id);

            if (employeeError) throw employeeError;

            // Create exit record
            const { error: exitError } = await supabase
                .from('employee_exits')
                .insert({
                    employee_id: selectedEmployee.id,
                    exit_type: exitForm.exit_type,
                    reason_for_exit: exitForm.reason,
                    last_working_day: exitForm.last_working_day.toISOString().split('T')[0],
                    handover_notes: exitForm.handover_notes || null,
                    additional_notes: exitForm.notes || null
                });

            if (exitError) throw exitError;

            toast.success(`${selectedEmployee.first_name} ${selectedEmployee.last_name} has been successfully exited`);
            setExitDialogOpen(false);
            setSelectedEmployee(null);
            fetchEmployees();

            // Reset form
            setExitForm({
                reason: '',
                exit_type: 'voluntary',
                last_working_day: new Date(),
                notes: '',
                handover_notes: ''
            });
        } catch (error) {
            console.error('Error exiting employee:', error);
            toast.error('Failed to exit employee');
        }
    };

    const handleReonboardEmployee = async () => {
        if (!selectedEmployee) return;

        try {
            const updateData: any = {
                status: 'active',
                updated_at: new Date().toISOString()
            };

            // Update position and department if provided
            if (reonboardForm.new_position_id) {
                updateData.position_id = reonboardForm.new_position_id;
            }
            if (reonboardForm.new_department_id) {
                updateData.department_id = reonboardForm.new_department_id;
            }

            // Update employee status
            const { error: employeeError } = await supabase
                .from('employees')
                .update(updateData)
                .eq('id', selectedEmployee.id);

            if (employeeError) throw employeeError;

            // Create reonboarding record
            const { error: reonboardError } = await supabase
                .from('employee_reonboardings')
                .insert({
                    employee_id: selectedEmployee.id,
                    reonboarding_notes: reonboardForm.notes || null,
                    reonboarded_at: reonboardForm.start_date.toISOString()
                });

            if (reonboardError) throw reonboardError;

            toast.success(`${selectedEmployee.first_name} ${selectedEmployee.last_name} has been successfully reonboarded`);
            setReonboardDialogOpen(false);
            setSelectedEmployee(null);
            fetchEmployees();

            // Reset form
            setReonboardForm({
                start_date: new Date(),
                notes: '',
            });
        } catch (error) {
            console.error('Error reonboarding employee:', error);
            toast.error('Failed to reonboard employee');
        }
    };

    const generateExitReport = async () => {
        try {
            const { data: exitData, error } = await supabase
                .from('employee_exits')
                .select(`
                    *,
                    employees:employees!employee_exits_employee_id_fkey(
                        first_name,
                        last_name,
                        email,
                        hire_date,
                        positions:positions!employees_position_id_fkey(title),
                        departments:departments!employees_department_id_fkey(name)
                    )
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const htmlContent = generateExitReportHTML(exitData || []);
            downloadReport(htmlContent, 'employee-exit-report.html');
            toast.success('Exit report generated successfully!');
        } catch (error) {
            console.error('Error generating exit report:', error);
            toast.error(
                `Failed to generate exit report: ${typeof error === 'object' && error !== null && 'message' in error
                    ? (error as { message?: string }).message
                    : 'Unknown error'
                }`
            );
        }
    };

    const generateOnboardingReport = async () => {
        try {
            const { data: reonboardingData, error } = await supabase
                .from('employee_reonboardings')
                .select(`
                    *,
                    employees:employees!employee_reonboardings_employee_id_fkey(
                        first_name,
                        last_name,
                        email,
                        hire_date,
                        positions:positions!employees_position_id_fkey(title),
                        departments:departments!employees_department_id_fkey(name)
                    )
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const htmlContent = generateOnboardingReportHTML(reonboardingData || []);
            downloadReport(htmlContent, 'employee-onboarding-report.html');
            toast.success('Onboarding report generated successfully!');
        } catch (error) {
            console.error('Error generating onboarding report:', error);
            toast.error(
                `Failed to generate onboarding report: ${typeof error === 'object' && error !== null && 'message' in error
                    ? (error as { message?: string }).message
                    : 'Unknown error'
                }`
            );
        }
    };

    const generateFullReport = async () => {
        try {
            const [exitResponse, reonboardingResponse, employeesResponse] = await Promise.all([
                supabase
                    .from('employee_exits')
                    .select(`
                        *,
                        employees:employees!employee_exits_employee_id_fkey(
                            first_name,
                            last_name,
                            email,
                            hire_date,
                            positions:positions!employees_position_id_fkey(title),
                            departments:departments!employees_department_id_fkey(name)
                        )
                    `)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('employee_reonboardings')
                    .select(`
                        *,
                        employees:employees!employee_reonboardings_employee_id_fkey(
                            first_name,
                            last_name,
                            email,
                            hire_date,
                            positions:positions!employees_position_id_fkey(title),
                            departments:departments!employees_department_id_fkey(name)
                        )
                    `)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('employees')
                    .select(`
                        *,
                        positions:positions!employees_position_id_fkey(title),
                        departments:departments!employees_department_id_fkey(name)
                    `)
                    .order('created_at', { ascending: false })
            ]);

            if (exitResponse.error) throw exitResponse.error;
            if (reonboardingResponse.error) throw reonboardingResponse.error;
            if (employeesResponse.error) throw employeesResponse.error;

            const htmlContent = generateFullReportHTML(
                exitResponse.data || [],
                reonboardingResponse.data || [],
                employeesResponse.data || []
            );
            downloadReport(htmlContent, 'comprehensive-hr-report.html');
            toast.success('Comprehensive report generated successfully!');
        } catch (error) {
            console.error('Error generating full report:', error);
            toast.error(
                `Failed to generate comprehensive report: ${typeof error === 'object' && error !== null && 'message' in error
                    ? (error as { message?: string }).message
                    : 'Unknown error'
                }`
            );
        }
    };

    const generateExitReportHTML = (exitData: any[]) => {
        const now = new Date().toLocaleString();
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Employee Exit Report</title>
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        min-height: 100vh;
                        padding: 20px;
                    }
                    .container {
                        max-width: 1200px;
                        margin: 0 auto;
                        background: white;
                        border-radius: 15px;
                        box-shadow: 0 20px 60px rgba(0,0,0,0.1);
                        overflow: hidden;
                    }
                    .header {
                        background: linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%);
                        color: white;
                        padding: 40px;
                        text-align: center;
                    }
                    .header h1 {
                        font-size: 2.5rem;
                        margin-bottom: 10px;
                        text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                    }
                    .header p {
                        font-size: 1.1rem;
                        opacity: 0.9;
                    }
                    .content {
                        padding: 40px;
                    }
                    .stats {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                        gap: 20px;
                        margin-bottom: 40px;
                    }
                    .stat-card {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 25px;
                        border-radius: 12px;
                        text-align: center;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                    }
                    .stat-number {
                        font-size: 2.5rem;
                        font-weight: bold;
                        margin-bottom: 5px;
                    }
                    .stat-label {
                        font-size: 1rem;
                        opacity: 0.9;
                    }
                    .table-container {
                        overflow-x: auto;
                        margin-top: 30px;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        background: white;
                        border-radius: 12px;
                        overflow: hidden;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                    }
                    th {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 15px;
                        text-align: left;
                        font-weight: 600;
                    }
                    td {
                        padding: 15px;
                        border-bottom: 1px solid #eee;
                    }
                    tr:hover {
                        background-color: #f8f9fa;
                    }
                    .exit-type {
                        padding: 4px 12px;
                        border-radius: 20px;
                        font-size: 0.85rem;
                        font-weight: 500;
                        color: white;
                    }
                    .voluntary { background: #28a745; }
                    .involuntary { background: #dc3545; }
                    .retirement { background: #17a2b8; }
                    .layoff { background: #ffc107; color: #333; }
                    .footer {
                        background: #f8f9fa;
                        padding: 20px;
                        text-align: center;
                        color: #666;
                        border-top: 1px solid #eee;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Employee Exit Report</h1>
                        <p>Generated on ${now}</p>
                    </div>
                    <div class="content">
                        <div class="stats">
                            <div class="stat-card">
                                <div class="stat-number">${exitData.length}</div>
                                <div class="stat-label">Total Exits</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-number">${exitData.filter(e => e.exit_type === 'voluntary').length}</div>
                                <div class="stat-label">Voluntary Exits</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-number">${exitData.filter(e => e.exit_type === 'involuntary').length}</div>
                                <div class="stat-label">Involuntary Exits</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-number">${exitData.filter(e => e.exit_type === 'retirement').length}</div>
                                <div class="stat-label">Retirements</div>
                            </div>
                        </div>
                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Department</th>
                                        <th>Position</th>
                                        <th>Exit Type</th>
                                        <th>Last Working Day</th>
                                        <th>Reason</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${exitData.map(exit => `
                                        <tr>
                                            <td>
                                                <strong>${exit.employees?.first_name || 'N/A'} ${exit.employees?.last_name || ''}</strong><br>
                                                <small style="color: #666;">${exit.employees?.email || 'N/A'}</small>
                                            </td>
                                            <td>${exit.employees?.departments?.name || 'N/A'}</td>
                                            <td>${exit.employees?.positions?.title || 'N/A'}</td>
                                            <td>
                                                <span class="exit-type ${exit.exit_type}">
                                                    ${exit.exit_type.replace('_', ' ').toUpperCase()}
                                                </span>
                                            </td>
                                            <td>${new Date(exit.last_working_day).toLocaleDateString()}</td>
                                            <td style="max-width: 300px;">${exit.reason_for_exit || 'N/A'}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div class="footer">
                        <p>&copy; 2025 StepUp HRMS - Employee Exit Management System</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    };

    const generateOnboardingReportHTML = (reonboardingData: any[]) => {
        const now = new Date().toLocaleString();
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Employee Onboarding Report</title>
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
                        min-height: 100vh;
                        padding: 20px;
                    }
                    .container {
                        max-width: 1200px;
                        margin: 0 auto;
                        background: white;
                        border-radius: 15px;
                        box-shadow: 0 20px 60px rgba(0,0,0,0.1);
                        overflow: hidden;
                    }
                    .header {
                        background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
                        color: white;
                        padding: 40px;
                        text-align: center;
                    }
                    .header h1 {
                        font-size: 2.5rem;
                        margin-bottom: 10px;
                        text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                    }
                    .header p {
                        font-size: 1.1rem;
                        opacity: 0.9;
                    }
                    .content {
                        padding: 40px;
                    }
                    .stats {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                        gap: 20px;
                        margin-bottom: 40px;
                    }
                    .stat-card {
                        background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
                        color: white;
                        padding: 25px;
                        border-radius: 12px;
                        text-align: center;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                    }
                    .stat-number {
                        font-size: 2.5rem;
                        font-weight: bold;
                        margin-bottom: 5px;
                    }
                    .stat-label {
                        font-size: 1rem;
                        opacity: 0.9;
                    }
                    .table-container {
                        overflow-x: auto;
                        margin-top: 30px;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        background: white;
                        border-radius: 12px;
                        overflow: hidden;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                    }
                    th {
                        background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
                        color: white;
                        padding: 15px;
                        text-align: left;
                        font-weight: 600;
                    }
                    td {
                        padding: 15px;
                        border-bottom: 1px solid #eee;
                    }
                    tr:hover {
                        background-color: #f8f9fa;
                    }
                    .badge {
                        padding: 4px 12px;
                        border-radius: 20px;
                        font-size: 0.85rem;
                        font-weight: 500;
                        background: #28a745;
                        color: white;
                    }
                    .footer {
                        background: #f8f9fa;
                        padding: 20px;
                        text-align: center;
                        color: #666;
                        border-top: 1px solid #eee;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Employee Onboarding Report</h1>
                        <p>Generated on ${now}</p>
                    </div>
                    <div class="content">
                        <div class="stats">
                            <div class="stat-card">
                                <div class="stat-number">${reonboardingData.length}</div>
                                <div class="stat-label">Total Reonboardings</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-number">${reonboardingData.filter(r => new Date(r.reonboarded_at) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length}</div>
                                <div class="stat-label">Last 30 Days</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-number">${reonboardingData.filter(r => new Date(r.reonboarded_at) >= new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)).length}</div>
                                <div class="stat-label">Last 3 Months</div>
                            </div>
                        </div>
                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Department</th>
                                        <th>Position</th>
                                        <th>Reonboarding Date</th>
                                        <th>Status</th>
                                        <th>Notes</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${reonboardingData.map(reonboard => `
                                        <tr>
                                            <td>
                                                <strong>${reonboard.employees?.first_name || 'N/A'} ${reonboard.employees?.last_name || ''}</strong><br>
                                                <small style="color: #666;">${reonboard.employees?.email || 'N/A'}</small>
                                            </td>
                                            <td>${reonboard.employees?.departments?.name || 'N/A'}</td>
                                            <td>${reonboard.employees?.positions?.title || 'N/A'}</td>
                                            <td>${new Date(reonboard.reonboarded_at).toLocaleDateString()}</td>
                                            <td><span class="badge">ACTIVE</span></td>
                                            <td style="max-width: 300px;">${reonboard.reonboarding_notes || 'No notes'}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div class="footer">
                        <p>&copy; 2025 StepUp HRMS - Employee Onboarding Management System</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    };

    const generateFullReportHTML = (exitData: any[], reonboardingData: any[], employeesData: any[]) => {
        const now = new Date().toLocaleString();
        const activeEmployees = employeesData.filter(e => e.status === 'active').length;
        const terminatedEmployees = employeesData.filter(e => e.status === 'terminated').length;

        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Comprehensive HR Report</title>
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 20px;
                    }
                    .container {
                        max-width: 1400px;
                        margin: 0 auto;
                        background: white;
                        border-radius: 15px;
                        box-shadow: 0 20px 60px rgba(0,0,0,0.1);
                        overflow: hidden;
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 40px;
                        text-align: center;
                    }
                    .header h1 {
                        font-size: 3rem;
                        margin-bottom: 10px;
                        text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                    }
                    .header p {
                        font-size: 1.2rem;
                        opacity: 0.9;
                    }
                    .content {
                        padding: 40px;
                    }
                    .section {
                        margin-bottom: 50px;
                    }
                    .section-title {
                        font-size: 2rem;
                        margin-bottom: 30px;
                        color: #667eea;
                        border-bottom: 3px solid #667eea;
                        padding-bottom: 10px;
                    }
                    .stats {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 20px;
                        margin-bottom: 40px;
                    }
                    .stat-card {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 25px;
                        border-radius: 12px;
                        text-align: center;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                        transition: transform 0.3s ease;
                    }
                    .stat-card:hover {
                        transform: translateY(-5px);
                    }
                    .stat-number {
                        font-size: 2.5rem;
                        font-weight: bold;
                        margin-bottom: 5px;
                    }
                    .stat-label {
                        font-size: 1rem;
                        opacity: 0.9;
                    }
                    .table-container {
                        overflow-x: auto;
                        margin-top: 30px;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        background: white;
                        border-radius: 12px;
                        overflow: hidden;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                        margin-bottom: 30px;
                    }
                    th {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 15px;
                        text-align: left;
                        font-weight: 600;
                    }
                    td {
                        padding: 15px;
                        border-bottom: 1px solid #eee;
                    }
                    tr:hover {
                        background-color: #f8f9fa;
                    }
                    .badge {
                        padding: 4px 12px;
                        border-radius: 20px;
                        font-size: 0.85rem;
                        font-weight: 500;
                        color: white;
                    }
                    .active { background: #28a745; }
                    .terminated { background: #dc3545; }
                    .voluntary { background: #28a745; }
                    .involuntary { background: #dc3545; }
                    .retirement { background: #17a2b8; }
                    .layoff { background: #ffc107; color: #333; }
                    .footer {
                        background: #f8f9fa;
                        padding: 30px;
                        text-align: center;
                        color: #666;
                        border-top: 1px solid #eee;
                    }
                    .chart-placeholder {
                        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                        border-radius: 12px;
                        padding: 40px;
                        text-align: center;
                        color: #666;
                        margin: 20px 0;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Comprehensive HR Report</h1>
                        <p>Complete overview of Employee Management System - Generated on ${now}</p>
                    </div>
                    HRMS<div class="content">
                        <!-- Overview Section -->
                        <div class="section">
                            <h2 class="section-title">📊 Executive Summary</h2>
                            <div class="stats">
                                <div class="stat-card">
                                    <div class="stat-number">${employeesData.length}</div>
                                    <div class="stat-label">Total Employees</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${activeEmployees}</div>
                                    <div class="stat-label">Active Employees</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${terminatedEmployees}</div>
                                    <div class="stat-label">Terminated Employees</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${exitData.length}</div>
                                    <div class="stat-label">Total Exits</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stage-number">${reonboardingData.length}</div>
                                    <div class="stat-label">Reonboardings</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${activeEmployees > 0 ? ((exitData.length / (activeEmployees + exitData.length)) * 100).toFixed(1) : 0}%</div>
                                    <div class="stat-label">Attrition Rate</div>
                                </div>
                            </div>
                        </div>

                        <!-- Exit Analysis Section -->
                        <div class="section">
                            <h2 class="section-title">📈 Exit Analysis</h2>
                            <div class="stats">
                                <div class="stat-card">
                                    <div class="stat-number">${exitData.filter(e => e.exit_type === 'voluntary').length}</div>
                                    <div class="stat-label">Voluntary Exits</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${exitData.filter(e => e.exit_type === 'involuntary').length}</div>
                                    <div class="stat-label">Involuntary Exits</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${exitData.filter(e => e.exit_type === 'retirement').length}</div>
                                    <div class="stat-label">Retirements</div>
                                </div>
                                <div class="stat-card">
                                    <div class="stat-number">${exitData.filter(e => e.exit_type === 'layoff').length}</div>
                                    <div class="stat-label">Layoffs</div>
                                </div>
                            </div>
                            
                            <div class="table-container">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th>Department</th>
                                            <th>Position</th>
                                            <th>Exit Type</th>
                                            <th>Last Working Day</th>
                                            <th>Reason</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${exitData.slice(0, 10).map(exit => `
                                            <tr>
                                                <td>
                                                    <strong>${exit.employees?.first_name || 'N/A'} ${exit.employees?.last_name || ''}</strong><br>
                                                    <small style="color: #666;">${exit.employees?.email || 'N/A'}</small>
                                                </td>
                                                <td>${exit.employees?.departments?.name || 'N/A'}</td>
                                                <td>${exit.employees?.positions?.title || 'N/A'}</td>
                                                <td>
                                                    <span class="badge ${exit.exit_type}">
                                                        ${exit.exit_type.replace('_', ' ').toUpperCase()}
                                                    </span>
                                                </td>
                                                <td>${new Date(exit.last_working_day).toLocaleDateString()}</td>
                                                <td style="max-width: 300px;">${exit.reason_for_exit || 'N/A'}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- Onboarding Section -->
                        <div class="section">
                            <h2 class="section-title">🎯 Onboarding Analytics</h2>
                            <div class="table-container">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th>Department</th>
                                            <th>Position</th>
                                            <th>Reonboarding Date</th>
                                            <th>Status</th>
                                            <th>Notes</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${reonboardingData.map(reonboard => `
                                            <tr>
                                                <td>
                                                    <strong>${reonboard.employees?.first_name || 'N/A'} ${reonboard.employees?.last_name || ''}</strong><br>
                                                    <small style="color: #666;">${reonboard.employees?.email || 'N/A'}</small>
                                                </td>
                                                <td>${reonboard.employees?.departments?.name || 'N/A'}</td>
                                                <td>${reonboard.employees?.positions?.title || 'N/A'}</td>
                                                <td>${new Date(reonboard.reonboarded_at).toLocaleDateString()}</td>
                                                <td><span class="badge">ACTIVE</span></td>
                                                <td style="max-width: 300px;">${reonboard.reonboarding_notes || 'No notes'}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- Current Workforce Section -->
                        <div class="section">
                            <h2 class="section-title">👥 Current Workforce</h2>
                            <div class="table-container">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th>Department</th>
                                            <th>Position</th>
                                            <th>Hire Date</th>
                                            <th>Status</th>
                                            <th>Tenure</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${employeesData.slice(0, 20).map(employee => {
            const hireDate = new Date(employee.hire_date);
            const tenure = Math.floor((Date.now() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365));
            return `
                                            <tr>
                                                <td>
                                                    <strong>${employee.first_name || 'N/A'} ${employee.last_name || ''}</strong><br>
                                                    <small style="color: #666;">${employee.email || 'N/A'}</small>
                                                </td>
                                                <td>${employee.departments?.name || 'N/A'}</td>
                                                <td>${employee.positions?.title || 'N/A'}</td>
                                                <td>${hireDate.toLocaleDateString()}</td>
                                                <td><span class="badge ${employee.status}">${employee.status.toUpperCase()}</span></td>
                                                <td>${tenure} year${tenure !== 1 ? 's' : ''}</td>
                                            </tr>
                                        `}).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                    <div class="footer">
                        <h3>StepUp HRMS</h3>
                        <p>&copy; 2025 StepUp Human Resource Management System</p>
                        <p>Complete Employee Lifecycle Management Solution</p>
                    </div>
                </div>
            </body>
            </html>
        `;
    };

    const downloadReport = (htmlContent: string, filename: string) => {
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'active':
                return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"><CheckCircle className="w-3 h-3 mr-1" />Active</Badge>;
            case 'terminated':
                return <Badge className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"><AlertTriangle className="w-3 h-3 mr-1" />Terminated</Badge>;
            default:
                return <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"><Clock className="w-3 h-3 mr-1" />{status}</Badge>;
        }
    };

    const EmployeeCard: React.FC<{ employee: Employee }> = ({ employee }) => (
        <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-4">
                <div className="flex items-center space-x-4">
                    <Avatar className="h-12 w-12">
                        <AvatarImage src={employee.photo_url} alt={`${employee.first_name} ${employee.last_name}`} />
                        <AvatarFallback>{employee.first_name[0]}{employee.last_name[0]}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate">
                            {employee.first_name} {employee.last_name}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate">{employee.email}</p>
                        <p className="text-xs text-muted-foreground">
                            {employee.positions?.title || 'N/A'} • {employee.departments?.name || 'N/A'}
                        </p>
                    </div>

                    <div className="flex flex-col items-end space-y-2">
                        {getStatusBadge(employee.status)}

                        <div className="flex gap-1">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    setSelectedEmployee(employee);
                                    fetchExitRecords(employee.id);
                                    fetchReonboardingRecords(employee.id);
                                    setDetailsDialogOpen(true);
                                }}
                                className="text-xs"
                            >
                                <Eye className="w-3 h-3 mr-1" />
                                Details
                            </Button>

                            {employee.status === 'active' ? (
                                <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => {
                                        setSelectedEmployee(employee);
                                        setExitDialogOpen(true);
                                    }}
                                    className="text-xs"
                                >
                                    <UserMinus className="w-3 h-3 mr-1" />
                                    Exit
                                </Button>
                            ) : employee.status === 'terminated' ? (
                                <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => {
                                        setSelectedEmployee(employee);
                                        setReonboardDialogOpen(true);
                                    }}
                                    className="text-xs"
                                >
                                    <UserPlus className="w-3 h-3 mr-1" />
                                    Reonboard
                                </Button>
                            ) : null}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    if (loading) {
        return (
            <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-col space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Employee Exit Management</h1>
                        <p className="text-muted-foreground">Manage employee exits and reonboarding</p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={generateExitReport}
                            className="flex items-center gap-2"
                        >
                            <FileText className="w-4 h-4" />
                            Exit Report
                        </Button>
                        <Button
                            variant="outline"
                            onClick={generateOnboardingReport}
                            className="flex items-center gap-2"
                        >
                            <BarChart3 className="w-4 h-4" />
                            Onboarding Report
                        </Button>
                        <Button
                            variant="outline"
                            onClick={generateFullReport}
                            className="flex items-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            Full Report
                        </Button>
                    </div>
                </div>

                {/* Search and Filter */}
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <Input
                            placeholder="Search employees..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <Select value={statusFilter} onValueChange={(value: 'all' | 'active' | 'terminated') => setStatusFilter(value)}>
                        <SelectTrigger className="w-48">
                            <Filter className="w-4 h-4 mr-2" />
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Employees</SelectItem>
                            <SelectItem value="active">Active Only</SelectItem>
                            <SelectItem value="terminated">Terminated Only</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <CheckCircle className="w-5 h-5 text-green-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Active Employees</p>
                                    <p className="text-2xl font-bold">{employees.filter(e => e.status === 'active').length}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Terminated Employees</p>
                                    <p className="text-2xl font-bold">{employees.filter(e => e.status === 'terminated').length}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <UserPlus className="w-5 h-5 text-blue-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Total Employees</p>
                                    <p className="text-2xl font-bold">{employees.length}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Employee List */}
            <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="all" onClick={() => setStatusFilter('all')}>All Employees</TabsTrigger>
                    <TabsTrigger value="active" onClick={() => setStatusFilter('active')}>Active</TabsTrigger>
                    <TabsTrigger value="terminated" onClick={() => setStatusFilter('terminated')}>Terminated</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-4 mt-6">
                    {filteredEmployees.length === 0 ? (
                        <Alert>
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                                No employees found matching your criteria.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredEmployees.map((employee) => (
                                <EmployeeCard key={employee.id} employee={employee} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="active" className="space-y-4 mt-6">
                    {filteredEmployees.filter(e => e.status === 'active').length === 0 ? (
                        <Alert>
                            <CheckCircle className="h-4 w-4" />
                            <AlertDescription>
                                No active employees found.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredEmployees.filter(e => e.status === 'active').map((employee) => (
                                <EmployeeCard key={employee.id} employee={employee} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="terminated" className="space-y-4 mt-6">
                    {filteredEmployees.filter(e => e.status === 'terminated').length === 0 ? (
                        <Alert>
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                                No terminated employees found.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredEmployees.filter(e => e.status === 'terminated').map((employee) => (
                                <EmployeeCard key={employee.id} employee={employee} />
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Exit Dialog */}
            <Dialog open={exitDialogOpen} onOpenChange={setExitDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center space-x-2">
                            <UserMinus className="w-5 h-5 text-red-500" />
                            <span>Exit Employee</span>
                        </DialogTitle>
                        <DialogDescription>
                            {selectedEmployee && `Exit ${selectedEmployee.first_name} ${selectedEmployee.last_name} from the organization.`}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="exit-type">Exit Type</Label>
                            <Select
                                value={exitForm.exit_type}
                                onValueChange={(value: 'voluntary' | 'involuntary' | 'retirement' | 'layoff') =>
                                    setExitForm(prev => ({ ...prev, exit_type: value }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select exit type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="voluntary">Voluntary Resignation</SelectItem>
                                    <SelectItem value="involuntary">Involuntary Termination</SelectItem>
                                    <SelectItem value="retirement">Retirement</SelectItem>
                                    <SelectItem value="layoff">Layoff</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="reason">Reason for Exit</Label>
                            <Textarea
                                id="reason"
                                placeholder="Enter the reason for exit..."
                                value={exitForm.reason}
                                onChange={(e) => setExitForm(prev => ({ ...prev, reason: e.target.value }))}
                                className="min-h-[80px]"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Last Working Day</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !exitForm.last_working_day && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {exitForm.last_working_day ? format(exitForm.last_working_day, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={exitForm.last_working_day}
                                        onSelect={(date) => date && setExitForm(prev => ({ ...prev, last_working_day: date }))}
                                        initialFocus
                                        className="pointer-events-auto"
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="handover-notes">Handover Notes</Label>
                            <Textarea
                                id="handover-notes"
                                placeholder="Enter handover instructions and notes..."
                                value={exitForm.handover_notes}
                                onChange={(e) => setExitForm(prev => ({ ...prev, handover_notes: e.target.value }))}
                                className="min-h-[80px]"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes">Additional Notes</Label>
                            <Textarea
                                id="notes"
                                placeholder="Any additional notes..."
                                value={exitForm.notes}
                                onChange={(e) => setExitForm(prev => ({ ...prev, notes: e.target.value }))}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setExitDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleExitEmployee}
                            disabled={!exitForm.reason.trim()}
                        >
                            <UserMinus className="w-4 h-4 mr-2" />
                            Exit Employee
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reonboard Dialog */}
            <Dialog open={reonboardDialogOpen} onOpenChange={setReonboardDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center space-x-2">
                            <UserPlus className="w-5 h-5 text-green-500" />
                            <span>Reonboard Employee</span>
                        </DialogTitle>
                        <DialogDescription>
                            {selectedEmployee && `Reonboard ${selectedEmployee.first_name} ${selectedEmployee.last_name} back to the organization.`}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !reonboardForm.start_date && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {reonboardForm.start_date ? format(reonboardForm.start_date, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={reonboardForm.start_date}
                                        onSelect={(date) => date && setReonboardForm(prev => ({ ...prev, start_date: date }))}
                                        initialFocus
                                        className="pointer-events-auto"
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="new-position">New Position (Optional)</Label>
                            <Select
                                value={reonboardForm.new_position_id || 'current'}
                                onValueChange={(value) =>
                                    setReonboardForm(prev => ({
                                        ...prev,
                                        new_position_id: value === 'current' ? undefined : value
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select new position (keep current if not selected)" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="current">Keep Current Position</SelectItem>
                                    {positions.map((position) => (
                                        <SelectItem key={position.id} value={position.id}>
                                            {position.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="new-department">New Department (Optional)</Label>
                            <Select
                                value={reonboardForm.new_department_id || 'current'}
                                onValueChange={(value) =>
                                    setReonboardForm(prev => ({
                                        ...prev,
                                        new_department_id: value === 'current' ? undefined : value
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select new department (keep current if not selected)" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="current">Keep Current Department</SelectItem>
                                    {departments.map((department) => (
                                        <SelectItem key={department.id} value={department.id}>
                                            {department.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="reonboard-notes">Reonboarding Notes</Label>
                            <Textarea
                                id="reonboard-notes"
                                placeholder="Enter reonboarding notes and instructions..."
                                value={reonboardForm.notes}
                                onChange={(e) => setReonboardForm(prev => ({ ...prev, notes: e.target.value }))}
                                className="min-h-[80px]"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setReonboardDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleReonboardEmployee}
                        >
                            <UserPlus className="w-4 h-4 mr-2" />
                            Reonboard Employee
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Details Dialog */}
            <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
                <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-hidden">
                    <DialogHeader>
                        <DialogTitle className="flex items-center space-x-2">
                            <Eye className="w-5 h-5 text-blue-500" />
                            <span>Employee History</span>
                        </DialogTitle>
                        <DialogDescription>
                            {selectedEmployee && `View exit and reonboarding history for ${selectedEmployee.first_name} ${selectedEmployee.last_name}`}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 py-4 overflow-y-auto" style={{ maxHeight: '60vh' }}>
                        {/* Employee Info */}
                        {selectedEmployee && (
                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg">Employee Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex items-center space-x-4">
                                        <Avatar className="h-16 w-16">
                                            <AvatarImage src={selectedEmployee.photo_url} alt={`${selectedEmployee.first_name} ${selectedEmployee.last_name}`} />
                                            <AvatarFallback className="text-lg">{selectedEmployee.first_name[0]}{selectedEmployee.last_name[0]}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <h3 className="text-xl font-semibold">{selectedEmployee.first_name} {selectedEmployee.last_name}</h3>
                                            <p className="text-muted-foreground">{selectedEmployee.email}</p>
                                            <div className="flex items-center space-x-2 mt-1">
                                                {getStatusBadge(selectedEmployee.status)}
                                                <span className="text-sm text-muted-foreground">
                                                    {selectedEmployee.positions?.title || 'N/A'} • {selectedEmployee.departments?.name || 'N/A'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Exit Records */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center space-x-2">
                                    <UserMinus className="w-5 h-5 text-red-500" />
                                    <span>Exit History</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {exitRecords.length === 0 ? (
                                    <p className="text-muted-foreground text-center py-4">No exit records found</p>
                                ) : (
                                    <div className="space-y-4">
                                        {exitRecords.map((exit) => (
                                            <div key={exit.id} className="border rounded-lg p-4 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <Badge variant="outline" className="text-red-600 border-red-200">
                                                        {exit.exit_type.replace('_', ' ').toUpperCase()}
                                                    </Badge>
                                                    <span className="text-sm text-muted-foreground">
                                                        {format(new Date(exit.created_at), "PPP")}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <Label className="text-sm font-medium">Reason for Exit</Label>
                                                        <p className="text-sm text-muted-foreground mt-1">{exit.reason_for_exit || 'N/A'}</p>
                                                    </div>
                                                    <div>
                                                        <Label className="text-sm font-medium">Last Working Day</Label>
                                                        <p className="text-sm text-muted-foreground mt-1">
                                                            {format(new Date(exit.last_working_day), "PPP")}
                                                        </p>
                                                    </div>
                                                </div>

                                                {exit.handover_notes && (
                                                    <div>
                                                        <Label className="text-sm font-medium">Handover Notes</Label>
                                                        <p className="text-sm text-muted-foreground mt-1">{exit.handover_notes}</p>
                                                    </div>
                                                )}

                                                {exit.additional_notes && (
                                                    <div>
                                                        <Label className="text-sm font-medium">Additional Notes</Label>
                                                        <p className="text-sm text-muted-foreground mt-1">{exit.additional_notes}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Reonboarding Records */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center space-x-2">
                                    <UserPlus className="w-5 h-5 text-green-500" />
                                    <span>Reonboarding History</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {reonboardingRecords.length === 0 ? (
                                    <p className="text-muted-foreground text-center py-4">No reonboarding records found</p>
                                ) : (
                                    <div className="space-y-4">
                                        {reonboardingRecords.map((reonboard) => (
                                            <div key={reonboard.id} className="border rounded-lg p-4 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <Badge variant="outline" className="text-green-600 border-green-200">
                                                        REONBOARDED
                                                    </Badge>
                                                    <span className="text-sm text-muted-foreground">
                                                        {format(new Date(reonboard.created_at), "PPP")}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <Label className="text-sm font-medium">Reonboarded Date</Label>
                                                        <p className="text-sm text-muted-foreground mt-1">
                                                            {format(new Date(reonboard.reonboarded_at), "PPP")}
                                                        </p>
                                                    </div>
                                                </div>

                                                {reonboard.reonboarding_notes && (
                                                    <div>
                                                        <Label className="text-sm font-medium">Reonboarding Notes</Label>
                                                        <p className="text-sm text-muted-foreground mt-1">{reonboard.reonboarding_notes}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDetailsDialogOpen(false)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default ExitManagement;