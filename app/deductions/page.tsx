"use client";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CalendarIcon, Download, Printer, Filter, Search, X, TrendingDown, TrendingUp, Users, DollarSign, Clock } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { DeductionReportTemplate } from "@/components/payroll/DeductionReportTemplate";

interface PayrollDeduction {
  id: string;
  amount: number;
  deduction_type: string;
  description: string;
  created_at: string;
  payroll: {
    id: string;
    pay_period_start: string;
    pay_period_end: string;
    allowances: number;
    benefits: number;
    employee: {
      id: string;
      first_name: string;
      last_name: string;
      email: string;
      photo_url: string;
      department: {
        id: string;
        name: string;
      };
    };
  };
}

interface Department {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

const PayrollDeductions = () => {
  const [filters, setFilters] = useState({
    department: "all",
    employee: "all",
    startDate: null as Date | null,
    endDate: null as Date | null,
    deductionType: "all",
    amountRange: { min: "", max: "" },
    viewType: "all" as "all" | "deductions" | "earnings",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [showReportTemplate, setShowReportTemplate] = useState(false);
  const [sortBy, setSortBy] = useState<"amount" | "date" | "name">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Fetch departments
  const { data: departments } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("departments")
        .select("id, name")
        .eq("is_active", true);
      if (error) throw error;
      return data as Department[];
    },
  });

