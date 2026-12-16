import { jsPDF } from 'jspdf';
import type {
  BaziDaiVanDetailResult,
  DaiVanBlock,
  DaiVanYearRow,
} from './baziDaiVanTableLogic';

export interface ExportBaziDaiVanPdfOptions {
  personName?: string;
  birthYear: number;
  detailData: BaziDaiVanDetailResult;
  blocks: DaiVanBlock[];
  showFourLayers?: boolean;
}

export interface ExportBaziDaiVanPdfResult {
  blob: Blob;
  blobUrl: string;
  fileName: string;
  pages: number;
  pdf: jsPDF;
}

interface NoteBadge {
  text: string;
  bg: string;
  color: string;
  italic?: boolean;
  bold?: boolean;
  lines: string[];
  minHeight: number;
}

interface DvItem {
  text: string;
  bg?: string;
  color: string;
  fontSize: number;
  bold?: boolean;
  italic?: boolean;
  lines: string[];
  height: number;
  marginTop: number;
}

interface SubLayerLine {
  prefix: string;
  body: string;
  wrapped: string[];
  colorNormal: string;
  colorStrong: string;
}

interface MeasuredRow {
  row: DaiVanYearRow;
  height: number;
  interactionLines: string[];
  subLayers: SubLayerLine[];
  lnBadges: NoteBadge[];
  tvBadges: NoteBadge[];
}

interface MeasuredBlock {
  block: DaiVanBlock;
  rows: MeasuredRow[];
  dvItems: DvItem[];
  totalHeight: number;
}

const FONT_FAMILY = 'Arial, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';

// Logical coordinate space corresponding to A4 drawable area (194mm x 281mm at 6px/mm)
const PAGE_W = 1164;
const PAGE_H = 1686;
const CANVAS_SCALE = 2; // Backing store 2328 x 3372 (~280 DPI)

// 7 columns summing exactly to 1164px
const COL_WIDTHS = [168, 60, 140, 128, 424, 112, 132] as const;
const COL_HEADERS = [
  'Đại Vận',
  'DL',
  'Ghi chú',
  'Năm AL',
  'Hình · Xung · Khắc · Phá',
  'Tiểu Vận',
  'Ghi chú TV',
] as const;

const COL_X: number[] = (() => {
  const xs: number[] = [];
  let acc = 0;
  for (const w of COL_WIDTHS) {
    xs.push(acc);
    acc += w;
  }
  return xs;
})();

