import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";
import { TraditionalDaYunBlock, TraditionalTuTruData } from "./traditionalTuTru";

function esc(value: string | number | undefined | null): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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

function toSafeFileName(name: string): string {
  const normalized = (name || "Tu_Tru")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `Du_Doan_Tu_Tru_${normalized || "La_So"}.pdf`;
}

function buildPage1Html(data: TraditionalTuTruData): string {
  const r1Cells = data.pillars
    .map(
      (p, idx) => `
      <td colspan="2" style="padding:6px 4px;font-weight:700;color:#0f172a;border-right:1px solid #334155;${idx > 0 ? "border-left:2px solid #0f172a;" : ""}">
        ${esc(p.ganZhiUpper)}${p.naYinCode ? ` (${esc(p.naYinCode)})` : ""}
      </td>
      <td style="padding:6px 4px;font-weight:600;color:#1e293b;border-right:1px solid #334155;">
        ${esc(p.dayMasterAtZhi)}
      </td>`
    )
    .join("");

  const r2Cells = data.pillars
    .map(
      (p, idx) => `
      <td colspan="2" style="padding:5px 4px;font-weight:600;color:#0f172a;border-right:1px solid #334155;${idx > 0 ? "border-left:2px solid #0f172a;" : ""}">
        ${p.chuTinh ? esc(p.chuTinh) : "&nbsp;"}
      </td>
      <td style="padding:5px 4px;font-weight:600;color:#1e293b;border-right:1px solid #334155;">
        ${esc(p.ganAtDayZhi)}
      </td>`
    )
    .join("");

  const buildHiddenRow = (getter: (slot: { gan: string; shortThapThan: string; stageAtDayZhi: string }) => string, weight: number, color: string) =>
    data.pillars
      .map((p, idx) =>
        [0, 1, 2]
          .map((slotIdx) => {
            const slot = p.hiddenStems[slotIdx];
            return `<td style="padding:4px 2px;font-weight:${weight};color:${color};border-right:1px solid #334155;${idx > 0 && slotIdx === 0 ? "border-left:2px solid #0f172a;" : ""}">${slot ? esc(getter(slot)) : "&nbsp;"}</td>`;
          })
          .join("")
      )
      .join("");

  const r3Cells = buildHiddenRow((s) => s.gan, 600, "#0f172a");
  const r4Cells = buildHiddenRow((s) => s.shortThapThan, 500, "#1e293b");
  const r5Cells = buildHiddenRow((s) => s.stageAtDayZhi, 500, "#334155");

  const r6Cells = data.pillars
    .map(
      (p, idx) =>
        `<td colspan="3" style="padding:6px 8px;font-weight:600;color:#0f172a;line-height:1.35;${idx > 0 ? "border-left:2px solid #0f172a;" : ""}">${p.catThan.length > 0 ? esc(p.catThan.join(", ")) : "&nbsp;"}</td>`
    )
    .join("");

  const r7Cells = data.pillars
    .map(
      (p, idx) =>
        `<td colspan="3" style="padding:6px 8px;font-weight:600;color:#0f172a;line-height:1.35;${idx > 0 ? "border-left:2px solid #0f172a;" : ""}">${p.khacThan.length > 0 ? esc(p.khacThan.join(", ")) : "&nbsp;"}</td>`
    )
    .join("");

  const tkdxCols = data.pillars
    .map(
      (p) => `
      <div style="text-align:center;">
        <div>${esc(p.tkdxPair[0])}</div>
        <div>${esc(p.tkdxPair[1])}</div>
      </div>`
    )
    .join("");

  const thdhCols = data.pillars
    .map((p) => `<div style="text-align:center;">${esc(p.thdh)}</div>`)
    .join("");

  const daYunCards = data.daYunBlocks
    .map((block) => {
      const ageLabel =
        block.startAge === block.endAge
          ? `${block.startAge})`
          : `${block.startAge}-${block.endAge})`;
      return `
        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;">
          <div style="width:100%;padding:4px 6px;background:#E5B8B7;color:#0f172a;font-weight:700;font-size:13px;box-sizing:border-box;">
            ${block.startYear} - ${block.endYear}
          </div>
          <div style="margin-top:4px;font-weight:700;color:#0f172a;font-size:13px;">
            ${esc(ageLabel)} ${esc(block.ganZhiDisplay)}
          </div>
          <div style="color:#1e293b;font-weight:500;font-size:12.5px;">
            ${esc(block.thapThan)}
          </div>
          ${
            block.stars.length > 0
              ? `<div style="color:#334155;font-size:12px;line-height:1.3;">${esc(block.stars.join(", "))}</div>`
              : ""
          }
          ${
            block.tkdxLabel
              ? `<div style="width:100%;margin-top:4px;padding:2px 6px;background:#3B82F6;color:#ffffff;font-weight:700;font-size:12px;box-sizing:border-box;">${esc(block.tkdxLabel)}</div>`
              : ""
          }
          ${
            block.thdhLabel
              ? `<div style="width:100%;margin-top:4px;padding:2px 6px;background:#FDE047;color:#0f172a;font-weight:700;font-size:12px;box-sizing:border-box;">${esc(block.thdhLabel)}</div>`
              : ""
          }
        </div>`;
    })
    .join("");

  const warningBlock =
    data.warnings.length > 0
      ? `
      <div style="margin-top:18px;padding-top:10px;border-top:1px solid #cbd5e1;font-size:13px;font-weight:600;color:#0f172a;line-height:1.55;">
        ${data.warnings.map((w) => `<div style="margin-bottom:3px;">${esc(w)}</div>`).join("")}
        <div style="color:#334155;">Vào những năm tháng ngày giờ trên, có thể xảy ra bất lợi cho mình hoặc người thân.</div>
      </div>`
      : "";

  return `
    <div style="width:1080px;background:#ffffff;color:#0f172a;padding:22px 26px;box-sizing:border-box;font-family:'Be Vietnam Pro',system-ui,-apple-system,sans-serif;">
      <div style="text-align:center;font-size:19px;font-weight:800;letter-spacing:0.04em;margin-bottom:14px;color:#0f172a;">
        DỰ ĐOÁN THEO TỨ TRỤ
      </div>

      <div style="display:grid;grid-template-columns:5fr 4fr 3fr;gap:14px;font-size:13.5px;line-height:1.55;margin-bottom:14px;">
        <div>
          <div><span style="color:#475569;">Họ và tên: </span><strong style="text-transform:uppercase;color:#0f172a;">${esc(data.personName)}</strong></div>
          <div><span style="color:#475569;">Ngày Sinh: </span><span>${esc(data.solarDateStr)}</span></div>
          <div style="padding-left:74px;"><span>${esc(data.lunarDateStr)}</span></div>
          <div style="display:flex;gap:18px;margin-top:2px;">
            <span><span style="color:#475569;">Mạng: </span><strong>${esc(data.mangDisplay)}</strong></span>
            <span><span style="color:#475569;">Thai nguyên: </span><strong>${esc(data.thaiNguyenDisplay)}</strong></span>
          </div>
        </div>
        <div style="text-align:center;">
          <div><strong style="margin-right:16px;">${esc(data.genderLabel)}</strong><span><span style="color:#475569;">NHNA: </span>${esc(data.nhna)}</span></div>
          <div><span style="margin-right:16px;">(Tháng ${data.monthTkNum} TK)</span><span><span style="color:#475569;">Cung Sanh: </span>${esc(data.cungSanh)}</span></div>
          <div><span style="color:#475569;">Cung Phi / Cưới: </span>${esc(data.cungPhi)}</div>
          <div style="font-weight:500;">${esc(data.luckStartSummary)}</div>
        </div>
        <div style="text-align:center;">
          <div style="font-weight:700;">${esc(data.menhStrength)}, ${esc(data.cachCuc)}</div>
          <div><span style="color:#475569;">Dụng thần: </span><strong>${esc(data.dungThan)}</strong></div>
          <div><span style="color:#475569;">Kỵ thần: </span><strong>${esc(data.kyThan)}</strong></div>
        </div>
      </div>

      <table style="width:100%;table-layout:fixed;border-collapse:collapse;border:2px solid #0f172a;text-align:center;font-size:13px;">
        <thead>
          <tr style="border-bottom:2px solid #0f172a;background:#f8fafc;">
            <th colspan="12" style="padding:7px 4px;font-weight:700;letter-spacing:0.05em;color:#0f172a;">
              LẬP TỨ TRỤ THEO NĂM - THÁNG - NGÀY - GIỜ
            </th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid #334155;background:#f8fafc;">${r1Cells}</tr>
          <tr style="border-bottom:1px solid #334155;">${r2Cells}</tr>
          <tr style="border-bottom:1px solid #334155;">${r3Cells}</tr>
          <tr style="border-bottom:1px solid #334155;">${r4Cells}</tr>
          <tr style="border-bottom:2px solid #0f172a;">${r5Cells}</tr>
          <tr style="border-bottom:1px solid #334155;">${r6Cells}</tr>
          <tr>${r7Cells}</tr>
        </tbody>
      </table>

      <div style="margin-top:8px;font-size:13px;line-height:1.45;">
        <div style="display:grid;grid-template-columns:1fr 11fr;align-items:start;">
          <div style="font-weight:700;">TKĐX</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);font-weight:500;color:#1e293b;">${tkdxCols}</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 11fr;align-items:center;margin-top:3px;">
          <div style="font-weight:700;">THĐH</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);font-weight:500;color:#1e293b;">${thdhCols}</div>
        </div>
      </div>

      <div style="margin-top:18px;">
        <div style="display:flex;align-items:baseline;gap:20px;margin-bottom:8px;font-size:13.5px;">
          <span style="font-weight:800;letter-spacing:0.03em;padding-left:6px;">ĐẠI VẬN</span>
          <span style="font-weight:600;color:#1e293b;">${esc(data.luckStartDateStr)}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);column-gap:18px;row-gap:14px;">
          ${daYunCards}
        </div>
      </div>

      ${warningBlock}
    </div>
  `;
}