  // Fetch employees
  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("id, first_name, last_name, email")
        .eq("status", "active");
      if (error) throw error;
      return data as Employee[];
    },
  });

  // Fetch payroll deductions with filters
  const { data: deductions, isLoading, refetch } = useQuery({
    queryKey: ["payroll-deductions", filters, sortBy, sortOrder],
    queryFn: async () => {
      let query = supabase
        .from("payroll_deductions")
        .select(`
          id,
          amount,
          deduction_type,
          description,
          created_at,
          payroll:payroll_id (
            id,
            pay_period_start,
            pay_period_end,
            allowances,
            benefits,
            employee:employee_id (
              id,
              first_name,
              last_name,
              email,
              photo_url,
              department:department_id (
                id,
                name
              )
            )
          )
        `);

      // Apply filters
      if (filters.department && filters.department !== "all") {
        query = query.eq("payroll.employee.department_id", filters.department);
      }

      if (filters.employee && filters.employee !== "all") {
        query = query.eq("payroll.employee_id", filters.employee);
      }

      if (filters.deductionType && filters.deductionType !== "all") {
        query = query.eq("deduction_type", filters.deductionType);
      }

      if (filters.startDate && filters.endDate) {
        query = query
          .gte("created_at", filters.startDate.toISOString())
          .lte("created_at", filters.endDate.toISOString());
      }

      if (filters.amountRange.min) {
        query = query.gte("amount", parseFloat(filters.amountRange.min));
      }

      if (filters.amountRange.max) {
        query = query.lte("amount", parseFloat(filters.amountRange.max));
      }

      // Apply sorting
      const sortColumn = sortBy === "amount" ? "amount" : sortBy === "date" ? "created_at" : "payroll.employee.first_name";
      query = query.order(sortColumn, { ascending: sortOrder === "asc" });

      const { data, error } = await query;
      if (error) throw error;
      // Flatten the nested arrays for payroll and employee
      const mapped = (data ?? []).map((item: any) => {
        const payroll = Array.isArray(item.payroll) ? item.payroll[0] : item.payroll;
        return {
          ...item,
          payroll: {
            ...(payroll ?? {}),
            employee: Array.isArray(payroll?.employee)
              ? payroll?.employee[0]
              : payroll?.employee,
          }
        };
      }) as PayrollDeduction[];
      return mapped;
    },
  });

  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('payroll-deductions-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payroll_deductions'
        },
        (payload) => {
          console.log('Real-time update:', payload);
          refetch();

          if (payload.eventType === 'INSERT') {
            toast.success("New deduction added", {
              description: "The deductions list has been updated with new data.",
              action: {
                label: "Refresh",
                onClick: () => refetch(),
              },
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  // Create combined data for earnings and deductions
  const combinedData = deductions?.reduce((acc, deduction) => {
    // If deduction_type is "allowance" or "benefit", treat as positive earning
    if (
      deduction.deduction_type &&
      (
        deduction.deduction_type.toLowerCase() === "allowance" ||
        deduction.deduction_type.toLowerCase() === "benefit"
      )
    ) {
      acc.push({
        ...deduction,
        type: 'earning' as const,
        isEarning: true,
        amount: Math.abs(deduction.amount), // Ensure positive value
      });
    } else {
      // Otherwise, treat as deduction (negative for display if needed)
      acc.push({
        ...deduction,
        type: 'deduction' as const,
        isEarning: false,
        amount: Math.abs(deduction.amount), // Keep positive, display as negative if needed
      });
    }
    return acc;
  }, [] as Array<PayrollDeduction & { type: 'deduction' | 'earning'; isEarning: boolean }>) || [];

  // Filter data based on view type and search term
  const filteredData = combinedData.filter((item) => {
    // Apply view type filter
    if (filters.viewType === "deductions" && item.isEarning) return false;
    if (filters.viewType === "earnings" && !item.isEarning) return false;

    // Apply search filter
    return (
      item.payroll &&
      item.payroll.employee &&
      (
        item.payroll.employee.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.payroll.employee.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.deduction_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  });

  // Get unique deduction types including earnings
  const allTypes = [...new Set(combinedData?.map(d => d.deduction_type) || [])];

  const handleDownloadReport = () => {
    if (!filteredData || filteredData.length === 0) {
      toast.error("No data to download");
      return;
    }
    setShowReportTemplate(true);
  };

  const handlePrintReport = () => {
    if (!filteredData || filteredData.length === 0) {
      toast.error("No data to print");
      return;
    }
    window.print();
  };

  const clearFilters = () => {
    setFilters({
      department: "all",
      employee: "all",
      startDate: null,
      endDate: null,
      deductionType: "all",
      amountRange: { min: "", max: "" },
      viewType: "all",
    });
    setSearchTerm("");
    toast.success("Filters cleared");
  };

  const calculateTotalDeductions = () => {
    return filteredData?.filter(item => !item.isEarning).reduce((sum, item) => sum + item.amount, 0) || 0;
  };

  const calculateTotalEarnings = () => {
    return filteredData?.filter(item => item.isEarning).reduce((sum, item) => sum + item.amount, 0) || 0;
  };

  const calculateAverageDeduction = () => {
    const deductionsOnly = filteredData?.filter(item => !item.isEarning) || [];
    if (deductionsOnly.length === 0) return 0;
    return calculateTotalDeductions() / deductionsOnly.length;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto py-8 px-4">
        {/* Header with enhanced animations */}
        <div className="flex items-center justify-between mb-8 animate-fade-in">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Earnings & Deductions Overview
            </h1>
            <p className="text-muted-foreground flex items-center gap-2">
              <TrendingDown className="w-4 h-4" />
              Comprehensive view of Income and Withholdings
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleDownloadReport} variant="outline" className="hover-scale">
              <Download className="w-4 h-4 mr-2" />
              Download Report
            </Button>
            <Button onClick={handlePrintReport} variant="outline" className="hover-scale">
              <Printer className="w-4 h-4 mr-2" />
              Print Report
            </Button>
          </div>
        </div>

        {/* Enhanced Filters Section */}
        <Card className="mb-6 shadow-lg border-0 bg-card/95 backdrop-blur animate-slide-in-right">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Filter className="w-5 h-5 text-primary" />
              Advanced Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {/* Department Filter */}
              <div className="space-y-2">
                <Label htmlFor="department" className="text-sm font-medium">Department</Label>
                <Select
                  value={filters.department}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, department: value }))}
                >
                  <SelectTrigger className="transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments?.map(dept => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Employee Filter */}
              <div className="space-y-2">
                <Label htmlFor="employee" className="text-sm font-medium">Employee</Label>
                <Select
                  value={filters.employee}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, employee: value }))}
                >
                  <SelectTrigger className="transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Employees" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Employees</SelectItem>
                    {employees?.map(emp => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* View Type Filter */}
              <div className="space-y-2">
                <Label htmlFor="viewType" className="text-sm font-medium">View Type</Label>
                <Select
                  value={filters.viewType}
                  onValueChange={(value: "all" | "deductions" | "earnings") => setFilters(prev => ({ ...prev, viewType: value }))}
                >
                  <SelectTrigger className="transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="deductions">Deductions Only</SelectItem>
                    <SelectItem value="earnings">Earnings Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Type Filter */}
              <div className="space-y-2">
                <Label htmlFor="deductionType" className="text-sm font-medium">Type</Label>
                <Select
                  value={filters.deductionType}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, deductionType: value }))}
                >
                  <SelectTrigger className="transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {allTypes.map(type => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sorting */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Sort By</Label>
                <div className="flex gap-2">
                  <Select value={sortBy} onValueChange={(value: "amount" | "date" | "name") => setSortBy(value)}>
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="amount">Amount</SelectItem>
                      <SelectItem value="name">Name</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                    className="px-3"
                  >
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Start Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal transition-all duration-200",
                        !filters.startDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {filters.startDate ? format(filters.startDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.startDate ?? undefined}
                      onSelect={(date) => setFilters(prev => ({ ...prev, startDate: date ?? null }))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal transition-all duration-200",
                        !filters.endDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {filters.endDate ? format(filters.endDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.endDate ?? undefined}
                      onSelect={(date) => setFilters(prev => ({ ...prev, endDate: date ?? null }))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Amount Range */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Min Amount</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={filters.amountRange.min}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    amountRange: { ...prev.amountRange, min: e.target.value }
                  }))}
                  className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Max Amount</Label>
                <Input
                  type="number"
                  placeholder="999999.99"
                  value={filters.amountRange.max}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    amountRange: { ...prev.amountRange, max: e.target.value }
                  }))}
                  className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Search and Actions */}
            <div className="flex items-center gap-4 pt-2 border-t">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search employees, types, or descriptions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <Button variant="outline" onClick={clearFilters} className="hover-scale">
                <X className="w-4 h-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Enhanced Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="shadow-lg border-0 bg-gradient-to-br from-destructive/10 to-destructive/5 animate-scale-in">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-destructive" />
                Total Deductions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                KSH {calculateTotalDeductions().toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Avg: KSH {calculateAverageDeduction().toFixed(2)}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0 bg-gradient-to-br from-green-500/10 to-green-500/5 animate-scale-in" style={{ animationDelay: '0.1s' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                Total Earnings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">
                KSH {calculateTotalEarnings().toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Allowances & Benefits
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0 bg-gradient-to-br from-primary/10 to-primary/5 animate-scale-in" style={{ animationDelay: '0.2s' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                Total Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{filteredData?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Combined entries
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0 bg-gradient-to-br from-blue-500/10 to-blue-500/5 animate-scale-in" style={{ animationDelay: '0.3s' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Unique Employees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-500">
                {new Set(filteredData?.map(d => d.payroll.employee.id)).size}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Affected employees
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Data Grid */}
        <Card className="shadow-lg border-0 bg-card/95 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              Payroll Overview
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("grid")}
              >
                Grid
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("table")}
              >
                Table
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg animate-pulse">
                    <div className="w-12 h-12 bg-muted rounded-full" />
                    <div className="flex-1">
                      <div className="w-32 h-4 bg-muted rounded mb-2" />
                      <div className="w-24 h-3 bg-muted rounded" />
                    </div>
                    <div className="w-20 h-4 bg-muted rounded" />
                  </div>
                ))}
              </div>
            ) : filteredData && filteredData.length > 0 ? (
              <div className={viewMode === "grid" ? "space-y-4" : "overflow-x-auto"}>
                {viewMode === "grid" ? (
                  filteredData.map((item, index) => (
                    <div
                      key={item.id}
                      className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-muted/50 transition-all duration-300 hover:shadow-md animate-fade-in"
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <div className="relative">
                        <Avatar className="w-12 h-12 ring-2 ring-primary/20 transition-all duration-300 hover:ring-primary/40">
                          <AvatarImage src={item.payroll.employee.photo_url} />
                          <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10">
                            {item.payroll.employee.first_name[0]}{item.payroll.employee.last_name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`absolute -top-1 -right-1 w-6 h-6 ${item.isEarning ? 'bg-green-500' : 'bg-destructive'} rounded-full flex items-center justify-center`}>
                          {item.isEarning ? (
                            <TrendingUp className="w-3 h-3 text-white" />
                          ) : (
                            <TrendingDown className="w-3 h-3 text-white" />
                          )}
                        </div>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground">
                            {item.payroll.employee.first_name} {item.payroll.employee.last_name}
                          </h3>
                          <Badge variant="secondary" className="text-xs">
                            {item.payroll.employee.department?.name || "No Department"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{item.payroll.employee.email}</p>
                      </div>

                      <div className="text-center">
                        <Badge
                          variant="outline"
                          className={`mb-1 ${item.isEarning ? 'border-green-500/30 text-green-600' : 'border-primary/30'}`}
                        >
                          {item.deduction_type}
                        </Badge>
                        <p className="text-sm text-muted-foreground max-w-32 truncate">
                          {item.description || "No description"}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className={`text-lg font-bold ${item.isEarning ? 'text-green-600' : 'text-destructive'}`}>
                          {item.isEarning ? '+' : '-'}KSH {item.amount.toLocaleString()}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(item.created_at), "MMM dd, yyyy")}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Employee</th>
                        <th className="text-left p-2">Department</th>
                        <th className="text-left p-2">Type</th>
                        <th className="text-left p-2">Description</th>
                        <th className="text-right p-2">Amount</th>
                        <th className="text-right p-2">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredData.map((item, index) => (
                        <tr
                          key={item.id}
                          className="border-b hover:bg-muted/50 transition-colors animate-fade-in"
                          style={{ animationDelay: `${index * 0.05}s` }}
                        >
                          <td className="p-2">
                            <div className="flex items-center gap-2">
                              <Avatar className="w-8 h-8">
                                <AvatarImage src={item.payroll.employee.photo_url} />
                                <AvatarFallback>
                                  {item.payroll.employee.first_name[0]}{item.payroll.employee.last_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium">
                                {item.payroll.employee.first_name} {item.payroll.employee.last_name}
                              </span>
                            </div>
                          </td>
                          <td className="p-2">
                            <Badge variant="secondary">
                              {item.payroll.employee.department?.name || "No Department"}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <Badge
                              variant="outline"
                              className={item.isEarning ? 'border-green-500/30 text-green-600' : ''}
                            >
                              {item.deduction_type}
                            </Badge>
                          </td>
                          <td className="p-2 text-sm text-muted-foreground max-w-32 truncate">
                            {item.description || "No description"}
                          </td>
                          <td className={`p-2 text-right font-bold ${item.isEarning ? 'text-green-600' : 'text-destructive'}`}>
                            {item.isEarning ? '+' : '-'}KSH {item.amount.toLocaleString()}
                          </td>
                          <td className="p-2 text-right text-sm text-muted-foreground">
                            {format(new Date(item.created_at), "MMM dd, yyyy")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <DollarSign className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground text-lg mb-2">No data found</p>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your filters or search terms
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Report Template Modal */}
      {showReportTemplate && (
        <DeductionReportTemplate
          deductions={filteredData?.filter(item => !item.isEarning).map(item => ({
            id: item.id,
            amount: item.amount,
            deduction_type: item.deduction_type,
            description: item.description || '',
            created_at: item.created_at,
            payroll: item.payroll
          })) || []}
          earnings={filteredData?.filter(item => item.isEarning).map(item => ({
            id: item.id,
            amount: item.amount,
            type: item.deduction_type,
            description: item.description || '',
            created_at: item.created_at,
            payroll: item.payroll
          })) || []}
          onClose={() => setShowReportTemplate(false)}
        />
      )}
    </div>
  );
};

export default PayrollDeductions;