
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, Printer, X, Building2, Calendar, DollarSign, Users, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";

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

interface PayrollEarning {
  id: string;
  amount: number;
  type: string;
  description: string;
  created_at: string;
  payroll: {
    id: string;
    pay_period_start: string;
    pay_period_end: string;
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

interface DeductionReportTemplateProps {
  deductions: PayrollDeduction[];
  earnings: PayrollEarning[];
  onClose: () => void;
}

export const DeductionReportTemplate = ({ deductions, earnings, onClose }: DeductionReportTemplateProps) => {
  const totalDeductions = deductions.reduce((sum, deduction) => sum + deduction.amount, 0);
  const totalEarnings = earnings.reduce((sum, earning) => sum + earning.amount, 0);
  const uniqueEmployees = new Set([
    ...deductions.map(d => d.payroll.employee.id),
    ...earnings.map(e => e.payroll.employee.id)
  ]).size;
  const uniqueDepartments = new Set([
    ...deductions.map(d => d.payroll.employee.department?.name).filter(Boolean),
    ...earnings.map(e => e.payroll.employee.department?.name).filter(Boolean)
  ]).size;
  const deductionTypes = [...new Set(deductions.map(d => d.deduction_type))];
  const earningTypes = [...new Set(earnings.map(e => e.type))];

  const generateReportHTML = () => {
    const reportDate = format(new Date(), "MMMM dd, yyyy");
    const reportTime = format(new Date(), "HH:mm:ss");

    // Group deductions by department
    const deductionDepartmentGroups = deductions.reduce((acc, deduction) => {
      const deptName = deduction.payroll.employee.department?.name || "No Department";
      if (!acc[deptName]) {
        acc[deptName] = [];
      }
      acc[deptName].push(deduction);
      return acc;
    }, {} as Record<string, PayrollDeduction[]>);

    // Group earnings by department
    const earningDepartmentGroups = earnings.reduce((acc, earning) => {
      const deptName = earning.payroll.employee.department?.name || "No Department";
      if (!acc[deptName]) {
        acc[deptName] = [];
      }
      acc[deptName].push(earning);
      return acc;
    }, {} as Record<string, PayrollEarning[]>);

    // Group deductions by type
    const deductionTypeGroups = deductions.reduce((acc, deduction) => {
      if (!acc[deduction.deduction_type]) {
        acc[deduction.deduction_type] = [];
      }
      acc[deduction.deduction_type].push(deduction);
      return acc;
    }, {} as Record<string, PayrollDeduction[]>);

    // Group earnings by type
    const earningTypeGroups = earnings.reduce((acc, earning) => {
      if (!acc[earning.type]) {
        acc[earning.type] = [];
      }
      acc[earning.type].push(earning);
      return acc;
    }, {} as Record<string, PayrollEarning[]>);

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Payroll Report - ${reportDate}</title>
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
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            min-height: 100vh;
            padding: 20px;
          }
          
          .report-container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            position: relative;
          }
          
          .report-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
            position: relative;
            overflow: hidden;
          }
          
