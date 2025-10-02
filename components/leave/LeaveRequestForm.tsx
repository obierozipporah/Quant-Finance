import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2, Users } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from "@/lib/utils";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";

const formSchema = z.object({
  leave_type_id: z.string().min(1, "Please select a leave type"),
  start_date: z.date({
    required_error: "Start date is required",
  }),
  end_date: z.date({
    required_error: "End date is required",
  }),
  reason: z.string().min(10, "Please provide a detailed reason (minimum 10 characters)"),
  substitute_id: z.string().optional(),
}).refine((data) => data.end_date >= data.start_date, {
  message: "End date cannot be before start date",
  path: ["end_date"],
});

interface LeaveRequestFormProps {
  onSuccess: () => void;
}

interface LeaveType {
  id: string;
  name: string;
  max_days: number;
}

interface Department {
  id: string;
  name: string;
}

interface Position {
  id: string;
  title: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  department_name?: string;
  position_title?: string;
}

// Type for the raw Supabase response
interface EmployeeWithRelations {
  id: string;
  first_name: string;
  last_name: string;
  departments?: Department | Department[] | null;
  positions?: Position | Position[] | null;
}

export const LeaveRequestForm = ({ onSuccess }: LeaveRequestFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [currentEmployee, setCurrentEmployee] = useState<any>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reason: "",
      substitute_id: "",
    },
  });

  useEffect(() => {
    fetchLeaveTypes();
    fetchCurrentEmployee();
    fetchEmployees();
  }, []);

  const fetchLeaveTypes = async () => {
    try {
      const { data, error } = await supabase
        .from('leave_types')
        .select('id, name, max_days')
        .order('name');

      if (error) throw error;
      setLeaveTypes(data || []);
    } catch (error) {
      console.error('Error fetching leave types:', error);
      toast.error('Failed to load leave types');
    }
  };

  const fetchEmployees = async () => {
    try {
      // Fixed query - using single object notation instead of array
      const { data, error } = await supabase
        .from('employees')
        .select(`
          id, 
          first_name, 
          last_name,
          departments!employees_department_id_fkey(name),
          positions!employees_position_id_fkey(title)
        `)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;

      const formattedEmployees = (data as EmployeeWithRelations[] || []).map(emp => {
        // Handle both array and object responses from Supabase
        const department = Array.isArray(emp.departments) ? emp.departments[0] : emp.departments;
        const position = Array.isArray(emp.positions) ? emp.positions[0] : emp.positions;

        return {
          id: emp.id,
          first_name: emp.first_name,
          last_name: emp.last_name,
          department_name: department?.name || 'Unassigned',
          position_title: position?.title || 'No Position'
        };
      });

      setEmployees(formattedEmployees);
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to load employees');
    }
  };

  const fetchCurrentEmployee = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('employees')
        .select(`
          id, 
          first_name, 
          last_name,
          departments!employees_department_id_fkey(name)
        `)
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      
      // Handle the department data properly
      const department = Array.isArray(data.departments) ? data.departments[0] : data.departments;
      
      setCurrentEmployee({
        ...data,
        department_name: department?.name || 'Unassigned'
      });
    } catch (error) {
      console.error('Error fetching current employee:', error);
      toast.error('Failed to load employee information');
    }
  };

  const calculateLeaveDays = (startDate: Date, endDate: Date): number => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const timeDiff = end.getTime() - start.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!currentEmployee) {
      toast.error('Employee information not found');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from('leave_requests')
        .insert({
          employee_id: currentEmployee.id,
          leave_type_id: values.leave_type_id,
          start_date: format(values.start_date, 'yyyy-MM-dd'),
          end_date: format(values.end_date, 'yyyy-MM-dd'),
          reason: values.reason,
          substitute_id: values.substitute_id || null,
          status: 'pending'
        });

      if (error) throw error;

      toast.success('Leave request submitted successfully!');
      form.reset();
      onSuccess();
    } catch (error: any) {
      console.error('Error submitting leave request:', error);
      toast.error('Failed to submit leave request: ' + (error.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedDates = form.watch(['start_date', 'end_date']);
  const leaveDays = selectedDates[0] && selectedDates[1]
    ? calculateLeaveDays(selectedDates[0], selectedDates[1])
    : 0;

  // Smart filtering: prioritize same department colleagues
  const getFilteredSubstitutes = () => {
    const filtered = employees.filter(emp => emp.id !== currentEmployee?.id);

    if (!currentEmployee?.department_name) {
      return filtered;
    }

    // Get current employee's department for comparison
    const sameDepartment = filtered.filter(emp =>
      emp.department_name === currentEmployee.department_name
    );
    const otherDepartments = filtered.filter(emp =>
      emp.department_name !== currentEmployee.department_name
    );

    // Return same department first, then others
    return [...sameDepartment, ...otherDepartments];
  };

  const substituteOptions = getFilteredSubstitutes();
  const sameDeptCount = currentEmployee ?
    substituteOptions.filter(emp => emp.department_name === currentEmployee.department_name).length : 0;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="leave_type_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Leave Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select leave type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {leaveTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id}>
                        {type.name} (Max: {type.max_days} days)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="substitute_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Substitute (Optional)
                  {sameDeptCount > 0 && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                      {sameDeptCount} from your dept
                    </span>
                  )}
                </FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select colleague to cover your work" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-[300px]">
                    {sameDeptCount > 0 && (
                      <>
                        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground border-b">
                          Same Department ({currentEmployee?.department_name})
                        </div>
                        {substituteOptions
                          .filter(emp => emp.department_name === currentEmployee?.department_name)
                          .map((employee) => (
                            <SelectItem key={employee.id} value={employee.id} className="py-3">
                              <div className="flex flex-col items-start">
                                <span className="font-medium">
                                  {employee.first_name} {employee.last_name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {employee.position_title} • {employee.department_name}
                                </span>
                              </div>
                            </SelectItem>
                          ))
                        }
                        {substituteOptions.filter(emp => emp.department_name !== currentEmployee?.department_name).length > 0 && (
                          <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground border-b border-t">
                            Other Departments
                          </div>
                        )}
                      </>
                    )}
                    {substituteOptions
                      .filter(emp => !currentEmployee || emp.department_name !== currentEmployee.department_name)
                      .map((employee) => (
                        <SelectItem key={employee.id} value={employee.id} className="py-3">
                          <div className="flex flex-col items-start">
                            <span className="font-medium">
                              {employee.first_name} {employee.last_name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {employee.position_title} • {employee.department_name}
                            </span>
                          </div>
                        </SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>
                <FormDescription>
                  Select a colleague to cover your responsibilities.
                  {sameDeptCount > 0 && " Colleagues from your department are listed first."}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="md:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick start date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>End Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick end date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date() || (form.getValues('start_date') && date < form.getValues('start_date'))}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {leaveDays > 0 && (
              <div className="mt-2 p-2 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">
                  Total leave days: <span className="font-semibold text-foreground">{leaveDays} day{leaveDays !== 1 ? 's' : ''}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason for Leave</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Please provide a detailed reason for your leave request..."
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Provide a clear and detailed explanation for your leave request
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Submit Leave Request
        </Button>
      </form>
    </Form>
  );
};
