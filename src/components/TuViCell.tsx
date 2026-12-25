import React from 'react';
import { getStarBrightness } from '../lib/tuviLogic';

interface TuViCellProps {
  label: string;
  isThan: boolean;
  zodiac: string;
  canChi: string;
  trangSinh: string;
  daiHan: number;
  tieuHanChi?: string;
  nguyetHan?: string;
  luuDaiHanAges?: number[];
  viewingAge?: number;
  chinhTinh: string[];
  phuTinh: string[];
  tuanTriet: string[];
  index: number;
  options?: {
    showPhuTinh: boolean;
    showThienHinh: boolean;
    showLuuTieuVan: boolean;
    showLuuNienKhac: boolean;
    showCungTieuVan: boolean;
    showLuuTuHoa: boolean;
    showLuuDaiVan: boolean;
    showCungDaiVan: boolean;
  };
  isCungDaiVan?: boolean;
  isCungTieuVan?: boolean;
  isLuuDaiVan?: boolean;
}

export const TuViCell: React.FC<TuViCellProps> = ({
  label,
  isThan,
  zodiac,
  canChi,
  trangSinh,
  daiHan,
  tieuHanChi,
  nguyetHan,
  chinhTinh,
  phuTinh,
  tuanTriet,
  index,
  options,
  isCungDaiVan,
  isCungTieuVan,
  isLuuDaiVan,
}) => {
  const ttSet = Array.from(new Set(tuanTriet));
  const ttDisplay = ttSet.join(' - ');

  const visiblePhuTinh = phuTinh.filter(star => {
    if (!options) return true;

    if (!options.showThienHinh && star === 'Thiên Hình') return false;

    if (!options.showLuuTieuVan && ['Lưu Lộc Tồn', 'Lưu Kình Dương', 'Lưu Đà La'].includes(star)) return false;

    if (!options.showLuuTuHoa && star.startsWith('Lưu Hóa')) return false;

    if (
      !options.showLuuNienKhac &&
      ['Lưu Thái Tuế', 'Lưu Tang Môn', 'Lưu Bạch Hổ', 'Lưu Thiên Khốc', 'Lưu Thiên Hư', 'Lưu Thiên Mã', 'Lưu Thiên Khôi', 'Lưu Thiên Việt'].includes(star)
    ) {
      return false;
    }

    if (!options.showPhuTinh) {
      const alwaysVisibleStars = [
        'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ',
        'Tả Phụ', 'Tả Phù', 'Hữu Bật',
        'Thiên Khôi', 'Thiên Việt',
        'Văn Xương', 'Văn Khúc',
        'Kình Dương', 'Đà La',
        'Hỏa Tinh', 'Linh Tinh',
        'Địa Không', 'Địa Kiếp',
        'Lộc Tồn', 'Thiên Mã',
        'Thiên Hình'
      ];
      if (!alwaysVisibleStars.includes(star) && !star.startsWith('Lưu ')) {
        return false;
      }
    }

    return true;
  });

  // Màu Ngũ Hành chuẩn Tử Vi Đẩu Số
  const getStarColor = (star: string) => {
    const cleanStar = star.replace(/^Lưu\s+/, '');
    // Hỏa: Đỏ
    if ([
      'Thái Dương', 'Liêm Trinh', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp',
      'Thiên Khôi', 'Thiên Việt', 'Thiên Mã', 'Thiên Hình',
      'Kiếp Sát', 'Quan Phù', 'Tử Phù', 'Bệnh Phù', 'Điếu Khách', 'Phục Binh',
      'Phi Liêm', 'Quan Phủ', 'Thiên Không', 'Thiên Giải', 'Thiên Đức', 'Nguyệt Đức',
      'Thiên Sát', 'Thiên Nguyệt', 'Phá Toái', 'Thiên Quan', 'Thái Tuế', 'Tuế Phá',
      'Thiếu Dương', 'Hỷ Thần', 'Đẩu Quân'
    ].includes(cleanStar)) return 'text-red-600';
    // Thủy: Đen
    if ([
      'Thiên Đồng', 'Thái Âm', 'Cự Môn', 'Thiên Tướng', 'Phá Quân', 'Hóa Kỵ',
      'Văn Khúc', 'Thiên Diêu', 'Thiên Riêu', 'Thiên Hỷ', 'Thiên Y', 'Hồng Loan',
      'Lưu Hà', 'Thiên Hư', 'Đại Hao', 'Tiểu Hao', 'Thiên Sứ', 'Thanh Long',
      'Long Trì', 'Bác Sĩ', 'Âm Sát', 'Thiếu Âm', 'Long Đức', 'Tam Thai', 'Bát Tọa',
      'Hữu Bật', 'Thiên Quý'
    ].includes(cleanStar)) return 'text-slate-900';
    // Thổ: Vàng (Amber)
    if ([
      'Tử Vi', 'Thiên Phủ', 'Lộc Tồn', 'Tả Phụ', 'Tả Phù', 'Thiên Phúc',
      'Quốc Ấn', 'Thai Phụ', 'Phong Cáo', 'Thiên Tài', 'Thiên Thọ',
      'Thiên Thương', 'Thiên Trù', 'Địa Giải', 'Phúc Đức', 'Thiên Vu',
      'Thiên La', 'Địa Võng', 'Cô Thần', 'Quả Tú'
    ].includes(cleanStar)) return 'text-amber-600';
    // Kim: Xám (Slate)
    if ([
      'Vũ Khúc', 'Thất Sát', 'Kình Dương', 'Đà La', 'Văn Xương', 'Bạch Hổ',
      'Phượng Các', 'Hoa Cái', 'Thiên Khốc', 'Tấu Thư'
    ].includes(cleanStar)) return 'text-slate-500';
    // Mộc: Xanh lá (Green)
    if ([
      'Thiên Cơ', 'Thiên Lương', 'Tham Lang', 'Hóa Lộc', 'Hóa Khoa', 'Hóa Quyền',
      'Đào Hoa', 'Tang Môn', 'Giải Thần', 'Đường Phù', 'Tướng Quân', 'Ân Quang',
      'Lực Sĩ', 'Trực Phù'
    ].includes(cleanStar)) return 'text-green-600';

    return 'text-slate-700';
  };

  // Đầy đủ Cát Tinh bên cột trái (bao gồm Thiên Giải, Địa Giải, Thiên Đức, Nguyệt Đức, Thiên Vu, Lưu Khôi/Việt)
  const goodStarsFull = [
    'Lộc Tồn', 'Thiên Khôi', 'Thiên Việt', 'Tả Phụ', 'Tả Phù', 'Hữu Bật',
    'Văn Xương', 'Văn Khúc', 'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa',
    'Ân Quang', 'Thiên Quý', 'Long Trì', 'Phượng Các', 'Thiên Quan', 'Thiên Phúc',
    'Đường Phù', 'Quốc Ấn', 'Thai Phụ', 'Phong Cáo', 'Tam Thai', 'Bát Tọa',
    'Hồng Loan', 'Thiên Hỷ', 'Đào Hoa', 'Hoa Cái', 'Thiên Mã',
    'Giải Thần', 'Thiên Giải', 'Địa Giải', 'Thiên Đức', 'Nguyệt Đức',
    'Thanh Long', 'Thiếu Dương', 'Thiếu Âm', 'Long Đức', 'Phúc Đức',
    'Hỷ Thần', 'Thiên Trù', 'Thiên Tài', 'Thiên Thọ', 'Bác Sĩ',
    'Tấu Thư', 'Thiên Y', 'Thiên Vu', 'Tướng Quân'
  ];

  const goodPhuTinh = visiblePhuTinh.filter(s => goodStarsFull.includes(s.replace(/^Lưu\s+/, '')));
  const badPhuTinh = visiblePhuTinh.filter(s => !goodStarsFull.includes(s.replace(/^Lưu\s+/, '')));

  return (
    <div className="w-full h-full bg-[#fdfdf7] relative p-1.5 sm:p-2 flex flex-col justify-between group hover:bg-amber-50 transition-colors font-serif overflow-hidden border border-amber-100/20">
      <div className="flex flex-col gap-0.5">
        {/* Top Corners */}
        <div className="flex items-center gap-1 z-10 w-full justify-between">
          <span className="text-[13.5px] md:text-[15px] font-bold text-slate-800 tracking-wider flex-shrink-0">
            {canChi || zodiac}
          </span>
          {daiHan > 0 && (
            <span className="text-[11.5px] md:text-[12.5px] font-black text-rose-800 bg-rose-50 px-1 py-0.5 rounded flex-shrink-0 border border-rose-100">
              {daiHan}
            </span>
          )}
        </div>

        {/* Tuần Triệt Row */}
        <div className="w-full flex justify-center items-center mt-0 z-10">
          {ttDisplay && (
            <span className="text-[12px] md:text-[14px] font-black text-white bg-slate-800 px-1.5 py-[1px] rounded-sm uppercase tracking-widest shadow-md">
              {ttDisplay}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col flex-1 justify-start pt-0.5 pb-0.5 overflow-hidden">
        {/* Major Stars (Chính tinh) */}
        <div className="flex flex-col items-center gap-0 mb-1 z-10">
          {chinhTinh.map((star, idx) => {
            const brightness = getStarBrightness(star, index);
            return (
              <span key={idx} className={`text-[15.5px] md:text-[17.5px] font-black uppercase tracking-wide text-center leading-[1.15] drop-shadow-md ${getStarColor(star)}`}>
                {star}
                {brightness && (
                  <span className="text-[13px] md:text-[14px] font-bold normal-case ml-0.5 opacity-90">
                    {brightness}
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {/* Minor Stars (Phụ tinh) - 2 Columns */}
        <div className="grid grid-cols-2 gap-x-1 gap-y-0 text-[12.5px] md:text-[13.5px] z-10 w-full overflow-hidden content-start">
          <div className="flex flex-col items-start gap-y-[1px] content-start min-w-0">
            {goodPhuTinh.map((star, idx) => {
              const brightness = getStarBrightness(star, index);
              return (
                <span key={idx} className={`leading-[1.12] truncate w-full font-semibold ${getStarColor(star)}`} title={brightness ? `${star} ${brightness}` : star}>
                  {star}
                  {brightness && (
                    <span className="text-[11px] font-bold normal-case ml-0.5 opacity-80">
                      {brightness}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          <div className="flex flex-col items-start gap-y-[1px] content-start min-w-0">
            {badPhuTinh.map((star, idx) => {
              const brightness = getStarBrightness(star, index);
              return (
                <span key={idx} className={`leading-[1.12] truncate w-full font-semibold ${getStarColor(star)}`} title={brightness ? `${star} ${brightness}` : star}>
                  {star}
                  {brightness && (
                    <span className="text-[11px] font-bold normal-case ml-0.5 opacity-80">
                      {brightness}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer Area with inline Label, Tiểu Hạn & Nguyệt Hạn */}
      <div className="mt-auto flex flex-col pt-0.5 z-20 w-full bg-white/98 shadow-[-2px_-4px_8px_rgba(0,0,0,0.02)] rounded-t-lg">
        <div className="flex items-center justify-between gap-1 px-0.5">
          <span className="text-[9.5px] md:text-[10.5px] font-bold text-amber-800/80 uppercase min-w-[24px] text-left">
            {tieuHanChi || ''}
          </span>
          <div className="text-[13px] md:text-[14px] font-black uppercase tracking-[0.05em] text-center truncate text-black">
            {label}
          </div>
          <span className="text-[9.5px] md:text-[10.5px] font-bold text-indigo-700/85 min-w-[24px] text-right font-sans">
            {nguyetHan || ''}
          </span>
        </div>

        <div className="flex items-center justify-between w-full relative z-10 px-0.5">
          <div className="flex items-center min-w-[20px]">
            {isThan && (
              <span className="text-[9.5px] md:text-[10.5px] font-black text-blue-700 bg-blue-50 border border-blue-200 px-1 py-[0.5px] rounded shadow-none leading-none">
                THÂN
              </span>
            )}
          </div>

          {trangSinh && (
            <span className="text-[11.5px] md:text-[12.5px] font-black text-slate-700 tracking-wider">
              {trangSinh}
            </span>
          )}

          <div className="text-[10px] md:text-[11px] text-slate-400 font-bold uppercase min-w-[20px] text-right">
            {zodiac}
          </div>
        </div>
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[40%] text-[55px] md:text-[65px] font-black text-slate-100 opacity-20 select-none uppercase z-0 pointer-events-none">
        {zodiac}
      </div>

      {options?.showCungDaiVan && isCungDaiVan && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[150%] text-[13px] font-black text-rose-500/80 uppercase z-0 pointer-events-none whitespace-nowrap rotate-[-15deg]">
          ĐẠI VẬN
        </div>
      )}
      {options?.showCungTieuVan && isCungTieuVan && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[100%] text-[12px] font-black text-amber-500/80 uppercase z-0 pointer-events-none whitespace-nowrap rotate-[15deg]">
          TIỂU VẬN
        </div>
      )}
      {options?.showLuuDaiVan && isLuuDaiVan && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-0 text-[12px] font-black text-blue-500/80 uppercase z-0 pointer-events-none whitespace-nowrap">
          LƯU ĐẠI VẬN
        </div>
      )}
    </div>
  );
};

export default TuViCell;