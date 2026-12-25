import { Solar } from 'lunar-javascript';

export const CN_GANS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const VI_GANS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;

export const CN_ZHIS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export const VI_ZHIS = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;

// 12 Tiết lệnh (Jie) chuẩn dùng để định Tháng Bát Tự và tính Khởi Đại Vận (không dùng 12 Trung Khí)
const JIE_NAME_VI: Record<string, string> = {
  立春: 'Lập Xuân',
  LI_CHUN: 'Lập Xuân',
  惊蛰: 'Kinh Trập',
  JING_ZHE: 'Kinh Trập',
  清明: 'Thanh Minh',
  立夏: 'Lập Hạ',
  芒种: 'Mang Chủng',
  小暑: 'Tiểu Thử',
  立秋: 'Lập Thu',
  白露: 'Bạch Lộ',
  寒露: 'Hàn Lộ',
  立冬: 'Lập Đông',
  大雪: 'Đại Tuyết',
  DA_XUE: 'Đại Tuyết',
  小寒: 'Tiểu Hàn',
  XIAO_HAN: 'Tiểu Hàn',
};

export interface BaziDaiVanItem {
  index: number; // 1..10
  gan: string; // Can tiếng Việt (Giáp..Quý)
  zhi: string; // Chi tiếng Việt (Tý..Hợi)
  canChi: string; // Ví dụ: "Nhâm Dần"
  startYear: number;
  startMonth: number;
  startDay: number;
  startDateFormatted: string; // DD/MM/YYYY
  endYear: number;
  startAge: number; // Tuổi mụ chuẩn theo Năm Bát Tự (= startYear - baziBirthYear + 1)
  endAge: number;
}

export interface BaziDaiVanStartInfo {
  isForward: boolean;
  yearGan: string;
  yearZhi: string;
  monthGan: string;
  monthZhi: string;
  jieQiKey: string;
  jieQiNameVi: string;
  jieQiDateVn: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
  };
  totalDiffMinutes: number;
  diffDays: number;
  diffHours: number;
  diffMinutes: number;
  offsetYears: number;
  offsetMonths: number;
  offsetDays: number;
  effectiveOffsetYears: number; // Số năm cộng thực tế sau khi áp dụng quy tắc trừ 1 năm của repo Linh
  firstGiaoVanDate: Date; // Ngày giao vận lịch dương chính xác (sau khi trừ 1 năm và cộng vào ngày sinh gốc)
  giaoVanDateFormatted: string; // DD/MM/YYYY
  giaoVanNote: string; // Chuỗi ghi chú khởi vận chuẩn theo repo Linh
  startYearLastDigit: number; // Đuôi năm bắt đầu các Đại Vận (0..9)
  startYear: number; // Năm Dương lịch bắt đầu Đại Vận 1 (= firstGiaoVanDate.getFullYear())
  startMonth: number;
  startDay: number;
  baziBirthYear: number; // Năm Bát Tự (theo ranh giới giờ Lập Xuân)
  birthYear: number; // Alias đồng bộ của baziBirthYear
  startAge: number; // Tuổi mụ vào Đại Vận 1 (= startYear - baziBirthYear + 1)
  daYunList: BaziDaiVanItem[]; // Đủ 10 Đại Vận chuẩn xác kèm ngày/tháng/năm giao vận
}

/**
 * Cộng trực tiếp (offsetYears, offsetMonths, offsetDays) theo lịch dương vào ngày sinh gốc
 * để ra firstGiaoVanDate, có clamp ngày cuối tháng để tránh tràn tháng 2 / tháng 30 ngày.
 */
export function addBaziOffsetSafe(
  birth: { year: number; month: number; day: number },
  offsetYears: number,
  offsetMonths: number,
  offsetDays: number
): { year: number; month: number; day: number; date: Date } {
  const totalMonths = (birth.year + offsetYears) * 12 + (birth.month - 1) + offsetMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1; // 1..12
  const maxDayOfMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const clampedDay = Math.min(birth.day, maxDayOfMonth);

  const baseMs = Date.UTC(targetYear, targetMonth - 1, clampedDay, 0, 0, 0);
  const finalDt = new Date(baseMs + offsetDays * 86400000);

  const year = finalDt.getUTCFullYear();
  const month = finalDt.getUTCMonth() + 1;
  const day = finalDt.getUTCDate();

  return {
    year,
    month,
    day,
    date: new Date(year, month - 1, day),
  };
}

