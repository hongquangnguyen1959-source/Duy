import React, { useEffect, useMemo, useState } from 'react';
import { FileDown, Filter, ChevronDown, ChevronUp, Loader2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  buildBaziDaiVanDetailTable,
  BaziPillarInput,
  DaYunInputItem,
  XiaoYunEntry,
  DaiVanYearRow,
} from '../lib/baziDaiVanTableLogic';
import { exportBaziDaiVanToPdf } from '../lib/baziDaiVanPdfExport';

interface BaziDaiVanDetailTableProps {
  personName?: string;
  pillars: BaziPillarInput[];
  dayGan: string;
  birthYear: number;
  startYear: number;
  daYunList: DaYunInputItem[];
  xiaoYunMap: Record<number, XiaoYunEntry>;
  selectedYear?: number;
  onSelectYear?: (year: number) => void;
}

export const BaziDaiVanDetailTable: React.FC<BaziDaiVanDetailTableProps> = ({
  personName,
  pillars,
  dayGan,
  birthYear,
  startYear,
  daYunList,
  xiaoYunMap,
  selectedYear,
  onSelectYear,
}) => {
  const [selectedBlockIdx, setSelectedBlockIdx] = useState<number | 'all'>('all');
  const [onlyMajorEvents, setOnlyMajorEvents] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportedPdf, setExportedPdf] = useState<{ url: string; fileName: string; pages: number } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (exportedPdf?.url) {
        URL.revokeObjectURL(exportedPdf.url);
      }
    };
  }, [exportedPdf]);

  const detailData = useMemo(() => {
    return buildBaziDaiVanDetailTable({
      pillars,
      dayGan,
      birthYear,
      startYear,
      daYunList,
      xiaoYunMap,
    });
  }, [pillars, dayGan, birthYear, startYear, daYunList, xiaoYunMap]);

  const filteredBlocks = useMemo(() => {
    const baseBlocks =
      selectedBlockIdx === 'all'
        ? detailData.blocks
        : detailData.blocks.filter((b) => b.blockIndex === selectedBlockIdx);

    if (!onlyMajorEvents) return baseBlocks;

    return baseBlocks
      .map((block) => ({
        ...block,
        rows: block.rows.filter((r) => r.isMajorEvent),
      }))
      .filter((block) => block.rows.length > 0);
  }, [detailData.blocks, selectedBlockIdx, onlyMajorEvents]);

  const handleExportPDF = async () => {
    if (isExportingPdf || filteredBlocks.length === 0) return;
    setIsExportingPdf(true);
    setExportError(null);
    if (exportedPdf?.url) {
      URL.revokeObjectURL(exportedPdf.url);
      setExportedPdf(null);
    }

    try {
      const result = await exportBaziDaiVanToPdf({
        personName,
        birthYear,
        detailData,
        blocks: filteredBlocks,
      });

      setExportedPdf({
        url: result.blobUrl,
        fileName: result.fileName,
        pages: result.pages,
      });

      try {
        const link = document.createElement('a');
        link.href = result.blobUrl;
        link.download = result.fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (link.parentNode) link.parentNode.removeChild(link);
        }, 1000);
      } catch {
        result.pdf.save(result.fileName);
      }
    } catch (err) {
      console.error('Lỗi xuất PDF bảng Đại Vận Tứ Trụ:', err);
      setExportError('Không thể tạo file PDF, vui lòng thử lại.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const renderLnNoteCell = (row: DaiVanYearRow) => {
    const hasAnything =
      row.lnTueVan ||
      row.lnTkdxTargets.length > 0 ||
      row.lnThdhTargets.length > 0 ||
      row.lnCombos.length > 0;

    if (!hasAnything) return null;

    const tkdxBgClass =
      row.lnSeverity === 'critical'
        ? 'bg-red-600 text-white font-bold'
        : row.lnSeverity === 'strong'
          ? 'bg-blue-600 text-white font-bold'
          : 'bg-sky-200 text-slate-900 font-semibold italic';

    return (
      <div className="flex flex-col divide-y divide-white/30 text-[10px] sm:text-[11px] leading-tight">
        {row.lnTueVan && (
          <div className="px-1.5 py-0.5 bg-red-600 text-white font-bold italic">
            tuế vận
          </div>
        )}
        {row.lnTkdxTargets.length > 0 && (
          <div className={`px-1.5 py-0.5 ${tkdxBgClass}`}>
            tkđx {row.lnTkdxTargets.join(',')}
          </div>
        )}
        {row.lnThdhTargets.length > 0 && (
          <div className="px-1.5 py-0.5 bg-yellow-300 text-slate-900 font-bold italic">
            thđh {row.lnThdhTargets.join(',')}
          </div>
        )}
        {row.lnCombos.length > 0 && (
          <div className="px-1.5 py-0.5 bg-white text-red-700 font-bold italic">
            {row.lnCombos.join(', ')}
          </div>
        )}
      </div>
    );
  };

  const renderTvNoteCell = (row: DaiVanYearRow) => {
    const hasAnything =
      row.tvTueVan ||
      row.tvTkdxTargets.length > 0 ||
      row.tvThdhTargets.length > 0 ||
      row.tvCombos.length > 0;

    if (!hasAnything) return null;

    return (
      <div className="flex flex-col divide-y divide-white/30 text-[10px] sm:text-[11px] leading-tight">
        {row.tvTkdxTargets.length > 0 && (
          <div className="px-1.5 py-0.5 bg-blue-600 text-white font-bold italic">
            tkđx {row.tvTkdxTargets.join(',')}
          </div>
        )}
        {row.tvTueVan && (
          <div className="px-1.5 py-0.5 bg-yellow-300 text-slate-900 font-bold italic">
            tuế vận
          </div>
        )}
        {row.tvThdhTargets.length > 0 && (
          <div className="px-1.5 py-0.5 bg-yellow-300 text-slate-900 font-bold italic">
            thđh {row.tvThdhTargets.join(',')}
          </div>
        )}
        {row.tvCombos.length > 0 && (
          <div className="px-1.5 py-0.5 bg-white text-red-700 font-bold italic">
            {row.tvCombos.join(', ')}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="mt-4 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm">
      {/* Section Header */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
            Bảng Chi Tiết Đại Vận · Lưu Niên · Tiểu Vận
            {personName?.trim() ? ` — ${personName.trim()}` : ''}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-600">
            <span className="text-red-700 font-semibold italic">*tam hợp</span>
            <span aria-hidden="true">·</span>
            <span className="text-red-700 font-semibold italic">#tam hội</span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">X</strong> xung
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">H</strong> hình
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">3H</strong> tam hình / tự hình
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">tkđx</strong> thiên khắc địa xung
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">thđh</strong> thiên hợp địa hợp
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-800">tuế vận</strong> trùng đại vận
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={isExportingPdf || filteredBlocks.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-600 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            title="Tải file PDF bảng chi tiết Đại Vận về máy"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            <span>{isExportingPdf ? 'Đang tạo PDF...' : 'In bảng (PDF)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isCollapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Mở bảng</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Thu gọn</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Thanh trạng thái tải PDF (hỗ trợ tải lại trực tiếp nếu trình duyệt chặn tự động tải) */}
      {exportedPdf && (
        <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">
              Đã tạo PDF ({exportedPdf.pages} trang):{' '}
              <strong className="font-semibold">{exportedPdf.fileName}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={exportedPdf.url}
              download={exportedPdf.fileName}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Tải lại PDF</span>
            </a>
            <button
              type="button"
              onClick={() => setExportedPdf(null)}
              className="p-1 rounded hover:bg-emerald-100 text-emerald-700 cursor-pointer"
              aria-label="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {exportError && (
        <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 flex items-center justify-between gap-2 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{exportError}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportError(null)}
            className="p-1 rounded hover:bg-red-100 text-red-700 cursor-pointer"
            aria-label="Đóng thông báo lỗi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isCollapsed && (
        <div className="divide-y divide-slate-200">
          {/* 1. Bảng tóm tắt TKĐX & THĐH của 4 Trụ + Cảnh báo Nguyên Cục */}
          <div className="p-3 sm:p-4 bg-white space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-center text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="border border-slate-300 px-2 py-1.5 w-20 font-bold">
                      Quy ước
                    </th>
                    {detailData.pillarRules.map((pr, idx) => (
                      <th
                        key={idx}
                        className="border border-slate-300 px-2 py-1.5 font-bold"
                      >
                        {pr.pillarLabel}{' '}
                        <span className="text-slate-500 font-semibold">
                          ({pr.canChi})
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-2 py-1.5 font-bold bg-blue-50/70 text-blue-900">
                      TKĐX
                    </td>
                    {detailData.pillarRules.map((pr, idx) => (
                      <td
                        key={idx}
                        className="border border-slate-300 px-2 py-1.5 font-semibold text-slate-800"
                      >
                        <div>{pr.tkdx[0]}</div>
                        <div>{pr.tkdx[1]}</div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-2 py-1.5 font-bold bg-yellow-50 text-amber-900">
                      THĐH
                    </td>
                    {detailData.pillarRules.map((pr, idx) => (
                      <td
                        key={idx}
                        className="border border-slate-300 px-2 py-1.5 font-semibold text-slate-800"
                      >
                        {pr.thdh}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {detailData.natalWarnings.length > 0 && (
              <div className="px-3 py-2.5 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-slate-800 space-y-1">
                {detailData.natalWarnings.map((w, idx) => (
                  <p key={idx} className="font-semibold italic leading-relaxed">
                    • {w}
                  </p>
                ))}
                <p className="text-[11px] text-amber-900 font-medium italic">
                  Vào những năm, tháng, ngày, giờ trên, cần lưu ý dễ phát sinh biến động hoặc bất lợi cho bản thân hay người thân.
                </p>
              </div>
            )}
          </div>

          {/* 2. Thanh chọn lọc Đại Vận & Năm biến động */}
          <div className="px-3 sm:px-4 py-2.5 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-full">
              <button
                type="button"
                onClick={() => setSelectedBlockIdx('all')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedBlockIdx === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                }`}
              >
                Tất cả ({detailData.blocks.length})
              </button>
              {detailData.blocks.map((block) => (
                <button
                  key={block.blockIndex}
                  type="button"
                  onClick={() => setSelectedBlockIdx(block.blockIndex)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    selectedBlockIdx === block.blockIndex
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {block.canChi} ({block.startAge}t)
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyMajorEvents((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyMajorEvents
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Chỉ năm biến động mạnh</span>
            </button>
          </div>

          {/* 3. Bảng Chi Tiết 7 Cột chuẩn PDF */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-xs text-slate-900">
              <thead>
                <tr className="bg-slate-100 border-b-2 border-slate-800 text-slate-900 font-bold text-center">
                  <th className="border-r border-slate-300 px-2 py-2 w-[135px]">
                    Đại Vận
                  </th>
                  <th className="border-r border-slate-300 px-2 py-2 w-[56px]">
                    DL
                  </th>
                  <th className="border-r border-slate-300 px-2 py-2 w-[112px]">
                    Ghi chú
                  </th>
                  <th className="border-r border-slate-300 px-2 py-2 w-[118px]">
                    Năm AL
                  </th>
                  <th className="border-r border-slate-300 px-2 py-2 text-left">
                    Hình · Xung · Khắc · Phá
                  </th>
                  <th className="border-r border-slate-300 px-2 py-2 w-[96px]">
                    Tiểu Vận
                  </th>
                  <th className="px-2 py-2 w-[112px]">Ghi chú TV</th>
                </tr>
              </thead>

              <tbody>
                {filteredBlocks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-slate-500 italic"
                    >
                      Không có năm biến động mạnh nào trong giai đoạn Đại Vận đang chọn.
                    </td>
                  </tr>
                ) : (
                  filteredBlocks.map((block) =>
                    block.rows.map((row, rIdx) => {
                      const isSelected = selectedYear === row.year;
                      const isBlockTop = rIdx === 0;
                      const intCellClass =
                        row.interactionSeverity === 'strong'
                          ? 'bg-blue-600 text-white font-bold italic'
                          : rIdx % 2 === 1
                            ? 'bg-sky-50/90 text-slate-900 italic'
                            : 'bg-white text-slate-900 italic';

                      return (
                        <tr
                          key={`${block.blockIndex}-${row.year}`}
                          onClick={() => onSelectYear?.(row.year)}
                          className={`border-b border-slate-300 transition-colors cursor-pointer ${
                            isBlockTop ? 'border-t-2 border-t-slate-800' : ''
                          } ${isSelected ? 'ring-2 ring-inset ring-amber-500/70' : ''}`}
                          title={`Năm ${row.year} (${row.lnCanChi} — ${row.age} tuổi mụ) · Tiểu vận: ${row.tvCanChi}`}
                        >
                          {/* Cột 1: Đại Vận (gộp rowSpan) */}
                          {isBlockTop && (
                            <td
                              rowSpan={block.rows.length}
                              onClick={(e) => e.stopPropagation()}
                              className="border-r border-slate-400 px-2 py-2 align-top text-center bg-white cursor-default"
                            >
                              <div className="font-black text-red-700 text-[12px] tracking-tight leading-snug">
                                {block.canChi.toUpperCase()}
                              </div>
                              <div className="font-bold text-slate-900 text-[11px] leading-snug">
                                {block.thapThan}
                              </div>
                              <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-0.5 mb-1.5">
                                {block.startAge}-{block.endAge}t ({block.startYear}-{block.endYear})
                              </div>

                              <div className="space-y-0.5">
                                {block.tkdxPillars.map((label, idx) => (
                                  <div
                                    key={`tkdx-${idx}`}
                                    className="px-1 py-0.5 bg-blue-600 text-white text-[10px] font-bold leading-tight"
                                  >
                                    {label}
                                  </div>
                                ))}
                                {block.thdhPillars.map((label, idx) => (
                                  <div
                                    key={`thdh-${idx}`}
                                    className="px-1 py-0.5 bg-yellow-300 text-slate-900 text-[10px] font-bold leading-tight"
                                  >
                                    {label}
                                  </div>
                                ))}
                                {block.shenSha.map((ss, idx) => (
                                  <div
                                    key={`ss-${idx}`}
                                    className="text-[10.5px] font-bold italic text-slate-800 leading-tight"
                                  >
                                    {ss}
                                  </div>
                                ))}
                                {block.dvInteractions.length > 0 && (
                                  <div className="pt-1 mt-1 border-t border-slate-200 space-y-0.5">
                                    {block.dvInteractions.map((dvInt, idx) => (
                                      <div
                                        key={`dvint-${idx}`}
                                        className="text-[10px] font-bold text-slate-800 leading-tight"
                                      >
                                        {dvInt}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                          )}

                          {/* Cột 2: Năm Dương Lịch */}
                          <td
                            className={`border-r border-slate-300 px-1.5 py-1 text-center font-mono tabular-nums font-semibold ${
                              row.isCurrentYear
                                ? 'bg-amber-100 text-amber-950 font-black'
                                : isSelected
                                  ? 'bg-blue-50 text-blue-900'
                                  : 'bg-white text-slate-800'
                            }`}
                          >
                            {row.year}
                          </td>

                          {/* Cột 3: Ghi chú Lưu Niên */}
                          <td className="border-r border-slate-300 p-0 text-center align-middle bg-white">
                            {renderLnNoteCell(row)}
                          </td>

                          {/* Cột 4: Năm Âm Lịch + Tuổi đầu Đại Vận */}
                          <td
                            className={`border-r border-slate-300 px-2 py-1 whitespace-nowrap font-medium ${
                              row.isCurrentYear
                                ? 'bg-amber-50/70 text-slate-950 font-bold'
                                : 'bg-white text-slate-900'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span>{row.lnCanChi}</span>
                              <span
                                className={`font-mono tabular-nums ${
                                  row.isFirstOfBlock
                                    ? 'font-black text-slate-950 text-xs'
                                    : 'text-[10px] text-slate-400'
                                }`}
                              >
                                {row.age}
                              </span>
                            </div>
                          </td>

                          {/* Cột 5: Chi tiết Hình - Xung - Khắc - Phá */}
                          <td
                            className={`border-r border-slate-300 px-2 py-1 leading-snug ${intCellClass}`}
                          >
                            {row.interactionText || (
                              <span className="text-slate-300 not-italic">—</span>
                            )}
                          </td>

                          {/* Cột 6: Tiểu Vận */}
                          <td
                            className={`border-r border-slate-300 px-2 py-1 whitespace-nowrap font-medium ${
                              row.isCurrentYear
                                ? 'bg-amber-50/70 text-slate-950 font-bold'
                                : 'bg-white text-slate-900'
                            }`}
                          >
                            {row.tvCanChi}
                          </td>

                          {/* Cột 7: Ghi chú Tiểu Vận */}
                          <td className="p-0 text-center align-middle bg-white">
                            {renderTvNoteCell(row)}
                          </td>
                        </tr>
                      );
                    })
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default BaziDaiVanDetailTable;
