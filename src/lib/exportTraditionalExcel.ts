import ExcelJS from "exceljs";
import { TraditionalTuTruData } from "./traditionalTuTru";

const FONT_NAME = "Arial";

const THIN_DARK: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FF334155" } };
const THIN_SLATE: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FF94A3B8" } };
const MED_NAVY: Partial<ExcelJS.Border> = { style: "medium", color: { argb: "FF0F172A" } };

function solidFill(hex: string): ExcelJS.Fill {
  return {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: `FF${hex.replace("#", "").toUpperCase()}` },
  };
}

function splitTkdxLines(label: string): string[] {
  if (!label) return [];
  const cleaned = label.replace(/^tkđx\s+/i, "").trim();
  const targets = cleaned
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (targets.length <= 1) return [label.toUpperCase()];
  return targets.map((t) => `TKĐX ${t.toUpperCase()}`);
}

function toSafeExcelFileName(name: string): string {
  const normalized = (name || "Tu_Tru")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `Du_Doan_Tu_Tru_${normalized || "La_So"}.xlsx`;
}

function styleRange(
  ws: ExcelJS.Worksheet,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  opts: {
    fill?: ExcelJS.Fill;
    font?: Partial<ExcelJS.Font>;
    alignment?: Partial<ExcelJS.Alignment>;
    border?: Partial<ExcelJS.Borders>;
  }
) {
  for (let r = r1; r <= r2; r++) {
    const row = ws.getRow(r);
    for (let c = c1; c <= c2; c++) {
      const cell = row.getCell(c);
      if (opts.fill) cell.fill = opts.fill;
      if (opts.font) cell.font = { name: FONT_NAME, ...opts.font };
      if (opts.alignment) cell.alignment = opts.alignment;
      if (opts.border) cell.border = opts.border;
    }
  }
}

