import React, { useState } from "react";
import { FileDown, FileSpreadsheet, Loader2 } from "lucide-react";
import { TraditionalTuTruData } from "../lib/traditionalTuTru";
import { exportTraditionalTuTruPdf } from "../lib/exportTraditionalPdf";
import { exportTraditionalTuTruExcel } from "../lib/exportTraditionalExcel";

interface TraditionalTuTruSheetProps {
  data: TraditionalTuTruData;
}

export const TraditionalTuTruSheet: React.FC<TraditionalTuTruSheetProps> = ({ data }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    if (isExporting || isExportingExcel) return;
    setIsExporting(true);
    setExportError(null);
    try {
      await exportTraditionalTuTruPdf(data);
    } catch (err) {
      console.error("PDF export failed:", err);
      setExportError("Không thể tạo file PDF lúc này. Vui lòng thử lại.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (isExportingExcel || isExporting) return;
    setIsExportingExcel(true);
    setExportError(null);
    try {
      await exportTraditionalTuTruExcel(data);
    } catch (err) {
      console.error("Excel export failed:", err);
      setExportError("Không thể tạo file Excel lúc này. Vui lòng thử lại.");
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <section className="mt-6 bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden text-slate-900 font-sans">
      {/* Thanh tác vụ đầu mục Dự Đoán Theo Tứ Trụ (luôn hiển thị rõ kể cả trên điện thoại) */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs sm:text-sm font-bold text-slate-800 tracking-wide uppercase">
          Bản Dự Đoán Tứ Trụ &amp; Đại Vận Chi Tiết
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {exportError && (
            <span className="text-xs font-medium text-red-600">{exportError}</span>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting || isExportingExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-wait"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xuất PDF...</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                <span>Tải file PDF</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={isExportingExcel || isExporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-wait"
          >
            {isExportingExcel ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xuất Excel...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4" />
                <span>Tải file Excel</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[780px] font-sans">
          {/* Tiêu đề chính */}
          <h2 className="text-center text-base sm:text-lg font-extrabold tracking-wide text-slate-900 mb-3">
            DỰ ĐOÁN THEO TỨ TRỤ
          </h2>

          {/* Khối thông tin đầu trang (3 cột chuẩn mẫu) */}
          <div className="grid grid-cols-12 gap-x-4 gap-y-1 text-[13px] leading-relaxed mb-3 text-slate-900">
            {/* Cột trái */}
            <div className="col-span-5 space-y-0.5">
              <div>
                <span className="text-slate-600">Họ và tên: </span>
                <span className="font-bold uppercase tracking-wide text-slate-950">
                  {data.personName}
                </span>
              </div>
              <div>
                <span className="text-slate-600">Ngày Sinh: </span>
                <span className="font-medium tabular-nums">{data.solarDateStr}</span>
              </div>
              <div className="pl-[68px]">
                <span className="font-medium tabular-nums">{data.lunarDateStr}</span>
              </div>
              <div className="flex flex-wrap gap-x-5 pt-0.5">
                <span>
                  <span className="text-slate-600">Mạng: </span>
                  <span className="font-semibold text-slate-950">{data.mangDisplay}</span>
                </span>
                <span>
                  <span className="text-slate-600">Thai nguyên: </span>
                  <span className="font-semibold text-slate-950">{data.thaiNguyenDisplay}</span>
                </span>
              </div>
            </div>

            {/* Cột giữa */}
            <div className="col-span-4 space-y-0.5 text-center">
              <div className="flex items-center justify-center gap-4">
                <span className="font-bold text-slate-950">{data.genderLabel}</span>
                <span>
                  <span className="text-slate-600">NHNA: </span>
                  <span className="font-medium">{data.nhna}</span>
                </span>
              </div>
              <div className="flex items-center justify-center gap-4">
                <span>(Tháng {data.monthTkNum} TK)</span>
                <span>
                  <span className="text-slate-600">Cung Sanh: </span>
                  <span className="font-medium">{data.cungSanh}</span>
                </span>
              </div>
              <div>
                <span className="text-slate-600">Cung Phi / Cưới: </span>
                <span className="font-medium">{data.cungPhi}</span>
              </div>
              <div className="font-medium tabular-nums">{data.luckStartSummary}</div>
            </div>

            {/* Cột phải */}
            <div className="col-span-3 space-y-0.5 text-center">
              <div className="font-bold text-slate-950">
                {data.menhStrength}, {data.cachCuc}
              </div>
              <div>
                <span className="text-slate-600">Dụng thần: </span>
                <span className="font-semibold text-slate-900">{data.dungThan}</span>
              </div>
              <div>
                <span className="text-slate-600">Kỵ thần: </span>
                <span className="font-semibold text-slate-900">{data.kyThan}</span>
              </div>
            </div>
          </div>

          {/* Bảng LẬP TỨ TRỤ THEO NĂM - THÁNG - NGÀY - GIỜ */}
          <table className="w-full table-fixed border-collapse border-2 border-slate-900 text-center text-[13px]">
            <thead>
              <tr className="border-b-2 border-slate-900 bg-slate-50">
                <th
                  colSpan={12}
                  className="py-1.5 font-bold tracking-wider text-slate-900 text-[13px]"
                >
                  LẬP TỨ TRỤ THEO NĂM - THÁNG - NGÀY - GIỜ
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Hàng 1: Can Chi (Mã hành Nạp Âm) + Vòng Trường Sinh của Nhật Chủ */}
              <tr className="border-b border-slate-700 bg-slate-50/40">
                {data.pillars.map((p, idx) => (
                  <React.Fragment key={`r1-${idx}`}>
                    <td
                      colSpan={2}
                      className={`py-1.5 px-1 font-bold text-slate-950 border-r border-slate-700 ${
                        idx > 0 ? "border-l-2 border-l-slate-900" : ""
                      }`}
                    >
                      {p.ganZhiUpper}
                      {p.naYinCode ? ` (${p.naYinCode})` : ""}
                    </td>
                    <td className="py-1.5 px-1 font-semibold text-slate-800 border-r border-slate-700">
                      {p.dayMasterAtZhi}
                    </td>
                  </React.Fragment>
                ))}
              </tr>

              {/* Hàng 2: Chủ Tinh (Thập Thần) + Tự Tọa (Can trụ tại Chi Ngày) */}
              <tr className="border-b border-slate-700">
                {data.pillars.map((p, idx) => (
                  <React.Fragment key={`r2-${idx}`}>
                    <td
                      colSpan={2}
                      className={`py-1.5 px-1 font-semibold text-slate-900 border-r border-slate-700 ${
                        idx > 0 ? "border-l-2 border-l-slate-900" : ""
                      }`}
                    >
                      {p.chuTinh || "\u00A0"}
                    </td>
                    <td className="py-1.5 px-1 font-semibold text-slate-800 border-r border-slate-700">
                      {p.ganAtDayZhi}
                    </td>
                  </React.Fragment>
                ))}
              </tr>

              {/* Hàng 3: Tàng Can (3 ô con mỗi trụ) */}
              <tr className="border-b border-slate-700">
                {data.pillars.map((p, idx) => (
                  <React.Fragment key={`r3-${idx}`}>
                    {[0, 1, 2].map((slot) => (
                      <td
                        key={`r3-${idx}-${slot}`}
                        className={`py-1 px-0.5 font-semibold text-slate-900 border-r border-slate-700 ${
                          idx > 0 && slot === 0 ? "border-l-2 border-l-slate-900" : ""
                        }`}
                      >
                        {p.hiddenStems[slot]?.gan || "\u00A0"}
                      </td>
                    ))}
                  </React.Fragment>
                ))}
              </tr>

              {/* Hàng 4: Thập Thần của Tàng Can */}
              <tr className="border-b border-slate-700">
                {data.pillars.map((p, idx) => (
                  <React.Fragment key={`r4-${idx}`}>
                    {[0, 1, 2].map((slot) => (
                      <td
                        key={`r4-${idx}-${slot}`}
                        className={`py-1 px-0.5 font-medium text-slate-800 border-r border-slate-700 ${
                          idx > 0 && slot === 0 ? "border-l-2 border-l-slate-900" : ""
                        }`}
                      >
                        {p.hiddenStems[slot]?.shortThapThan || "\u00A0"}
                      </td>
                    ))}
                  </React.Fragment>
                ))}
              </tr>

              {/* Hàng 5: Trường Sinh của Tàng Can tại Chi Ngày */}
              <tr className="border-b-2 border-slate-900">
                {data.pillars.map((p, idx) => (
                  <React.Fragment key={`r5-${idx}`}>
                    {[0, 1, 2].map((slot) => (
                      <td
                        key={`r5-${idx}-${slot}`}
                        className={`py-1 px-0.5 font-medium text-slate-700 border-r border-slate-700 ${
                          idx > 0 && slot === 0 ? "border-l-2 border-l-slate-900" : ""
                        }`}
                      >
                        {p.hiddenStems[slot]?.stageAtDayZhi || "\u00A0"}
                      </td>
                    ))}
                  </React.Fragment>
                ))}
              </tr>

              {/* Hàng 6: Thần Sát hàng 1 (Cát Thần) */}
              <tr className="border-b border-slate-700">
                {data.pillars.map((p, idx) => (
                  <td
                    key={`r6-${idx}`}
                    colSpan={3}
                    className={`py-1.5 px-2 font-semibold text-slate-900 leading-snug align-middle ${
                      idx > 0 ? "border-l-2 border-l-slate-900" : ""
                    }`}
                  >
                    {p.catThan.length > 0 ? p.catThan.join(", ") : "\u00A0"}
                  </td>
                ))}
              </tr>

              {/* Hàng 7: Thần Sát hàng 2 */}
              <tr>
                {data.pillars.map((p, idx) => (
                  <td
                    key={`r7-${idx}`}
                    colSpan={3}
                    className={`py-1.5 px-2 font-semibold text-slate-900 leading-snug align-middle ${
                      idx > 0 ? "border-l-2 border-l-slate-900" : ""
                    }`}
                  >
                    {p.khacThan.length > 0 ? p.khacThan.join(", ") : "\u00A0"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          {/* Khối TKĐX & THĐH ngay dưới 4 trụ */}
          <div className="mt-2 text-[13px] leading-snug">
            <div className="grid grid-cols-12 items-start">
              <div className="col-span-1 font-bold text-slate-900">TKĐX</div>
              <div className="col-span-11 grid grid-cols-4 text-center font-medium text-slate-800">
                {data.pillars.map((p, idx) => (
                  <div key={`tkdx-${idx}`} className="flex flex-col">
                    <span>{p.tkdxPair[0]}</span>
                    <span>{p.tkdxPair[1]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-12 items-center mt-1">
              <div className="col-span-1 font-bold text-slate-900">THĐH</div>
              <div className="col-span-11 grid grid-cols-4 text-center font-medium text-slate-800">
                {data.pillars.map((p, idx) => (
                  <div key={`thdh-${idx}`}>{p.thdh}</div>
                ))}
              </div>
            </div>
          </div>

          {/* Khối ĐẠI VẬN (2 hàng x 5 cột = 10 ô) */}
          <div className="mt-5">
            <div className="flex flex-wrap items-baseline gap-5 mb-2 text-[13px]">
              <span className="font-extrabold tracking-wide text-slate-950 pl-2">ĐẠI VẬN</span>
              <span className="font-semibold text-slate-800">{data.luckStartDateStr}</span>
            </div>

            <div className="grid grid-cols-5 gap-x-4 gap-y-3.5 text-center text-[12.5px]">
              {data.daYunBlocks.map((block) => (
                <div key={`dv-card-${block.index}`} className="flex flex-col items-center">
                  {/* Thanh năm hồng phấn chuẩn mẫu */}
                  <div className="w-full py-1 px-2 bg-[#E5B8B7] text-slate-950 font-bold tabular-nums text-[12.5px] rounded-t-sm">
                    {block.startYear} - {block.endYear}
                  </div>

                  {/* Tuổi & Can Chi */}
                  <div className="mt-1 font-bold text-slate-950 tabular-nums">
                    {block.startAge === block.endAge
                      ? `(${block.startAge})`
                      : `(${block.startAge}-${block.endAge})`}{" "}
                    {block.ganZhiDisplay}
                  </div>

                  {/* Thập Thần */}
                  <div className="text-slate-800 font-medium">{block.thapThan}</div>

                  {/* Thần Sát của Đại Vận */}
                  {block.stars.length > 0 && (
                    <div className="text-slate-700 text-[12px] leading-snug">
                      {block.stars.join(", ")}
                    </div>
                  )}

                  {/* Nhãn nổi bật TKĐX (xanh dương) & THĐH (vàng) */}
                  {block.tkdxLabel && (
                    <div className="w-full mt-1 py-0.5 px-1.5 bg-[#3B82F6] text-white font-bold text-[12px] rounded-xs">
                      {block.tkdxLabel}
                    </div>
                  )}
                  {block.thdhLabel && (
                    <div className="w-full mt-1 py-0.5 px-1.5 bg-[#FDE047] text-slate-950 font-bold text-[12px] rounded-xs">
                      {block.thdhLabel}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Cảnh báo tự động dưới cùng */}
          {data.warnings.length > 0 && (
            <div className="mt-5 pt-3 border-t border-slate-200 space-y-1 text-[13px] font-semibold text-slate-900 leading-relaxed">
              {data.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
              <p className="text-slate-700">
                Vào những năm tháng ngày giờ trên, có thể xảy ra bất lợi cho mình hoặc người thân.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