function makeFont(size: number, bold = false, italic = false): string {
  const parts: string[] = [];
  if (italic) parts.push('italic');
  if (bold) parts.push('700');
  else parts.push('400');
  parts.push(`${size}px`);
  parts.push(FONT_FAMILY);
  return parts.join(' ');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (ctx.measureText(clean).width <= maxWidth) return [clean];

  const rawTokens = clean.split(/(\s+|,)/).filter((t) => t.length > 0);
  const tokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const t = rawTokens[i];
    if (t === ',' && tokens.length > 0) {
      tokens[tokens.length - 1] += ',';
    } else if (/^\s+$/.test(t)) {
      if (tokens.length > 0) tokens[tokens.length - 1] += ' ';
    } else {
      tokens.push(t);
    }
  }

  const lines: string[] = [];
  let current = '';

  const pushOversizedToken = (token: string) => {
    let chunk = '';
    for (const ch of token) {
      if (chunk && ctx.measureText(chunk + ch).width > maxWidth) {
        lines.push(chunk.trimEnd());
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    current = chunk;
  };

  for (const token of tokens) {
    const candidate = current ? current + token : token;
    if (ctx.measureText(candidate.trimEnd()).width <= maxWidth) {
      current = candidate;
    } else {
      if (current.trim()) {
        lines.push(current.trimEnd());
        current = '';
      }
      if (ctx.measureText(token.trimEnd()).width <= maxWidth) {
        current = token;
      } else {
        pushOversizedToken(token.trimEnd());
      }
    }
  }

  if (current.trim()) {
    lines.push(current.trimEnd());
  }

  return lines.length > 0 ? lines : [clean];
}

function buildLnBadges(
  ctx: CanvasRenderingContext2D,
  row: DaiVanYearRow,
  colWidth: number
): NoteBadge[] {
  const badges: NoteBadge[] = [];
  const maxTextW = colWidth - 10;
  const fontSize = 13;
  const lineH = 16.5;

  const pushBadge = (
    text: string,
    bg: string,
    color: string,
    bold = true,
    italic = true
  ) => {
    ctx.font = makeFont(fontSize, bold, italic);
    const lines = wrapText(ctx, text, maxTextW);
    badges.push({
      text,
      bg,
      color,
      bold,
      italic,
      lines,
      minHeight: lines.length * lineH + 7,
    });
  };

  if (row.lnTueVan) {
    pushBadge('tuế vận', '#dc2626', '#ffffff');
  }
  if (row.lnPhucNgamTargets.length > 0) {
    pushBadge(`phục ngâm ${row.lnPhucNgamTargets.join(',')}`, '#6d28d9', '#ffffff');
  }
  if (row.lnTkdxTargets.length > 0) {
    const tkdxHasNonTv = row.lnTkdxTargets.some((t) => t !== 'tv');
    const bg =
      row.lnSeverity === 'critical'
        ? '#dc2626'
        : tkdxHasNonTv
          ? '#2563eb'
          : '#bae6fd';
    const color = row.lnSeverity === 'critical' || tkdxHasNonTv ? '#ffffff' : '#0f172a';
    pushBadge(`tkđx ${row.lnTkdxTargets.join(',')}`, bg, color);
  }
  if (row.lnThdhTargets.length > 0) {
    pushBadge(`thđh ${row.lnThdhTargets.join(',')}`, '#fde047', '#0f172a');
  }
  if (row.lnCombos.length > 0) {
    pushBadge(row.lnCombos.join(', '), '#ffffff', '#b91c1c');
  }

  return badges;
}

function buildTvBadges(
  ctx: CanvasRenderingContext2D,
  row: DaiVanYearRow,
  colWidth: number
): NoteBadge[] {
  const badges: NoteBadge[] = [];
  const maxTextW = colWidth - 10;
  const fontSize = 13;
  const lineH = 16.5;

  const pushBadge = (
    text: string,
    bg: string,
    color: string,
    bold = true,
    italic = true
  ) => {
    ctx.font = makeFont(fontSize, bold, italic);
    const lines = wrapText(ctx, text, maxTextW);
    badges.push({
      text,
      bg,
      color,
      bold,
      italic,
      lines,
      minHeight: lines.length * lineH + 7,
    });
  };

  if (row.tvPhucNgamTargets.length > 0) {
    pushBadge(`phục ngâm ${row.tvPhucNgamTargets.join(',')}`, '#6d28d9', '#ffffff');
  }
  if (row.tvTkdxTargets.length > 0) {
    pushBadge(`tkđx ${row.tvTkdxTargets.join(',')}`, '#2563eb', '#ffffff');
  }
  if (row.tvTueVan) {
    pushBadge('tuế vận', '#fde047', '#0f172a');
  }
  if (row.tvThdhTargets.length > 0) {
    pushBadge(`thđh ${row.tvThdhTargets.join(',')}`, '#fde047', '#0f172a');
  }
  if (row.tvCombos.length > 0) {
    pushBadge(row.tvCombos.join(', '), '#ffffff', '#b91c1c');
  }

  return badges;
}

function measureDvItems(
  ctx: CanvasRenderingContext2D,
  block: DaiVanBlock,
  colWidth: number,
  showFourLayers: boolean
): { items: DvItem[]; totalHeight: number } {
  const items: DvItem[] = [];
  const padX = 8;
  const maxW = colWidth - padX * 2;
  let total = 10;

  const addItem = (
    text: string,
    opts: {
      fontSize: number;
      color: string;
      bg?: string;
      bold?: boolean;
      italic?: boolean;
      marginTop?: number;
      padY?: number;
    }
  ) => {
    ctx.font = makeFont(opts.fontSize, !!opts.bold, !!opts.italic);
    const lines = wrapText(ctx, text, opts.bg ? maxW - 8 : maxW);
    const lineH = Math.ceil(opts.fontSize * 1.26);
    const padY = opts.padY ?? (opts.bg ? 3 : 1);
    const height = lines.length * lineH + padY * 2;
    const marginTop = opts.marginTop ?? 2;
    items.push({
      text,
      bg: opts.bg,
      color: opts.color,
      fontSize: opts.fontSize,
      bold: opts.bold,
      italic: opts.italic,
      lines,
      height,
      marginTop,
    });
    total += marginTop + height;
  };

  addItem(block.canChi.toUpperCase(), {
    fontSize: 15.5,
    color: '#b91c1c',
    bold: true,
    marginTop: 0,
  });
  addItem(block.thapThan, {
    fontSize: 13.5,
    color: '#0f172a',
    bold: true,
    marginTop: 2,
  });
  addItem(`${block.startAge}-${block.endAge}t (${block.startYear}-${block.endYear})`, {
    fontSize: 11.5,
    color: '#475569',
    bold: false,
    marginTop: 2,
  });
  if (block.startDateFormatted) {
    addItem(`Khởi: ${block.startDateFormatted}`, {
      fontSize: 10.5,
      color: '#047857',
      bold: true,
      marginTop: 1.5,
    });
  }

  if (showFourLayers) {
    if (block.internalState.shortLabel) {
      addItem(block.internalState.shortLabel, {
        fontSize: 11.5,
        color:
          block.internalState.code === 'dong_the'
            ? '#166534'
            : block.internalState.code === 'cai_dau' || block.internalState.code === 'tiet_cuoc'
              ? '#9a3412'
              : '#1e40af',
        bg: '#f1f5f9',
        bold: true,
        marginTop: 4,
        padY: 2,
      });
    }
    if (block.naYin.name) {
      addItem(
        `${block.naYin.name}${block.naYin.relationToNatal ? ` (${block.naYin.relationToNatal})` : ''}`,
        {
          fontSize: 11,
          color: '#475569',
          italic: true,
          marginTop: 2,
        }
      );
    }
    if (block.isKongWang) {
      addItem('KHÔNG VONG', {
        fontSize: 11.5,
        color: '#92400e',
        bg: '#fef3c7',
        bold: true,
        marginTop: 3,
        padY: 2,
      });
    }
  }

  block.phucNgamPillars.forEach((label, idx) => {
    addItem(label, {
      fontSize: 11.5,
      color: '#ffffff',
      bg: '#6d28d9',
      bold: true,
      marginTop: idx === 0 ? 5 : 2,
      padY: 2,
    });
  });

  block.tkdxPillars.forEach((label, idx) => {
    addItem(label, {
      fontSize: 12,
      color: '#ffffff',
      bg: '#2563eb',
      bold: true,
      marginTop: idx === 0 && block.phucNgamPillars.length === 0 ? 5 : 2,
      padY: 2,
    });
  });

  block.thdhPillars.forEach((label, idx) => {
    addItem(label, {
      fontSize: 12,
      color: '#0f172a',
      bg: '#fde047',
      bold: true,
      marginTop: idx === 0 && block.phucNgamPillars.length === 0 && block.tkdxPillars.length === 0 ? 5 : 2,
      padY: 2,
    });
  });

  if (block.shenSha.length > 0) {
    addItem(block.shenSha.join(', '), {
      fontSize: 11.5,
      color: '#0f172a',
      bold: true,
      italic: true,
      marginTop: 4,
    });
  }

  block.dvInteractions.forEach((dvInt, idx) => {
    addItem(dvInt, {
      fontSize: 11.5,
      color: '#1e293b',
      bold: true,
      marginTop: idx === 0 ? 4 : 2,
    });
  });

  if (showFourLayers && block.dvExtraRelations.length > 0) {
    addItem(block.dvExtraRelations.join(' · '), {
      fontSize: 11,
      color: '#334155',
      italic: true,
      marginTop: 3,
    });
  }

  total += 10;
  return { items, totalHeight: total };
}

function buildRowSubLayers(
  ctx: CanvasRenderingContext2D,
  row: DaiVanYearRow,
  maxWidth: number
): SubLayerLine[] {
  const fl = row.fourLayers;
  const subFontSize = 12;
  ctx.font = makeFont(subFontSize, false, false);

  const result: SubLayerLine[] = [];
  const pushSub = (
    prefix: string,
    body: string,
    colorNormal: string,
    colorStrong: string
  ) => {
    if (!body.trim()) return;
    const full = `${prefix} ${body}`;
    const wrapped = wrapText(ctx, full, maxWidth);
    result.push({ prefix, body, wrapped, colorNormal, colorStrong });
  };

  if (fl.layer1Can.length > 0) {
    pushSub('Thiên Can:', fl.layer1Can.join(' · '), '#1e3a8a', '#e0f2fe');
  }
  if (fl.layer2Chi.length > 0) {
    pushSub('Địa Chi:', fl.layer2Chi.join(' · '), '#065f46', '#d1fae5');
  }

  const t3t4Parts: string[] = [];
  if (fl.layer3Internal.label) t3t4Parts.push(fl.layer3Internal.label);
  if (fl.layer4KongWang) t3t4Parts.push('Không Vong');
  if (fl.layer4ShenSha.length > 0) t3t4Parts.push(`Thần sát: ${fl.layer4ShenSha.join(', ')}`);
  if (fl.layer4NaYin.name) {
    t3t4Parts.push(
      `Nạp âm: ${fl.layer4NaYin.name}${fl.layer4NaYin.relationToNatal ? ` (${fl.layer4NaYin.relationToNatal})` : ''}`
    );
  }
  if (t3t4Parts.length > 0) {
    pushSub('Nội trụ:', t3t4Parts.join(' · '), '#475569', '#fef9c3');
  }

  return result;
}

function measureBlock(
  ctx: CanvasRenderingContext2D,
  block: DaiVanBlock,
  showFourLayers: boolean
): MeasuredBlock {
  const intFontSize = 14;
  const intLineH = 18;
  const subLineH = 15.5;
  const intMaxW = COL_WIDTHS[4] - 14;
  const minRowH = showFourLayers ? 34 : 29;

  const measuredRows: MeasuredRow[] = block.rows.map((row) => {
    const isStrong = row.interactionSeverity === 'strong';
    ctx.font = makeFont(intFontSize, isStrong, true);
    const interactionLines = row.interactionText
      ? wrapText(ctx, row.interactionText, intMaxW)
      : [];

    const subLayers = showFourLayers
      ? buildRowSubLayers(ctx, row, intMaxW)
      : [];
    const subTotalLines = subLayers.reduce((acc, s) => acc + s.wrapped.length, 0);

    const coreH = interactionLines.length * intLineH;
    const subH = subTotalLines * subLineH + (subTotalLines > 0 && coreH > 0 ? 4 : 0);
    const intHeight = coreH + subH + 10;

    const lnBadges = buildLnBadges(ctx, row, COL_WIDTHS[2]);
    const lnHeight = lnBadges.reduce((acc, b) => acc + b.minHeight, 0);

    const tvBadges = buildTvBadges(ctx, row, COL_WIDTHS[6]);
    const tvHeight = tvBadges.reduce((acc, b) => acc + b.minHeight, 0);

    const height = Math.max(minRowH, intHeight, lnHeight, tvHeight);
    return {
      row,
      height,
      interactionLines,
      subLayers,
      lnBadges,
      tvBadges,
    };
  });

  const dvMeasured = measureDvItems(ctx, block, COL_WIDTHS[0], showFourLayers);
  let rowsTotal = measuredRows.reduce((acc, r) => acc + r.height, 0);

  if (dvMeasured.totalHeight > rowsTotal && measuredRows.length > 0) {
    const deficit = dvMeasured.totalHeight - rowsTotal;
    const extraPerRow = Math.ceil(deficit / measuredRows.length);
    for (const mr of measuredRows) {
      mr.height += extraPerRow;
    }
    rowsTotal = measuredRows.reduce((acc, r) => acc + r.height, 0);
  }

  return {
    block,
    rows: measuredRows,
    dvItems: dvMeasured.items,
    totalHeight: rowsTotal,
  };
}

function drawClippedText(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  drawFn: () => void
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  drawFn();
  ctx.restore();
}

function drawNoteBadges(
  ctx: CanvasRenderingContext2D,
  badges: NoteBadge[],
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number
) {
  if (badges.length === 0) return;

  const totalMin = badges.reduce((s, b) => s + b.minHeight, 0);
  const extra = Math.max(0, cellH - totalMin);
  const fontSize = 13;
  const lineH = 16.5;

  let curY = cellY;
  badges.forEach((badge, idx) => {
    const isLast = idx === badges.length - 1;
    const allocatedH = isLast
      ? cellY + cellH - curY
      : Math.round(badge.minHeight + (extra * badge.minHeight) / Math.max(1, totalMin));

    ctx.fillStyle = badge.bg;
    ctx.fillRect(cellX, curY, cellW, allocatedH);

    if (idx > 0) {
      ctx.strokeStyle = badge.bg === '#ffffff' ? '#cbd5e1' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cellX, curY + 0.5);
      ctx.lineTo(cellX + cellW, curY + 0.5);
      ctx.stroke();
    }

    drawClippedText(ctx, cellX + 2, curY + 1, cellW - 4, allocatedH - 2, () => {
      ctx.font = makeFont(fontSize, !!badge.bold, !!badge.italic);
      ctx.fillStyle = badge.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const textBlockH = badge.lines.length * lineH;
      const startY = curY + (allocatedH - textBlockH) / 2 + lineH / 2;
      badge.lines.forEach((line, lIdx) => {
        ctx.fillText(line, cellX + cellW / 2, startY + lIdx * lineH);
      });
    });

    curY += allocatedH;
  });
}

