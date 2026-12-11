import { formatDisplayTime, formatShortDate, getLocalTodayISO } from './time';
import { logSecurityEvent, sanitizeSpreadsheetValue, sanitizeText } from './security';

const parseNumericAmount = (priceStr) => {
    if (!priceStr) return 0;
    const match = String(priceStr).replace(/,/g, '').match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
};

const formatDateTimeStamp = (isoOrDate) => {
    if (!isoOrDate) return '—';
    const d = new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return String(isoOrDate);
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });
};

const loadXlsxPopulate = async () => {
    const mod = await import('xlsx-populate/browser/xlsx-populate.min.js');
    return mod.default || (typeof window !== 'undefined' ? window.XlsxPopulate : null);
};

export const exportProtectedBookingsExcel = async ({
    bookings,
    adminUser,
    password,
    dataSourceLabel = 'Live Database',
}) => {
    if (!adminUser || adminUser.role !== 'admin') {
        throw new Error('Unauthorized: Only admins can export booking reports.');
    }
    if (!password || password.length < 4) {
        throw new Error('A protection password is required to encrypt the Excel report.');
    }

    const XlsxPopulate = await loadXlsxPopulate();
    if (!XlsxPopulate) {
        throw new Error('Excel export engine failed to load.');
    }

    const workbook = await XlsxPopulate.fromBlankAsync();
    const sheet = workbook.sheet(0).name('Bookings Report');

    const exportedAt = new Date();
    const totalRevenue = bookings.reduce((sum, b) => sum + parseNumericAmount(b.total_price ?? b.price), 0);
    const confirmedCount = bookings.filter(b => b.status === 'Confirmed').length;
    const pendingCount = bookings.filter(b => b.status === 'Pending').length;

    // Report Banner (Rows 1-4)
    sheet.cell('A1').value("Mr. Ashok Men's Parlour — Confidential Bookings Report");
    sheet.range('A1:N1').merged(true).style({
        bold: true,
        fontSize: 14,
        fontColor: 'D4AF37',
        fill: '141414',
        horizontalAlignment: 'left',
        verticalAlignment: 'center',
    });
    sheet.row(1).height(28);

    sheet.cell('A2').value(`Generated At: ${formatDateTimeStamp(exportedAt)}`);
    sheet.cell('E2').value(`Exported By (Admin): ${adminUser.email}`);
    sheet.cell('I2').value(`Source: ${dataSourceLabel}`);
    sheet.range('A2:N2').style({
        fontSize: 10,
        fontColor: 'CCCCCC',
        fill: '1F1F1F',
        verticalAlignment: 'center',
    });
    sheet.row(2).height(20);

    sheet.cell('A3').value(`Total Bookings: ${bookings.length}`);
    sheet.cell('C3').value(`Confirmed: ${confirmedCount}`);
    sheet.cell('E3').value(`Pending: ${pendingCount}`);
    sheet.cell('G3').value(`Total Est. Revenue: ₹${totalRevenue.toLocaleString('en-IN')}`);
    sheet.range('A3:N3').style({
        bold: true,
        fontSize: 10,
        fontColor: '141414',
        fill: 'F5E6B3',
        verticalAlignment: 'center',
    });
    sheet.row(3).height(22);

    // Table Headers (Row 5)
    const headers = [
        'Booking ID',
        'Client Name',
        'Phone',
        'Email',
        'Type',
        'Category',
        'Services',
        'Appointment Date',
        'Appointment Time',
        'Professional',
        'Quoted Price',
        'Amount (INR)',
        'Status',
        'Booked At (Real-Time)',
    ];

    const headerRowIndex = 5;
    headers.forEach((header, idx) => {
        const cell = sheet.row(headerRowIndex).cell(idx + 1);
        cell.value(header);
        cell.style({
            bold: true,
            fontSize: 10,
            fontColor: 'FFFFFF',
            fill: '1A1A1A',
            horizontalAlignment: idx === 11 ? 'right' : 'left',
            verticalAlignment: 'center',
            border: true,
            borderColor: 'D4AF37',
        });
    });
    sheet.row(headerRowIndex).height(24);

    // Data Rows (starting Row 6)
    bookings.forEach((b, rowIdx) => {
        const excelRow = headerRowIndex + 1 + rowIdx;
        const rawServices = Array.isArray(b.services) ? b.services.join(', ') : (b.services || '—');
        const quotedPrice = b.total_price || b.price || '₹0';
        const numericAmount = parseNumericAmount(quotedPrice);
        const formattedDate = b.date ? `${formatShortDate(b.date)} ${b.date.slice(0, 4)}` : '—';

        const values = [
            sanitizeSpreadsheetValue(String(b.id || '—')),
            sanitizeSpreadsheetValue(sanitizeText(b.customer_name || b.name || 'Customer', 80)),
            sanitizeSpreadsheetValue(String(b.customer_phone || b.phone || '—')),
            sanitizeSpreadsheetValue(sanitizeText(b.customer_email || '—', 120)),
            sanitizeSpreadsheetValue(b.type || 'Individual'),
            sanitizeSpreadsheetValue(b.category || 'General'),
            sanitizeSpreadsheetValue(sanitizeText(rawServices, 200)),
            sanitizeSpreadsheetValue(formattedDate),
            sanitizeSpreadsheetValue(formatDisplayTime(b.time)),
            sanitizeSpreadsheetValue(sanitizeText(b.professional_name || b.stylist || 'Any', 80)),
            sanitizeSpreadsheetValue(String(quotedPrice)),
            numericAmount,
            sanitizeSpreadsheetValue(b.status || 'Pending'),
            sanitizeSpreadsheetValue(formatDateTimeStamp(b.created_at)),
        ];

        const bgColor = rowIdx % 2 === 0 ? 'FFFFFF' : 'F9F9F9';
        values.forEach((val, colIdx) => {
            const cell = sheet.row(excelRow).cell(colIdx + 1);
            cell.value(val);
            cell.style({
                fontSize: 10,
                fill: bgColor,
                verticalAlignment: 'center',
                horizontalAlignment: colIdx === 11 ? 'right' : 'left',
                border: true,
                borderColor: 'E5E7EB',
            });
            if (colIdx === 11) {
                cell.style('numberFormat', '₹#,##0');
            }
            if (colIdx === 12) {
                cell.style({
                    bold: true,
                    fontColor: val === 'Confirmed' ? '15803D' : 'B45309',
                });
            }
        });
        sheet.row(excelRow).height(20);
    });

    // Explicit wide column widths so Excel never shows "########"
    const columnWidths = [
        22, // Booking ID
        22, // Client Name
        16, // Phone
        26, // Email
        13, // Type
        14, // Category
        34, // Services
        18, // Appointment Date
        18, // Appointment Time
        20, // Professional
        16, // Quoted Price
        16, // Amount (INR)
        14, // Status
        26, // Booked At
    ];
    columnWidths.forEach((width, idx) => {
        sheet.column(idx + 1).width(width);
    });

    // Add Live Summary sheet
    const summarySheet = workbook.addSheet('Live Summary');
    summarySheet.column(1).width(28);
    summarySheet.column(2).width(26);
    summarySheet.cell('A1').value('Real-Time Booking Summary');
    summarySheet.range('A1:B1').merged(true).style({
        bold: true,
        fontSize: 13,
        fontColor: 'D4AF37',
        fill: '141414',
    });
    summarySheet.row(1).height(26);

    const summaryRows = [
        ['Report Generated At', formatDateTimeStamp(exportedAt)],
        ['Authorized Admin', adminUser.email],
        ['Data Source', dataSourceLabel],
        ['Total Bookings', bookings.length],
        ['Confirmed Bookings', confirmedCount],
        ['Pending Bookings', pendingCount],
        ['Total Estimated Revenue', totalRevenue],
    ];
    summaryRows.forEach(([label, val], idx) => {
        const r = idx + 3;
        summarySheet.cell(`A${r}`).value(label).style({ bold: true, fill: 'F3F4F6', border: true });
        const valCell = summarySheet.cell(`B${r}`).value(val).style({ border: true });
        if (label === 'Total Estimated Revenue') {
            valCell.style({ numberFormat: '₹#,##0', bold: true, fontColor: '15803D' });
        }
    });

    // Encrypt entire workbook so Excel requires the admin password to open
    const blob = await workbook.outputAsync('blob', { password });
    const filename = `bookings-report-${getLocalTodayISO()}.xlsx`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    logSecurityEvent(
        'ADMIN_EXPORT_DOWNLOAD',
        `Admin ${adminUser.email} exported ${bookings.length} encrypted booking(s).`,
        'info'
    );

    return filename;
};