function buildDaVanPageHtml(
  personName: string,
  blocks: TraditionalDaYunBlock[],
  pageIndex: number,
  totalDaVanPages: number
): string {
  const rowsHtml = blocks
    .map((block) => {
      const tkdxLines = splitTkdxLines(block.tkdxLabel);
      return block.years
        .map((row, rIdx) => {
          const isFirst = rIdx === 0;
          const isLast = rIdx === block.years.length - 1;
          const rowBorder = isLast ? "2px solid #0f172a" : "1px solid #94a3b8";

          let lnNoteStyle = "background:#ffffff;color:#0f172a;";
          if (row.lnSeverity === "red") {
            lnNoteStyle = "background:#DC2626;color:#ffffff;font-weight:700;";
          } else if (row.lnSeverity === "blue") {
            lnNoteStyle = "background:#2563EB;color:#ffffff;font-weight:700;";
          } else if (row.lnSeverity === "light-blue") {
            lnNoteStyle = "background:#DBEAFE;color:#0f172a;font-weight:600;";
          } else if (row.lnSeverity === "yellow") {
            lnNoteStyle = "background:#FDE047;color:#0f172a;font-weight:700;";
          }

          let detailStyle = "background:#ffffff;color:#0f172a;";
          if (row.detailHighlight === "blue") {
            detailStyle = "background:#60A5FA;color:#0f172a;font-weight:700;";
          } else if (row.detailHighlight === "light") {
            detailStyle = "background:#F8FAFC;color:#1e293b;font-weight:500;";
          }

          const daYunCell = isFirst
            ? `
            <td rowspan="${block.years.length}" style="vertical-align:top;text-align:center;border-right:2px solid #0f172a;border-bottom:2px solid #0f172a;padding:0;background:#ffffff;">
              <div style="background:#FCE4D6;padding:5px 6px;font-weight:800;text-transform:uppercase;color:#0f172a;border-bottom:1px solid #cbd5e1;font-size:12px;">
                ${esc(block.ganZhiDisplay)}
              </div>
              <div style="padding:6px 5px;font-size:11.5px;font-weight:700;color:#0f172a;text-transform:uppercase;line-height:1.35;">
                <div style="margin-bottom:3px;">${esc(block.thapThan)}</div>
                ${
                  tkdxLines.length > 0
                    ? `<div style="background:#2563EB;color:#ffffff;padding:3px 4px;margin:3px -5px;font-size:11px;">${tkdxLines.map((l) => `<div>${esc(l)}</div>`).join("")}</div>`
                    : ""
                }
                ${
                  block.thdhLabel
                    ? `<div style="background:#FDE047;color:#0f172a;padding:2px 4px;margin:3px -5px;font-size:11px;">${esc(block.thdhLabel.toUpperCase())}</div>`
                    : ""
                }
                ${block.stars.map((s) => `<div style="color:#1e293b;font-size:11px;margin-top:2px;">${esc(s)}</div>`).join("")}
                ${
                  block.natalInteractions.length > 0
                    ? `<div style="padding-top:5px;margin-top:5px;border-top:1px solid #cbd5e1;font-size:10.8px;color:#0f172a;">${block.natalInteractions.map((l) => `<div style="margin-top:2px;">${esc(l)}</div>`).join("")}</div>`
                    : ""
                }
              </div>
            </td>`
            : "";

          const lnNoteParts: string[] = [];
          if (row.lnTueVan || row.lnTkdxLabel) {
            lnNoteParts.push(
              `<div style="padding:3px 5px;line-height:1.25;font-size:11.5px;${lnNoteStyle}">${row.lnTueVan ? "<div>tuế vận</div>" : ""}${row.lnTkdxLabel ? `<div>${esc(row.lnTkdxLabel)}</div>` : ""}</div>`
            );
          }
          if (row.lnThdhLabel) {
            lnNoteParts.push(
              `<div style="padding:2px 5px;background:#FDE047;color:#0f172a;font-weight:700;font-size:11.5px;line-height:1.25;">${esc(row.lnThdhLabel)}</div>`
            );
          }
          row.lnTriads.forEach((tr) => {
            lnNoteParts.push(
              `<div style="padding:2px 5px;background:#ffffff;color:#B91C1C;font-weight:600;font-size:11px;line-height:1.25;">${esc(tr)}</div>`
            );
          });
          if (lnNoteParts.length === 0) {
            lnNoteParts.push(`<div style="padding:3px;">&nbsp;</div>`);
          }

          const tvNoteParts: string[] = [];
          if (row.tvTkdxLabel) {
            tvNoteParts.push(
              `<div style="padding:3px 5px;background:#1D4ED8;color:#ffffff;font-weight:700;font-size:11.5px;line-height:1.25;">${esc(row.tvTkdxLabel)}</div>`
            );
          }
          if (row.tvTueVan) {
            tvNoteParts.push(
              `<div style="padding:2px 5px;background:#FDE047;color:#0f172a;font-weight:700;font-size:11.5px;line-height:1.25;">tuế vận</div>`
            );
          }
          if (row.tvThdhLabel) {
            tvNoteParts.push(
              `<div style="padding:2px 5px;background:#FDE047;color:#0f172a;font-weight:700;font-size:11.5px;line-height:1.25;">${esc(row.tvThdhLabel)}</div>`
            );
          }
          row.tvTriads.forEach((tr) => {
            tvNoteParts.push(
              `<div style="padding:2px 5px;background:#ffffff;color:#B91C1C;font-weight:600;font-size:11px;line-height:1.25;">${esc(tr)}</div>`
            );
          });
          if (tvNoteParts.length === 0) {
            tvNoteParts.push(`<div style="padding:3px;">&nbsp;</div>`);
          }

          return `
            <tr style="border-bottom:${rowBorder};">
              ${daYunCell}
              <td style="padding:3px 5px;border-right:1px solid #64748b;text-align:center;font-weight:600;background:#ffffff;color:#0f172a;">
                ${row.year}
              </td>
              <td style="padding:0;border-right:1px solid #64748b;text-align:center;vertical-align:middle;background:#ffffff;">
                ${lnNoteParts.join("")}
              </td>
              <td style="padding:3px 6px;border-right:1px solid #64748b;background:#ffffff;white-space:nowrap;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                  <span style="font-weight:600;color:#0f172a;">${esc(row.lnDisplay)}</span>
                  ${row.isFirstInDaYun ? `<span style="font-size:11px;font-weight:700;color:#475569;">${row.age}</span>` : ""}
                </div>
              </td>
              <td style="padding:3px 8px;border-right:1px solid #64748b;${detailStyle}">
                ${row.detailText ? esc(row.detailText) : "&nbsp;"}
              </td>
              <td style="padding:3px 6px;border-right:1px solid #64748b;background:#ffffff;white-space:nowrap;font-weight:600;color:#0f172a;">
                ${esc(row.tvDisplay)}
              </td>
              <td style="padding:0;text-align:center;vertical-align:middle;background:#ffffff;">
                ${tvNoteParts.join("")}
              </td>
            </tr>`;
        })
        .join("");
    })
    .join("");

  return `
    <div style="width:980px;background:#ffffff;color:#0f172a;padding:18px 20px;box-sizing:border-box;font-family:'Be Vietnam Pro',system-ui,-apple-system,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div style="font-size:14px;font-weight:800;color:#0f172a;letter-spacing:0.03em;">
          ĐẠI VẬN TỨ TRỤ — ${esc(personName)}
        </div>
        <div style="display:flex;align-items:center;gap:18px;font-size:12px;font-weight:700;">
          <span style="color:#B91C1C;">*tam hợp</span>
          <span style="color:#B91C1C;">#tam hội</span>
          <span style="color:#475569;font-weight:600;">Trang ${pageIndex + 1}/${totalDaVanPages}</span>
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;border:2px solid #0f172a;font-size:11.8px;line-height:1.3;">
        <thead>
          <tr style="border-bottom:2px solid #0f172a;background:#f1f5f9;color:#0f172a;font-weight:700;">
            <th style="padding:6px 6px;border-right:2px solid #0f172a;width:130px;text-align:center;">Đại Vận</th>
            <th style="padding:6px 4px;border-right:1px solid #475569;width:48px;text-align:center;">DL</th>
            <th style="padding:6px 4px;border-right:1px solid #475569;width:124px;text-align:center;">Ghi chú</th>
            <th style="padding:6px 6px;border-right:1px solid #475569;width:108px;text-align:left;">Năm AL</th>
            <th style="padding:6px 8px;border-right:1px solid #475569;text-align:left;">Hình · Xung · Phá (Lưu Niên &amp; Tiểu Vận)</th>
            <th style="padding:6px 6px;border-right:1px solid #475569;width:92px;text-align:left;">Tiểu Vận</th>
            <th style="padding:6px 4px;width:112px;text-align:center;">Ghi chú TV</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
  `;
}