function drawPageHeader(
  ctx: CanvasRenderingContext2D,
  titleText: string
): number {
  let y = 0;

  ctx.font = makeFont(21, true, false);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, PAGE_W / 2, y + 15);
  y += 30;

  const legendSegments: { text: string; color: string; bold?: boolean; italic?: boolean }[] = [
    { text: '*tam hợp', color: '#b91c1c', bold: true, italic: true },
    { text: ' · ', color: '#64748b' },
    { text: '#tam hội', color: '#b91c1c', bold: true, italic: true },
    { text: ' · ', color: '#64748b' },
    { text: 'tkđx', color: '#0f172a', bold: true },
    { text: ': thiên khắc địa xung · ', color: '#334155' },
    { text: 'thđh', color: '#0f172a', bold: true },
    { text: ': thiên hợp địa hợp · ', color: '#334155' },
    { text: 'phục ngâm', color: '#6d28d9', bold: true },
    { text: ': trùng Can Chi', color: '#334155' },
  ];

  const legendFontSize = 13;
  let totalW = 0;
  for (const seg of legendSegments) {
    ctx.font = makeFont(legendFontSize, !!seg.bold, !!seg.italic);
    totalW += ctx.measureText(seg.text).width;
  }

  let curX = (PAGE_W - totalW) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const seg of legendSegments) {
    ctx.font = makeFont(legendFontSize, !!seg.bold, !!seg.italic);
    ctx.fillStyle = seg.color;
    ctx.fillText(seg.text, curX, y + 10);
    curX += ctx.measureText(seg.text).width;
  }

  y += 24;
  return y;
}