          .report-header::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px);
            background-size: 20px 20px;
            opacity: 0.3;
          }
          
          .report-header h1 {
            font-size: 2.5rem;
            margin-bottom: 10px;
            font-weight: 700;
            position: relative;
            z-index: 1;
          }
          
          .report-header p {
            font-size: 1.1rem;
            opacity: 0.9;
            position: relative;
            z-index: 1;
          }
          
          .report-meta {
            background: #f8fafc;
            padding: 30px 40px;
            border-bottom: 1px solid #e2e8f0;
          }
          
          .meta-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
          }
          
          .meta-item {
            background: white;
            padding: 20px;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
            border-left: 4px solid #667eea;
          }
          
          .meta-item h3 {
            color: #667eea;
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
          }
          
          .meta-item p {
            font-size: 1.3rem;
            font-weight: 600;
            color: #1a202c;
          }
          
          .summary-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px 40px;
            background: white;
          }
          
          .summary-card {
            text-align: center;
            padding: 25px;
            border-radius: 12px;
            background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%);
            border: 1px solid #e2e8f0;
          }
          
          .summary-card.deductions {
            background: linear-gradient(135deg, #fed7d7 0%, #feb2b2 100%);
            border-color: #fc8181;
          }
          
          .summary-card.earnings {
            background: linear-gradient(135deg, #c6f6d5 0%, #9ae6b4 100%);
            border-color: #48bb78;
          }
          
          .summary-card.employees {
            background: linear-gradient(135deg, #bee3f8 0%, #90cdf4 100%);
            border-color: #4299e1;
          }
          
          .summary-card.departments {
            background: linear-gradient(135deg, #fbb6ce 0%, #f687b3 100%);
            border-color: #ed64a6;
          }
          
          .summary-card h3 {
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 10px;
            opacity: 0.8;
          }
          
          .summary-card .value {
            font-size: 2rem;
            font-weight: 700;
            margin-bottom: 5px;
          }
          
          .content-section {
            padding: 40px;
          }
          
          .section-title {
            font-size: 1.5rem;
            color: #2d3748;
            margin-bottom: 25px;
            padding-bottom: 10px;
            border-bottom: 2px solid #667eea;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          
          .payroll-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
          }
          
          .payroll-table th {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 16px;
            text-align: left;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 0.8rem;
            letter-spacing: 0.5px;
          }
          
          .payroll-table td {
            padding: 16px;
            border-bottom: 1px solid #e2e8f0;
            background: white;
          }
          
          .payroll-table tr:nth-child(even) td {
            background: #f8fafc;
          }
          
          .payroll-table tr:hover td {
            background: #edf2f7;
          }
          
          .employee-name {
            font-weight: 600;
            color: #2d3748;
          }
          
          .department-badge {
            background: #667eea;
            color: white;
            padding: 4px 8px;
            border-radius: 20px;
            font-size: 0.8rem;
            font-weight: 500;
          }
          
          .type-badge {
            background: #e2e8f0;
            color: #4a5568;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 0.8rem;
            font-weight: 500;
          }
          
          .type-badge.earning {
            background: #c6f6d5;
            color: #2f855a;
          }
          
          .amount {
            font-weight: 700;
            font-size: 1.1rem;
          }
          
          .amount.deduction {
            color: #e53e3e;
          }
          
          .amount.earning {
            color: #38a169;
          }
          
          .date {
            color: #718096;
            font-size: 0.9rem;
          }
          
          .department-group {
            margin-bottom: 40px;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            overflow: hidden;
          }
          
          .department-header {
            background: linear-gradient(135deg, #4299e1 0%, #3182ce 100%);
            color: white;
            padding: 16px 20px;
            font-weight: 600;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          
          .department-total {
            font-size: 1.1rem;
            font-weight: 700;
          }
          
          .type-summary {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-bottom: 30px;
          }
          
          .type-card {
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 16px;
            text-align: center;
          }
          
          .type-card.earning {
            border-color: #9ae6b4;
            background: #f0fff4;
          }
          
          .type-card h4 {
            color: #4a5568;
            margin-bottom: 8px;
            font-size: 0.9rem;
          }
          
          .type-card .amount {
            font-size: 1.2rem;
          }
          
          .type-card .count {
            color: #718096;
            font-size: 0.8rem;
            margin-top: 4px;
          }
          
          .report-footer {
            background: #f8fafc;
            padding: 30px 40px;
            text-align: center;
            border-top: 1px solid #e2e8f0;
            color: #718096;
          }
          
          @media print {
            body {
              background: white;
              padding: 0;
            }
            
            .report-container {
              box-shadow: none;
              border-radius: 0;
            }
            
            .report-header::before {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="report-container">
          <div class="report-header">
            <h1>Payroll Report</h1>
            <p>Comprehensive Deductions and Earnings Analysis</p>
          </div>
          
          <div class="report-meta">
            <div class="meta-grid">
              <div class="meta-item">
                <h3>Report Generated</h3>
                <p>${reportDate} at ${reportTime}</p>
              </div>
              <div class="meta-item">
                <h3>Report Period</h3>
                <p>All Available Data</p>
              </div>
              <div class="meta-item">
                <h3>Total Records</h3>
                <p>${deductions.length + earnings.length} entries</p>
              </div>
              <div class="meta-item">
                <h3>Data Source</h3>
                <p>Payroll Management System</p>
              </div>
            </div>
          </div>
          
          <div class="summary-cards">
            <div class="summary-card deductions">
              <h3>Total Deductions</h3>
              <div class="value">KSH ${totalDeductions.toLocaleString()}</div>
            </div>
            <div class="summary-card earnings">
              <h3>Total Earnings</h3>
              <div class="value">KSH ${totalEarnings.toLocaleString()}</div>
            </div>
            <div class="summary-card employees">
              <h3>Employees Affected</h3>
              <div class="value">${uniqueEmployees}</div>
            </div>
            <div class="summary-card departments">
              <h3>Departments</h3>
              <div class="value">${uniqueDepartments}</div>
            </div>
          </div>
          
          <div class="content-section">
            ${deductionTypes.length > 0 ? `
            <h2 class="section-title">
              📉 Deduction Summary by Type
            </h2>
            <div class="type-summary">
              ${deductionTypes.map(type => {
                const typeDeductions = deductionTypeGroups[type];
                const typeTotal = typeDeductions.reduce((sum, d) => sum + d.amount, 0);
                return `
                  <div class="type-card">
                    <h4>${type}</h4>
                    <div class="amount deduction">-KSH ${typeTotal.toLocaleString()}</div>
                    <div class="count">${typeDeductions.length} deductions</div>
                  </div>
                `;
              }).join('')}
            </div>
            ` : ''}
            
            ${earningTypes.length > 0 ? `
            <h2 class="section-title">
              📈 Earnings Summary by Type
            </h2>
            <div class="type-summary">
              ${earningTypes.map(type => {
                const typeEarnings = earningTypeGroups[type];
                const typeTotal = typeEarnings.reduce((sum, e) => sum + e.amount, 0);
                return `
                  <div class="type-card earning">
                    <h4>${type}</h4>
                    <div class="amount earning">+KSH ${typeTotal.toLocaleString()}</div>
                    <div class="count">${typeEarnings.length} entries</div>
                  </div>
                `;
              }).join('')}
            </div>
            ` : ''}
            
            <h2 class="section-title">
              🏢 Complete Payroll by Department
            </h2>
            ${Object.entries({ ...deductionDepartmentGroups, ...earningDepartmentGroups }).map(([deptName]) => {
              const deptDeductions = deductionDepartmentGroups[deptName] || [];
              const deptEarnings = earningDepartmentGroups[deptName] || [];
              const deptDeductionTotal = deptDeductions.reduce((sum, d) => sum + d.amount, 0);
              const deptEarningTotal = deptEarnings.reduce((sum, e) => sum + e.amount, 0);
              const allEntries = [...deptDeductions, ...deptEarnings].sort((a, b) => 
                new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              );
              
              return `
                <div class="department-group">
                  <div class="department-header">
                    <span>${deptName}</span>
                    <span class="department-total">
                      Deductions: -KSH ${deptDeductionTotal.toLocaleString()} | 
                      Earnings: +KSH ${deptEarningTotal.toLocaleString()}
                    </span>
                  </div>
                  <table class="payroll-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Type</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${allEntries.map(entry => {
                        const isEarning = 'type' in entry;
                        const type = isEarning ? entry.type : entry.deduction_type;
                        return `
                          <tr>
                            <td class="employee-name">
                              ${entry.payroll.employee.first_name} ${entry.payroll.employee.last_name}
                            </td>
                            <td>
                              <span class="type-badge ${isEarning ? 'earning' : ''}">${type}</span>
                            </td>
                            <td>${entry.description || 'No description'}</td>
                            <td class="amount ${isEarning ? 'earning' : 'deduction'}">
                              ${isEarning ? '+' : '-'}KSH ${entry.amount.toLocaleString()}
                            </td>
                            <td class="date">${format(new Date(entry.created_at), "MMM dd, yyyy")}</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              `;
            }).join('')}
          </div>
          
          <div class="report-footer">
            <p>This report was generated automatically by the Payroll Management System</p>
            <p>For questions or concerns, please contact the HR department</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return htmlContent;
  };

  const handleDownload = () => {
    try {
      const htmlContent = generateReportHTML();
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payroll-report-${format(new Date(), 'yyyy-MM-dd')}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success("Report downloaded successfully!", {
        description: "The HTML report has been saved to your downloads folder.",
      });
      onClose();
    } catch (error) {
      console.error('Download error:', error);
      toast.error("Failed to download report", {
        description: "Please try again or contact support.",
      });
    }
  };

  const handlePrint = () => {
    try {
      const htmlContent = generateReportHTML();
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
      
      toast.success("Report opened for printing!", {
        description: "A new window has been opened with the print-ready report.",
      });
      onClose();
    } catch (error) {
      console.error('Print error:', error);
      toast.error("Failed to open print window", {
        description: "Please try again or use the download option.",
      });
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <DollarSign className="w-5 h-5 text-primary" />
            Payroll Report
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Report Preview */}
          <div className="bg-gradient-to-br from-muted/30 to-muted/60 p-6 rounded-lg border">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Report Summary
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-card p-4 rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-destructive" />
                  <span className="text-sm font-medium">Total Deductions</span>
                </div>
                <p className="text-2xl font-bold text-destructive">
                  KSH {totalDeductions.toLocaleString()}
                </p>
              </div>
              
              <div className="bg-card p-4 rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium">Total Earnings</span>
                </div>
                <p className="text-2xl font-bold text-green-500">KSH {totalEarnings.toLocaleString()}</p>
              </div>
              
              <div className="bg-card p-4 rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="text-sm font-medium">Employees</span>
                </div>
                <p className="text-2xl font-bold text-blue-500">{uniqueEmployees}</p>
              </div>
              
              <div className="bg-card p-4 rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium">Departments</span>
                </div>
                <p className="text-2xl font-bold text-purple-500">{uniqueDepartments}</p>
              </div>
            </div>
            
            <div className="text-sm text-muted-foreground">
              <p>• Report includes {deductions.length} deduction records and {earnings.length} earning records</p>
              <p>• Generated on {format(new Date(), "MMMM dd, yyyy 'at' HH:mm")}</p>
              <p>• Format: Professional HTML with embedded styling</p>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-4 border-t">
            <Button variant="outline" onClick={onClose} className="flex items-center gap-2">
              <X className="w-4 h-4" />
              Cancel
            </Button>
            
            <div className="flex gap-2">
              <Button onClick={handlePrint} variant="outline" className="flex items-center gap-2">
                <Printer className="w-4 h-4" />
                Print Report
              </Button>
              <Button onClick={handleDownload} className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Download HTML
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