export async function exportTraditionalTuTruExcel(data: TraditionalTuTruData): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Lá Số Tứ Trụ Bát Tự";
  wb.created = new Date();

  // =========================================================================
  // SHEET 1: DỰ ĐOÁN THEO TỨ TRỤ
  // =========================================================================
  const ws1 = wb.addWorksheet("Lá Số Tứ Trụ", {
    views: [{ showGridLines: false }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.3, right: 0.3, top: 0.35, bottom: 0.35, header: 0.15, footer: 0.15 },
    },
  });

  // 12 cột bằng nhau cho bảng 4 trụ × 3 ô con; khối 5 thẻ Đại Vận căn giữa trên cột B..K (2 cột/thẻ)
  for (let c = 1; c <= 12; c++) {
    ws1.getColumn(c).width = 11.5;
  }

  // Tiêu đề chính
  ws1.mergeCells("A1:L1");
  const titleCell = ws1.getCell("A1");
  titleCell.value = "DỰ ĐOÁN THEO TỨ TRỤ";
  titleCell.font = { name: FONT_NAME, size: 16, bold: true, color: { argb: "FF0F172A" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  ws1.getRow(1).height = 28;
  ws1.getRow(2).height = 8;

  // Khối thông tin đầu trang (3 cột: A:E, F:I, J:L)
  const infoRows: Array<{
    left: string;
    mid: string;
    right: string;
    leftBold?: boolean;
    midBold?: boolean;
    rightBold?: boolean;
  }> = [
    {
      left: `Họ và tên: ${data.personName}`,
      mid: `${data.genderLabel}    NHNA: ${data.nhna}`,
      right: `${data.menhStrength}, ${data.cachCuc}`,
      leftBold: true,
      midBold: true,
      rightBold: true,
    },
    {
      left: `Ngày Sinh: ${data.solarDateStr}`,
      mid: `(Tháng ${data.monthTkNum} TK)    Cung Sanh: ${data.cungSanh}`,
      right: `Dụng thần: ${data.dungThan}`,
    },
    {
      left: `                 ${data.lunarDateStr}`,
      mid: `Cung Phi / Cưới: ${data.cungPhi}`,
      right: `Kỵ thần: ${data.kyThan}`,
    },
    {
      left: `Mạng: ${data.mangDisplay}     Thai nguyên: ${data.thaiNguyenDisplay}`,
      mid: data.luckStartSummary,
      right: "",
      leftBold: true,
      midBold: true,
    },
  ];

  infoRows.forEach((ir, idx) => {
    const r = 3 + idx;
    ws1.getRow(r).height = 20;
    ws1.mergeCells(r, 1, r, 5);
    ws1.mergeCells(r, 6, r, 9);
    ws1.mergeCells(r, 10, r, 12);

    const lc = ws1.getCell(r, 1);
    lc.value = ir.left;
    lc.font = { name: FONT_NAME, size: 10.5, bold: !!ir.leftBold, color: { argb: "FF0F172A" } };
    lc.alignment = { horizontal: "left", vertical: "middle", wrapText: true };

    const mc = ws1.getCell(r, 6);
    mc.value = ir.mid;
    mc.font = { name: FONT_NAME, size: 10.5, bold: !!ir.midBold, color: { argb: "FF0F172A" } };
    mc.alignment = { horizontal: "center", vertical: "middle", wrapText: true };

    const rc = ws1.getCell(r, 10);
    rc.value = ir.right;
    rc.font = { name: FONT_NAME, size: 10.5, bold: !!ir.rightBold, color: { argb: "FF0F172A" } };
    rc.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  });

  ws1.getRow(7).height = 10;

  // Bảng LẬP TỨ TRỤ THEO NĂM - THÁNG - NGÀY - GIỜ (Hàng 8..15)
  ws1.mergeCells("A8:L8");
  const tblHeader = ws1.getCell("A8");
  tblHeader.value = "LẬP TỨ TRỤ THEO NĂM - THÁNG - NGÀY - GIỜ";
  styleRange(ws1, 8, 1, 8, 12, {
    fill: solidFill("F1F5F9"),
    font: { size: 11, bold: true, color: { argb: "FF0F172A" } },
    alignment: { horizontal: "center", vertical: "middle" },
    border: { top: MED_NAVY, bottom: MED_NAVY, left: MED_NAVY, right: MED_NAVY },
  });
  ws1.getRow(8).height = 24;

  // Hàng 9: Can Chi (Mã hành) + Nhật chủ tại Chi trụ
  ws1.getRow(9).height = 22;
  data.pillars.forEach((p, i) => {
    const sc = i * 3 + 1;
    ws1.mergeCells(9, sc, 9, sc + 1);
    ws1.getCell(9, sc).value = `${p.ganZhiUpper}${p.naYinCode ? ` (${p.naYinCode})` : ""}`;
    ws1.getCell(9, sc + 2).value = p.dayMasterAtZhi;

    styleRange(ws1, 9, sc, 9, sc + 1, {
      fill: solidFill("F8FAFC"),
      font: { size: 10.5, bold: true, color: { argb: "FF0F172A" } },
      alignment: { horizontal: "center", vertical: "middle" },
      border: {
        top: MED_NAVY,
        bottom: THIN_DARK,
        left: i === 0 ? MED_NAVY : MED_NAVY,
        right: THIN_DARK,
      },
    });
    styleRange(ws1, 9, sc + 2, 9, sc + 2, {
      fill: solidFill("F8FAFC"),
      font: { size: 10, bold: true, color: { argb: "FF1E293B" } },
      alignment: { horizontal: "center", vertical: "middle" },
      border: {
        top: MED_NAVY,
        bottom: THIN_DARK,
        left: THIN_DARK,
        right: i === 3 ? MED_NAVY : MED_NAVY,
      },
    });
  });

  // Hàng 10: Chủ Tinh + Tự Tọa (Can trụ tại Chi ngày)
  ws1.getRow(10).height = 21;
  data.pillars.forEach((p, i) => {
    const sc = i * 3 + 1;
    ws1.mergeCells(10, sc, 10, sc + 1);
    ws1.getCell(10, sc).value = p.chuTinh || "";
    ws1.getCell(10, sc + 2).value = p.ganAtDayZhi;

    styleRange(ws1, 10, sc, 10, sc + 1, {
      font: { size: 10, bold: true, color: { argb: "FF0F172A" } },
      alignment: { horizontal: "center", vertical: "middle" },
      border: {
        top: THIN_DARK,
        bottom: THIN_DARK,
        left: MED_NAVY,
        right: THIN_DARK,
      },
    });
    styleRange(ws1, 10, sc + 2, 10, sc + 2, {
      font: { size: 10, bold: true, color: { argb: "FF1E293B" } },
      alignment: { horizontal: "center", vertical: "middle" },
      border: {
        top: THIN_DARK,
        bottom: THIN_DARK,
        left: THIN_DARK,
        right: MED_NAVY,
      },
    });
  });

  // Hàng 11..13: Tàng Can, Thập Thần, Trường Sinh (3 ô con × 4 trụ)
  const hiddenRowsSpec: Array<{
    rowIdx: number;
    getter: (s: { gan: string; shortThapThan: string; stageAtDayZhi: string }) => string;
    bold: boolean;
    color: string;
    bottomBorder: Partial<ExcelJS.Border>;
  }> = [
    { rowIdx: 11, getter: (s) => s.gan, bold: true, color: "FF0F172A", bottomBorder: THIN_DARK },
    { rowIdx: 12, getter: (s) => s.shortThapThan, bold: false, color: "FF1E293B", bottomBorder: THIN_DARK },
    { rowIdx: 13, getter: (s) => s.stageAtDayZhi, bold: false, color: "FF334155", bottomBorder: MED_NAVY },
  ];

  hiddenRowsSpec.forEach(({ rowIdx, getter, bold, color, bottomBorder }) => {
    ws1.getRow(rowIdx).height = 19;
    data.pillars.forEach((p, i) => {
      for (let slot = 0; slot < 3; slot++) {
        const col = i * 3 + slot + 1;
        const h = p.hiddenStems[slot];
        const cell = ws1.getCell(rowIdx, col);
        cell.value = h ? getter(h) : "";
        cell.font = { name: FONT_NAME, size: 9.5, bold, color: { argb: color } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.border = {
          top: THIN_DARK,
          bottom: bottomBorder,
          left: slot === 0 ? MED_NAVY : THIN_DARK,
          right: slot === 2 ? MED_NAVY : THIN_DARK,
        };
      }
    });
  });

  // Hàng 14: Cát Thần
  ws1.getRow(14).height = 30;
  data.pillars.forEach((p, i) => {
    const sc = i * 3 + 1;
    ws1.mergeCells(14, sc, 14, sc + 2);
    ws1.getCell(14, sc).value = p.catThan.join(", ");
    styleRange(ws1, 14, sc, 14, sc + 2, {
      font: { size: 9.5, bold: true, color: { argb: "FF0F172A" } },
      alignment: { horizontal: "center", vertical: "middle", wrapText: true },
      border: {
        top: MED_NAVY,
        bottom: THIN_DARK,
        left: MED_NAVY,
        right: MED_NAVY,
      },
    });
  });

  // Hàng 15: Thần Sát hàng 2
  ws1.getRow(15).height = 30;
  data.pillars.forEach((p, i) => {
    const sc = i * 3 + 1;
    ws1.mergeCells(15, sc, 15, sc + 2);
    ws1.getCell(15, sc).value = p.khacThan.join(", ");
    styleRange(ws1, 15, sc, 15, sc + 2, {
      font: { size: 9.5, bold: true, color: { argb: "FF0F172A" } },
      alignment: { horizontal: "center", vertical: "middle", wrapText: true },
      border: {
        top: THIN_DARK,
        bottom: MED_NAVY,
        left: MED_NAVY,
        right: MED_NAVY,
      },
    });
  });

  ws1.getRow(16).height = 8;

  // Khối TKĐX & THĐH
  ws1.getCell("A17").value = "TKĐX";
  ws1.getCell("A17").font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
  ws1.getCell("A17").alignment = { horizontal: "center", vertical: "middle" };
  ws1.mergeCells("A17:A18");
  ws1.getRow(17).height = 17;
  ws1.getRow(18).height = 17;

  ws1.getCell("A19").value = "THĐH";
  ws1.getCell("A19").font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
  ws1.getCell("A19").alignment = { horizontal: "center", vertical: "middle" };
  ws1.getRow(19).height = 18;

  data.pillars.forEach((p, i) => {
    const sc = i * 3 + 1;
    // Align 4 columns across cols 2..12: [2..4], [5..7], [8..10], [11..12]
    const spanStart = i === 0 ? 2 : i === 1 ? 5 : i === 2 ? 8 : 11;
    const spanEnd = i === 3 ? 12 : spanStart + 2;
    void sc;

    ws1.mergeCells(17, spanStart, 17, spanEnd);
    ws1.getCell(17, spanStart).value = p.tkdxPair[0];
    ws1.getCell(17, spanStart).font = { name: FONT_NAME, size: 10, color: { argb: "FF1E293B" } };
    ws1.getCell(17, spanStart).alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells(18, spanStart, 18, spanEnd);
    ws1.getCell(18, spanStart).value = p.tkdxPair[1];
    ws1.getCell(18, spanStart).font = { name: FONT_NAME, size: 10, color: { argb: "FF1E293B" } };
    ws1.getCell(18, spanStart).alignment = { horizontal: "center", vertical: "middle" };

    ws1.mergeCells(19, spanStart, 19, spanEnd);
    ws1.getCell(19, spanStart).value = p.thdh;
    ws1.getCell(19, spanStart).font = { name: FONT_NAME, size: 10, color: { argb: "FF1E293B" } };
    ws1.getCell(19, spanStart).alignment = { horizontal: "center", vertical: "middle" };
  });

  ws1.getRow(20).height = 10;

  // Khối ĐẠI VẬN (2 hàng × 5 cột, căn giữa trên B..K)
  ws1.mergeCells("A21:B21");
  ws1.getCell("A21").value = "ĐẠI VẬN";
  ws1.getCell("A21").font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF0F172A" } };
  ws1.getCell("A21").alignment = { horizontal: "left", vertical: "middle" };

  ws1.mergeCells("C21:L21");
  ws1.getCell("C21").value = data.luckStartDateStr;
  ws1.getCell("C21").font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF1E293B" } };
  ws1.getCell("C21").alignment = { horizontal: "left", vertical: "middle", wrapText: true };
  ws1.getRow(21).height = 20;

  const dvCardRows = [data.daYunBlocks.slice(0, 5), data.daYunBlocks.slice(5, 10)];
  let cursorRow = 22;
  dvCardRows.forEach((rowBlocks) => {
    if (rowBlocks.length === 0) return;
    const rYears = cursorRow;
    const rAge = cursorRow + 1;
    const rTt = cursorRow + 2;
    const rStars = cursorRow + 3;
    const rBadge = cursorRow + 4;

    ws1.getRow(rYears).height = 20;
    ws1.getRow(rAge).height = 19;
    ws1.getRow(rTt).height = 18;
    ws1.getRow(rStars).height = 18;
    ws1.getRow(rBadge).height = 19;

    rowBlocks.forEach((block, idx) => {
      const cStart = 2 + idx * 2; // B, D, F, H, J
      const cEnd = cStart + 1;

      ws1.mergeCells(rYears, cStart, rYears, cEnd);
      ws1.getCell(rYears, cStart).value = `${block.startYear} - ${block.endYear}`;
      styleRange(ws1, rYears, cStart, rYears, cEnd, {
        fill: solidFill("E5B8B7"),
        font: { size: 10, bold: true, color: { argb: "FF0F172A" } },
        alignment: { horizontal: "center", vertical: "middle" },
        border: { top: THIN_SLATE, bottom: THIN_SLATE, left: THIN_SLATE, right: THIN_SLATE },
      });

      const ageText =
        block.startAge === block.endAge
          ? `${block.startAge})`
          : `${block.startAge}-${block.endAge})`;
      ws1.mergeCells(rAge, cStart, rAge, cEnd);
      ws1.getCell(rAge, cStart).value = `${ageText} ${block.ganZhiDisplay}`;
      styleRange(ws1, rAge, cStart, rAge, cEnd, {
        font: { size: 10, bold: true, color: { argb: "FF0F172A" } },
        alignment: { horizontal: "center", vertical: "middle" },
        border: { left: THIN_SLATE, right: THIN_SLATE },
      });

      ws1.mergeCells(rTt, cStart, rTt, cEnd);
      ws1.getCell(rTt, cStart).value = block.thapThan;
      styleRange(ws1, rTt, cStart, rTt, cEnd, {
        font: { size: 9.5, color: { argb: "FF1E293B" } },
        alignment: { horizontal: "center", vertical: "middle" },
        border: { left: THIN_SLATE, right: THIN_SLATE },
      });

      ws1.mergeCells(rStars, cStart, rStars, cEnd);
      ws1.getCell(rStars, cStart).value = block.stars.join(", ");
      styleRange(ws1, rStars, cStart, rStars, cEnd, {
        font: { size: 9, color: { argb: "FF334155" } },
        alignment: { horizontal: "center", vertical: "middle", wrapText: true },
        border: { left: THIN_SLATE, right: THIN_SLATE },
      });

      const badgeParts = [block.tkdxLabel, block.thdhLabel].filter(Boolean);
      ws1.mergeCells(rBadge, cStart, rBadge, cEnd);
      ws1.getCell(rBadge, cStart).value = badgeParts.join(" · ");
      if (block.tkdxLabel) {
        styleRange(ws1, rBadge, cStart, rBadge, cEnd, {
          fill: solidFill("3B82F6"),
          font: { size: 9, bold: true, color: { argb: "FFFFFFFF" } },
          alignment: { horizontal: "center", vertical: "middle", wrapText: true },
          border: { left: THIN_SLATE, right: THIN_SLATE, bottom: THIN_SLATE },
        });
      } else if (block.thdhLabel) {
        styleRange(ws1, rBadge, cStart, rBadge, cEnd, {
          fill: solidFill("FDE047"),
          font: { size: 9, bold: true, color: { argb: "FF0F172A" } },
          alignment: { horizontal: "center", vertical: "middle", wrapText: true },
          border: { left: THIN_SLATE, right: THIN_SLATE, bottom: THIN_SLATE },
        });
      } else {
        styleRange(ws1, rBadge, cStart, rBadge, cEnd, {
          alignment: { horizontal: "center", vertical: "middle" },
          border: { left: THIN_SLATE, right: THIN_SLATE, bottom: THIN_SLATE },
        });
      }
    });

    cursorRow += 6;
  });

  // Cảnh báo dưới cùng Sheet 1
  if (data.warnings.length > 0) {
    data.warnings.forEach((w) => {
      ws1.mergeCells(cursorRow, 1, cursorRow, 12);
      const wc = ws1.getCell(cursorRow, 1);
      wc.value = w;
      wc.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
      wc.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
      ws1.getRow(cursorRow).height = 20;
      cursorRow++;
    });
    ws1.mergeCells(cursorRow, 1, cursorRow, 12);
    const noteCell = ws1.getCell(cursorRow, 1);
    noteCell.value = "Vào những năm tháng ngày giờ trên, có thể xảy ra bất lợi cho mình hoặc người thân.";
    noteCell.font = { name: FONT_NAME, size: 9.5, italic: true, color: { argb: "FF334155" } };
    noteCell.alignment = { horizontal: "left", vertical: "middle" };
    ws1.getRow(cursorRow).height = 18;
  }

  // =========================================================================
  // SHEET 2: BẢNG ĐẠI VẬN · LƯU NIÊN · TIỂU VẬN · HÌNH XUNG PHÁ
  // =========================================================================
  const ws2 = wb.addWorksheet("Đại Vận & Hình Xung Phá", {
    views: [{ state: "frozen", ySplit: 2, showGridLines: true }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.15, footer: 0.15 },
    },
  });

  ws2.columns = [
    { width: 20 }, // A: Đại Vận
    { width: 8 },  // B: DL
    { width: 18 }, // C: Ghi chú LN
    { width: 15 }, // D: Năm AL (+ tuổi)
    { width: 52 }, // E: Hình · Xung · Phá
    { width: 14 }, // F: Tiểu Vận
    { width: 18 }, // G: Ghi chú TV
  ];

  // Dòng tiêu đề sheet 2
  ws2.mergeCells("A1:E1");
  ws2.getCell("A1").value = `BẢNG ĐẠI VẬN · LƯU NIÊN · TIỂU VẬN · HÌNH XUNG PHÁ — ${data.personName}`;
  ws2.getCell("A1").font = { name: FONT_NAME, size: 12, bold: true, color: { argb: "FF0F172A" } };
  ws2.getCell("A1").alignment = { horizontal: "left", vertical: "middle" };

  ws2.getCell("F1").value = "*tam hợp";
  ws2.getCell("F1").font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FFB91C1C" } };
  ws2.getCell("F1").alignment = { horizontal: "center", vertical: "middle" };

  ws2.getCell("G1").value = "#tam hội";
  ws2.getCell("G1").font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FFB91C1C" } };
  ws2.getCell("G1").alignment = { horizontal: "center", vertical: "middle" };
  ws2.getRow(1).height = 24;

  // Dòng header bảng
  const headers = [
    "Đại Vận",
    "DL",
    "Ghi chú",
    "Năm AL",
    "Hình · Xung · Phá (Lưu Niên & Tiểu Vận)",
    "Tiểu Vận",
    "Ghi chú TV",
  ];
  ws2.getRow(2).height = 26;
  headers.forEach((h, idx) => {
    const col = idx + 1;
    const cell = ws2.getCell(2, col);
    cell.value = h;
    cell.fill = solidFill("F1F5F9");
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
    cell.alignment = {
      horizontal: col === 4 || col === 5 || col === 6 ? "left" : "center",
      vertical: "middle",
      wrapText: true,
    };
    cell.border = {
      top: MED_NAVY,
      bottom: MED_NAVY,
      left: col === 1 ? MED_NAVY : THIN_DARK,
      right: col === 1 || col === 7 ? MED_NAVY : THIN_DARK,
    };
  });

  let curRow = 3;
  data.daYunBlocks.forEach((block) => {
    const blockStartRow = curRow;
    const blockEndRow = curRow + block.years.length - 1;
    const tkdxLines = splitTkdxLines(block.tkdxLabel);

    block.years.forEach((row, rIdx) => {
      const r = curRow;
      const isLast = rIdx === block.years.length - 1;
      const bottomB = isLast ? MED_NAVY : THIN_SLATE;

      // Cột B: Năm Dương Lịch
      const cYear = ws2.getCell(r, 2);
      cYear.value = row.year;
      cYear.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
      cYear.alignment = { horizontal: "center", vertical: "middle" };
      cYear.border = { top: THIN_SLATE, bottom: bottomB, left: MED_NAVY, right: THIN_SLATE };

      // Cột C: Ghi chú Lưu Niên
      const lnLines: string[] = [];
      if (row.lnTueVan) lnLines.push("tuế vận");
      if (row.lnTkdxLabel) lnLines.push(row.lnTkdxLabel);
      if (row.lnThdhLabel) lnLines.push(row.lnThdhLabel);
      row.lnTriads.forEach((tr) => lnLines.push(tr));

      const cLnNote = ws2.getCell(r, 3);
      cLnNote.value = lnLines.join("\n");
      let lnFill: ExcelJS.Fill | undefined;
      let lnColor = "FF0F172A";
      let lnBold = false;
      if (row.lnSeverity === "red") {
        lnFill = solidFill("DC2626");
        lnColor = "FFFFFFFF";
        lnBold = true;
      } else if (row.lnSeverity === "blue") {
        lnFill = solidFill("2563EB");
        lnColor = "FFFFFFFF";
        lnBold = true;
      } else if (row.lnSeverity === "light-blue") {
        lnFill = solidFill("DBEAFE");
        lnColor = "FF0F172A";
        lnBold = true;
      } else if (row.lnSeverity === "yellow") {
        lnFill = solidFill("FDE047");
        lnColor = "FF0F172A";
        lnBold = true;
      } else if (row.lnTriads.length > 0) {
        lnColor = "FFB91C1C";
        lnBold = true;
      }
      if (lnFill) cLnNote.fill = lnFill;
      cLnNote.font = { name: FONT_NAME, size: 9.5, bold: lnBold, color: { argb: lnColor } };
      cLnNote.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cLnNote.border = { top: THIN_SLATE, bottom: bottomB, left: THIN_SLATE, right: THIN_SLATE };

      // Cột D: Năm AL (+ tuổi ở dòng đầu đại vận)
      const cLn = ws2.getCell(r, 4);
      cLn.value = row.isFirstInDaYun ? `${row.lnDisplay}   (${row.age})` : row.lnDisplay;
      cLn.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
      cLn.alignment = { horizontal: "left", vertical: "middle" };
      cLn.border = { top: THIN_SLATE, bottom: bottomB, left: THIN_SLATE, right: THIN_SLATE };

      // Cột E: Hình · Xung · Phá
      const cDetail = ws2.getCell(r, 5);
      cDetail.value = row.detailText || "";
      if (row.detailHighlight === "blue") {
        cDetail.fill = solidFill("60A5FA");
        cDetail.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF0F172A" } };
      } else if (row.detailHighlight === "light") {
        cDetail.fill = solidFill("F8FAFC");
        cDetail.font = { name: FONT_NAME, size: 9.5, color: { argb: "FF1E293B" } };
      } else {
        cDetail.font = { name: FONT_NAME, size: 9.5, color: { argb: "FF0F172A" } };
      }
      cDetail.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
      cDetail.border = { top: THIN_SLATE, bottom: bottomB, left: THIN_SLATE, right: THIN_SLATE };

      // Cột F: Tiểu Vận
      const cTv = ws2.getCell(r, 6);
      cTv.value = row.tvDisplay;
      cTv.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
      cTv.alignment = { horizontal: "left", vertical: "middle" };
      cTv.border = { top: THIN_SLATE, bottom: bottomB, left: THIN_SLATE, right: THIN_SLATE };

      // Cột G: Ghi chú TV
      const tvLines: string[] = [];
      if (row.tvTkdxLabel) tvLines.push(row.tvTkdxLabel);
      if (row.tvTueVan) tvLines.push("tuế vận");
      if (row.tvThdhLabel) tvLines.push(row.tvThdhLabel);
      row.tvTriads.forEach((tr) => tvLines.push(tr));

      const cTvNote = ws2.getCell(r, 7);
      cTvNote.value = tvLines.join("\n");
      if (row.tvTkdxLabel) {
        cTvNote.fill = solidFill("1D4ED8");
        cTvNote.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
      } else if (row.tvTueVan || row.tvThdhLabel) {
        cTvNote.fill = solidFill("FDE047");
        cTvNote.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF0F172A" } };
      } else if (row.tvTriads.length > 0) {
        cTvNote.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FFB91C1C" } };
      } else {
        cTvNote.font = { name: FONT_NAME, size: 9.5, color: { argb: "FF0F172A" } };
      }
      cTvNote.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cTvNote.border = { top: THIN_SLATE, bottom: bottomB, left: THIN_SLATE, right: MED_NAVY };

      // Tự động tính chiều cao dòng vừa đủ nội dung xuống dòng
      const maxLines = Math.max(
        1,
        lnLines.length,
        tvLines.length,
        Math.ceil((row.detailText || "").length / 48)
      );
      ws2.getRow(r).height = Math.max(19, maxLines * 14.5 + 4);

      curRow++;
    });

    // Cột A: Khối Đại Vận
    const dvBodyLines: string[] = [block.thapThan.toUpperCase()];
    tkdxLines.forEach((l) => dvBodyLines.push(l));
    if (block.thdhLabel) dvBodyLines.push(block.thdhLabel.toUpperCase());
    block.stars.forEach((s) => dvBodyLines.push(s.toUpperCase()));
    block.natalInteractions.forEach((ni) => dvBodyLines.push(ni));

    if (blockEndRow > blockStartRow) {
      // Hàng đầu tiên: tên Can Chi nền hồng đào
      const headCell = ws2.getCell(blockStartRow, 1);
      headCell.value = block.ganZhiDisplay.toUpperCase();
      headCell.fill = solidFill("FCE4D6");
      headCell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FF0F172A" } };
      headCell.alignment = { horizontal: "center", vertical: "middle" };
      headCell.border = { top: MED_NAVY, bottom: THIN_SLATE, left: MED_NAVY, right: MED_NAVY };

      // Các hàng còn lại gộp lại: Thập Thần, TKĐX, THĐH, Thần Sát, Hình Xung Phá
      ws2.mergeCells(blockStartRow + 1, 1, blockEndRow, 1);
      const bodyCell = ws2.getCell(blockStartRow + 1, 1);
      bodyCell.value = dvBodyLines.join("\n");
      bodyCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: "FF0F172A" } };
      bodyCell.alignment = { horizontal: "center", vertical: "top", wrapText: true };
      styleRange(ws2, blockStartRow + 1, 1, blockEndRow, 1, {
        fill: solidFill("FFFFFF"),
        border: { top: THIN_SLATE, bottom: MED_NAVY, left: MED_NAVY, right: MED_NAVY },
      });
    } else {
      const singleCell = ws2.getCell(blockStartRow, 1);
      singleCell.value = `${block.ganZhiDisplay.toUpperCase()}\n${dvBodyLines.join("\n")}`;
      singleCell.fill = solidFill("FCE4D6");
      singleCell.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: "FF0F172A" } };
      singleCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      singleCell.border = { top: MED_NAVY, bottom: MED_NAVY, left: MED_NAVY, right: MED_NAVY };
      ws2.getRow(blockStartRow).height = Math.max(
        ws2.getRow(blockStartRow).height || 20,
        (dvBodyLines.length + 1) * 14
      );
    }
  });

  // Xuất file .xlsx và tự động tải xuống
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = toSafeExcelFileName(data.personName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