/**
 * Quy đổi khoảng cách phút tới Tiết Lệnh sang (offsetYears, offsetMonths, offsetDays)
 * theo chuẩn tỷ lệ 1:120:
 * - 4320 phút (3 ngày) = 1 năm
 * - 360 phút (6 giờ)   = 1 tháng
 * - 12 phút            = 1 ngày (làm tròn Math.round; tự cộng dồn >= 30 ngày -> tháng, >= 12 tháng -> năm)
 */
export function convertDiffMinutesToBaziOffset(totalDiffMinutes: number): {
  offsetYears: number;
  offsetMonths: number;
  offsetDays: number;
} {
  const safeMinutes = Math.max(0, Math.round(totalDiffMinutes));
  let offsetYears = Math.floor(safeMinutes / 4320);
  const remAfterYears = safeMinutes % 4320;
  let offsetMonths = Math.floor(remAfterYears / 360);
  const remAfterMonths = remAfterYears % 360;
  let offsetDays = Math.round(remAfterMonths / 12);

  if (offsetDays >= 30) {
    offsetMonths += Math.floor(offsetDays / 30);
    offsetDays = offsetDays % 30;
  }
  if (offsetMonths >= 12) {
    offsetYears += Math.floor(offsetMonths / 12);
    offsetMonths = offsetMonths % 12;
  }

  return { offsetYears, offsetMonths, offsetDays };
}

/**
 * Lấy trụ Năm, trụ Tháng Bát Tự và Năm Bát Tự (theo ranh giới giờ Lập Xuân, không theo 1/1 dương lịch)
 * chuẩn giờ Việt Nam (UTC+7).
 */
export function getBaziYearMonthUtc7(solarBirth: any): {
  yearGan: string;
  yearZhi: string;
  monthGan: string;
  monthZhi: string;
  yearGanIdx: number;
  yearZhiIdx: number;
  monthGanIdx: number;
  monthZhiIdx: number;
  baziBirthYear: number;
} {
  // Đổi thời điểm sinh (giờ VN UTC+7) sang cùng thời khắc tại Bắc Kinh (UTC+8) để so khớp chính xác mốc Tiết Khí của lunar-javascript
  const solarUtc8 = Solar.fromYmdHms(
    solarBirth.getYear(),
    solarBirth.getMonth(),
    solarBirth.getDay(),
    solarBirth.getHour(),
    solarBirth.getMinute(),
    solarBirth.getSecond()
  ).nextHour(1);

  const ecUtc8 = solarUtc8.getLunar().getEightChar();
  const yGanCn = ecUtc8.getYearGan();
  const yZhiCn = ecUtc8.getYearZhi();
  const mGanCn = ecUtc8.getMonthGan();
  const mZhiCn = ecUtc8.getMonthZhi();

  const yearGanIdx = Math.max(0, CN_GANS.indexOf(yGanCn as (typeof CN_GANS)[number]));
  const yearZhiIdx = Math.max(0, CN_ZHIS.indexOf(yZhiCn as (typeof CN_ZHIS)[number]));
  const monthGanIdx = Math.max(0, CN_GANS.indexOf(mGanCn as (typeof CN_GANS)[number]));
  const monthZhiIdx = Math.max(0, CN_ZHIS.indexOf(mZhiCn as (typeof CN_ZHIS)[number]));

  // Xác định chính xác Năm Bát Tự (theo mốc giờ Lập Xuân): đối khớp Can Chi trụ Năm với [solarYear, solarYear - 1, solarYear + 1]
  const solarYear = solarBirth.getYear();
  let baziBirthYear = solarYear;
  for (const cand of [solarYear, solarYear - 1, solarYear + 1]) {
    const gCand = (((cand - 4) % 10) + 10) % 10;
    const zCand = (((cand - 4) % 12) + 12) % 12;
    if (gCand === yearGanIdx && zCand === yearZhiIdx) {
      baziBirthYear = cand;
      break;
    }
  }

  return {
    yearGan: VI_GANS[yearGanIdx],
    yearZhi: VI_ZHIS[yearZhiIdx],
    monthGan: VI_GANS[monthGanIdx],
    monthZhi: VI_ZHIS[monthZhiIdx],
    yearGanIdx,
    yearZhiIdx,
    monthGanIdx,
    monthZhiIdx,
    baziBirthYear,
  };
}

