import PDFDocument from 'pdfkit';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';

// Function to generate a PDF from LaTeX content or structured data
export async function generatePDF(latexContent: string, filename: string): Promise<void> {
  try {
    // Option 1: Client-side PDF generation using pdfkit (fallback for simplicity)
    const doc = new PDFDocument({ margin: 50 });
    const buffers: Buffer[] = [];
    
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));
    doc.on('end', () => {
      const pdfData = Buffer.concat(buffers);
      const blob = new Blob([pdfData], { type: 'application/pdf' });
      saveAs(blob, filename);
    });

    // Add basic PDF content derived from LaTeX structure
    doc.font('Times-Roman').fontSize(16).text('SHIF, PAYE, and P9 Report', { align: 'center' });
    doc.fontSize(12).text(`Generated on ${format(new Date(), 'MMMM d, yyyy')}`, { align: 'center' });
    doc.moveDown(2);

    // Parse LaTeX content to extract table data (simplified for demo)
    // In a real implementation, parse LaTeX tabular data or fetch from API
    const mockTableData = [
      {
        employeeName: 'Alice Johnson',
        employeeId: 'emp001',
        shifContribution: 1500,
        payeDeduction: 25000,
        taxableIncome: 100000,
        p9GeneratedDate: new Date('2025-01-15'),
      },
      {
        employeeName: 'Bob Smith',
        employeeId: 'emp002',
        shifContribution: 1200,
        payeDeduction: 20000,
        taxableIncome: 85000,
        p9GeneratedDate: new Date('2025-01-15'),
      },
    ];

    // Create a simple table layout
    doc.font('Times-Bold').fontSize(12).text('Employee Tax Reports', { align: 'left' });
    doc.moveDown();
    
    // Table headers
    const headers = ['Name', 'ID', 'SHIF (KES)', 'PAYE (KES)', 'Taxable Income (KES)', 'P9 Date'];
    const colWidths = [100, 60, 80, 80, 100, 80];
    let x = 50;
    headers.forEach((header, i) => {
      doc.text(header, x, doc.y, { width: colWidths[i], align: 'left' });
      x += colWidths[i];
    });
    doc.moveDown();

    // Table rows
    doc.font(' Times-Roman');
    mockTableData.forEach((row) => {
      x = 50;
      doc.text(row.employeeName, x, doc.y, { width: colWidths[0] });
      x += colWidths[0];
      doc.text(row.employeeId, x, doc.y, { width: colWidths[1] });
      x += colWidths[1];
      doc.text(row.shifContribution.toLocaleString('en-KE'), x, doc.y, { width: colWidths[2] });
      x += colWidths[2];
      doc.text(row.payeDeduction.toLocaleString('en-KE'), x, doc.y, { width: colWidths[3] });
      x += colWidths[3];
      doc.text(row.taxableIncome.toLocaleString('en-KE'), x, doc.y, { width: colWidths[4] });
      x += colWidths[4];
      doc.text(format(row.p9GeneratedDate, 'MMM d, yyyy'), x, doc.y, { width: colWidths[5] });
      doc.moveDown();
    });

    doc.end();

    /*
    // Option 2: Server-side LaTeX compilation (recommended for production)
    // Requires a server endpoint with latexmk or similar
    const response = await fetch('/api/generate-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-latex' },
      body: latexContent,
    });
    if (!response.ok) throw new Error('Failed to generate PDF');
    const pdfBlob = await response.blob();
    saveAs(pdfBlob, filename);
    */

  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error('Failed to generate PDF report');
  }
}

