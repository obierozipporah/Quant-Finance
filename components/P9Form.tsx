// components/P9Form.tsx
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

// Register font
Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Mu4mxKKTU1Kg.woff2', fontWeight: 'normal' },
    { src: 'https://fonts.gstatic.com/s/roboto/v30/KFOlCnqEu92Fr1MmEU9fBBc4AMP6lQ.woff2', fontWeight: 'bold' },
  ],
});

const styles = StyleSheet.create({
  page: {
    padding: 20,
    fontFamily: 'Helvetica',
    fontSize: 10,
  },
  header: {
    fontSize: 12,
    marginBottom: 5,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  subheader: {
    fontSize: 10,
    marginBottom: 10,
    textAlign: 'center',
  },
  title: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
    textDecoration: 'underline',
  },
  section: {
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  label: {
    width: '40%',
    fontWeight: 'bold',
  },
  value: {
    width: '60%',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingBottom: 2,
  },
  table: {
    display: 'flex',
    width: '100%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    marginTop: 10,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableColHeader: {
    width: '6%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    backgroundColor: '#f0f0f0',
    padding: 2,
    fontSize: 7,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  tableCol: {
    width: '6%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 2,
    fontSize: 7,
    textAlign: 'center',
  },
  tableColHeaderLarge: {
    width: '8%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    backgroundColor: '#f0f0f0',
    padding: 2,
    fontSize: 7,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  tableColLarge: {
    width: '8%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 2,
    fontSize: 7,
    textAlign: 'center',
  },
  tableColMonth: {
    width: '8%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 2,
    fontSize: 7,
    textAlign: 'left',
  },
  textSmall: {
    fontSize: 7,
  },
  textBold: {
    fontWeight: 'bold',
  },
  textCenter: {
    textAlign: 'center',
  },
  textRight: {
    textAlign: 'right',
  },
  footer: {
    fontSize: 8,
    marginTop: 10,
  },
  note: {
    fontSize: 8,
    marginTop: 5,
    fontStyle: 'italic',
  },
  signatureLine: {
    width: '50%',
    borderTopWidth: 1,
    borderTopColor: '#000',
    marginTop: 30,
    paddingTop: 5,
  },
  multiLineHeader: {
    fontSize: 6,
    textAlign: 'center',
  },
});

interface P9FormProps {
  employee: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    pin?: string;
    salary?: number;
    department?: { name: string } | null;
    position?: { title: string } | null;
  };
  calculations: {
    employeeId: string;
    grossSalary: number;
    nssf: number;
    taxablePay: number;
    paye: number;
    housingLevy: number;
    shif: number;
    totalDeductions: number;
    netPay: number;
    month?: number;
    year?: number;
  }[];
  month: number;
  year: number;
  payrollData?: any[];
}

const P9Form = ({ 
  employee, 
  calculations, 
  month, 
  year}: P9FormProps) => {
  const monthNames = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];

  // Format currency for PDF
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Group calculations by month if they're not already
  const monthlyCalculations = Array(12).fill(null).map((_, index) => {
    // Find calculation for this month (1-12)
    const monthCalc = calculations.find(calc => 
      (calc.month === index + 1) || 
      (month === index + 1 && calculations.length === 1)
    );
    
    if (monthCalc) {
      return monthCalc;
    }
    
    // If no calculation found, return empty values
    return {
      employeeId: employee.id,
      grossSalary: 0,
      nssf: 0,
      taxablePay: 0,
      paye: 0,
      housingLevy: 0,
      shif: 0,
      totalDeductions: 0,
      netPay: 0,
      month: index + 1,
      year
    };
  });

  // Calculate totals
  const totals = {
    basicSalary: monthlyCalculations.reduce((sum, calc) => sum + calc.grossSalary, 0),
    totalGrossPay: monthlyCalculations.reduce((sum, calc) => sum + calc.grossSalary, 0),
    definedContribution: monthlyCalculations.reduce((sum, calc) => sum + (calc.grossSalary * 0.3), 0),
    ownerOccupiedInterest: monthlyCalculations.reduce((sum, calc) => sum + (calc.grossSalary * 0.03), 0),
    chargeablePay: monthlyCalculations.reduce((sum, calc) => sum + (calc.grossSalary - calc.nssf), 0),
    tax: monthlyCalculations.reduce((sum, calc) => sum + calc.paye, 0),
    relief: monthlyCalculations.reduce((sum) => sum + 2400, 0),
    payeTax: monthlyCalculations.reduce((sum, calc) => sum + (calc.paye - 2400), 0),
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.header}>P9A</Text>
        <Text style={styles.header}>KENYA REVENUE AUTHORITY</Text>
        <Text style={styles.subheader}>DOMESTIC TAXES DEPARTMENT</Text>
        <Text style={styles.title}>INCOME TAX DEDUCTION CARD YEAR {year}</Text>

        {/* Employee Information */}
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Employer&apos;s Name:</Text>
            <Text style={styles.value}>Your Company Name Ltd</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Employer's P.I.N:</Text>
            <Text style={styles.value}>P123456789X</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Employee's Main Name:</Text>
            <Text style={styles.value}>{employee?.first_name || 'N/A'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Employee's P.I.N:</Text>
            <Text style={styles.value}>{employee?.pin || 'A000000000X'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Employee's Other Names:</Text>
            <Text style={styles.value}>{employee?.last_name || 'N/A'}</Text>
          </View>
        </View>

        {/* Payroll Table */}
        <View style={styles.table}>
          {/* Table Header */}
          <View style={styles.tableRow}>
            <View style={styles.tableColMonth}>
              <Text style={[styles.textSmall, styles.textBold]}>MONTH</Text>
            </View>
            <View style={styles.tableColHeaderLarge}>
              <Text style={styles.multiLineHeader}>BASIC SALARY</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>BENEFITS NONCASH</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>VALUE OF QUARTERS</Text>
            </View>
            <View style={styles.tableColHeaderLarge}>
              <Text style={styles.multiLineHeader}>TOTAL GROSS PAY</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>DEFINED CONTRIBUTION RETIREMENT SCHEME</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>OWNER-OCCUPIED INTEREST / DISABILITY</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>TAX EXEMPT RETIREMENT CONT. & OWNER OCCUPIED INTEREST</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>CHARGEABLE PAY KSHS.</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>TAX ON H KSHS.</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>RELIEF KSHS.</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.multiLineHeader}>P.A.Y.E TAX (J-K) K KSHS.</Text>
            </View>
          </View>

          {/* Column Labels */}
          <View style={styles.tableRow}>
            <View style={styles.tableColMonth}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeaderLarge}>
              <Text style={styles.textSmall}>A</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>B</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>C</Text>
            </View>
            <View style={styles.tableColHeaderLarge}>
              <Text style={styles.textSmall}>D</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>E</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>F</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>G</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>H</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>J</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>K</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>L (J-K)</Text>
            </View>
          </View>

          {/* Sub-labels */}
          <View style={styles.tableRow}>
            <View style={styles.tableColMonth}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeaderLarge}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeaderLarge}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>E1</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>E2</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>E3</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text></Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text style={styles.textSmall}>Personal Insurance</Text>
            </View>
            <View style={styles.tableColHeader}>
              <Text></Text>
            </View>
          </View>

          {/* Table Rows - One for each month */}
          {monthNames.map((monthName, index) => {
            const calc = monthlyCalculations[index] || {
              grossSalary: 0,
              nssf: 0,
              taxablePay: 0,
              paye: 0,
              housingLevy: 0,
              shif: 0,
              totalDeductions: 0,
              netPay: 0
            };

            const definedContribution = Math.min(calc.grossSalary * 0.3, 36000 * 0.3 / 12);
            const ownerOccupiedInterest = Math.min(calc.grossSalary * 0.03, 12200);
            const taxExempt = ownerOccupiedInterest;
            const chargeablePay = calc.grossSalary - calc.nssf;
            const taxOnH = calc.paye;
            const relief = 2400;
            const payeTax = Math.max(0, taxOnH - relief);

            return (
              <View key={monthName} style={styles.tableRow}>
                <View style={styles.tableColMonth}>
                  <Text style={styles.textSmall}>{monthName}</Text>
                </View>
                <View style={styles.tableColLarge}>
                  <Text style={styles.textSmall}>{formatCurrency(calc.grossSalary)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>0</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>0</Text>
                </View>
                <View style={styles.tableColLarge}>
                  <Text style={styles.textSmall}>{formatCurrency(calc.grossSalary)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(definedContribution)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(ownerOccupiedInterest)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(taxExempt)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(chargeablePay)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(taxOnH)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(relief)}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.textSmall}>{formatCurrency(payeTax)}</Text>
                </View>
              </View>
            );
          })}

          {/* Totals Row */}
          <View style={[styles.tableRow, { backgroundColor: '#f0f0f0' }]}>
            <View style={styles.tableColMonth}>
              <Text style={[styles.textSmall, styles.textBold]}>TOTALS</Text>
            </View>
            <View style={styles.tableColLarge}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.basicSalary)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>0</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>0</Text>
            </View>
            <View style={styles.tableColLarge}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.totalGrossPay)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.definedContribution)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.ownerOccupiedInterest)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.ownerOccupiedInterest)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.chargeablePay)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.tax)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.relief)}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={[styles.textSmall, styles.textBold]}>{formatCurrency(totals.payeTax)}</Text>
            </View>
          </View>
        </View>

        {/* Summary Section */}
        <View style={[styles.section, { marginTop: 10 }]}>
          <Text style={[styles.textSmall, styles.textCenter]}>To be completed by the employer at the end of the year</Text>
          <View style={styles.row}>
            <Text style={[styles.label, styles.textBold]}>TOTAL CHARGEABLE PAY (COL. H) KSHS.</Text>
            <Text style={[styles.value, styles.textRight]}>{formatCurrency(totals.chargeablePay)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, styles.textBold]}>TOTAL TAX PAY (COL. L) KSHS.</Text>
            <Text style={[styles.value, styles.textRight]}>{formatCurrency(totals.payeTax)}</Text>
          </View>
        </View>

        {/* Important Notes */}
        <View style={styles.section}>
          <Text style={[styles.textSmall, styles.textBold]}>IMPORTANT</Text>
          <Text style={styles.textSmall}>1. Use P9A</Text>
          <Text style={styles.textSmall}>(a) For all liable employees and where director/employee receives benefits in addition to cash emoluments</Text>
          <Text style={styles.textSmall}>(b) Where an employee is eligible to deduction on owner occupier interest.</Text>
          <Text style={styles.textSmall}>2. (a) Allowable interest in respect of any month must not exceed Kshs. 12,200/= or Kshs. 150,000 per year.</Text>
          <Text style={styles.textSmall}>Attach</Text>
          <Text style={styles.textSmall}>(i) Photostat copy of interest certificate and statement of account from the financial institution</Text>
          <Text style={styles.textSmall}>(ii) The DECLARATION duly signed by the employee to form P9A.</Text>
        </View>

        {/* Additional Information */}
        <View style={[styles.section, { marginTop: 20 }]}>
          <View style={styles.row}>
            <Text style={styles.label}>NAMES OF FINANCIAL INSTITUTION ADVANCING MORTGAGE LOAN</Text>
            <Text style={[styles.value, { width: '40%' }]}>_____________________________________________________________</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>L.R. NO. OF OWNER OCCUPIED PROPERTY</Text>
            <Text style={[styles.value, { width: '40%' }]}>______________________</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>DATE OF OCCUPATION OF HOUSE</Text>
            <Text style={[styles.value, { width: '40%' }]}>__________________________</Text>
          </View>
        </View>

        {/* Signature Section */}
        <View style={[styles.row, { justifyContent: 'space-between', marginTop: 30 }]}>
          <View style={styles.signatureLine}>
            <Text style={[styles.textSmall, styles.textCenter]}>Employer's Signature/Stamp</Text>
            <Text style={[styles.textSmall, styles.textCenter]}>Date</Text>
          </View>
          <View style={styles.signatureLine}>
            <Text style={[styles.textSmall, styles.textCenter]}>Employee's Signature</Text>
            <Text style={[styles.textSmall, styles.textCenter]}>Date</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
};

export default P9Form;