/**
 * Tính toán Khởi Đại Vận (Giao Vận) và danh sách 10 Đại Vận theo đúng thuật toán
 * `calculateExactGiaoVan` từ repo `hongquangnguyen1959-source/Linh`:
 * 1. Chiều đi dựa trên Thiên Can Năm Bát Tự & Giới tính:
 *    - Dương Nam, Âm Nữ => Thuận (tới Tiết Lệnh kế tiếp).
 *    - Âm Nam, Dương Nữ => Nghịch (lùi về Tiết Lệnh gần nhất trước đó).
 * 2. Đồng bộ giờ sinh VN (UTC+7) sang múi giờ chuẩn của lunar-javascript (UTC+8: +1 giờ),
 *    chỉ dùng 12 Tiết Lệnh (`getNextJie(false)` / `getPrevJie(false)`), bỏ qua 12 Trung Khí.
 * 3. Quy đổi tỷ lệ 1:120: 4320p (3 ngày) = 1 năm, 360p (6 giờ) = 1 tháng, 12p = 1 ngày
 *    (Math.round; cộng dồn >= 30 ngày -> tháng, >= 12 tháng -> năm).
 * 4. Áp dụng nguyên tắc trừ 1 năm khởi đại vận (effectiveOffsetYears = Math.max(0, offsetYears - 1)),
 *    cộng (effectiveOffsetYears, offsetMonths, offsetDays) vào ngày sinh dương lịch gốc (có clamp ngày cuối tháng).
 * 5. Năm bắt đầu ĐV 1 = firstGiaoVanDate.getFullYear(); Tuổi mụ = startYear - baziBirthYear + 1.
 */
