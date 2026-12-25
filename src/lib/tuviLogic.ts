import {
  convertSolar2Lunar,
  jdFromDate,
  jdToDate,
} from '../components/TrachNhatLuc/data/lunarCalendar';

export const ZODIACS = ["Tí", "Sửu", "Dần", "Mão", "Thìn", "Tị", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
export const STEMS = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const mod10 = (n: number) => ((n % 10) + 10) % 10;

// Chuyển đổi Dương lịch -> Âm lịch chuẩn múi giờ Việt Nam (UTC+7)
export function solarToLunarVN(year: number, month: number, day: number) {
  const safeYear = Math.max(1800, Math.min(2150, year || 1990));
  const safeMonth = Math.max(1, Math.min(12, month || 1));
  const maxDay = new Date(safeYear, safeMonth, 0).getDate();
  const safeDay = Math.max(1, Math.min(maxDay, day || 1));
  const lunar = convertSolar2Lunar(safeDay, safeMonth, safeYear, 7);
  return {
    solarYear: safeYear,
    solarMonth: safeMonth,
    solarDay: safeDay,
    lunarYear: lunar.year,
    lunarMonth: lunar.month,
    lunarDay: lunar.day,
    isLeapMonth: lunar.leap,
    monthLength: lunar.monthLength,
  };
}

// Chuyển đổi Âm lịch -> Dương lịch chuẩn múi giờ Việt Nam (UTC+7), không bị cắt cụt ngày 29/30 tháng 2 ÂL
export function lunarToSolarVN(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth = false
) {
  const safeYear = Math.max(1800, Math.min(2150, lunarYear || 1990));
  const safeMonth = Math.max(1, Math.min(12, Math.abs(lunarMonth) || 1));
  const safeDay = Math.max(1, Math.min(30, lunarDay || 1));

  // Quét tìm ngày mùng 1 của tháng Âm lịch tương ứng trong phạm vi năm Âm lịch đó
  const startJd = jdFromDate(1, 1, safeYear);
  const endJd = jdFromDate(15, 3, safeYear + 1);

  let fallbackMonthStartJd: number | null = null;
  let fallbackMonthLength = 29;
  let exactMonthStartJd: number | null = null;
  let exactMonthLength = 29;

  // Bước nhảy thô 25 ngày rồi tìm chính xác mùng 1 để siêu nhanh (< 0.1ms)
  let jd = startJd;
  while (jd <= endJd) {
    const d = jdToDate(jd);
    const l = convertSolar2Lunar(d.day, d.month, d.year, 7);
    const monthStartJd = jd - (l.day - 1);

    if (l.year === safeYear && l.month === safeMonth) {
      if (l.leap === isLeapMonth) {
        exactMonthStartJd = monthStartJd;
        exactMonthLength = l.monthLength;
        break;
      } else if (!l.leap && fallbackMonthStartJd === null) {
        fallbackMonthStartJd = monthStartJd;
        fallbackMonthLength = l.monthLength;
      }
    }

    // Nhảy sang đầu tháng Âm tiếp theo
    jd = monthStartJd + l.monthLength;
  }

  const chosenStartJd = exactMonthStartJd ?? fallbackMonthStartJd;
  const chosenLength = exactMonthStartJd !== null ? exactMonthLength : fallbackMonthLength;
  const actualLeap = exactMonthStartJd !== null ? isLeapMonth : false;

  if (chosenStartJd !== null) {
    const clampedLunarDay = Math.min(safeDay, chosenLength);
    const targetJd = chosenStartJd + (clampedLunarDay - 1);
    const solar = jdToDate(targetJd);
    return {
      solarYear: solar.year,
      solarMonth: solar.month,
      solarDay: solar.day,
      lunarYear: safeYear,
      lunarMonth: safeMonth,
      lunarDay: clampedLunarDay,
      isLeapMonth: actualLeap,
    };
  }

  // Fallback an toàn cực hiếm
  const fallbackSolar = jdToDate(jdFromDate(15, safeMonth, safeYear));
  const fallbackLunar = convertSolar2Lunar(fallbackSolar.day, fallbackSolar.month, fallbackSolar.year, 7);
  return {
    solarYear: fallbackSolar.year,
    solarMonth: fallbackSolar.month,
    solarDay: fallbackSolar.day,
    lunarYear: fallbackLunar.year,
    lunarMonth: fallbackLunar.month,
    lunarDay: fallbackLunar.day,
    isLeapMonth: fallbackLunar.leap,
  };
}

// Ngũ Hổ Độn: Tìm Thiên Can của tháng 1 (Tháng Dần) dựa trên Year Can (0: Giáp ... 9: Quý)
export function getCanOfMonthDan(yearCan: number): number {
  return [2, 4, 6, 8, 0, 2, 4, 6, 8, 0][mod10(yearCan)];
}

// Lấy Can Chi Âm Lịch chuẩn Ngũ Hổ Độn của một Tháng Âm Lịch (1 đến 12)
export function getCanChiThangAm(yearCan: number, lunarMonth: number): { can: string; chi: string; canChi: string } {
  const m = Math.abs(lunarMonth) || 1;
  const chiIndex = (2 + (m - 1)) % 12; // Tháng 1 = Dần (index 2)
  const firstCanIndex = getCanOfMonthDan(yearCan);
  const canIndex = (firstCanIndex + (m - 1)) % 10;
  return {
    can: STEMS[canIndex],
    chi: ZODIACS[chiIndex],
    canChi: `${STEMS[canIndex]} ${ZODIACS[chiIndex]}`
  };
}

export function getHourIndex(hour: number) {
  if (hour === 23 || hour === 0) return 0;
  return Math.floor((hour + 1) / 2);
}

export const LUC_THAP_HOA_GIAP: Record<string, { napAm: string; hanh: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ'; cuc: { val: number; name: string } }> = {
  "Giáp Tí": { napAm: "Hải Trung Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Ất Sửu": { napAm: "Hải Trung Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Bính Dần": { napAm: "Lư Trung Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Đinh Mão": { napAm: "Lư Trung Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Mậu Thìn": { napAm: "Đại Lâm Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Kỷ Tị": { napAm: "Đại Lâm Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Canh Ngọ": { napAm: "Lộ Bàng Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Tân Mùi": { napAm: "Lộ Bàng Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Nhâm Thân": { napAm: "Kiếm Phong Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Quý Dậu": { napAm: "Kiếm Phong Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Giáp Tuất": { napAm: "Sơn Đầu Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Ất Hợi": { napAm: "Sơn Đầu Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Bính Tí": { napAm: "Giản Hạ Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Đinh Sửu": { napAm: "Giản Hạ Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Mậu Dần": { napAm: "Thành Đầu Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Kỷ Mão": { napAm: "Thành Đầu Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Canh Thìn": { napAm: "Bạch Lạp Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Tân Tị": { napAm: "Bạch Lạp Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Nhâm Ngọ": { napAm: "Dương Liễu Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Quý Mùi": { napAm: "Dương Liễu Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Giáp Thân": { napAm: "Tuyền Trung Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Ất Dậu": { napAm: "Tuyền Trung Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Bính Tuất": { napAm: "Ốc Thượng Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Đinh Hợi": { napAm: "Ốc Thượng Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Mậu Tí": { napAm: "Tích Lịch Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Kỷ Sửu": { napAm: "Tích Lịch Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Canh Dần": { napAm: "Tùng Bách Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Tân Mão": { napAm: "Tùng Bách Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Nhâm Thìn": { napAm: "Trường Lưu Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Quý Tị": { napAm: "Trường Lưu Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Giáp Ngọ": { napAm: "Sa Trung Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Ất Mùi": { napAm: "Sa Trung Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Bính Thân": { napAm: "Sơn Hạ Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Đinh Dậu": { napAm: "Sơn Hạ Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Mậu Tuất": { napAm: "Bình Địa Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Kỷ Hợi": { napAm: "Bình Địa Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Canh Tí": { napAm: "Bích Thượng Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Tân Sửu": { napAm: "Bích Thượng Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Nhâm Dần": { napAm: "Kim Bạc Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Quý Mão": { napAm: "Kim Bạc Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Giáp Thìn": { napAm: "Phúc Đăng Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Ất Tị": { napAm: "Phúc Đăng Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Bính Ngọ": { napAm: "Thiên Hà Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Đinh Mùi": { napAm: "Thiên Hà Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Mậu Thân": { napAm: "Đại Trạch Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Kỷ Dậu": { napAm: "Đại Trạch Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Canh Tuất": { napAm: "Thoa Xuyến Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Tân Hợi": { napAm: "Thoa Xuyến Kim", hanh: "Kim", cuc: { val: 4, name: "Kim Tứ Cục" } },
  "Nhâm Tí": { napAm: "Tang Đố Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Quý Sửu": { napAm: "Tang Đố Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Giáp Dần": { napAm: "Đại Khê Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Ất Mão": { napAm: "Đại Khê Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Bính Thìn": { napAm: "Sa Trung Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Đinh Tị": { napAm: "Sa Trung Thổ", hanh: "Thổ", cuc: { val: 5, name: "Thổ Ngũ Cục" } },
  "Mậu Ngọ": { napAm: "Thiên Thượng Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Kỷ Mùi": { napAm: "Thiên Thượng Hỏa", hanh: "Hỏa", cuc: { val: 6, name: "Hoả Lục Cục" } },
  "Canh Thân": { napAm: "Thạch Lựu Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Tân Dậu": { napAm: "Thạch Lựu Mộc", hanh: "Mộc", cuc: { val: 3, name: "Mộc Tam Cục" } },
  "Nhâm Tuất": { napAm: "Đại Hải Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } },
  "Quý Hợi": { napAm: "Đại Hải Thủy", hanh: "Thủy", cuc: { val: 2, name: "Thủy Nhị Cục" } }
};

export interface TuViInputOptions {
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: 'M' | 'F';
  isLunar?: boolean;
  isLeapMonth?: boolean;
  viewingYear?: number;
}

export function calculateTuVi(
  solarYearOrOptions: number | TuViInputOptions,
  solarMonth?: number,
  solarDay?: number,
  hourParam?: number,
  genderParam?: 'M' | 'F',
  viewingYearParam?: number
) {
  let isLunar = false;
  let isLeapMonth = false;
  let year = 1987;
  let month = 1;
  let day = 1;
  let hour = 0;
  let gender: 'M' | 'F' = 'M';
  let viewingYear = new Date().getFullYear();

  if (typeof solarYearOrOptions === 'object') {
    year = solarYearOrOptions.year;
    month = solarYearOrOptions.month;
    day = solarYearOrOptions.day;
    hour = solarYearOrOptions.hour ?? 0;
    gender = solarYearOrOptions.gender ?? 'M';
    isLunar = !!solarYearOrOptions.isLunar;
    isLeapMonth = !!solarYearOrOptions.isLeapMonth;
    viewingYear = solarYearOrOptions.viewingYear ?? new Date().getFullYear();
  } else {
    year = solarYearOrOptions;
    month = solarMonth || 1;
    day = solarDay || 1;
    hour = hourParam ?? 0;
    gender = genderParam ?? 'M';
    viewingYear = viewingYearParam ?? new Date().getFullYear();
  }

  // Bước 1: Chuyển đổi Dương <-> Âm chuẩn Lịch Việt Nam (UTC+7), KHÔNG cắt cụt ngày 29/30 tháng 2 ÂL
  const baseDateInfo = isLunar
    ? lunarToSolarVN(year, month, day, isLeapMonth)
    : solarToLunarVN(year, month, day);

  const birthSolarYear = baseDateInfo.solarYear;
  const birthSolarMonth = baseDateInfo.solarMonth;
  const birthSolarDay = baseDateInfo.solarDay;

  // Bước 2: Xử lý giờ Tý muộn (23h00 - 23h59): trong Tử Vi Đẩu Số tính sang ngày hôm sau
  const isLateRatHour = hour === 23;
  const baseSolarJd = jdFromDate(birthSolarDay, birthSolarMonth, birthSolarYear);
  const effectiveSolarJd = isLateRatHour ? baseSolarJd + 1 : baseSolarJd;
  const effectiveSolar = jdToDate(effectiveSolarJd);
  const effectiveLunar = convertSolar2Lunar(
    effectiveSolar.day,
    effectiveSolar.month,
    effectiveSolar.year,
    7
  );

  const birthLunarYear = effectiveLunar.year;
  const actualIsLeapMonth = effectiveLunar.leap;
  const rawLunarMonth = effectiveLunar.month;
  const lunarDay = effectiveLunar.day;

  // Quy tắc tháng Nhuận Nam Phái (Tân Biên): mùng 1–15 tính theo tháng nhuận đó, ngày 16 trở đi tính sang tháng sau
  const lunarMonth =
    actualIsLeapMonth && lunarDay >= 16
      ? rawLunarMonth === 12
        ? 1
        : rawLunarMonth + 1
      : rawLunarMonth;

  const yearCan = mod10(birthLunarYear - 4); // 0: Giáp ... 9: Quý
  const yearChi = mod12(birthLunarYear - 4); // 0: Tí ... 11: Hợi
  const hourIndex = getHourIndex(hour);

  // Can Chi Giờ Sinh (Ngũ Thử Độn từ Thiên Can của ngày hiệu lực — đã cộng ngày nếu 23h)
  const dayCanIndex = mod10(effectiveSolarJd + 9);
  const tyHourCanIndex = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8][dayCanIndex];
  const birthHourCan = mod10(tyHourCanIndex + hourIndex);
  const birthHourStr = isLateRatHour
    ? `${STEMS[birthHourCan]} ${ZODIACS[hourIndex]} (23h - sang ngày sau)`
    : `${STEMS[birthHourCan]} ${ZODIACS[hourIndex]}`;

  // Dương Nam / Âm Nam / Dương Nữ / Âm Nữ
  const isYearYang = yearCan % 2 === 0;
  const isThuan = (gender === 'M' && isYearYang) || (gender === 'F' && !isYearYang);
  const amDuongNamNu = isYearYang
    ? (gender === 'M' ? 'Dương Nam' : 'Dương Nữ')
    : (gender === 'M' ? 'Âm Nam' : 'Âm Nữ');

  // Bản Mệnh Nạp Âm của Năm Sinh
  const yearCanChiName = `${STEMS[yearCan]} ${ZODIACS[yearChi]}`;
  const yearNapAmData = LUC_THAP_HOA_GIAP[yearCanChiName] || { napAm: 'Lư Trung Hỏa', hanh: 'Hỏa', cuc: { val: 6, name: 'Hoả Lục Cục' } };
  const banMenh = `${yearNapAmData.napAm} (${yearNapAmData.hanh})`;

  // Mệnh & Thân
  const monthPos = mod12(2 + (lunarMonth - 1)); // Dần = 2
  const menhPos = mod12(monthPos - hourIndex);
  const thanPos = mod12(monthPos + hourIndex);

  // Cục: Tính theo Can Chi của CUNG MỆNH (Ngũ Hổ Độn khởi Dần = 2; Tý cùng Can Dần, Sửu cùng Can Mão)
  const canOfDan = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0][yearCan];
  const menhCan = (canOfDan + mod12(menhPos - 2)) % 10;
  const menhCanChiName = `${STEMS[menhCan]} ${ZODIACS[menhPos]}`;

  const menhNapAmData = LUC_THAP_HOA_GIAP[menhCanChiName] || { napAm: 'Hải Trung Kim', hanh: 'Kim', cuc: { val: 4, name: 'Kim Tứ Cục' } };
  const cuc = menhNapAmData.cuc;

  // Tử Vi
  let x = 0;
  while ((lunarDay + x) % cuc.val !== 0) {
    x++;
  }
  const quotient = Math.floor((lunarDay + x) / cuc.val);
  let tuViPos = 2 + (quotient - 1);
  if (x % 2 === 1) {
    tuViPos -= x;
  } else {
    tuViPos += x;
  }
  tuViPos = mod12(tuViPos);

  const thienPhuPos = mod12(16 - tuViPos);

  const cungNames = [
    "Mệnh", "Phụ Mẫu", "Phúc Đức", "Điền Trạch",
    "Quan Lộc", "Nô Bộc", "Thiên Di", "Tật Ách",
    "Tài Bạch", "Tử Tức", "Phu Thê", "Huynh Đệ"
  ];

  const cells = Array.from({ length: 12 }, (_, i) => {
    const hanhs = ["Thủy", "Thổ", "Mộc", "Mộc", "Thổ", "Hỏa", "Hỏa", "Thổ", "Kim", "Kim", "Thổ", "Thủy"];
    return {
      cung: '',
      zodiac: ZODIACS[i],
      canChi: '',
      cungCanIndex: 0,
      daiHan: 0,
      tieuHanChi: '',
      nguyetHan: '',
      luuDaiHanAges: [] as number[],
      trangSinh: '',
      isThan: false,
      chinhTinh: [] as string[],
      phuTinh: [] as string[],
      tuanTriet: [] as string[],
      cungHanh: hanhs[i],
    };
  });

  // Gán tên Cung (Clockwise từ Mệnh: Mệnh, Phụ, Phúc...)
  for (let i = 0; i < 12; i++) {
    const pos = mod12(menhPos + i);
    cells[pos].cung = cungNames[i];
    if (pos === thanPos) cells[pos].isThan = true;
  }

  // Gán Đại hạn (Thuận/Nghịch theo Dương Nam Âm Nữ)
  for (let i = 0; i < 12; i++) {
    const pos = isThuan ? mod12(menhPos + i) : mod12(menhPos - i);
    cells[pos].daiHan = cuc.val + i * 10;
  }

  // Can Chi cho từng cung (Ngũ Hổ Độn khởi cung Dần = index 2; cung Tý cùng Can Dần, cung Sửu cùng Can Mão)
  for (let i = 0; i < 12; i++) {
    const cungCanIndex = (canOfDan + mod12(i - 2)) % 10;
    cells[i].cungCanIndex = cungCanIndex;
    cells[i].canChi = `${STEMS[cungCanIndex]} ${ZODIACS[i]}`;
  }

  // Add Star helper
  const addStar = (pos: number, star: string, type: 'chinhTinh' | 'phuTinh') => {
    cells[mod12(pos)][type].push(star);
  };

  // Vòng Tử Vi
  addStar(tuViPos, 'Tử Vi', 'chinhTinh');
  addStar(tuViPos - 1, 'Thiên Cơ', 'chinhTinh');
  addStar(tuViPos - 3, 'Thái Dương', 'chinhTinh');
  addStar(tuViPos - 4, 'Vũ Khúc', 'chinhTinh');
  addStar(tuViPos - 5, 'Thiên Đồng', 'chinhTinh');
  addStar(tuViPos - 8, 'Liêm Trinh', 'chinhTinh');

  // Vòng Thiên Phủ
  addStar(thienPhuPos, 'Thiên Phủ', 'chinhTinh');
  addStar(thienPhuPos + 1, 'Thái Âm', 'chinhTinh');
  addStar(thienPhuPos + 2, 'Tham Lang', 'chinhTinh');
  addStar(thienPhuPos + 3, 'Cự Môn', 'chinhTinh');
  addStar(thienPhuPos + 4, 'Thiên Tướng', 'chinhTinh');
  addStar(thienPhuPos + 5, 'Thiên Lương', 'chinhTinh');
  addStar(thienPhuPos + 6, 'Thất Sát', 'chinhTinh');
  addStar(thienPhuPos + 10, 'Phá Quân', 'chinhTinh');

  // Lộc Tồn và Kình Đà
  const locTonMap = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const locTonPos = locTonMap[yearCan];
  addStar(locTonPos, 'Lộc Tồn', 'phuTinh');
  addStar(locTonPos + 1, 'Kình Dương', 'phuTinh');
  addStar(locTonPos - 1, 'Đà La', 'phuTinh');

  // Bác Sĩ (from Lộc Tồn)
  const bacSiNames = ["Bác Sĩ", "Lực Sĩ", "Thanh Long", "Tiểu Hao", "Tướng Quân", "Tấu Thư", "Phi Liêm", "Hỷ Thần", "Bệnh Phù", "Đại Hao", "Phục Binh", "Quan Phủ"];
  for (let i = 0; i < 12; i++) {
    const pos = isThuan ? locTonPos + i : locTonPos - i;
    addStar(pos, bacSiNames[i], 'phuTinh');
  }

  // Thiên Khôi, Thiên Việt (Chuẩn Nam Phái Tân Biên — Thái Thứ Lang: Giáp Mậu Sửu Mùi, Ất Kỷ Tý Thân, Bính Đinh Hợi Dậu, Canh Tân Ngọ Dần, Nhâm Quý Mão Tỵ)
  const khoiMap = [1, 0, 11, 11, 1, 0, 6, 6, 3, 3];
  const vietMap = [7, 8,  9,  9, 7, 8, 2, 2, 5, 5];
  addStar(khoiMap[yearCan], 'Thiên Khôi', 'phuTinh');
  addStar(vietMap[yearCan], 'Thiên Việt', 'phuTinh');

  // Xương Khúc
  addStar(10 - hourIndex, 'Văn Xương', 'phuTinh');
  addStar(4 + hourIndex, 'Văn Khúc', 'phuTinh');

  // Không Kiếp
  addStar(11 + hourIndex, 'Địa Kiếp', 'phuTinh');
  addStar(11 - hourIndex, 'Địa Không', 'phuTinh');

  // Tả Hữu
  addStar(4 + (lunarMonth - 1), 'Tả Phụ', 'phuTinh');
  addStar(10 - (lunarMonth - 1), 'Hữu Bật', 'phuTinh');

  // Linh Hỏa (Chuẩn Nam Phái Tân Biên)
  let hoaStart, linhStart;
  const chiGroup = [4, 0, 8].includes(yearChi) ? 1 : // Thân Tý Thìn
                   [2, 6, 10].includes(yearChi) ? 2 : // Dần Ngọ Tuất
                   [5, 9, 1].includes(yearChi) ? 3 : // Tỵ Dậu Sửu
                   4; // Hợi Mão Mùi
  if (chiGroup === 2) { hoaStart = 1; linhStart = 3; }
  else if (chiGroup === 1) { hoaStart = 2; linhStart = 10; }
  else if (chiGroup === 3) { hoaStart = 3; linhStart = 10; }
  else { hoaStart = 9; linhStart = 10; }
  addStar(isThuan ? hoaStart + hourIndex : hoaStart - hourIndex, 'Hỏa Tinh', 'phuTinh');
  addStar(isThuan ? linhStart - hourIndex : linhStart + hourIndex, 'Linh Tinh', 'phuTinh');

  // Thái Tuế
  const thaiTueNames = ["Thái Tuế", "Thiếu Dương", "Tang Môn", "Thiếu Âm", "Quan Phù", "Tử Phù", "Tuế Phá", "Long Đức", "Bạch Hổ", "Phúc Đức", "Điếu Khách", "Trực Phù"];
  for (let i = 0; i < 12; i++) {
    addStar(mod12(yearChi + i), thaiTueNames[i], 'phuTinh');
  }

  // Thiên Mã, Đào Hoa, Kiếp Sát, Hoa Cái, Thiên Sát, Phá Toái
  const maMap = [2, 11, 8, 5, 2, 11, 8, 5, 2, 11, 8, 5];
  const daoHoaMap = [9, 6, 3, 0, 9, 6, 3, 0, 9, 6, 3, 0];
  const kiepSatMap = [5, 2, 11, 8, 5, 2, 11, 8, 5, 2, 11, 8];
  const hoaCaiMap = [4, 1, 10, 7, 4, 1, 10, 7, 4, 1, 10, 7];
  const thienSatMap = [7, 4, 1, 10, 7, 4, 1, 10, 7, 4, 1, 10];
  const phaToaiMap = [5, 1, 9, 5, 1, 9, 5, 1, 9, 5, 1, 9];

  addStar(maMap[yearChi], 'Thiên Mã', 'phuTinh');
  addStar(daoHoaMap[yearChi], 'Đào Hoa', 'phuTinh');
  addStar(kiepSatMap[yearChi], 'Kiếp Sát', 'phuTinh');
  addStar(hoaCaiMap[yearChi], 'Hoa Cái', 'phuTinh');
  addStar(thienSatMap[yearChi], 'Thiên Sát', 'phuTinh');
  addStar(phaToaiMap[yearChi], 'Phá Toái', 'phuTinh');

  // Cô Thần, Quả Tú
  const coThanMap = [2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11, 2];
  const quaTuMap = [10, 10, 1, 1, 1, 4, 4, 4, 7, 7, 7, 10];
  addStar(coThanMap[yearChi], 'Cô Thần', 'phuTinh');
  addStar(quaTuMap[yearChi], 'Quả Tú', 'phuTinh');

  // Thiên Khốc, Thiên Hư, Thiên Không
  addStar(mod12(6 - yearChi), 'Thiên Khốc', 'phuTinh');
  addStar(mod12(6 + yearChi), 'Thiên Hư', 'phuTinh');
  addStar(mod12(yearChi + 1), 'Thiên Không', 'phuTinh');

  // Đẩu Quân
  addStar(mod12(yearChi - lunarMonth + 1 + hourIndex), 'Đẩu Quân', 'phuTinh');

  // Hồng Loan, Thiên Hỷ
  const hongLoanPos = mod12(3 - yearChi);
  addStar(hongLoanPos, 'Hồng Loan', 'phuTinh');
  addStar(mod12(hongLoanPos + 6), 'Thiên Hỷ', 'phuTinh');

  // Thiên Riêu, Thiên Y, Thiên Hình, Âm Sát, Thiên Vu, Thiên Nguyệt (theo tháng sinh)
  addStar(mod12(1 + lunarMonth - 1), 'Thiên Riêu', 'phuTinh');
  addStar(mod12(1 + lunarMonth - 1), 'Thiên Y', 'phuTinh');
  addStar(mod12(9 + lunarMonth - 1), 'Thiên Hình', 'phuTinh');

  const amSatMap = [2, 0, 10, 8, 6, 4, 2, 0, 10, 8, 6, 4];
  const thienVuMap = [5, 8, 2, 11, 5, 8, 2, 11, 5, 8, 2, 11];
  const thienNguyetMap = [10, 5, 4, 2, 7, 3, 11, 7, 2, 6, 10, 2];
  addStar(amSatMap[lunarMonth - 1], 'Âm Sát', 'phuTinh');
  addStar(thienVuMap[lunarMonth - 1], 'Thiên Vu', 'phuTinh');
  addStar(thienNguyetMap[lunarMonth - 1], 'Thiên Nguyệt', 'phuTinh');

  // Long Trì, Phượng Các, Giải Thần, Thiên Giải, Địa Giải, Thiên Đức, Nguyệt Đức
  addStar(mod12(4 + yearChi), 'Long Trì', 'phuTinh');
  addStar(mod12(10 - yearChi), 'Phượng Các', 'phuTinh');
  addStar(mod12(10 - yearChi), 'Giải Thần', 'phuTinh');
  addStar(mod12(8 + lunarMonth - 1), 'Thiên Giải', 'phuTinh');
  addStar(mod12(7 + lunarMonth - 1), 'Địa Giải', 'phuTinh');
  addStar(mod12(9 + yearChi), 'Thiên Đức', 'phuTinh');
  addStar(mod12(5 + yearChi), 'Nguyệt Đức', 'phuTinh');

  // Thai Phụ, Phong Cáo
  const vanKhucPos = mod12(4 + hourIndex);
  addStar(mod12(vanKhucPos + 2), 'Thai Phụ', 'phuTinh');
  addStar(mod12(vanKhucPos - 2), 'Phong Cáo', 'phuTinh');

  // Đường Phù, Quốc Ấn
  addStar(mod12(locTonPos + 5), 'Đường Phù', 'phuTinh');
  addStar(mod12(locTonPos + 8), 'Quốc Ấn', 'phuTinh');

  // Thiên La, Địa Võng, Thiên Thương, Thiên Sứ
  addStar(4, 'Thiên La', 'phuTinh');
  addStar(10, 'Địa Võng', 'phuTinh');
  addStar(mod12(menhPos + 5), 'Thiên Thương', 'phuTinh');
  addStar(mod12(menhPos + 7), 'Thiên Sứ', 'phuTinh');

  // Tam Thai, Bát Tọa, Ân Quang, Thiên Quý
  const taPhuPos = mod12(4 + lunarMonth - 1);
  const huuBatPos = mod12(10 - lunarMonth + 1);
  const vanXuongPos = mod12(10 - hourIndex);

  addStar(mod12(taPhuPos + lunarDay - 1), 'Tam Thai', 'phuTinh');
  addStar(mod12(huuBatPos - lunarDay + 1), 'Bát Tọa', 'phuTinh');
  addStar(mod12(vanXuongPos + lunarDay - 2), 'Ân Quang', 'phuTinh');
  addStar(mod12(vanKhucPos - lunarDay + 2), 'Thiên Quý', 'phuTinh');

  // Thiên Quan, Thiên Phúc, Lưu Hà, Thiên Trù
  const thienQuanMap = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];
  const thienPhucMap = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];
  const luuHaMap = [9, 10, 7, 8, 5, 6, 4, 3, 11, 2];
  const thienTruMap = [5, 6, 0, 5, 6, 8, 2, 6, 9, 11];

  addStar(thienQuanMap[yearCan], 'Thiên Quan', 'phuTinh');
  addStar(thienPhucMap[yearCan], 'Thiên Phúc', 'phuTinh');
  addStar(luuHaMap[yearCan], 'Lưu Hà', 'phuTinh');
  addStar(thienTruMap[yearCan], 'Thiên Trù', 'phuTinh');

  // Thiên Tài, Thiên Thọ
  addStar(mod12(menhPos + yearChi), 'Thiên Tài', 'phuTinh');
  addStar(mod12(thanPos + yearChi), 'Thiên Thọ', 'phuTinh');

  // Tuần Triệt
  const targetTuan = mod12(yearChi - yearCan);
  const tuan1 = mod12(targetTuan - 1);
  const tuan2 = mod12(targetTuan - 2);
  cells[tuan1].tuanTriet.push('Tuần');
  cells[tuan2].tuanTriet.push('Tuần');

  const trietStarts = [8, 6, 4, 2, 0];
  const trietBase = trietStarts[yearCan % 5];
  cells[trietBase].tuanTriet.push('Triệt');
  cells[trietBase + 1].tuanTriet.push('Triệt');

  // Vòng Tràng Sinh
  const trangSinhByCuc: Record<number, number> = {
    2: 8,  // Thủy Nhị Cục -> Thân
    3: 11, // Mộc Tam Cục -> Hợi
    4: 5,  // Kim Tứ Cục -> Tỵ
    5: 8,  // Thổ Ngũ Cục -> Thân
    6: 2   // Hỏa Lục Cục -> Dần
  };
  const trangSinhPos = trangSinhByCuc[cuc.val];
  const trangSinhNames = ["Trường Sinh", "Mộc Dục", "Quan Đới", "Lâm Quan", "Đế Vượng", "Suy", "Bệnh", "Tử", "Mộ", "Tuyệt", "Thai", "Dưỡng"];

  for (let i = 0; i < 12; i++) {
    const pos = isThuan ? trangSinhPos + i : trangSinhPos - i;
    cells[mod12(pos)].trangSinh = trangSinhNames[i];
  }

  // Tứ Hóa (đồng nhất với bộ Khâm Thiên Tứ Hóa trong app)
  const tuHoaNames = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];
  const tuHoaShort = ['Lộc', 'Quyền', 'Khoa', 'Kỵ'];
  const tuHoaMap = [
    ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], // Giáp
    ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],     // Ất
    ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // Bính
    ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],     // Đinh
    ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],     // Mậu
    ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'], // Kỷ
    ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],  // Canh
    ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],   // Tân
    ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],       // Nhâm
    ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],      // Quý
  ];

  const findStarPalace = (starTarget: string): number => {
    for (let i = 0; i < 12; i++) {
      if (cells[i].chinhTinh.includes(starTarget) || cells[i].phuTinh.includes(starTarget)) {
        return i;
      }
    }
    return -1;
  };

  const yearTuHoa = tuHoaMap[yearCan];
  yearTuHoa.forEach((starTarget, idx) => {
    const pIdx = findStarPalace(starTarget);
    if (pIdx !== -1) {
      cells[pIdx].phuTinh.push(tuHoaNames[idx]);
    }
  });

  // Tính sẵn Lai Nhân Cung (Cung có Thiên Can trùng Can Năm Sinh, từ Dần đến Hợi — không lấy Tý/Sửu theo chuẩn Khâm Thiên Tứ Hóa)
  let laiNhanCungIndex = -1;
  for (let i = 2; i < 12; i++) {
    if (cells[i].cungCanIndex === yearCan) {
      laiNhanCungIndex = i;
      break;
    }
  }
  const laiNhanCungInfo =
    laiNhanCungIndex !== -1
      ? `Cung ${cells[laiNhanCungIndex].cung} (${cells[laiNhanCungIndex].canChi})`
      : 'Chưa xác định';

  // Tính sẵn Bảng Phi Hóa Tứ Hóa 12 Cung & Tự Hóa Ly Tâm + Hướng Tâm (Ground Truth cho Khâm Thiên Tứ Hóa)
  const phiHoaByPalace = Array.from({ length: 12 }, (_, idx) => {
    const cungCan = cells[idx].cungCanIndex;
    const targets = tuHoaMap[cungCan];
    const items = targets.map((starName, hIdx) => {
      const targetPalaceIdx = findStarPalace(starName);
      const isTuHoa = targetPalaceIdx === idx;
      const targetPalaceLabel =
        targetPalaceIdx !== -1
          ? isTuHoa
            ? `Tự Hóa ${tuHoaShort[hIdx]} Ly Tâm (${starName})`
            : `Phi ${tuHoaShort[hIdx]} (${starName}) → Cung ${cells[targetPalaceIdx].cung}`
          : `${tuHoaShort[hIdx]} (${starName})`;
      return {
        hoa: tuHoaShort[hIdx],
        star: starName,
        targetPalaceIndex: targetPalaceIdx,
        targetPalaceName: targetPalaceIdx !== -1 ? cells[targetPalaceIdx].cung : '',
        isTuHoa,
        summary: targetPalaceLabel,
      };
    });
    return {
      palaceIndex: idx,
      palaceName: cells[idx].cung,
      canChi: cells[idx].canChi,
      items,
      summary: items.map((it) => it.summary).join('; '),
    };
  });

  // Tự Hóa Hướng Tâm: Can của cung đối diện làm sao đang tọa thủ ở bản cung hóa (khí nạp vào từ đối cung)
  const huongTamTuHoaByPalace = Array.from({ length: 12 }, (_, idx) => {
    const oppIdx = (idx + 6) % 12;
    const oppCan = cells[oppIdx].cungCanIndex;
    const oppTargets = tuHoaMap[oppCan];
    const incoming = oppTargets
      .map((starName, hIdx) => ({ starName, hoa: tuHoaShort[hIdx], targetIdx: findStarPalace(starName) }))
      .filter((item) => item.targetIdx === idx)
      .map((item) => `Tự Hóa ${item.hoa} Hướng Tâm (${item.starName}, từ đối cung ${cells[oppIdx].cung})`);
    return {
      palaceIndex: idx,
      items: incoming,
      summary: incoming.length > 0 ? incoming.join('; ') : 'Không có',
    };
  });

  // Calculate Viewing Year Transits (Đại Vận / Lưu Đại Vận / Tiểu Vận / Nguyệt Hạn)
  const viewingYearCan = mod10(viewingYear - 4);
  const viewingYearChi = mod12(viewingYear - 4);
  const viewingAge = Math.max(1, viewingYear - birthLunarYear + 1);

  // 1. Cung Đại Vận Index (và xử lý Đồng Hạn khi viewingAge < cuc.val)
  const isDongHan = viewingAge < cuc.val;
  let cungDaiVanIndex = -1;
  if (isDongHan) {
    // Khẩu quyết Đồng Hạn: Nhất Mệnh (0), Nhị Tài (+8), Tam Tật Ách (+7), Tứ Phu Thê (+10), Ngũ Phúc Đức (+2), Lục Quan Lộc (+4)
    const dongHanOffsets = [0, 8, 7, 10, 2, 4];
    const offset = dongHanOffsets[Math.max(0, Math.min(5, viewingAge - 1))] ?? 0;
    cungDaiVanIndex = mod12(menhPos + offset);
  } else {
    const normalizedAge = cuc.val + ((viewingAge - cuc.val) % 120);
    for (let i = 0; i < 12; i++) {
      const dh = cells[i].daiHan;
      if (normalizedAge >= dh && normalizedAge < dh + 10) {
        cungDaiVanIndex = i;
        break;
      }
    }
    if (cungDaiVanIndex === -1) {
      cungDaiVanIndex = menhPos;
    }
  }

  // 2. Vòng Tiểu Hạn 12 Địa Chi cố định trên 12 cung & Cung Tiểu Vận năm xem
  const tieuVanStartPosMap = {
    8: 10, 0: 10, 4: 10, // Thân Tý Thìn -> Tuất (10)
    2: 4, 6: 4, 10: 4,   // Dần Ngọ Tuất -> Thìn (4)
    5: 7, 9: 7, 1: 7,    // Tỵ Dậu Sửu -> Mùi (7)
    11: 1, 3: 1, 7: 1    // Hợi Mão Mùi -> Sửu (1)
  };
  const tieuVanStartPos = tieuVanStartPosMap[yearChi as keyof typeof tieuVanStartPosMap];
  const tieuVanDir = gender === 'M' ? 1 : -1;

  for (let step = 0; step < 12; step++) {
    const pos = mod12(tieuVanStartPos + step * tieuVanDir);
    const chiOfStep = mod12(yearChi + step);
    cells[pos].tieuHanChi = ZODIACS[chiOfStep];
  }

  const yearsOffset = mod12(viewingYearChi - yearChi);
  const cungTieuVanIndex = mod12(tieuVanStartPos + yearsOffset * tieuVanDir);

  // 3. Lưu Đại Vận (Chuẩn Thái Thứ Lang)
  const periodDirection = isThuan ? 1 : -1;
  const computeLuuDaiVanPosForOffset = (baseDaiVanIdx: number, k: number): number => {
    if (k <= 0) return mod12(baseDaiVanIdx);
    if (k === 1) return mod12(baseDaiVanIdx + 6);
    const step3 = -periodDirection;
    const year3Base = mod12(baseDaiVanIdx + 6 + step3);
    return mod12(year3Base + (k - 2) * periodDirection);
  };

  let luuDaiVanIndex = cungDaiVanIndex;
  const ageStart = isDongHan ? viewingAge : cells[cungDaiVanIndex].daiHan;
  const ageInDaiHan = isDongHan ? 0 : Math.max(0, Math.min(9, (viewingAge - ageStart) % 10));

  if (!isDongHan) {
    luuDaiVanIndex = computeLuuDaiVanPosForOffset(cungDaiVanIndex, ageInDaiHan);
    for (let k = 0; k < 10; k++) {
      const posK = computeLuuDaiVanPosForOffset(cungDaiVanIndex, k);
      cells[posK].luuDaiHanAges.push(ageStart + k);
    }
  }

  const luuDaiVanSchedule = !isDongHan
    ? Array.from({ length: 10 }, (_, k) => {
        const ageK = ageStart + k;
        const yearK = birthLunarYear + ageK - 1;
        const posK = computeLuuDaiVanPosForOffset(cungDaiVanIndex, k);
        return {
          age: ageK,
          year: yearK,
          palaceIndex: posK,
          palaceName: cells[posK].cung,
          zodiac: ZODIACS[posK],
          canChi: cells[posK].canChi
        };
      })
    : [];

  // 4. Lưu Nguyệt Hạn (Th.1 .. Th.12 của năm xem hạn — chuẩn Thái Thứ Lang)
  const thangGiengPos = mod12(cungTieuVanIndex - (lunarMonth - 1) + hourIndex);
  for (let m = 1; m <= 12; m++) {
    const mPos = mod12(thangGiengPos + (m - 1));
    cells[mPos].nguyetHan = `Th.${m}`;
  }

  // Lưu Tứ Hóa (theo Can năm xem)
  const luuTuHoaNames = ['Lưu Hóa Lộc', 'Lưu Hóa Quyền', 'Lưu Hóa Khoa', 'Lưu Hóa Kỵ'];
  const luuTuHoa = tuHoaMap[viewingYearCan];
  luuTuHoa.forEach((starTarget, idx) => {
    const pIdx = findStarPalace(starTarget);
    if (pIdx !== -1) {
      cells[pIdx].phuTinh.push(luuTuHoaNames[idx]);
    }
  });

  // Lưu Lộc Tồn, Lưu Kình Dương, Lưu Đà La, Lưu Thiên Khôi, Lưu Thiên Việt
  const locTonPosLuu = locTonMap[viewingYearCan];
  cells[locTonPosLuu].phuTinh.push('Lưu Lộc Tồn');
  cells[mod12(locTonPosLuu + 1)].phuTinh.push('Lưu Kình Dương');
  cells[mod12(locTonPosLuu - 1)].phuTinh.push('Lưu Đà La');
  cells[khoiMap[viewingYearCan]].phuTinh.push('Lưu Thiên Khôi');
  cells[vietMap[viewingYearCan]].phuTinh.push('Lưu Thiên Việt');

  // Lưu Thái Tuế, Lưu Tang Môn, Lưu Bạch Hổ, Lưu Thiên Khốc, Lưu Thiên Hư, Lưu Thiên Mã
  cells[viewingYearChi].phuTinh.push('Lưu Thái Tuế');
  cells[mod12(viewingYearChi + 2)].phuTinh.push('Lưu Tang Môn');
  cells[mod12(viewingYearChi + 8)].phuTinh.push('Lưu Bạch Hổ');
  cells[mod12(6 - viewingYearChi)].phuTinh.push('Lưu Thiên Khốc');
  cells[mod12(6 + viewingYearChi)].phuTinh.push('Lưu Thiên Hư');
  cells[maMap[viewingYearChi]].phuTinh.push('Lưu Thiên Mã');

  const thanCuCung = cells[thanPos].cung;
  const thanCuStr = thanPos === menhPos ? 'Thân Mệnh đồng cung' : `Thân cư ${thanCuCung}`;

  const birthNguyetKienInfo = getCanChiThangAm(yearCan, lunarMonth);
  const luuNguyetList = Array.from({ length: 12 }, (_, i) => {
    const mNum = i + 1;
    const info = getCanChiThangAm(viewingYearCan, mNum);
    const mPos = mod12(thangGiengPos + i);
    return {
      monthNum: mNum,
      can: info.can,
      chi: info.chi,
      canChi: info.canChi,
      palaceIndex: mPos,
      palaceName: cells[mPos].cung,
      palaceZodiac: ZODIACS[mPos],
      palaceCanChi: cells[mPos].canChi
    };
  });

  // Ground truth: Âm Dương Thuận/Nghịch lý (so sánh Âm/Dương năm sinh với Âm/Dương Địa Chi cung Mệnh)
  const isMenhPosYang = menhPos % 2 === 0; // Tí(0), Dần(2), Thìn(4), Ngọ(6), Thân(8), Tuất(10) = Dương
  const amDuongLy =
    isYearYang === isMenhPosYang
      ? `Âm Dương Thuận Lý (Tuổi ${isYearYang ? 'Dương' : 'Âm'} cư cung ${ZODIACS[menhPos]} ${isMenhPosYang ? 'Dương' : 'Âm'})`
      : `Âm Dương Nghịch Lý (Tuổi ${isYearYang ? 'Dương' : 'Âm'} cư cung ${ZODIACS[menhPos]} ${isMenhPosYang ? 'Dương' : 'Âm'})`;

  // Ground truth: Quan hệ Ngũ Hành Bản Mệnh (Nạp Âm năm sinh) vs Cục
  const nguHanhSinh: Record<string, string> = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
  const nguHanhKhac: Record<string, string> = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };
  const menhHanh = yearNapAmData.hanh;
  const cucHanh = menhNapAmData.hanh;
  const menhCucRelation =
    menhHanh === cucHanh
      ? `Mệnh Cục tương hòa (cùng hành ${menhHanh} — bình hòa, tự chủ ổn định)`
      : nguHanhSinh[cucHanh] === menhHanh
        ? `Cục sinh Mệnh (${cucHanh} sinh ${menhHanh} — rất thuận, hoàn cảnh nâng đỡ)`
        : nguHanhSinh[menhHanh] === cucHanh
          ? `Mệnh sinh Cục (${menhHanh} sinh ${cucHanh} — hao tâm tổn lực nhưng dễ tạo thành quả)`
          : nguHanhKhac[menhHanh] === cucHanh
            ? `Mệnh khắc Cục (${menhHanh} khắc ${cucHanh} — vất vả, cần tự lực chế ngự hoàn cảnh)`
            : `Cục khắc Mệnh (${cucHanh} khắc ${menhHanh} — nhiều thử thách, cần rèn luyện bản lĩnh)`;

  // Ground truth: Tam hợp Vòng Thái Tuế tại Mệnh & Thân
  const thaiTueGroups = [
    'Thái Tuế – Quan Phù – Bạch Hổ',
    'Thiếu Dương – Tử Phù – Phúc Đức',
    'Tang Môn – Tuế Phá – Điếu Khách',
    'Thiếu Âm – Long Đức – Trực Phù',
  ];
  const vongThaiTueMenh = thaiTueGroups[mod12(menhPos - yearChi) % 4];
  const vongThaiTueThan = thaiTueGroups[mod12(thanPos - yearChi) % 4];

  // Ground truth: Vị trí & trạng thái sáng tối của Thái Dương & Thái Âm (dùng đối chiếu Cha / Mẹ / Lục Thân)
  const thaiDuongIdx = findStarPalace('Thái Dương');
  const thaiAmIdx = findStarPalace('Thái Âm');
  const nhatNguyetPositions = [
    thaiDuongIdx !== -1
      ? `Thái Dương ${getStarBrightness('Thái Dương', thaiDuongIdx)} tại Cung ${cells[thaiDuongIdx].cung} (${cells[thaiDuongIdx].canChi})`
      : 'Thái Dương: Chưa xác định',
    thaiAmIdx !== -1
      ? `Thái Âm ${getStarBrightness('Thái Âm', thaiAmIdx)} tại Cung ${cells[thaiAmIdx].cung} (${cells[thaiAmIdx].canChi})`
      : 'Thái Âm: Chưa xác định',
  ].join(' | ');

  return {
    solarDate: `${birthSolarDay.toString().padStart(2, '0')}/${birthSolarMonth.toString().padStart(2, '0')}/${birthSolarYear}`,
    solarStr: `${birthSolarDay.toString().padStart(2, '0')}/${birthSolarMonth.toString().padStart(2, '0')}/${birthSolarYear}`,
    solarDay: birthSolarDay,
    solarMonth: birthSolarMonth,
    solarYear: birthSolarYear,
    lunarDate: `${lunarDay.toString().padStart(2, '0')}/${rawLunarMonth.toString().padStart(2, '0')}${actualIsLeapMonth ? ' (Nhuận)' : ''}/${birthLunarYear}`,
    lunarInfo: `${lunarDay}/${rawLunarMonth}${actualIsLeapMonth ? ' nhuận' : ''}/${birthLunarYear} (Âm Lịch VN)`,
    lunarDay,
    lunarMonth: rawLunarMonth,
    effectiveLunarMonth: lunarMonth,
    lunarYear: birthLunarYear,
    isLeapMonth: actualIsLeapMonth,
    isLateRatHour,
    hourNum: hour,
    hourIndex,
    gioSinh: birthHourStr,
    lunarYearName: `${STEMS[yearCan]} ${ZODIACS[yearChi]}`,
    birthNguyetKien: birthNguyetKienInfo.canChi,
    luuNguyetList,
    luuDaiVanSchedule,
    laiNhanCungIndex,
    laiNhanCungInfo,
    phiHoaByPalace,
    huongTamTuHoaByPalace,
    amDuongLy,
    menhCucRelation,
    vongThaiTueMenh,
    vongThaiTueThan,
    nhatNguyetPositions,
    cuc: cuc.name,
    cucVal: cuc.val,
    banMenh,
    amDuongNamNu,
    isThuan,
    isDongHan,
    gender,
    menh: banMenh,
    menhCanChi: menhCanChiName,
    cungMenhIndex: menhPos,
    cungThanIndex: thanPos,
    cungMenh: `Cung ${ZODIACS[menhPos]} (${menhCanChiName})`,
    cungThan: `Cung ${ZODIACS[thanPos]} (${thanCuStr})`,
    thanCuStr,
    chuMenh: getChuMenh(menhPos),
    chuThan: getChuThan(yearChi),
    viewingYear,
    viewingYearName: `${STEMS[viewingYearCan]} ${ZODIACS[viewingYearChi]}`,
    viewingAge,
    cungDaiVanIndex,
    cungTieuVanIndex,
    luuDaiVanIndex,
    cells,
    yearTuHoaInfo: `${yearTuHoa[0]} (Lộc), ${yearTuHoa[1]} (Quyền), ${yearTuHoa[2]} (Khoa), ${yearTuHoa[3]} (Kỵ)`,
    luuTuHoaInfo: `${luuTuHoa[0]} (Lưu Lộc), ${luuTuHoa[1]} (Lưu Quyền), ${luuTuHoa[2]} (Lưu Khoa), ${luuTuHoa[3]} (Lưu Kỵ)`
  };
}

function getChuMenh(chi: number) {
  const map = ['Tham Lang', 'Cự Môn', 'Lộc Tồn', 'Văn Khúc', 'Liêm Trinh', 'Vũ Khúc', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh', 'Văn Khúc', 'Lộc Tồn', 'Cự Môn'];
  return map[chi];
}

function getChuThan(chi: number) {
  const map = ['Linh Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ', 'Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ'];
  return map[chi];
}

export const STAR_BRIGHTNESS: Record<string, string[]> = {
  // Ordered by index 0 (Tí) to 11 (Hợi) — chuẩn Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang)
  "Tử Vi": ["B", "Đ", "M", "B", "V", "M", "M", "Đ", "M", "B", "V", "B"],
  "Thiên Cơ": ["Đ", "Đ", "H", "M", "M", "V", "Đ", "Đ", "V", "M", "M", "H"],
  "Thái Dương": ["H", "Đ", "V", "V", "V", "M", "M", "Đ", "H", "H", "H", "H"],
  "Vũ Khúc": ["V", "M", "V", "Đ", "M", "H", "V", "M", "V", "Đ", "M", "H"],
  "Thiên Đồng": ["V", "H", "M", "Đ", "H", "Đ", "H", "H", "M", "H", "H", "Đ"],
  "Liêm Trinh": ["V", "Đ", "V", "H", "M", "H", "V", "Đ", "V", "H", "M", "H"],
  "Thiên Phủ": ["M", "B", "M", "B", "V", "Đ", "M", "Đ", "M", "B", "V", "Đ"],
  "Thái Âm": ["V", "Đ", "H", "H", "H", "H", "H", "Đ", "V", "M", "M", "M"],
  "Tham Lang": ["H", "M", "Đ", "H", "V", "H", "H", "M", "Đ", "H", "V", "H"],
  "Cự Môn": ["V", "H", "V", "M", "H", "H", "V", "H", "Đ", "M", "H", "Đ"],
  "Thiên Tướng": ["V", "Đ", "M", "H", "V", "Đ", "V", "Đ", "M", "H", "V", "Đ"],
  "Thiên Lương": ["V", "Đ", "V", "V", "M", "H", "M", "Đ", "V", "H", "M", "H"],
  "Thất Sát": ["M", "Đ", "M", "H", "H", "V", "M", "Đ", "M", "H", "H", "V"],
  "Phá Quân": ["M", "V", "H", "H", "Đ", "H", "M", "V", "H", "H", "Đ", "H"],

  // Lục sát tinh, Văn tinh & các phụ tinh quan trọng có đắc hãm
  "Kình Dương": ["H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H"],
  "Đà La": ["H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H"],
  "Địa Không": ["H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ"],
  "Địa Kiếp": ["H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ"],
  "Hỏa Tinh": ["H", "H", "Đ", "Đ", "Đ", "Đ", "Đ", "Đ", "H", "H", "Đ", "H"],
  "Linh Tinh": ["H", "H", "Đ", "Đ", "Đ", "Đ", "Đ", "Đ", "H", "H", "Đ", "H"],
  "Văn Xương": ["B", "M", "H", "B", "Đ", "M", "H", "Đ", "Đ", "M", "H", "Đ"],
  "Văn Khúc": ["M", "M", "B", "Đ", "M", "M", "H", "Đ", "Đ", "M", "H", "V"],
  "Thiên Hình": ["H", "H", "Đ", "Đ", "H", "H", "H", "H", "Đ", "Đ", "H", "H"],
  "Thiên Riêu": ["H", "H", "H", "Đ", "H", "H", "H", "H", "H", "Đ", "Đ", "Đ"],
  "Thiên Khốc": ["Đ", "Đ", "H", "Đ", "H", "H", "Đ", "Đ", "H", "Đ", "H", "H"],
  "Thiên Hư": ["Đ", "H", "H", "Đ", "H", "H", "Đ", "H", "H", "Đ", "H", "H"],
  "Tang Môn": ["H", "H", "Đ", "Đ", "H", "H", "H", "H", "Đ", "Đ", "H", "H"],
  "Bạch Hổ": ["H", "H", "Đ", "Đ", "H", "H", "H", "H", "Đ", "Đ", "H", "H"],
  "Đại Hao": ["H", "H", "Đ", "Đ", "H", "H", "H", "H", "Đ", "Đ", "H", "H"],
  "Tiểu Hao": ["H", "H", "Đ", "Đ", "H", "H", "H", "H", "Đ", "Đ", "H", "H"],
};

export const getStarBrightness = (star: string, index: number): string => {
  const cleanStar = star.replace(/^Lưu\s+/, '');
  const levels = STAR_BRIGHTNESS[cleanStar];
  if (!levels) return '';
  const val = levels[mod12(index)];
  return val ? `(${val})` : '';
};
