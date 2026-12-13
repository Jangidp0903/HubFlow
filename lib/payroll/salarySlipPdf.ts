import { formatINR, formatIndianNumber } from "@/data/salarySlipPresets";
import type { SalaryCalculations, SalarySlipState } from "@/types/salarySlip";

const A4_PX_WIDTH = 1654; // 200 DPI A4 portrait width (210mm)
const A4_PX_HEIGHT = 2339; // 200 DPI A4 portrait height (297mm)
const A4_PT_WIDTH = 595.28;
const A4_PT_HEIGHT = 841.89;

const TEXT_DARK = "#111827";
const TEXT_BODY = "#374151";
const TEXT_MUTED = "#4B5563";
const TEXT_LIGHT = "#6B7280";
const BORDER = "#D1D5DB";
const BORDER_LIGHT = "#E5E7EB";
const BG_SUBTLE = "#F9FAFB";
const BG_TOTAL = "#F3F4F6";
const WHITE = "#FFFFFF";

const FONT_FAMILY =
  'Inter, "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif';

interface PdfPageImage {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines;
}

function drawRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill?: string,
  stroke?: string,
  lineWidth = 2
) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, w, h);
  }
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    size?: number;
    weight?: number | string;
    color?: string;
    align?: CanvasTextAlign;
  } = {}
) {
  const {
    size = 24,
    weight = 400,
    color = TEXT_DARK,
    align = "left",
  } = options;
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillText(text, x, y);
}

function drawRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  options: {
    bold?: boolean;
    fill?: string;
    labelColor?: string;
    valueColor?: string;
    borderBottom?: boolean;
    size?: number;
  } = {}
) {
  const {
    bold = false,
    fill,
    labelColor = TEXT_BODY,
    valueColor = TEXT_DARK,
    borderBottom = true,
    size = 23,
  } = options;

  if (fill) {
    drawRect(ctx, x, y, w, h, fill);
  }
  if (borderBottom) {
    drawLine(ctx, x, y + h, x + w, y + h, BORDER_LIGHT, 1.5);
  }

  const textY = y + Math.round((h - size) / 2);
  drawText(ctx, label, x + 24, textY, {
    size,
    weight: bold ? 700 : 400,
    color: labelColor,
  });
  drawText(ctx, value, x + w - 24, textY, {
    size,
    weight: bold ? 700 : 500,
    color: valueColor,
    align: "right",
  });
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function buildMultiPagePdfFromJpegs(pages: PdfPageImage[]): Blob {
  if (pages.length === 0) {
    throw new Error("At least one page is required to build a PDF.");
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  pushText("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  offsets.push(byteLength);
  pushText("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  const pageRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(" ");
  offsets.push(byteLength);
  pushText(
    `2 0 obj\n<< /Type /Pages /Kids [${pageRefs}] /Count ${pages.length} >>\nendobj\n`
  );

  pages.forEach((page, idx) => {
    const pageObjId = 3 + idx * 3;
    const imageObjId = pageObjId + 1;
    const contentObjId = pageObjId + 2;

    offsets.push(byteLength);
    pushText(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_WIDTH} ${A4_PT_HEIGHT}] /Resources << /XObject << /Im0 ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    offsets.push(byteLength);
    pushText(
      `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(page.jpegBytes);
    pushText("\nendstream\nendobj\n");

    const contentStream = `q\n${A4_PT_WIDTH} 0 0 ${A4_PT_HEIGHT} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets.push(byteLength);
    pushText(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );
  });

  const xrefOffset = byteLength;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i += 1) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const combined = new Uint8Array(byteLength);
  let cursor = 0;
  for (const chunk of chunks) {
    combined.set(chunk, cursor);
    cursor += chunk.length;
  }

  return new Blob([combined], { type: "application/pdf" });
}

async function renderSalarySlipPageImage(
  data: SalarySlipState,
  calculations: SalaryCalculations
): Promise<PdfPageImage> {
  const canvas = document.createElement("canvas");
  canvas.width = A4_PX_WIDTH;
  canvas.height = A4_PX_HEIGHT;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  drawRect(ctx, 0, 0, A4_PX_WIDTH, A4_PX_HEIGHT, WHITE);

  const marginX = 96;
  const contentW = A4_PX_WIDTH - marginX * 2;
  let y = 90;

  // Simple Header
  const hasCompanyName = data.company.name.trim().length > 0;
  const hasCompanyAddress = data.company.address.trim().length > 0;

  drawText(
    ctx,
    hasCompanyName ? data.company.name.trim() : "Employer / Company Name",
    marginX,
    y,
    {
      size: 32,
      weight: 700,
      color: hasCompanyName ? TEXT_DARK : TEXT_LIGHT,
    }
  );

  ctx.font = `400 22px ${FONT_FAMILY}`;
  const addressLines = hasCompanyAddress
    ? wrapText(ctx, data.company.address.trim(), 860).slice(0, 3)
    : ["Registered Office Address"];
  addressLines.forEach((line, idx) => {
    drawText(ctx, line, marginX, y + 44 + idx * 28, {
      size: 22,
      color: hasCompanyAddress ? TEXT_MUTED : TEXT_LIGHT,
    });
  });

  drawText(ctx, "SALARY SLIP", marginX + contentW, y, {
    size: 32,
    weight: 700,
    color: TEXT_DARK,
    align: "right",
  });
  drawText(ctx, data.monthLabel, marginX + contentW, y + 44, {
    size: 24,
    weight: 500,
    color: TEXT_BODY,
    align: "right",
  });

  y += 135;
  drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
  y += 32;

  // Employee, Attendance & Bank Details (5 rows x 2 columns)
  const headerH = 54;
  const infoRowH = 60;
  const empBoxH = infoRowH * 5;
  drawRect(ctx, marginX, y, contentW, empBoxH, WHITE, BORDER, 2);

  const halfW = contentW / 2;
  drawLine(ctx, marginX + halfW, y, marginX + halfW, y + empBoxH, BORDER, 2);

  const leftInfo: Array<[string, string, boolean?]> = [
    ["Employee Name", data.employee.name || "—", true],
    ["Employee ID", data.employee.employeeId || "—"],
    ["Designation", data.employee.designation || "—"],
    ["Department", data.employee.department || "—"],
    ["Date of Joining", data.employee.dateOfJoining || "—"],
  ];

  const rightInfo: Array<[string, string]> = [
    ["Total Days", formatIndianNumber(data.attendance.totalDays)],
    ["Paid Days", formatIndianNumber(data.attendance.paidDays)],
    ["Bank Name", data.employee.bankName || "—"],
    ["Account Detail", data.employee.accountDetail || "—"],
    ["UAN No", data.employee.uanNo || "—"],
  ];

  leftInfo.forEach(([lbl, val, isBold], idx) => {
    drawRow(ctx, marginX, y + idx * infoRowH, halfW, infoRowH, lbl, val, {
      bold: Boolean(isBold),
      labelColor: TEXT_MUTED,
      valueColor: TEXT_DARK,
      borderBottom: idx < 4,
      size: 22,
    });
  });

  rightInfo.forEach(([lbl, val], idx) => {
    drawRow(
      ctx,
      marginX + halfW,
      y + idx * infoRowH,
      halfW,
      infoRowH,
      lbl,
      val,
      {
        labelColor: TEXT_MUTED,
        valueColor: TEXT_DARK,
        borderBottom: idx < 4,
        size: 22,
      }
    );
  });

  y += empBoxH + 34;

  // Simple Single Vertical Salary Table
  const tableStartY = y;
  const listRowH = 64;
  const totalRowH = 66;

  const drawSectionBar = (title: string) => {
    drawRect(ctx, marginX, y, contentW, headerH, BG_SUBTLE);
    drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
    drawLine(ctx, marginX, y + headerH, marginX + contentW, y + headerH, BORDER, 2);
    drawText(ctx, title, marginX + 24, y + 16, {
      size: 21,
      weight: 700,
      color: TEXT_DARK,
    });
    drawText(ctx, "AMOUNT (₹)", marginX + contentW - 24, y + 16, {
      size: 21,
      weight: 700,
      color: TEXT_DARK,
      align: "right",
    });
    y += headerH;
  };

  // Earnings
  drawSectionBar("EARNINGS");
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    listRowH,
    "Basic Salary",
    formatINR(data.earnings.basicSalary)
  );
  y += listRowH;
  drawRow(ctx, marginX, y, contentW, listRowH, "HRA", formatINR(data.earnings.hra));
  y += listRowH;
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    listRowH,
    "Special Allowance",
    formatINR(data.earnings.specialAllowance),
    { borderBottom: false }
  );
  y += listRowH;
  drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    totalRowH,
    "Gross Salary",
    formatINR(calculations.grossSalary),
    {
      bold: true,
      fill: BG_SUBTLE,
      labelColor: TEXT_DARK,
      valueColor: TEXT_DARK,
      borderBottom: false,
    }
  );
  y += totalRowH;

  // Employee Deductions
  drawSectionBar("EMPLOYEE DEDUCTIONS");
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    listRowH,
    "Employee PF",
    formatINR(data.employeeDeductions.employeePf)
  );
  y += listRowH;
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    listRowH,
    "Employee ESI",
    formatINR(data.employeeDeductions.employeeEsi),
    { borderBottom: false }
  );
  y += listRowH;
  drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    totalRowH,
    "Total Deductions",
    formatINR(calculations.totalDeductions),
    {
      bold: true,
      fill: BG_SUBTLE,
      labelColor: TEXT_DARK,
      valueColor: TEXT_DARK,
      borderBottom: false,
    }
  );
  y += totalRowH;

  // Employer Contributions
  drawSectionBar("EMPLOYER CONTRIBUTIONS");
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    listRowH,
    "Employer PF",
    formatINR(data.employerContributions.employerPf)
  );
  y += listRowH;
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    listRowH,
    "Employer ESI",
    formatINR(data.employerContributions.employerEsi),
    { borderBottom: false }
  );
  y += listRowH;
  drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    totalRowH,
    "Total Employer Contribution",
    formatINR(calculations.totalEmployerContributions),
    {
      bold: true,
      fill: BG_SUBTLE,
      labelColor: TEXT_DARK,
      valueColor: TEXT_DARK,
      borderBottom: false,
    }
  );
  y += totalRowH;

  // Net Salary & Total CTC
  const netRowH = 90;
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    netRowH,
    "Net Salary",
    formatINR(data.actualSalaryCredited),
    {
      bold: true,
      fill: BG_TOTAL,
      labelColor: TEXT_DARK,
      valueColor: TEXT_DARK,
      borderBottom: false,
      size: 28,
    }
  );
  drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
  y += netRowH;

  const ctcRowH = 82;
  drawRow(
    ctx,
    marginX,
    y,
    contentW,
    ctcRowH,
    "Total CTC (Gross + Employer Contribution)",
    formatINR(calculations.totalCtc),
    {
      bold: true,
      fill: BG_TOTAL,
      labelColor: TEXT_DARK,
      valueColor: TEXT_DARK,
      borderBottom: false,
      size: 26,
    }
  );
  drawLine(ctx, marginX, y, marginX + contentW, y, BORDER, 2);
  y += ctcRowH;

  drawRect(
    ctx,
    marginX,
    tableStartY,
    contentW,
    y - tableStartY,
    undefined,
    BORDER,
    2
  );

  const dataUrl = canvas.toDataURL("image/jpeg", 0.94);
  const base64 = dataUrl.split(",")[1] ?? "";
  return {
    jpegBytes: base64ToBytes(base64),
    width: A4_PX_WIDTH,
    height: A4_PX_HEIGHT,
  };
}

function triggerPdfDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSalarySlipPdf(
  data: SalarySlipState,
  calculations: SalaryCalculations
): Promise<string> {
  const pageImage = await renderSalarySlipPageImage(data, calculations);
  const blob = buildMultiPagePdfFromJpegs([pageImage]);

  const safeName = (data.employee.name || "Employee")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const safeMonth = data.monthLabel.replace(/\s+/g, "_");
  const filename = `Salary_Slip_${safeName}_${safeMonth}.pdf`;

  triggerPdfDownload(blob, filename);
  return filename;
}

export async function downloadCombinedSalarySlipsPdf(
  entries: Array<{ data: SalarySlipState; calculations: SalaryCalculations }>
): Promise<string> {
  const pageImages: PdfPageImage[] = [];

  for (const entry of entries) {
    pageImages.push(
      await renderSalarySlipPageImage(entry.data, entry.calculations)
    );
  }

  const blob = buildMultiPagePdfFromJpegs(pageImages);
  const employeeName = entries[0]?.data.employee.name || "Employee";
  const safeName = employeeName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const filename = `Salary_Slips_${safeName}_Sep_Oct_Nov_2026.pdf`;

  triggerPdfDownload(blob, filename);
  return filename;
}
