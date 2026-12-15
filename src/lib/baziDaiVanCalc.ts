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
  endYear: number;
  startAge: number; // Tuổi mụ đồng bộ theo năm sinh Dương lịch (năm sinh = 1 tuổi mụ)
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
  diffDays: number;
  diffHours: number;
  diffMinutes: number;
  offsetYears: number;
  offsetMonths: number;
  offsetDays: number;
  offsetHours: number;
  startYear: number;
  startMonth: number;
  startDay: number;
  startHour: number;
  birthYear: number;
  startAge: number; // Tuổi mụ vào Đại Vận 1 (= startYear - birthYear + 1)
  daYunList: BaziDaiVanItem[]; // Đủ 10 Đại Vận chuẩn xác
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
 * Lấy danh sách 12 Tiết lệnh (Jie) quanh năm sinh, đã hiệu chỉnh từ giờ Bắc Kinh (UTC+8)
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
 * Cộng khoảng thời gian khởi vận (năm, tháng, ngày, giờ) vào ngày giờ sinh Dương lịch
 * an toàn tuyệt đối: KHÔNG bị lỗi tràn tháng của Date.setMonth() khi sinh ngày 29, 30, 31.
 */
function addBaziOffsetSafe(
  birth: { year: number; month: number; day: number; hour: number; minute: number; second?: number },
  offsetYears: number,
  offsetMonths: number,
  offsetDays: number,
  offsetHours: number
): { year: number; month: number; day: number; hour: number } {
  const totalMonths = (birth.year + offsetYears) * 12 + (birth.month - 1) + offsetMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1; // 1..12
  const maxDayOfMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const clampedDay = Math.min(birth.day, maxDayOfMonth);

  const baseMs = Date.UTC(
    targetYear,
    targetMonth - 1,
    clampedDay,
    birth.hour,
    birth.minute,
    birth.second || 0
  );
  const finalDt = new Date(baseMs + offsetDays * 86400000 + offsetHours * 3600000);

  return {
    year: finalDt.getUTCFullYear(),
    month: finalDt.getUTCMonth() + 1,
    day: finalDt.getUTCDate(),
    hour: finalDt.getUTCHours(),
  };
}

/**
 * Lấy trụ Năm và trụ Tháng Bát Tự chuẩn giờ Việt Nam (UTC+7)
 * bằng cách đối chiếu thời điểm sinh UTC+7 (= UTC+8 + 1 giờ) với mốc giao Tiết Khí thiên văn.
 */
export function getBaziYearMonthUtc7(solarBirth: any): {
  yearGan: string;
  yearZhi: string;
  monthGan: string;
  monthZhi: string;
  yearGanIdx: number;
  monthGanIdx: number;
  monthZhiIdx: number;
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

  return {
    yearGan: VI_GANS[yearGanIdx],
    yearZhi: VI_ZHIS[yearZhiIdx],
    monthGan: VI_GANS[monthGanIdx],
    monthZhi: VI_ZHIS[monthZhiIdx],
    yearGanIdx,
    monthGanIdx,
    monthZhiIdx,
  };
}

/**
 * Tính toán chuẩn xác Tuổi Khởi Đại Vận và danh sách 10 Đại Vận theo cổ pháp Tứ Trụ (Tử Bình):
 * - Dương Nam / Âm Nữ: Thuận hành (đếm tới Tiết lệnh kế tiếp).
 * - Âm Nam / Dương Nữ: Nghịch hành (đếm lùi về Tiết lệnh liền trước).
 * - Mốc Tiết lệnh quy chuẩn theo giờ Việt Nam (UTC+7).
 * - Quy đổi chuẩn cổ pháp: 3 ngày = 1 năm (4320 phút), 1 ngày = 4 tháng (1440 phút -> 4 tháng, 1 tháng = 360 phút),
 *   1 giờ = 5 ngày (60 phút -> 5 ngày, 12 phút = 1 ngày), 1 phút = 2 giờ.
 * - Cộng ngày giao vận an toàn (không tràn tháng với ngày 29/30/31).
 * - Đồng bộ tuyệt đối tuổi mụ theo năm Dương lịch sinh (startAge = startYear - birthYear + 1).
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
  const totalMinutes = Math.round(diffMs / 60000);

  const diffDays = Math.floor(totalMinutes / 1440);
  const remMinAfterDays = totalMinutes % 1440;
  const diffHours = Math.floor(remMinAfterDays / 60);
  const diffMinutes = remMinAfterDays % 60;

  // Quy đổi chuẩn cổ pháp (chính xác từng phút):
  // 4320 phút (3 ngày) = 1 năm
  // 360 phút (6 giờ)   = 1 tháng
  // 12 phút            = 1 ngày
  // 1 phút             = 2 giờ
  const offsetYears = Math.floor(totalMinutes / 4320);
  const remAfterYears = totalMinutes % 4320;
  const offsetMonths = Math.floor(remAfterYears / 360);
  const remAfterMonths = remAfterYears % 360;
  const offsetDays = Math.floor(remAfterMonths / 12);
  const offsetHours = (remAfterMonths % 12) * 2;

  const startDate = addBaziOffsetSafe(
    birth,
    offsetYears,
    offsetMonths,
    offsetDays,
    offsetHours
  );

  const birthYear = birth.year;
  const startYear = startDate.year;
  const startAge = startYear - birthYear + 1;

  // Sinh đủ 10 Đại Vận nối tiếp từ Trụ Tháng theo chiều Thuận (+1) hoặc Nghịch (-1)
  const step = isForward ? 1 : -1;
  const daYunList: BaziDaiVanItem[] = [];
  for (let i = 1; i <= daYunCount; i++) {
    const gIdx = ((ym.monthGanIdx + step * i) % 10 + 10) % 10;
    const zIdx = ((ym.monthZhiIdx + step * i) % 12 + 12) % 12;
    const gan = VI_GANS[gIdx];
    const zhi = VI_ZHIS[zIdx];
    const sy = startYear + (i - 1) * 10;
    const sa = sy - birthYear + 1;
    daYunList.push({
      index: i,
      gan,
      zhi,
      canChi: `${gan} ${zhi}`,
      startYear: sy,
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
    diffDays,
    diffHours,
    diffMinutes,
    offsetYears,
    offsetMonths,
    offsetDays,
    offsetHours,
    startYear,
    startMonth: startDate.month,
    startDay: startDate.day,
    startHour: startDate.hour,
    birthYear,
    startAge,
    daYunList,
  };
}
