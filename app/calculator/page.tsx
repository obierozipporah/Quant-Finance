'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {  PieChart, Calculator, Shield, Home, FileText, User, Briefcase } from 'lucide-react'
import { cn } from '@/lib/utils'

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
  NITA_DEDUCTION: 50,
  TAX_BRACKETS: [
    { min: 0, max: 24000, rate: 0.10 },
    { min: 24001, max: 32333, rate: 0.25 },
    { min: 32334, max: 500000, rate: 0.30 },
    { min: 500001, max: 800000, rate: 0.325 },
    { min: 800001, max: Infinity, rate: 0.35 }
  ],
}

export default function NetPayCalculator() {
  const [basicSalary, setBasicSalary] = useState<number>(50000)
  const [allowances, setAllowances] = useState<number>(0)
  const [benefits, setBenefits] = useState<number>(0)
  const [otherDeductions, setOtherDeductions] = useState<number>(0)
  const [showDetails, setShowDetails] = useState(false)

  // Calculate all deductions and net pay
  const calculatePayroll = () => {
    // NSSF Calculation (Tier I and II) - Employee Contribution
    const tierIEmployee = Math.min(basicSalary, PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT) * PAYROLL_CONSTANTS.NSSF_RATE
    const tierIIEmployee = basicSalary > PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT
      ? Math.min(basicSalary - PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT, PAYROLL_CONSTANTS.NSSF_TIER_II_LIMIT - PAYROLL_CONSTANTS.NSSF_TIER_I_LIMIT) * PAYROLL_CONSTANTS.NSSF_RATE
      : 0
    const nssfEmployee = Math.min(tierIEmployee + tierIIEmployee, PAYROLL_CONSTANTS.NSSF_MAX_CONTRIBUTION)

    // NSSF Employer Contribution (matches employee contribution)
    const nssfEmployer = nssfEmployee

    // SHIF Calculation - Employee Contribution
    const shifEmployee = Math.max(basicSalary * PAYROLL_CONSTANTS.SHIF_RATE, PAYROLL_CONSTANTS.SHIF_MINIMUM)

    // Housing Levy - Both Employee and Employer contribute 1.5% each
    const housingLevyEmployee = basicSalary * PAYROLL_CONSTANTS.HOUSING_LEVY
    const housingLevyEmployer = basicSalary * PAYROLL_CONSTANTS.HOUSING_LEVY

    // NITA - Employer only
    const nitaEmployer = PAYROLL_CONSTANTS.NITA_DEDUCTION

    // Gross Salary
    const grossSalary = basicSalary + allowances + benefits

    // Taxable Pay (after NSSF employee contribution)
    const taxablePay = grossSalary - nssfEmployee

    // PAYE Calculation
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

    // Apply personal relief
    const taxAfterRelief = Math.max(0, tax - PAYROLL_CONSTANTS.PERSONAL_RELIEF)

    // Employee Deductions
    const employeeDeductions = taxAfterRelief + nssfEmployee + shifEmployee + housingLevyEmployee + otherDeductions
    const netSalaryEmployee = grossSalary - employeeDeductions

    // Employer Costs
    const employerCosts = nssfEmployer + housingLevyEmployer + nitaEmployer
    const totalEmploymentCost = grossSalary + employerCosts

    return {
      grossSalary,
      taxablePay,
      // Employee side
      nssfEmployee,
      nssfTierIEmployee: tierIEmployee,
      nssfTierIIEmployee: tierIIEmployee,
      shifEmployee,
      housingLevyEmployee,
      tax,
      taxAfterRelief,
      employeeDeductions,
      netSalaryEmployee,
      // Employer side
      nssfEmployer,
      housingLevyEmployer,
      nitaEmployer,
      employerCosts,
      totalEmploymentCost,
      breakdown: [
        { name: 'Basic Salary', amount: basicSalary, color: 'bg-blue-500' },
        { name: 'Allowances', amount: allowances, color: 'bg-blue-400' },
        { name: 'Benefits', amount: benefits, color: 'bg-blue-300' },
        { name: 'PAYE Tax', amount: taxAfterRelief, color: 'bg-red-500' },
        { name: 'NSSF (Employee)', amount: nssfEmployee, color: 'bg-purple-500' },
        { name: 'SHIF (Employee)', amount: shifEmployee, color: 'bg-green-500' },
        { name: 'Housing Levy (Employee)', amount: housingLevyEmployee, color: 'bg-yellow-500' },
        { name: 'Other Deductions', amount: otherDeductions, color: 'bg-gray-500' },
        // Employer contributions (not deducted from employee)
        { name: 'NSSF (Employer)', amount: nssfEmployer, color: 'bg-purple-400' },
        { name: 'Housing Levy (Employer)', amount: housingLevyEmployer, color: 'bg-yellow-400' },
        { name: 'NITA (Employer)', amount: nitaEmployer, color: 'bg-orange-500' },
      ]
    }
  }

  const {
    grossSalary,
    taxablePay,
    // Employee
    nssfEmployee,
    nssfTierIEmployee,
    nssfTierIIEmployee,
    shifEmployee,
    housingLevyEmployee,
    tax,
    taxAfterRelief,
    employeeDeductions,
    netSalaryEmployee,
    // Employer
    nssfEmployer,
    housingLevyEmployer,
    nitaEmployer,
    employerCosts,
    totalEmploymentCost,
    breakdown
  } = calculatePayroll()

  // Format currency for display
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(amount)
  }

  // Calculate percentage of total
  const calculatePercentage = (amount: number, total: number) => {
    return total > 0 ? Math.round((amount / total) * 100) : 0
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Kenya Net Pay Calculator (2025)</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Calculate your take-home pay and employer costs with all statutory deductions
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Section */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calculator className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                Salary Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="basicSalary">Basic Salary (KES)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">KSh</span>
                  <Input
                    id="basicSalary"
                    type="number"
                    value={basicSalary}
                    onChange={(e) => setBasicSalary(Number(e.target.value))}
                    className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="allowances">Allowances (KES)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">KSh</span>
                  <Input
                    id="allowances"
                    type="number"
                    value={allowances}
                    onChange={(e) => setAllowances(Number(e.target.value))}
                    className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="benefits">Benefits (KES)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">KSh</span>
                  <Input
                    id="benefits"
                    type="number"
                    value={benefits}
                    onChange={(e) => setBenefits(Number(e.target.value))}
                    className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="otherDeductions">Other Deductions (KES)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">KSh</span>
                  <Input
                    id="otherDeductions"
                    type="number"
                    value={otherDeductions}
                    onChange={(e) => setOtherDeductions(Number(e.target.value))}
                    className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Statutory Info */}
          <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                Statutory Rates (2025)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">NSSF Rate:</span>
                <span className="font-medium">6% (Employee & Employer)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">NSSF Tier I Limit:</span>
                <span className="font-medium">KSh 8,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">NSSF Tier II Limit:</span>
                <span className="font-medium">KSh 72,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">SHIF Rate:</span>
                <span className="font-medium">2.75% (Min KSh 300, Employee only)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Housing Levy:</span>
                <span className="font-medium">1.5% (Both Employee & Employer)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">NITA Levy:</span>
                <span className="font-medium">KSh 50 (Employer only)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Personal Relief:</span>
                <span className="font-medium">KSh 2,400</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Tax Brackets:</span>
                <span className="font-medium text-right">
                  0-24K @10%<br />
                  24,001-32,333 @25%<br />
                  32,334-500K @30%<br />
                  500,001-800K @32.5%<br />
                  Above 800K @35%
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-2 space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Employee Summary */}
            <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Employee Costs
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg">
                  <h3 className="font-medium text-blue-800 dark:text-blue-200">Gross Salary</h3>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {formatCurrency(grossSalary)}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="font-medium text-gray-900 dark:text-white">Deductions</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">PAYE Tax:</span>
                      <span className="font-medium">{formatCurrency(taxAfterRelief)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">NSSF (Employee):</span>
                      <span className="font-medium">{formatCurrency(nssfEmployee)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">SHIF (Employee):</span>
                      <span className="font-medium">{formatCurrency(shifEmployee)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Housing Levy (Employee):</span>
                      <span className="font-medium">{formatCurrency(housingLevyEmployee)}</span>
                    </div>
                    {otherDeductions > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Other Deductions:</span>
                        <span className="font-medium">{formatCurrency(otherDeductions)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium pt-2 border-t border-gray-200 dark:border-gray-600">
                      <span className="text-gray-700 dark:text-gray-300">Total Deductions:</span>
                      <span>{formatCurrency(employeeDeductions)}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
                  <h3 className="font-medium text-green-800 dark:text-green-200">Net Salary</h3>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                    {formatCurrency(netSalaryEmployee)}
                  </p>
                  <p className="text-sm text-green-600/80 dark:text-green-400/80">
                    {calculatePercentage(netSalaryEmployee, grossSalary)}% of gross salary
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Employer Summary */}
            <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Briefcase className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  Employer Costs
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-purple-50 dark:bg-purple-900/30 p-4 rounded-lg">
                  <h3 className="font-medium text-purple-800 dark:text-purple-200">Gross Salary</h3>
                  <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {formatCurrency(grossSalary)}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="font-medium text-gray-900 dark:text-white">Contributions</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">NSSF (Employer):</span>
                      <span className="font-medium">{formatCurrency(nssfEmployer)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Housing Levy (Employer):</span>
                      <span className="font-medium">{formatCurrency(housingLevyEmployer)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">NITA Levy:</span>
                      <span className="font-medium">{formatCurrency(nitaEmployer)}</span>
                    </div>
                    <div className="flex justify-between font-medium pt-2 border-t border-gray-200 dark:border-gray-600">
                      <span className="text-gray-700 dark:text-gray-300">Total Contributions:</span>
                      <span>{formatCurrency(employerCosts)}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 dark:bg-yellow-900/30 p-4 rounded-lg">
                  <h3 className="font-medium text-yellow-800 dark:text-yellow-200">Total Employment Cost</h3>
                  <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {formatCurrency(totalEmploymentCost)}
                  </p>
                  <p className="text-sm text-yellow-600/80 dark:text-yellow-400/80">
                    {calculatePercentage(employerCosts, totalEmploymentCost)}% in statutory costs
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Visual Breakdown */}
          <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <PieChart className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  Salary Breakdown
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDetails(!showDetails)}
                  className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                >
                  {showDetails ? 'Hide Details' : 'Show Details'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Visual Chart */}
              <div className="flex h-6 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 mb-4">
                {breakdown
                  .filter(item => item.amount > 0)
                  .map((item, index) => (
                    <div
                      key={index}
                      className={cn(item.color, 'h-full')}
                      style={{
                        width: `${calculatePercentage(item.amount, totalEmploymentCost)}%`
                      }}
                      title={`${item.name}: ${formatCurrency(item.amount)} (${calculatePercentage(item.amount, totalEmploymentCost)}%)`}
                    />
                  ))}
              </div>

              {/* Detailed Breakdown (Conditional) */}
              {showDetails && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    <h3 className="font-medium text-gray-900 dark:text-white">Earnings</h3>
                    <div className="space-y-2">
                      {breakdown.slice(0, 3).map((item, index) => (
                        item.amount > 0 && (
                          <div key={index} className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <div className={`w-3 h-3 rounded-full ${item.color}`} />
                              <span className="text-gray-700 dark:text-gray-300">{item.name}</span>
                            </div>
                            <span className="font-medium">{formatCurrency(item.amount)}</span>
                          </div>
                        )
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-medium text-gray-900 dark:text-white">Employee Deductions</h3>
                    <div className="space-y-2">
                      {breakdown.slice(3, 7).map((item, index) => (
                        item.amount > 0 && (
                          <div key={index} className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <div className={`w-3 h-3 rounded-full ${item.color}`} />
                              <span className="text-gray-700 dark:text-gray-300">{item.name}</span>
                            </div>
                            <span className="font-medium">{formatCurrency(item.amount)}</span>
                          </div>
                        )
                      ))}
                      {otherDeductions > 0 && (
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-gray-500" />
                            <span className="text-gray-700 dark:text-gray-300">Other Deductions</span>
                          </div>
                          <span className="font-medium">{formatCurrency(otherDeductions)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-medium text-gray-900 dark:text-white">Employer Contributions</h3>
                    <div className="space-y-2">
                      {breakdown.slice(8, 11).map((item, index) => (
                        item.amount > 0 && (
                          <div key={index} className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <div className={`w-3 h-3 rounded-full ${item.color}`} />
                              <span className="text-gray-700 dark:text-gray-300">{item.name}</span>
                            </div>
                            <span className="font-medium">{formatCurrency(item.amount)}</span>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tax Calculation Card */}
          <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-red-600 dark:text-red-400" />
                Tax Calculation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-medium text-gray-900 dark:text-white">PAYE Breakdown</h3>
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Taxable Pay:</span>
                        <span className="font-medium">{formatCurrency(taxablePay)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Personal Relief:</span>
                        <span className="font-medium">-{formatCurrency(PAYROLL_CONSTANTS.PERSONAL_RELIEF)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-medium mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                        <span className="text-gray-700 dark:text-gray-300">Taxable Amount:</span>
                        <span>{formatCurrency(taxablePay)}</span>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Tax Charged:</span>
                        <span className="font-medium">{formatCurrency(tax)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">Personal Relief:</span>
                        <span className="font-medium">-{formatCurrency(PAYROLL_CONSTANTS.PERSONAL_RELIEF)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-medium mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                        <span className="text-gray-700 dark:text-gray-300">PAYE Due:</span>
                        <span>{formatCurrency(taxAfterRelief)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-medium text-gray-900 dark:text-white">Tax Brackets Applied</h3>
                <div className="space-y-2">
                  {PAYROLL_CONSTANTS.TAX_BRACKETS.map((bracket, index) => {
                    const bracketAmount = Math.min(
                      Math.max(0, taxablePay - bracket.min),
                      bracket.max === Infinity ? Infinity : bracket.max - bracket.min + 1
                    )
                    const bracketTax = bracketAmount > 0 ? bracketAmount * bracket.rate : 0

                    return (
                      <div key={index} className="flex items-center gap-4">
                        <div className="flex-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-400">
                              {formatCurrency(bracket.min)} - {bracket.max === Infinity ? '∞' : formatCurrency(bracket.max)} @ {bracket.rate * 100}%
                            </span>
                            <span className="font-medium">
                              {bracketAmount > 0 ? formatCurrency(bracketAmount) : 'N/A'}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                            <div
                              className="bg-red-500 h-2 rounded-full"
                              style={{
                                width: `${bracketAmount > 0 ? Math.min(100, (bracketAmount / taxablePay) * 100) : 0}%`
                              }}
                            />
                          </div>
                        </div>
                        <div className="text-sm font-medium text-red-600 dark:text-red-400">
                          {bracketTax > 0 ? formatCurrency(bracketTax) : '-'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* NSSF & SHIF Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  NSSF Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Employee Tier I:</span>
                  <span className="font-medium">{formatCurrency(nssfTierIEmployee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Employee Tier II:</span>
                  <span className="font-medium">{formatCurrency(nssfTierIIEmployee)}</span>
                </div>
                <div className="flex justify-between font-medium pt-2 border-t border-gray-200 dark:border-gray-600">
                  <span className="text-gray-700 dark:text-gray-300">Total Employee NSSF:</span>
                  <span>{formatCurrency(nssfEmployee)}</span>
                </div>
                <div className="flex justify-between font-medium pt-2">
                  <span className="text-gray-700 dark:text-gray-300">Employer NSSF:</span>
                  <span>{formatCurrency(nssfEmployer)}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  * NSSF is capped at KSh 4,320 per month (6% of KSh 72,000) for both employee and employer
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-gray-800 shadow-lg rounded-xl">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Home className="h-5 w-5 text-green-600 dark:text-green-400" />
                  SHIF & Housing
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">SHIF (Employee):</span>
                  <span className="font-medium">{formatCurrency(shifEmployee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Housing Levy (Employee):</span>
                  <span className="font-medium">{formatCurrency(housingLevyEmployee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Housing Levy (Employer):</span>
                  <span className="font-medium">{formatCurrency(housingLevyEmployer)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">NITA (Employer):</span>
                  <span className="font-medium">{formatCurrency(nitaEmployer)}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  * SHIF minimum contribution is KSh 300 (employee only)
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