function measureSummaryHeight(
  ctx: CanvasRenderingContext2D,
  detailData: BaziDaiVanDetailResult,
  showFourLayers: boolean
): { height: number; natalLines: string[] } {
  const rowCount = showFourLayers ? 6 : 4;
  const tableH = rowCount * 28;
  if (!showFourLayers) {
    return { height: tableH + 10, natalLines: [] };
  }

  ctx.font = makeFont(12.5, false, false);
  const maxW = PAGE_W - 24;
  const ns = detailData.natalSummary;
  const rawLines: string[] = [
    `Tuần Không (Nhật Trụ): ${ns.kongWangZhis.join(', ')}  ·  Bản mệnh Nạp Âm: ${ns.natalNaYin.name} (${ns.natalNaYin.element})`,
  ];
  if (ns.layer1Can.length > 0) {
    rawLines.push(`Thiên Can nguyên cục: ${ns.layer1Can.join(' · ')}`);
  }
  if (ns.layer2Chi.length > 0) {
    rawLines.push(`Địa Chi nguyên cục: ${ns.layer2Chi.join(' · ')}`);
  }

  const natalLines: string[] = [];
  for (const rl of rawLines) {
    natalLines.push(...wrapText(ctx, rl, maxW));
  }
  const boxH = natalLines.length * 17 + 12;
  return { height: tableH + 6 + boxH + 10, natalLines };
}

