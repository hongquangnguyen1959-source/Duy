import React, { useState } from "react";
import { TraditionalTuTruData } from "../lib/traditionalTuTru";

interface TraditionalDaVanTableProps {
  data: TraditionalTuTruData;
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

export const TraditionalDaVanTable: React.FC<TraditionalDaVanTableProps> = ({ data }) => {
  const [selectedBlockIndex, setSelectedBlockIndex] = useState<number | "all">("all");
  const currentYear = new Date().getFullYear();

  const visibleBlocks =
    selectedBlockIndex === "all"
      ? data.daYunBlocks
      : data.daYunBlocks.filter((b) => b.index === selectedBlockIndex);

  return (
    <section className="mt-6 bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden text-slate-900 font-sans">
      {/* Thanh tiêu đề & bộ lọc nhanh Đại Vận */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
            Bảng Đại Vận · Lưu Niên · Tiểu Vận · Hình Xung Phá — {data.personName}
          </h2>
          <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
            Chú giải: <span className="font-bold text-slate-900">X</span> = Xung ·{" "}
            <span className="font-bold text-slate-900">H</span> = Hình ·{" "}
            <span className="font-bold text-slate-900">phá</span> = Can khắc phá ·{" "}
            <span className="font-bold text-red-700">*tam hợp</span> ·{" "}
            <span className="font-bold text-red-700">#tam hội</span> ·{" "}
            <span className="font-bold text-slate-900">tkđx</span> = Thiên Khắc Địa Xung ·{" "}
            <span className="font-bold text-slate-900">thđh</span> = Thiên Hợp Địa Hợp ·{" "}
            <span className="font-bold text-slate-900">đv</span> = Đại Vận ·{" "}
            <span className="font-bold text-slate-900">tv</span> = Tiểu Vận
          </p>
        </div>

        {/* Bộ lọc theo Đại Vận */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedBlockIndex("all")}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              selectedBlockIndex === "all"
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Tất cả
          </button>
          {data.daYunBlocks.map((b) => {
            const isActiveYear = currentYear >= b.startYear && currentYear <= b.endYear;
            return (
              <button
                key={`filter-${b.index}`}
                type="button"
                onClick={() => setSelectedBlockIndex(b.index)}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedBlockIndex === b.index
                    ? "bg-slate-900 text-white"
                    : isActiveYear
                      ? "bg-amber-100 border border-amber-400 text-amber-950 hover:bg-amber-200"
                      : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
                title={`${b.startYear}-${b.endYear} (${b.startAge}-${b.endAge} tuổi)`}
              >
                {b.ganZhiDisplay}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bảng chi tiết chuẩn nguyên lý PDF 2 với font chữ thẳng, rõ nét */}
      <div className="p-3 sm:p-5 overflow-x-auto">
        <div className="min-w-[940px] font-sans">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5 px-1">
            <span>{data.personName}</span>
            <div className="flex items-center gap-6">
              <span className="text-red-700">*tam hợp</span>
              <span className="text-red-700">#tam hội</span>
            </div>
          </div>

          <table className="w-full border-collapse border-2 border-slate-900 text-[12px] leading-snug">
            <thead>
              <tr className="border-b-2 border-slate-900 bg-slate-100 text-slate-950 font-bold">
                <th className="py-1.5 px-2 border-r-2 border-slate-900 w-[132px] text-center">
                  Đại Vận
                </th>
                <th className="py-1.5 px-1.5 border-r border-slate-600 w-[48px] text-center">
                  DL
                </th>
                <th className="py-1.5 px-1.5 border-r border-slate-600 w-[124px] text-center">
                  Ghi chú
                </th>
                <th className="py-1.5 px-2 border-r border-slate-600 w-[108px] text-left">
                  Năm AL
                </th>
                <th className="py-1.5 px-2.5 border-r border-slate-600 text-left">
                  Hình · Xung · Phá (Lưu Niên &amp; Tiểu Vận)
                </th>
                <th className="py-1.5 px-2 border-r border-slate-600 w-[92px] text-left">
                  Tiểu Vận
                </th>
                <th className="py-1.5 px-1.5 w-[112px] text-center">Ghi chú TV</th>
              </tr>
            </thead>
            <tbody>
              {visibleBlocks.map((block) => {
                const tkdxLines = splitTkdxLines(block.tkdxLabel);
                return (
                  <React.Fragment key={`dv-block-${block.index}`}>
                    {block.years.map((row, rIdx) => {
                      const isCurrent = row.year === currentYear;
                      const isFirst = rIdx === 0;
                      const isLast = rIdx === block.years.length - 1;

                      // Màu ô Ghi chú Lưu Niên (Cột 3)
                      let lnNoteBg = "bg-white text-slate-900";
                      if (row.lnSeverity === "red") {
                        lnNoteBg = "bg-[#DC2626] text-white font-bold";
                      } else if (row.lnSeverity === "blue") {
                        lnNoteBg = "bg-[#2563EB] text-white font-bold";
                      } else if (row.lnSeverity === "light-blue") {
                        lnNoteBg = "bg-[#DBEAFE] text-slate-950 font-semibold";
                      } else if (row.lnSeverity === "yellow") {
                        lnNoteBg = "bg-[#FDE047] text-slate-950 font-bold";
                      }

                      // Màu ô Chi tiết Hình Xung Phá (Cột 5)
                      let detailBg = "bg-white text-slate-900";
                      if (row.detailHighlight === "blue") {
                        detailBg = "bg-[#60A5FA] text-slate-950 font-bold";
                      } else if (row.detailHighlight === "light") {
                        detailBg = "bg-[#F8FAFC] text-slate-800 font-medium";
                      }

                      return (
                        <tr
                          key={`yr-${row.year}`}
                          className={`${
                            isLast ? "border-b-2 border-b-slate-900" : "border-b border-b-slate-300"
                          } ${isCurrent ? "ring-2 ring-inset ring-amber-500" : ""}`}
                        >
                          {/* Cột 1: Đại Vận (gộp rowSpan cho toàn bộ các năm trong Đại Vận) */}
                          {isFirst && (
                            <td
                              rowSpan={block.years.length}
                              className="align-top text-center border-r-2 border-r-slate-900 p-0 bg-white"
                            >
                              {/* Thanh tiêu đề Can Chi Đại Vận */}
                              <div className="bg-[#FCE4D6] py-1.5 px-1.5 font-extrabold uppercase text-slate-950 border-b border-slate-300 text-[12px]">
                                {block.ganZhiDisplay}
                              </div>

                              <div className="px-1.5 py-2 space-y-1 text-[11.5px] font-bold text-slate-900 uppercase leading-snug">
                                <div>{block.thapThan}</div>

                                {tkdxLines.length > 0 && (
                                  <div className="bg-[#2563EB] text-white py-1 px-1 -mx-1.5 space-y-0.5 text-[11px]">
                                    {tkdxLines.map((line, lIdx) => (
                                      <div key={`dvtk-${lIdx}`}>{line}</div>
                                    ))}
                                  </div>
                                )}

                                {block.thdhLabel && (
                                  <div className="bg-[#FDE047] text-slate-950 py-0.5 px-1 -mx-1.5 text-[11px]">
                                    {block.thdhLabel.toUpperCase()}
                                  </div>
                                )}

                                {block.stars.map((s, sIdx) => (
                                  <div key={`st-${sIdx}`} className="text-slate-800 text-[11px]">
                                    {s}
                                  </div>
                                ))}

                                {block.natalInteractions.length > 0 && (
                                  <div className="pt-1.5 mt-1 border-t border-slate-200 space-y-1 text-[11px] text-slate-950">
                                    {block.natalInteractions.map((line, lIdx) => (
                                      <div key={`ni-${lIdx}`}>{line}</div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                          )}

                          {/* Cột 2: Năm Dương Lịch */}
                          <td
                            className={`py-1 px-1.5 border-r border-slate-400 text-center tabular-nums font-semibold ${
                              isCurrent ? "bg-amber-200 text-amber-950 font-extrabold" : "bg-white text-slate-900"
                            }`}
                          >
                            {row.year}
                          </td>

                          {/* Cột 3: Ghi chú Lưu Niên */}
                          <td className="p-0 border-r border-slate-400 text-center align-middle">
                            <div className="flex flex-col h-full">
                              {(row.lnTueVan || row.lnTkdxLabel) && (
                                <div className={`py-1 px-1.5 leading-tight text-[11.5px] ${lnNoteBg}`}>
                                  {row.lnTueVan && <div>tuế vận</div>}
                                  {row.lnTkdxLabel && <div>{row.lnTkdxLabel}</div>}
                                </div>
                              )}
                              {row.lnThdhLabel && (
                                <div className="py-0.5 px-1.5 bg-[#FDE047] text-slate-950 font-bold text-[11.5px] leading-tight">
                                  {row.lnThdhLabel}
                                </div>
                              )}
                              {row.lnTriads.map((tr, tIdx) => (
                                <div
                                  key={`lntr-${tIdx}`}
                                  className="py-0.5 px-1.5 bg-white text-[#B91C1C] font-semibold text-[11px] leading-tight"
                                >
                                  {tr}
                                </div>
                              ))}
                              {!row.lnTueVan &&
                                !row.lnTkdxLabel &&
                                !row.lnThdhLabel &&
                                row.lnTriads.length === 0 && <div className="py-1">&nbsp;</div>}
                            </div>
                          </td>

                          {/* Cột 4: Năm AL + Tuổi mụ (tại dòng đầu đại vận) */}
                          <td className="py-1 px-2 border-r border-slate-400 bg-white whitespace-nowrap">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-slate-900">{row.lnDisplay}</span>
                              {row.isFirstInDaYun && (
                                <span className="text-[11px] font-bold tabular-nums text-slate-600">
                                  {row.age}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Cột 5: Phân tích Hình · Xung · Phá của năm */}
                          <td className={`py-1 px-2.5 border-r border-slate-400 ${detailBg}`}>
                            {row.detailText || "\u00A0"}
                          </td>

                          {/* Cột 6: Tiểu Vận */}
                          <td className="py-1 px-2 border-r border-slate-400 bg-white whitespace-nowrap font-semibold text-slate-900">
                            {row.tvDisplay}
                          </td>

                          {/* Cột 7: Ghi chú Tiểu Vận */}
                          <td className="p-0 text-center align-middle bg-white">
                            <div className="flex flex-col h-full">
                              {row.tvTkdxLabel && (
                                <div className="py-1 px-1.5 bg-[#1D4ED8] text-white font-bold text-[11.5px] leading-tight">
                                  {row.tvTkdxLabel}
                                </div>
                              )}
                              {row.tvTueVan && (
                                <div className="py-0.5 px-1.5 bg-[#FDE047] text-slate-950 font-bold text-[11.5px] leading-tight">
                                  tuế vận
                                </div>
                              )}
                              {row.tvThdhLabel && (
                                <div className="py-0.5 px-1.5 bg-[#FDE047] text-slate-950 font-bold text-[11.5px] leading-tight">
                                  {row.tvThdhLabel}
                                </div>
                              )}
                              {row.tvTriads.map((tr, tIdx) => (
                                <div
                                  key={`tvtr-${tIdx}`}
                                  className="py-0.5 px-1.5 bg-white text-[#B91C1C] font-semibold text-[11px] leading-tight"
                                >
                                  {tr}
                                </div>
                              ))}
                              {!row.tvTkdxLabel &&
                                !row.tvTueVan &&
                                !row.tvThdhLabel &&
                                row.tvTriads.length === 0 && <div className="py-1">&nbsp;</div>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