// Chia các khối Đại Vận thành từng trang A4 gọn gàng (~45-52 dòng/trang, không bao giờ cắt ngang 1 Đại Vận)
function chunkDaYunBlocks(blocks: TraditionalDaYunBlock[]): TraditionalDaYunBlock[][] {
  if (blocks.length <= 5) return [blocks];
  const pages: TraditionalDaYunBlock[][] = [];
  let current: TraditionalDaYunBlock[] = [];
  let currentRows = 0;

  for (const block of blocks) {
    const blockRows = block.years.length;
    if (current.length > 0 && (currentRows + blockRows > 52 || current.length >= 5)) {
      pages.push(current);
      current = [block];
      currentRows = blockRows;
    } else {
      current.push(block);
      currentRows += blockRows;
    }
  }
  if (current.length > 0) {
    pages.push(current);
  }
  return pages;
}

async function renderHtmlToCanvas(html: string): Promise<HTMLCanvasElement> {
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-100000px";
  host.style.top = "0";
  host.style.zIndex = "-1";
  host.style.background = "#ffffff";
  host.innerHTML = html;
  document.body.appendChild(host);

  try {
    const target = (host.firstElementChild as HTMLElement) || host;
    return await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      windowWidth: target.scrollWidth,
      windowHeight: target.scrollHeight,
    });
  } finally {
    document.body.removeChild(host);
  }
}