function drawSummaryTable(
  ctx: CanvasRenderingContext2D,
  detailData: BaziDaiVanDetailResult,
  startY: number,
  showFourLayers: boolean,
  natalLines: string[]
): number {
  const rowH = 28;
  const rowCount = showFourLayers ? 6 : 4;
  const labelW = COL_WIDTHS[0];
  const pillarCount = Math.max(1, detailData.pillarRules.length);
  const colW = (PAGE_W - labelW) / pillarCount;
  const tableH = rowH * rowCount;

  // Row backgrounds
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, startY, PAGE_W, rowH);

  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(0, startY + rowH, labelW, rowH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(labelW, startY + rowH, PAGE_W - labelW, rowH);

  ctx.fillStyle = '#fefce8';
  ctx.fillRect(0, startY + rowH * 2, labelW, rowH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(labelW, startY + rowH * 2, PAGE_W - labelW, rowH);

  ctx.fillStyle = '#f5f3ff';
  ctx.fillRect(0, startY + rowH * 3, labelW, rowH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(labelW, startY + rowH * 3, PAGE_W - labelW, rowH);

  if (showFourLayers) {
    ctx.fillStyle = '#f0fdf4';
    ctx.fillRect(0, startY + rowH * 4, labelW, rowH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(labelW, startY + rowH * 4, PAGE_W - labelW, rowH);

    ctx.fillStyle = '#faf5ff';
    ctx.fillRect(0, startY + rowH * 5, labelW, rowH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(labelW, startY + rowH * 5, PAGE_W - labelW, rowH);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Row 0: Headers
  ctx.font = makeFont(13.5, true, false);
  ctx.fillStyle = '#0f172a';
  ctx.fillText('Quy ước 4 Trụ', labelW / 2, startY + rowH / 2);

  detailData.pillarRules.forEach((pr, idx) => {
    const cx = labelW + idx * colW + colW / 2;
    ctx.font = makeFont(13.5, true, false);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`${pr.pillarLabel} (${pr.canChi})`, cx, startY + rowH / 2);
  });

  // Row 1: TKĐX
  ctx.font = makeFont(13, true, false);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillText('TKĐX (Phản ngâm)', labelW / 2, startY + rowH * 1.5);
  detailData.pillarRules.forEach((pr, idx) => {
    const cx = labelW + idx * colW + colW / 2;
    ctx.font = makeFont(13, true, false);
    ctx.fillStyle = '#1e293b';
    ctx.fillText(`${pr.tkdx[0]}  ·  ${pr.tkdx[1]}`, cx, startY + rowH * 1.5);
  });

  // Row 2: THĐH
  ctx.font = makeFont(13, true, false);
  ctx.fillStyle = '#78350f';
  ctx.fillText('THĐH', labelW / 2, startY + rowH * 2.5);
  detailData.pillarRules.forEach((pr, idx) => {
    const cx = labelW + idx * colW + colW / 2;
    ctx.font = makeFont(13, true, false);
    ctx.fillStyle = '#1e293b';
    ctx.fillText(pr.thdh, cx, startY + rowH * 2.5);
  });

  // Row 3: Phục Ngâm (Can Chi trùng trụ)
  ctx.font = makeFont(13, true, false);
  ctx.fillStyle = '#5b21b6';
  ctx.fillText('Phục ngâm', labelW / 2, startY + rowH * 3.5);
  detailData.pillarRules.forEach((pr, idx) => {
    const cx = labelW + idx * colW + colW / 2;
    ctx.font = makeFont(13, true, false);
    ctx.fillStyle = '#5b21b6';
    ctx.fillText(pr.canChi, cx, startY + rowH * 3.5);
  });

  if (showFourLayers) {
    // Row 4: Can Chi Đồng Trụ (Nội trụ)
    ctx.font = makeFont(12.5, true, false);
    ctx.fillStyle = '#166534';
    ctx.fillText('Nội trụ', labelW / 2, startY + rowH * 4.5);
    detailData.pillarRules.forEach((pr, idx) => {
      const cx = labelW + idx * colW + colW / 2;
      ctx.font = makeFont(12.5, true, false);
      ctx.fillStyle =
        pr.internalState.code === 'cai_dau' || pr.internalState.code === 'tiet_cuoc'
          ? '#9a3412'
          : pr.internalState.code === 'dong_the'
            ? '#166534'
            : '#1e3a8a';
      ctx.fillText(pr.internalState.label, cx, startY + rowH * 4.5);
    });

    // Row 5: Nạp Âm & Không Vong
    ctx.font = makeFont(12.5, true, false);
    ctx.fillStyle = '#581c87';
    ctx.fillText('Nạp âm / KV', labelW / 2, startY + rowH * 5.5);
    detailData.pillarRules.forEach((pr, idx) => {
      const cx = labelW + idx * colW + colW / 2;
      ctx.font = makeFont(12.5, pr.isKongWang, false);
      ctx.fillStyle = pr.isKongWang ? '#b45309' : '#1e293b';
      const label = `${pr.naYin.name}${pr.isKongWang ? ' [Không Vong]' : ''}`;
      ctx.fillText(label, cx, startY + rowH * 5.5);
    });
  }

  // Grid borders
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let r = 1; r < rowCount; r++) {
    const ly = startY + r * rowH + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(PAGE_W, ly);
    ctx.stroke();
  }
  for (let c = 0; c < pillarCount; c++) {
    const lx = labelW + c * colW + 0.5;
    ctx.beginPath();
    ctx.moveTo(lx, startY);
    ctx.lineTo(lx, startY + tableH);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, startY + 0.75, PAGE_W - 1.5, tableH - 1.5);

  let nextY = startY + tableH + 6;

  if (showFourLayers && natalLines.length > 0) {
    const boxH = natalLines.length * 17 + 12;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, nextY, PAGE_W, boxH);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, nextY + 0.5, PAGE_W - 1, boxH - 1);

    ctx.font = makeFont(12.5, false, false);
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    natalLines.forEach((line, idx) => {
      ctx.fillText(line, 12, nextY + 6 + idx * 17 + 8.5);
    });
    nextY += boxH + 10;
  } else {
    nextY += 4;
  }

  return nextY;
}

function drawMainTableHeader(
  ctx: CanvasRenderingContext2D,
  startY: number
): number {
  const headerH = 32;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, startY, PAGE_W, headerH);

  ctx.font = makeFont(14, true, false);
  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'middle';

  COL_HEADERS.forEach((label, idx) => {
    const x = COL_X[idx];
    const w = COL_WIDTHS[idx];
    if (idx === 4) {
      ctx.textAlign = 'left';
      ctx.fillText(label, x + 8, startY + headerH / 2);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, startY + headerH / 2);
    }
  });

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let i = 1; i < COL_X.length; i++) {
    const lx = COL_X[i] + 0.5;
    ctx.beginPath();
    ctx.moveTo(lx, startY);
    ctx.lineTo(lx, startY + headerH);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(0.9, startY + 0.9, PAGE_W - 1.8, headerH - 1.8);

  return startY + headerH;
}

