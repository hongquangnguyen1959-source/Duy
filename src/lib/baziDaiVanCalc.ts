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
  startAge: number; // Tuổi khởi vận (tuổi thực làm tròn lên từ khoảng thời gian sau sinh)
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
  firstGiaoVanDate: Date; // Ngày giao vận lịch dương chính xác (cộng trực tiếp năm-tháng-ngày)
  giaoVanDateFormatted: string; // DD/MM/YYYY
  startYearLastDigit: number; // Đuôi năm bắt đầu các Đại Vận (0..9)
  startYear: number; // Năm Dương lịch bắt đầu Đại Vận 1 (= firstGiaoVanDate.getFullYear())
  startMonth: number;
  startDay: number;
  baziBirthYear: number; // Năm Bát Tự (theo ranh giới giờ Lập Xuân)
  birthYear: number; // Alias đồng bộ của baziBirthYear
  startAge: number; // Tuổi khởi vận Đại Vận 1 (tuổi thực làm tròn lên từ offset năm-tháng-ngày sau sinh)
  daYunList: BaziDaiVanItem[]; // Đủ 10 Đại Vận chuẩn xác kèm ngày/tháng/năm giao vận
}

interface JieCandidate {
  key: string;
  nameVi: string;
  msUtc7: number;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/**
 * Lấy danh sách chính xác 12 Tiết Lệnh giao tháng (kinh độ Mặt Trời 15°, 45°, ..., 345°,
 * tuyệt đối không dùng 12 Trung Khí) quanh năm sinh, đã quy chuẩn từ giờ Bắc Kinh (UTC+8)
 * của lunar-javascript sang giờ Việt Nam (UTC+7: trừ đúng 1 giờ).
 */
function getAdjacentJieUtc7(
  birth: { year: number; month: number; day: number; hour: number; minute: number; second?: number },
  isForward: boolean
): JieCandidate {
  const birthMs = Date.UTC(
    birth.year,
    birth.month - 1,
    birth.day,
    birth.hour,
    birth.minute,
    birth.second || 0
  );

  const candidates: JieCandidate[] = [];
  const seenMs = new Set<number>();

  for (const probeY of [birth.year - 1, birth.year, birth.year + 1]) {
    const l = Solar.fromYmdHms(probeY, 6, 15, 12, 0, 0).getLunar();
    const table = l.getJieQiTable();
    for (const [key, solarVal] of Object.entries(table) as [string, any][]) {
      const nameVi = JIE_NAME_VI[key];
      if (!nameVi || !solarVal) continue;
      // lunar-javascript trả thời điểm Tiết Khí theo UTC+8 -> trừ 1 giờ để đổi sang giờ Việt Nam (UTC+7)
      const msUtc8 = Date.UTC(
        solarVal.getYear(),
        solarVal.getMonth() - 1,
        solarVal.getDay(),
        solarVal.getHour(),
        solarVal.getMinute(),
        solarVal.getSecond()
      );
      const msUtc7 = msUtc8 - 3600 * 1000;
      if (seenMs.has(msUtc7)) continue;
      seenMs.add(msUtc7);

      const dt = new Date(msUtc7);
      candidates.push({
        key,
        nameVi,
        msUtc7,
        year: dt.getUTCFullYear(),
        month: dt.getUTCMonth() + 1,
        day: dt.getUTCDate(),
        hour: dt.getUTCHours(),
        minute: dt.getUTCMinutes(),
      });
    }
  }

  candidates.sort((a, b) => a.msUtc7 - b.msUtc7);

  if (isForward) {
    const next = candidates.find((c) => c.msUtc7 >= birthMs);
    if (next) return next;
    return candidates[candidates.length - 1];
  } else {
    let prev = candidates[0];
    for (const c of candidates) {
      if (c.msUtc7 <= birthMs) {
        prev = c;
      } else {
        break;
      }
    }
    return prev;
  }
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
 * Tính toán chuẩn xác Khởi Đại Vận (Giao Vận) và danh sách 10 Đại Vận theo chuẩn thuật toán Tử Bình:
 * 1. Chiều đi dựa trên Thiên Can Năm Bát Tự (theo ranh giới giờ Lập Xuân) & Giới tính:
 *    - Dương Nam, Âm Nữ => Thuận (tới Tiết Lệnh kế tiếp).
 *    - Âm Nam, Dương Nữ => Nghịch (lùi về Tiết Lệnh gần nhất trước đó).
 * 2. Chỉ dùng 12 Tiết Lệnh giao tháng (15°..345°), khoảng cách chính xác đến đơn vị phút.
 * 3. Quy đổi tỷ lệ 1:120: 4320p = 1 năm, 360p = 1 tháng, 12p = 1 ngày (Math.round + tự động cộng dồn).
 * 4. Cộng trực tiếp (offsetYears, offsetMonths, offsetDays) vào ngày sinh gốc (có clamp ngày cuối tháng)
 *    để ra firstGiaoVanDate; ĐV thứ i (i = 0..9) bắt đầu vào startYear = firstGiaoVanDate.getFullYear() + i * 10;
 *    Tuổi khởi vận = tuổi thực làm tròn lên từ khoảng thời gian sau sinh (VD: 2 năm 3 tháng 4 ngày -> 3 tuổi).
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

  const jie = getAdjacentJieUtc7(birth, isForward);
  const birthMs = Date.UTC(
    birth.year,
    birth.month - 1,
    birth.day,
    birth.hour,
    birth.minute,
    birth.second
  );

  const diffMs = Math.abs(jie.msUtc7 - birthMs);
  const totalDiffMinutes = Math.round(diffMs / 60000);

  const diffDays = Math.floor(totalDiffMinutes / 1440);
  const remMinAfterDays = totalDiffMinutes % 1440;
  const diffHours = Math.floor(remMinAfterDays / 60);
  const diffMinutes = remMinAfterDays % 60;

  const { offsetYears, offsetMonths, offsetDays } =
    convertDiffMinutesToBaziOffset(totalDiffMinutes);

  // Cộng trực tiếp (offsetYears, offsetMonths, offsetDays) theo lịch dương vào ngày sinh gốc (có clamp ngày cuối tháng)
  const exactGiaoVan = addBaziOffsetSafe(birth, offsetYears, offsetMonths, offsetDays);
  const firstGiaoVanDate = exactGiaoVan.date;
  const firstStartYear = exactGiaoVan.year;
  const firstStartMonth = exactGiaoVan.month;
  const firstStartDay = exactGiaoVan.day;
  const giaoVanDateFormatted = `${String(firstStartDay).padStart(2, '0')}/${String(firstStartMonth).padStart(2, '0')}/${firstStartYear}`;

  const baziBirthYear = ym.baziBirthYear;
  // Tuổi khởi vận theo tuổi thực làm tròn lên từ thời gian sau sinh (VD: 2 năm 3 tháng 4 ngày -> khởi vận 3 tuổi)
  const startAge = Math.max(
    1,
    offsetYears + (offsetMonths > 0 || offsetDays > 0 ? 1 : 0)
  );
  const startYearLastDigit = ((firstStartYear % 10) + 10) % 10;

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
    const startDateFormatted = `${String(sd).padStart(2, '0')}/${String(firstStartMonth).padStart(2, '0')}/${sy}`;
    const sa = startAge + i * 10;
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
    jieQiKey: jie.key,
    jieQiNameVi: jie.nameVi,
    jieQiDateVn: {
      year: jie.year,
      month: jie.month,
      day: jie.day,
      hour: jie.hour,
      minute: jie.minute,
    },
    totalDiffMinutes,
    diffDays,
    diffHours,
    diffMinutes,
    offsetYears,
    offsetMonths,
    offsetDays,
    firstGiaoVanDate,
    giaoVanDateFormatted,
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