function addCanvasToPdfPage(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  orientation: "landscape" | "portrait",
  isFirstPage: boolean
) {
  if (!isFirstPage) {
    pdf.addPage("a4", orientation);
  }
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 7;
  const marginY = 7;
  const maxW = pageWidth - marginX * 2;
  const maxH = pageHeight - marginY * 2;

  const imgRatio = canvas.width / canvas.height;
  let drawW = maxW;
  let drawH = drawW / imgRatio;

  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * imgRatio;
  }

  const offsetX = (pageWidth - drawW) / 2;
  const offsetY = marginY;

  const imgData = canvas.toDataURL("image/png");
  pdf.addImage(imgData, "PNG", offsetX, offsetY, drawW, drawH, undefined, "FAST");
}

export async function exportTraditionalTuTruPdf(data: TraditionalTuTruData): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Trang 1: A4 Ngang (DỰ ĐOÁN THEO TỨ TRỤ)
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const page1Canvas = await renderHtmlToCanvas(buildPage1Html(data));
  addCanvasToPdfPage(pdf, page1Canvas, "landscape", true);

  // Trang 2+: A4 Dọc (Bảng Đại Vận · Lưu Niên · Tiểu Vận · Hình Xung Phá)
  const blockPages = chunkDaYunBlocks(data.daYunBlocks);
  for (let i = 0; i < blockPages.length; i++) {
    const daVanHtml = buildDaVanPageHtml(data.personName, blockPages[i], i, blockPages.length);
    const canvas = await renderHtmlToCanvas(daVanHtml);
    addCanvasToPdfPage(pdf, canvas, "portrait", false);
  }

  pdf.save(toSafeFileName(data.personName));
}