function drawMeasuredBlock(
  ctx: CanvasRenderingContext2D,
  mb: MeasuredBlock,
  startY: number
): number {
  const blockH = mb.totalHeight;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(COL_X[0], startY, COL_WIDTHS[0], blockH);

  let rowY = startY;
  mb.rows.forEach((mr, rIdx) => {
    const row = mr.row;
    const h = mr.height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(COL_X[1], rowY, PAGE_W - COL_X[1], h);

    const isStrong = row.interactionSeverity === 'strong';
    if (isStrong) {
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(COL_X[4], rowY, COL_WIDTHS[4], h);
    } else if (rIdx % 2 === 1) {
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(COL_X[4], rowY, COL_WIDTHS[4], h);
    }

    // Col 1: DL
    drawClippedText(ctx, COL_X[1], rowY, COL_WIDTHS[1], h, () => {
      ctx.font = makeFont(14, true, false);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(row.year), COL_X[1] + COL_WIDTHS[1] / 2, rowY + h / 2);
    });

    // Col 2: Ghi chú LN
    drawNoteBadges(ctx, mr.lnBadges, COL_X[2], rowY, COL_WIDTHS[2], h);

    // Col 3: Năm AL
    drawClippedText(ctx, COL_X[3] + 4, rowY, COL_WIDTHS[3] - 8, h, () => {
      ctx.textBaseline = 'middle';
      const cy = rowY + h / 2;
      ctx.font = makeFont(14, false, false);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.fillText(row.lnCanChi, COL_X[3] + 7, cy);

      if (row.isFirstOfBlock) {
        ctx.font = makeFont(14, true, false);
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'right';
        ctx.fillText(String(row.age), COL_X[3] + COL_WIDTHS[3] - 7, cy);
      }
    });

    // Col 4: Core Hình-Xung-Khắc-Phá + 4 Tầng
    drawClippedText(ctx, COL_X[4] + 6, rowY + 2, COL_WIDTHS[4] - 12, h - 4, () => {
      const coreLineH = 18;
      const subLineH = 15.5;
      const coreH = mr.interactionLines.length * coreLineH;
      const subCount = mr.subLayers.reduce((s, l) => s + l.wrapped.length, 0);
      const gap = coreH > 0 && subCount > 0 ? 4 : 0;
      const totalContentH = coreH + gap + subCount * subLineH;
      let curTextY = rowY + Math.max(4, (h - totalContentH) / 2);

      if (mr.interactionLines.length > 0) {
        ctx.font = makeFont(14, isStrong, true);
        ctx.fillStyle = isStrong ? '#ffffff' : '#0f172a';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        mr.interactionLines.forEach((line) => {
          ctx.fillText(line, COL_X[4] + 8, curTextY + coreLineH / 2);
          curTextY += coreLineH;
        });
      }

      if (gap > 0) curTextY += gap;

      if (mr.subLayers.length > 0) {
        ctx.font = makeFont(12, false, false);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (const sl of mr.subLayers) {
          ctx.fillStyle = isStrong ? sl.colorStrong : sl.colorNormal;
          for (const line of sl.wrapped) {
            ctx.fillText(line, COL_X[4] + 8, curTextY + subLineH / 2);
            curTextY += subLineH;
          }
        }
      }
    });

    // Col 5: Tiểu Vận
    drawClippedText(ctx, COL_X[5] + 4, rowY, COL_WIDTHS[5] - 8, h, () => {
      ctx.font = makeFont(14, false, false);
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.tvCanChi, COL_X[5] + COL_WIDTHS[5] / 2, rowY + h / 2);
    });

    // Col 6: Ghi chú TV
    drawNoteBadges(ctx, mr.tvBadges, COL_X[6], rowY, COL_WIDTHS[6], h);

    if (rIdx > 0) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(COL_X[1], rowY + 0.5);
      ctx.lineTo(PAGE_W, rowY + 0.5);
      ctx.stroke();
    }

    rowY += h;
  });

  // Draw Đại Vận column
  drawClippedText(ctx, COL_X[0] + 2, startY + 2, COL_WIDTHS[0] - 4, blockH - 4, () => {
    let curY = startY + 8;
    const centerX = COL_X[0] + COL_WIDTHS[0] / 2;

    for (const item of mb.dvItems) {
      curY += item.marginTop;
      const boxH = item.height;

      if (item.bg) {
        ctx.fillStyle = item.bg;
        ctx.fillRect(COL_X[0] + 5, curY, COL_WIDTHS[0] - 10, boxH);
      }

      ctx.font = makeFont(item.fontSize, !!item.bold, !!item.italic);
      ctx.fillStyle = item.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lineH = Math.ceil(item.fontSize * 1.26);
      const textBlockH = item.lines.length * lineH;
      const firstLineY = curY + (boxH - textBlockH) / 2 + lineH / 2;
      item.lines.forEach((line, lIdx) => {
        ctx.fillText(line, centerX, firstLineY + lIdx * lineH);
      });

      curY += boxH;
    }
  });

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let i = 1; i < COL_X.length; i++) {
    const lx = COL_X[i] + 0.5;
    ctx.beginPath();
    ctx.moveTo(lx, startY);
    ctx.lineTo(lx, startY + blockH);
    ctx.stroke();
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(0.8, startY + 0.8, PAGE_W - 1.6, blockH - 1.6);

  return startY + blockH;
}