export function calculateBaziDaiVanStart(
  lunar: any,
  gender: 'male' | 'female',
  daYunCount = 10
): BaziDaiVanStartInfo {
  const solarBirth = lunar.getSolar();
  const birth = {
    year: solarBirth.getYear(),
    month: solarBirth.getMonth(),
    day: solarBirth.getDay(),
    hour: solarBirth.getHour(),
    minute: solarBirth.getMinute(),
    second: solarBirth.getSecond(),
  };

  const ym = getBaziYearMonthUtc7(solarBirth);
  const isYangYear = ym.yearGanIdx % 2 === 0; // Giáp(0), Bính(2), Mậu(4), Canh(6), Nhâm(8)
  const isForward =
    (gender === 'male' && isYangYear) || (gender === 'female' && !isYangYear);

  // Đồng bộ giờ sinh VN (UTC+7) sang múi giờ chuẩn của lunar-javascript (UTC+8)
  const birthUtc7Ms = Date.UTC(
    birth.year,
    birth.month - 1,
    birth.day,
    birth.hour,
    birth.minute,
    birth.second
  );
  const birthUtc8Ms = birthUtc7Ms + 60 * 60 * 1000;
  const birthUtc8Date = new Date(birthUtc8Ms);
  const lunarUtc8 = Solar.fromYmdHms(
    birthUtc8Date.getUTCFullYear(),
    birthUtc8Date.getUTCMonth() + 1,
    birthUtc8Date.getUTCDate(),
    birthUtc8Date.getUTCHours(),
    birthUtc8Date.getUTCMinutes(),
    birthUtc8Date.getUTCSeconds()
  ).getLunar();

  // Chỉ sử dụng chính xác 12 Tiết Lệnh (Jie), tuyệt đối không lấy Trung Khí (Qi)
  const jieQi = isForward ? lunarUtc8.getNextJie(false) : lunarUtc8.getPrevJie(false);
  const jqSolar = jieQi.getSolar();
  const jqUtc8Ms = Date.UTC(
    jqSolar.getYear(),
    jqSolar.getMonth() - 1,
    jqSolar.getDay(),
    jqSolar.getHour(),
    jqSolar.getMinute(),
    jqSolar.getSecond()
  );
  const jqUtc7Date = new Date(jqUtc8Ms - 60 * 60 * 1000);
  const jieKey = jieQi.getName();
  const jieQiNameVi = JIE_NAME_VI[jieKey] || jieKey;

  const exactDiffMinutes = Math.abs(jqUtc8Ms - birthUtc8Ms) / (1000 * 60);
  const totalWholeMinutes = Math.floor(exactDiffMinutes);
  const diffDays = Math.floor(totalWholeMinutes / (24 * 60));
  const remMinAfterDays = totalWholeMinutes % (24 * 60);
  const diffHours = Math.floor(remMinAfterDays / 60);
  const diffMinutes = remMinAfterDays % 60;

  // Quy đổi tỷ lệ 1:120
  let offsetYears = Math.floor(exactDiffMinutes / 4320);
  const remAfterYears = exactDiffMinutes - offsetYears * 4320;
  let offsetMonths = Math.floor(remAfterYears / 360);
  const remAfterMonths = remAfterYears - offsetMonths * 360;
  let offsetDays = Math.round(remAfterMonths / 12);

  if (offsetDays >= 30) {
    offsetMonths += Math.floor(offsetDays / 30);
    offsetDays = offsetDays % 30;
  }
  if (offsetMonths >= 12) {
    offsetYears += Math.floor(offsetMonths / 12);
    offsetMonths = offsetMonths % 12;
  }

  // Nguyên tắc trừ 1 năm khởi đại vận theo repo Linh (clamp ngày cuối tháng để tránh tràn tháng 2 / tháng 30 ngày)
  const effectiveOffsetYears = Math.max(0, offsetYears - 1);
  const exactGiaoVan = addBaziOffsetSafe(birth, effectiveOffsetYears, offsetMonths, offsetDays);
  const firstGiaoVanDate = exactGiaoVan.date;
  const firstStartYear = exactGiaoVan.year;
  const firstStartMonth = exactGiaoVan.month;
  const firstStartDay = exactGiaoVan.day;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const giaoVanDateFormatted = `${pad2(firstStartDay)}/${pad2(firstStartMonth)}/${firstStartYear}`;

  const baziBirthYear = ym.baziBirthYear;
  const startAge = firstStartYear - baziBirthYear + 1;
  const startYearLastDigit = ((firstStartYear % 10) + 10) % 10;
  const deductNote = offsetYears >= 1 ? ' (trừ 1 năm)' : '';
  const giaoVanNote = `Khởi vận ${offsetYears} tuổi ${offsetMonths} tháng ${offsetDays} ngày${deductNote} — Giao vận vào ngày ${giaoVanDateFormatted} (các năm có đuôi số ${startYearLastDigit} vào tháng ${pad2(firstStartMonth)})`;

  // Sinh đủ 10 Đại Vận (i = 0..9) nối tiếp từ Trụ Tháng theo chiều Thuận (+1) hoặc Nghịch (-1)
  const step = isForward ? 1 : -1;
  const daYunList: BaziDaiVanItem[] = [];
  for (let i = 0; i < daYunCount; i++) {
    const gIdx = ((ym.monthGanIdx + step * (i + 1)) % 10 + 10) % 10;
    const zIdx = ((ym.monthZhiIdx + step * (i + 1)) % 12 + 12) % 12;
    const gan = VI_GANS[gIdx];
    const zhi = VI_ZHIS[zIdx];
    const sy = firstStartYear + i * 10;
    // Clamp ngày (tránh lỗi 29/02 ở năm không nhuận)
    const maxDayInMonth = new Date(Date.UTC(sy, firstStartMonth, 0)).getUTCDate();
    const sd = Math.min(firstStartDay, maxDayInMonth);
    const startDateFormatted = `${pad2(sd)}/${pad2(firstStartMonth)}/${sy}`;
    const sa = sy - baziBirthYear + 1;
    daYunList.push({
      index: i + 1,
      gan,
      zhi,
      canChi: `${gan} ${zhi}`,
      startYear: sy,
      startMonth: firstStartMonth,
      startDay: sd,
      startDateFormatted,
      endYear: sy + 9,
      startAge: sa,
      endAge: sa + 9,
    });
  }

  return {
    isForward,
    yearGan: ym.yearGan,
    yearZhi: ym.yearZhi,
    monthGan: ym.monthGan,
    monthZhi: ym.monthZhi,
    jieQiKey: jieKey,
    jieQiNameVi,
    jieQiDateVn: {
      year: jqUtc7Date.getUTCFullYear(),
      month: jqUtc7Date.getUTCMonth() + 1,
      day: jqUtc7Date.getUTCDate(),
      hour: jqUtc7Date.getUTCHours(),
      minute: jqUtc7Date.getUTCMinutes(),
    },
    totalDiffMinutes: exactDiffMinutes,
    diffDays,
    diffHours,
    diffMinutes,
    offsetYears,
    offsetMonths,
    offsetDays,
    effectiveOffsetYears,
    firstGiaoVanDate,
    giaoVanDateFormatted,
    giaoVanNote,
    startYearLastDigit,
    startYear: firstStartYear,
    startMonth: firstStartMonth,
    startDay: firstStartDay,
    baziBirthYear,
    birthYear: baziBirthYear,
    startAge,
    daYunList,
  };
}

