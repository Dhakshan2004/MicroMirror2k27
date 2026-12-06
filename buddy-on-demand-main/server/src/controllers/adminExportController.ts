import type { NextFunction, Request, Response } from 'express';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  getAdminPaymentProof,
  listAdminRegistrations,
} from '../services/adminRegistrationService.js';
import { readPaymentProofDateTimes } from '../services/paymentProof.js';
import { logger } from '../utils/logger.js';

const escapeCsvValue = (value: unknown) => {
  const text = String(value ?? '')
    .replace(/\r\n/g, ' ')
    .replace(/\n/g, ' ')
    .replace(/\r/g, ' ')
    .replace(/"/g, '""');

  return `"${text}"`;
};

const buildExportFilename = (type: 'excel' | 'pdf', event?: string, category?: string) => {
  const filter = [event, category].filter(Boolean).join('-').replace(/\s+/g, '-').toLowerCase() || 'all';
  return `mirror-2k27-${type}-${filter}`;
};

export const exportRegistrationsExcel = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const event = typeof req.query.event === 'string' ? req.query.event.trim() : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;

    const registrations = await listAdminRegistrations({ event, category });

    const rows = registrations.map((registration) => ({
      registrationId: registration.registrationId,
      leadName: registration.leadParticipant.fullName,
      college: registration.leadParticipant.college,
      department: registration.leadParticipant.department,
      year: registration.leadParticipant.year,
      mobile: registration.leadParticipant.mobile,
      email: registration.leadParticipant.email ?? '',
      leadFoodPreference: registration.leadParticipant.foodPreference === 'non-veg' ? 'Non-Veg' : 'Veg',
      eventNames: registration.events.map((eventItem) => eventItem.eventName).join(' | '),
      teamNames: registration.events.map((eventItem) => eventItem.teamName).join(' | '),
      memberFoodPreferences: registration.events
        .flatMap((eventItem) => eventItem.members
          .filter((member) => member.role !== 'Lead')
          .map((member) => `${member.name}: ${member.foodPreference === 'non-veg' ? 'Non-Veg' : 'Veg'}`))
        .join(' | '),
      status: registration.status,
      utr: registration.payment.utrNumber,
      paymentStatus: registration.payment.status,
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows, {
      header: [
        'registrationId',
        'leadName',
        'college',
        'department',
        'year',
        'mobile',
        'email',
        'leadFoodPreference',
        'eventNames',
        'teamNames',
        'memberFoodPreferences',
        'status',
        'utr',
        'paymentStatus',
      ],
    });

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Registrations');
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${buildExportFilename('excel', event, category)}.xlsx"`);
    res.status(200).send(excelBuffer);
  } catch (error) {
    next(error);
  }
};

export const exportRegistrationsPdf = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const event = typeof req.query.event === 'string' ? req.query.event.trim() : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;

    const registrations = await listAdminRegistrations({ event, category });

    const registrationsMissingPaymentTime = registrations.filter(
      (registration) =>
        registration.payment.proof &&
        !registration.payment.proof.paymentDateTime &&
        registration.payment.proof.hasScreenshot,
    );
    const paymentDateTimesByRegistrationId = new Map<string, string>();

    for (let offset = 0; offset < registrationsMissingPaymentTime.length; offset += 8) {
      const batch = registrationsMissingPaymentTime.slice(offset, offset + 8);
      const proofs = await Promise.all(
        batch.map(async (registration) => ({
          registrationId: registration.id,
          image: (await getAdminPaymentProof(registration.id)).image,
        })),
      );

      try {
        const paymentDateTimes = await readPaymentProofDateTimes(proofs.map((proof) => proof.image));
        paymentDateTimes.forEach((paymentDateTime, index) => {
          if (paymentDateTime) {
            const proof = proofs[index];
            if (proof) paymentDateTimesByRegistrationId.set(proof.registrationId, paymentDateTime);
          }
        });
      } catch (error) {
        logger.warn('Payment screenshot timestamp OCR failed during PDF export.', {
          message: error instanceof Error ? error.message : 'Unknown OCR error',
          registrationCount: batch.length,
        });
      }
    }

    const rows = registrations.flatMap((registration) => {
      const matchingEvents = event
        ? registration.events.filter((registrationEvent) => registrationEvent.eventName === event)
        : registration.events;
      const eventRows = matchingEvents.length > 0
        ? matchingEvents
        : registration.events.length === 0 && !event
          ? [undefined]
          : [];
      return eventRows.map((eventRow) => {
        const members = (eventRow?.members ?? [])
          .map((member) => member.name.trim())
          .filter(Boolean);
        const leadName = registration.leadParticipant.fullName.trim();
        if (leadName && !members.some((member) => member.toLowerCase() === leadName.toLowerCase())) {
          members.unshift(leadName);
        }

        const paymentDateTime =
          registration.payment.proof?.paymentDateTime ||
          paymentDateTimesByRegistrationId.get(registration.id) ||
          (registration.payment.proof ? 'Not detected in screenshot' : 'No screenshot');

        return [
          '',
          registration.leadParticipant.college,
          eventRow?.teamName ?? 'N/A',
          members.join(', ') || 'N/A',
          registration.registrationId,
          eventRow?.eventName ?? 'N/A',
          registration.payment.utrNumber,
          paymentDateTime,
          '',
        ];
      });
    });

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    const columns = [
      { title: 'S.No.', width: 9 },
      { title: 'College', width: 31 },
      { title: 'Team Name', width: 24 },
      { title: 'Members List', width: 42 },
      { title: 'MIRROR ID', width: 26 },
      { title: 'Event', width: 27 },
      { title: 'UTR Number', width: 34 },
      { title: 'Payment Date & Time', width: 43 },
      { title: 'Participant Signature', width: 41 },
    ];
    let y = 34;

    doc.setFillColor(18, 18, 18);
    doc.rect(0, 0, pageWidth, 27, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('MIRROR 2K27 Registrations', margin, 12);
    doc.setFontSize(9);
    doc.text(
      `Records: ${registrations.length} | Filter: ${category ?? 'All categories'} | ${event ?? 'All events'}`,
      margin,
      21,
    );

    const drawTableHeader = () => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      const headerLines = columns.map((column) =>
        doc.splitTextToSize(column.title, column.width - 4),
      );
      const rowHeight = Math.max(10, ...headerLines.map((lines) => lines.length * 3.5 + 4));
      let x = margin;
      columns.forEach((column, index) => {
        doc.setFillColor(55, 35, 85);
        doc.setDrawColor(190, 175, 210);
        doc.rect(x, y, column.width, rowHeight, 'FD');
        doc.setTextColor(255, 255, 255);
        doc.text(headerLines[index] ?? [column.title], x + 2, y + 4.5);
        x += column.width;
      });
      y += rowHeight;
    };

    drawTableHeader();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    rows.forEach((row, rowIndex) => {
      const values = [String(rowIndex + 1), ...row.slice(1)];
      const cellLines = values.map((value, index) =>
        doc.splitTextToSize(value || 'N/A', (columns[index]?.width ?? 20) - 4),
      );
      const rowHeight = Math.max(20, ...cellLines.map((lines) => lines.length * 3.7 + 4));

      if (y + rowHeight > pageHeight - margin) {
        doc.addPage();
        y = margin;
        drawTableHeader();
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
      }

      let x = margin;
      columns.forEach((column, index) => {
        doc.setFillColor(rowIndex % 2 === 0 ? 255 : 246, rowIndex % 2 === 0 ? 255 : 244, 255);
        doc.setDrawColor(210, 210, 210);
        doc.rect(x, y, column.width, rowHeight, 'FD');
        doc.setTextColor(35, 35, 35);
        if (column.title === 'Participant Signature') {
          doc.setDrawColor(110, 110, 110);
          doc.line(x + 4, y + rowHeight - 4, x + column.width - 4, y + rowHeight - 4);
        } else {
          doc.text(cellLines[index] ?? [''], x + 2, y + 4.5);
        }
        x += column.width;
      });
      y += rowHeight;
    });

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${buildExportFilename('pdf', event, category)}.pdf"`);
    res.status(200).send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};