function measureWarningsBox(
  ctx: CanvasRenderingContext2D,
  warnings: string[]
): { lines: { text: string; color: string }[]; height: number } {
  if (warnings.length === 0) return { lines: [], height: 0 };

  const fontSize = 13.5;
  const lineH = 19;
  const maxW = PAGE_W - 28;
  ctx.font = makeFont(fontSize, true, true);

  const allLines: { text: string; color: string }[] = [];
  for (const w of warnings) {
    const wrapped = wrapText(ctx, `• ${w}`, maxW);
    wrapped.forEach((line) => allLines.push({ text: line, color: '#0f172a' }));
  }

  const footerNote =
    '• Lưu ý: Thần Sát đi kèm cần phối hợp cùng Dụng thần / Hỷ - Kỵ thần của nguyên cục để định cát hung chính xác.';
  const wrappedNote = wrapText(ctx, footerNote, maxW);
  wrappedNote.forEach((line) => allLines.push({ text: line, color: '#78350f' }));

  return {
    lines: allLines,
    height: allLines.length * lineH + 18,
  };
}

function drawWarningsBox(
  ctx: CanvasRenderingContext2D,
  measured: { lines: { text: string; color: string }[]; height: number },
  startY: number
): number {
  if (measured.lines.length === 0) return startY;

  const boxY = startY + 10;
  const boxH = measured.height;

  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(0, boxY, PAGE_W, boxH);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(0.7, boxY + 0.7, PAGE_W - 1.4, boxH - 1.4);

  const fontSize = 13.5;
  const lineH = 19;
  ctx.font = makeFont(fontSize, true, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  measured.lines.forEach((item, idx) => {
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, 14, boxY + 9 + idx * lineH + lineH / 2);
  });

  return boxY + boxH;
}

function drawPageFooter(
  ctx: CanvasRenderingContext2D,
  titleText: string,
  pageNum: number,
  totalPages: number
) {
  const y = PAGE_H - 12;
  ctx.font = makeFont(12.5, false, false);
  ctx.fillStyle = '#64748b';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillText(titleText, 2, y);

  ctx.textAlign = 'right';
  ctx.fillText(`Trang ${pageNum} / ${totalPages}`, PAGE_W - 2, y);
}

export async function exportBaziDaiVanToPdf(
  options: ExportBaziDaiVanPdfOptions
): Promise<ExportBaziDaiVanPdfResult> {
  const { personName, birthYear, detailData, blocks, showFourLayers = true } = options;

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const titleText = personName?.trim()
    ? personName.trim().toUpperCase()
    : 'BẢNG CHI TIẾT ĐẠI VẬN TỨ TRỤ';

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 10;
  measureCanvas.height = 10;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const measuredBlocks = blocks.map((b) => measureBlock(mCtx, b, showFourLayers));
  const summaryMeasured = measureSummaryHeight(mCtx, detailData, showFourLayers);
  const warningsMeasured = measureWarningsBox(mCtx, detailData.natalWarnings);

  const footerReserve = 28;
  const headerH = 54;
  const tableHeaderH = 32;
  const page1MaxBody = PAGE_H - (headerH + summaryMeasured.height + tableHeaderH) - footerReserve;
  const pageNMaxBody = PAGE_H - (headerH + tableHeaderH) - footerReserve;

  interface PdfPagePlan {
    isFirst: boolean;
    blocks: MeasuredBlock[];
    includeWarnings: boolean;
  }

  const pagePlans: PdfPagePlan[] = [];
  let currentBlocks: MeasuredBlock[] = [];
  let currentHeight = 0;

  for (const mb of measuredBlocks) {
    const isFirstPage = pagePlans.length === 0;
    const maxBody = isFirstPage ? page1MaxBody : pageNMaxBody;

    if (currentBlocks.length > 0 && currentHeight + mb.totalHeight > maxBody) {
      pagePlans.push({
        isFirst: isFirstPage,
        blocks: currentBlocks,
        includeWarnings: false,
      });
      currentBlocks = [mb];
      currentHeight = mb.totalHeight;
    } else {
      currentBlocks.push(mb);
      currentHeight += mb.totalHeight;
    }
  }

  if (currentBlocks.length > 0) {
    const isFirstPage = pagePlans.length === 0;
    const maxBody = isFirstPage ? page1MaxBody : pageNMaxBody;
    const warningNeed = warningsMeasured.height > 0 ? warningsMeasured.height + 12 : 0;

    if (warningNeed > 0 && currentHeight + warningNeed > maxBody) {
      pagePlans.push({
        isFirst: isFirstPage,
        blocks: currentBlocks,
        includeWarnings: false,
      });
      pagePlans.push({
        isFirst: false,
        blocks: [],
        includeWarnings: true,
      });
    } else {
      pagePlans.push({
        isFirst: isFirstPage,
        blocks: currentBlocks,
        includeWarnings: warningsMeasured.height > 0,
      });
    }
  }

  const totalPages = Math.max(1, pagePlans.length);
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const marginX = 8;
  const marginY = 8;
  const drawW = pdfW - marginX * 2;
  const drawH = pdfH - marginY * 2;

  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = PAGE_W * CANVAS_SCALE;
  pageCanvas.height = PAGE_H * CANVAS_SCALE;
  const ctx = pageCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot initialize PDF rendering canvas');
  }

  for (let pIdx = 0; pIdx < pagePlans.length; pIdx++) {
    const plan = pagePlans[pIdx];

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);

    ctx.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);

    let y = drawPageHeader(ctx, titleText);

    if (plan.isFirst) {
      y = drawSummaryTable(ctx, detailData, y, showFourLayers, summaryMeasured.natalLines);
    }

    if (plan.blocks.length > 0) {
      y = drawMainTableHeader(ctx, y);
      for (const mb of plan.blocks) {
        y = drawMeasuredBlock(ctx, mb, y);
      }
    }

    if (plan.includeWarnings && warningsMeasured.height > 0) {
      drawWarningsBox(ctx, warningsMeasured, y);
    }

    drawPageFooter(ctx, titleText, pIdx + 1, totalPages);

    if (pIdx > 0) {
      pdf.addPage();
    }

    const imgData = pageCanvas.toDataURL('image/jpeg', 0.93);
    pdf.addImage(imgData, 'JPEG', marginX, marginY, drawW, drawH);
  }

  const safeName = (personName?.trim() || `Nam_${birthYear}`)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const fileName = `Bang_Dai_Van_Tu_Tru_${safeName || 'LaSo'}.pdf`;

  const blob = pdf.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  return {
    blob,
    blobUrl,
    fileName,
    pages: totalPages,
    pdf,
  };
}
