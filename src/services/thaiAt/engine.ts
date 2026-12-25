import { Solar } from 'lunar-javascript';
import {
  ThaiAtAnnualEventSignal,
  ThaiAtAnnualPrediction,
  ThaiAtChart,
  ThaiAtHanPeriod,
  ThaiAtHexagramInfo,
  ThaiAtInput,
  ThaiAtKyBienPeriod,
  ThaiAtLifetimeMilestone,
  ThaiAtMonthlyForecast,
  ThaiAtMovingLineInfo,
  ThaiAtNguVanLucKhi,
  ThaiAtPalaceInfo,
  ThaiAtPhiLocMa,
  ThaiAtPillarInfo,
  ThaiAtSolarTermQiState,
  ThaiAtStar,
  ThaiAtToanAnalysis,
} from './types';
import {
  AM_CUNG_NUMS,
  BAT_MON,
  BRANCHES_12,
  CAN_LOC_MA_START,
  CAN_NAP_GIAP_SCORES,
  CHI_NAP_GIAP_SCORES,
  CHI_PALACES_12,
  CHI_TO_PALACE,
  CUNG_PHU_EVENT_TEMPLATES,
  CUU_TINH_TRUC_PHU,
  DUONG_CUNG_NUMS,
  ELEMENT_SCORES,
  FOUR_CORNER_GROUPS,
  HEXAGRAMS_64,
  LINE_POS_NAMES,
  LUC_HOP_CHI,
  NAP_AM_30_PAIRS,
  NGOAI_CUNG_TRO_KHACH,
  NGUYEN_NAMES,
  NGU_AM_TOAN_MEANINGS,
  NGU_HOA_HAN_START,
  NGU_VAN_HEALTH_BY_CAN,
  NINE_PALACE_QI_MEANINGS,
  NOI_CUNG_TRO_CHU,
  PALACES_RING_CLOCKWISE,
  PALACE_TO_BIET_SO,
  PALACE_TO_CHI,
  QI_STATE_ORDER,
  SIXTY_JIAZI,
  SOLAR_TERM_8_LIST,
  SOLAR_TERM_QI_RING,
  STAR_NAMES,
  STEMS_10,
  THAI_AT_16_PALACES,
  THAI_AT_TO_16_PALACES,
  TRIGRAM_BITS,
  getPhiPhuPalace,
  getThuyKichOmen,
} from './constants';

const CAN_MAP: Record<string, string> = {
  '甲': 'Giáp', '乙': 'Ất', '丙': 'Bính', '丁': 'Đinh', '戊': 'Mậu',
  '己': 'Kỷ', '庚': 'Canh', '辛': 'Tân', '壬': 'Nhâm', '癸': 'Quý',
};

const CHI_MAP: Record<string, string> = {
  '子': 'Tý', '丑': 'Sửu', '寅': 'Dần', '卯': 'Mão', '辰': 'Thìn', '巳': 'Tỵ',
  '午': 'Ngọ', '未': 'Mùi', '申': 'Thân', '酉': 'Dậu', '戌': 'Tuất', '亥': 'Hợi',
};

const translateCan = (c: string): string => CAN_MAP[c] || c;
const translateChi = (c: string): string => CHI_MAP[c] || c;
const translateGanZhi = (gz: string): string => {
  if (!gz) return '';
  const trimmed = gz.trim();
  if (trimmed.includes(' ')) return trimmed;
  const chars = trimmed.split('');
  if (chars.length >= 2 && CAN_MAP[chars[0]] && CHI_MAP[chars[1]]) {
    return `${translateCan(chars[0])} ${translateChi(chars[1])}`;
  }
  return trimmed;
};

const toUtcMs = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d);
const DAY_MS = 86400000;

const STEM_ELEMENTS: Record<string, 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ'> = {
  'Giáp': 'Mộc', 'Ất': 'Mộc',
  'Bính': 'Hỏa', 'Đinh': 'Hỏa',
  'Mậu': 'Thổ', 'Kỷ': 'Thổ',
  'Canh': 'Kim', 'Tân': 'Kim',
  'Nhâm': 'Thủy', 'Quý': 'Thủy',
};

const CHI_ELEMENTS: Record<string, 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ'> = {
  'Hợi': 'Thủy', 'Tý': 'Thủy',
  'Dần': 'Mộc', 'Mão': 'Mộc',
  'Tỵ': 'Hỏa', 'Ngọ': 'Hỏa',
  'Thân': 'Kim', 'Dậu': 'Kim',
  'Sửu': 'Thổ', 'Thìn': 'Thổ', 'Mùi': 'Thổ', 'Tuất': 'Thổ',
};

const GENERATES: Record<string, string> = {
  'Mộc': 'Hỏa', 'Hỏa': 'Thổ', 'Thổ': 'Kim', 'Kim': 'Thủy', 'Thủy': 'Mộc',
};

const CONTROLS: Record<string, string> = {
  'Mộc': 'Thổ', 'Thổ': 'Thủy', 'Thủy': 'Hỏa', 'Hỏa': 'Kim', 'Kim': 'Mộc',
};

export class ThaiAtEngine {
  /**
   * Di chuyển theo vòng 16 cung Thái Ất
   */
  static movePalace(startCungId: string, steps: number, isClockwise: boolean = true): string {
    const idx = PALACES_RING_CLOCKWISE.indexOf(startCungId);
    if (idx === -1) return startCungId;
    const dir = isClockwise ? 1 : -1;
    const newIdx = ((idx + steps * dir) % 16 + 16) % 16;
    return PALACES_RING_CLOCKWISE[newIdx];
  }

  /**
   * Di chuyển theo vòng 12 Địa Chi
   */
  static moveChiPalace(startCungId: string, steps: number, isClockwise: boolean = true): string {
    const idx = CHI_PALACES_12.indexOf(startCungId);
    if (idx === -1) return startCungId;
    const dir = isClockwise ? 1 : -1;
    const newIdx = ((idx + steps * dir) % 12 + 12) % 12;
    return CHI_PALACES_12[newIdx];
  }

  /**
   * Cung đối diện trên vòng 16 cung (cách 8 bước)
   */
  static getOppositePalace(cungId: string): string {
    return this.movePalace(cungId, 8, true);
  }

  /**
   * Khoảng cách thuận chiều kim đồng hồ trên vòng 16 cung (0..15)
   */
  static getClockwiseSteps16(fromCungId: string, toCungId: string): number {
    const fromIdx = PALACES_RING_CLOCKWISE.indexOf(fromCungId);
    const toIdx = PALACES_RING_CLOCKWISE.indexOf(toCungId);
    if (fromIdx === -1 || toIdx === -1) return 0;
    return (toIdx - fromIdx + 16) % 16;
  }

  /**
   * 1. Tuế Kể (Năm) - Thái Ất Thần Kinh trang 50-55
   */
  static calcTueKe(lunarYear: number) {
    const tichTue = 10155916 + (lunarYear - 1999);
    const kyDu = ((tichTue - 1) % 360 + 360) % 360 + 1;
    const nguyen = Math.floor((kyDu - 1) / 72) + 1; // 1..5
    const cuc = ((kyDu - 1) % 72) + 1; // 1..72
    const tichTrungCo = lunarYear + 12607;
    return { tichTue, kyDu, nguyen, cuc, tichTrungCo };
  }

  /**
   * 2. Nguyệt Kể (Tháng) - Thái Ất Thần Kinh trang 67
   * Lấy Kỷ Dư của NĂM TRƯỚC * 12 + 2 + Tháng hiện tại
   */
  static calcNguyetKe(tueKeKyDu: number, lunarMonth: number) {
    const prevYearKyDu = ((tueKeKyDu - 2) % 360 + 360) % 360 + 1;
    const tichThang = prevYearKyDu * 12 + 2 + Math.abs(lunarMonth);
    const nguyetKyDu = ((tichThang - 1) % 360 + 360) % 360 + 1;
    const nguyenThang = Math.floor((nguyetKyDu - 1) / 72) + 1;
    const cucThang = ((nguyetKyDu - 1) % 72) + 1;
    return { tichThang, nguyetKyDu, nguyenThang, cucThang };
  }

  /**
   * Tìm ngày Tiết Đông Chí (tháng 12 DL) hoặc Hạ Chí (tháng 6 DL) chuẩn theo lunar-javascript
   */
  static findSolsticeSolar(year: number, type: 'dong_chi' | 'ha_chi'): { year: number; month: number; day: number; utc: number } {
    const targetJieQi = type === 'dong_chi' ? '冬至' : '夏至';
    const month = type === 'dong_chi' ? 12 : 6;
    for (let d = 19; d <= 24; d++) {
      const s = Solar.fromYmd(year, month, d);
      if (s.getLunar().getJieQi() === targetJieQi) {
        return { year, month, day: d, utc: toUtcMs(year, month, d) };
      }
    }
    const fallbackDay = type === 'dong_chi' ? 21 : 21;
    return { year, month, day: fallbackDay, utc: toUtcMs(year, month, fallbackDay) };
  }

  /**
   * Tìm ngày Giáp Tý (hoặc Giáp Tý / Giáp Ngọ) đầu tiên trên hoặc sau ngày Tiết khí
   */
  static findFirstStemBranchOnOrAfter(
    solsticeUtc: number,
    targets: string[],
  ): { solar: InstanceType<typeof Solar>; utc: number; ganZhiVi: string } {
    for (let offset = 0; offset < 60; offset++) {
      const dt = new Date(solsticeUtc + offset * DAY_MS);
      const s = Solar.fromYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
      const gz = s.getLunar().getDayInGanZhi();
      if (targets.includes(gz)) {
        return {
          solar: s,
          utc: solsticeUtc + offset * DAY_MS,
          ganZhiVi: translateGanZhi(gz),
        };
      }
    }
    const dt = new Date(solsticeUtc);
    const s = Solar.fromYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    return { solar: s, utc: solsticeUtc, ganZhiVi: translateGanZhi(s.getLunar().getDayInGanZhi()) };
  }

  /**
   * 3. Nhật Kể Nhân Mệnh (trang 212-214 - Luôn dùng Khối Dương)
   * & 4. Thời Kế (trang 68-69 - Khối Dương sau Đông Chí, Khối Âm sau Hạ Chí)
   */
  static calcNhatKeVaThoiKe(solarYear: number, solarMonth: number, solarDay: number, timeChi: string) {
    const birthUtc = toUtcMs(solarYear, solarMonth, solarDay);

    // Nhật Kể: quét Đông Chí của các năm solarYear, solarYear-1, solarYear-2 để chọn ngày Giáp Tý gần nhất <= ngày sinh
    const dongChis = [
      this.findSolsticeSolar(solarYear, 'dong_chi'),
      this.findSolsticeSolar(solarYear - 1, 'dong_chi'),
      this.findSolsticeSolar(solarYear - 2, 'dong_chi'),
    ];
    let bestGiapTy: { solar: InstanceType<typeof Solar>; utc: number; ganZhiVi: string } | null = null;
    for (const dc of dongChis) {
      const gt = this.findFirstStemBranchOnOrAfter(dc.utc, ['甲子']);
      if (gt.utc <= birthUtc) {
        if (!bestGiapTy || gt.utc > bestGiapTy.utc) {
          bestGiapTy = gt;
        }
      }
    }
    if (!bestGiapTy) {
      bestGiapTy = this.findFirstStemBranchOnOrAfter(dongChis[2].utc, ['甲子']);
    }

    const nhatKeKyDu = Math.floor((birthUtc - bestGiapTy.utc) / DAY_MS) + 1;
    const nguyenNgay = Math.floor((((nhatKeKyDu - 1) % 360) + 360) % 360 / 72) + 1;
    const cucNgay = ((nhatKeKyDu - 1) % 72) + 1;
    const ngaySoGiapTySauDongChi = `${bestGiapTy.solar.getDay()}/${bestGiapTy.solar.getMonth()}/${bestGiapTy.solar.getYear()} (${bestGiapTy.ganZhiVi})`;

    // Thời Kế: xét Đông Chí và Hạ Chí gần nhất <= birthUtc
    const allSolstices = [
      { ...this.findSolsticeSolar(solarYear, 'dong_chi'), isYang: true },
      { ...this.findSolsticeSolar(solarYear, 'ha_chi'), isYang: false },
      { ...this.findSolsticeSolar(solarYear - 1, 'dong_chi'), isYang: true },
      { ...this.findSolsticeSolar(solarYear - 1, 'ha_chi'), isYang: false },
      { ...this.findSolsticeSolar(solarYear - 2, 'dong_chi'), isYang: true },
    ]
      .filter((s) => s.utc <= birthUtc)
      .sort((a, b) => b.utc - a.utc);

    const activeSolstice = allSolstices[0] || { ...this.findSolsticeSolar(solarYear - 1, 'dong_chi'), isYang: true };
    const isYangTime = activeSolstice.isYang;

    let timeRef = this.findFirstStemBranchOnOrAfter(activeSolstice.utc, ['甲子', '甲午']);
    if (timeRef.utc > birthUtc) {
      const prevSol = allSolstices[1] || this.findSolsticeSolar(solarYear - 1, isYangTime ? 'ha_chi' : 'dong_chi');
      timeRef = this.findFirstStemBranchOnOrAfter(prevSol.utc, ['甲子', '甲午']);
    }

    const daysFromTimeRef = Math.floor((birthUtc - timeRef.utc) / DAY_MS) + 1;
    const hourOrder = Math.max(1, BRANCHES_12.indexOf(timeChi) + 1); // 1..12 (Tý=1..Hợi=12)
    const tichGio = (daysFromTimeRef - 1) * 12 + hourOrder;
    const cucGio = ((tichGio - 1) % 72 + 72) % 72 + 1;

    return {
      nhatKeKyDu,
      nguyenNgay,
      cucNgay,
      ngaySoGiapTySauDongChi,
      isYangTime,
      tichGio,
      cucGio,
    };
  }

  /**
   * An Thái Ất (chu kỳ 24, mỗi cung 3)
   */
  static anThaiAt(kyOrCuc: number, isYang: boolean): string {
    const rem24 = ((kyOrCuc - 1) % 24 + 24) % 24 + 1;
    const idx = Math.floor((rem24 - 1) / 3); // 0..7
    const seq = isYang ? [1, 2, 3, 4, 6, 7, 8, 9] : [9, 8, 7, 6, 4, 3, 2, 1];
    const palaceNum = seq[idx];
    return THAI_AT_TO_16_PALACES[palaceNum];
  }

  /**
   * An Thần Kể (Kể Thần) - trang 70-71 (12 Địa Chi đi nghịch trên vòng 16 cung)
   */
  static anThanKe(ky: number, isYang: boolean): string {
    const rem12 = ((ky - 1) % 12 + 12) % 12; // 0..11
    const yangRing = ['t4', 't2', 't1', 't16', 't14', 't13', 't12', 't10', 't9', 't8', 't6', 't5'];
    const yinRing = ['t12', 't10', 't9', 't8', 't6', 't5', 't4', 't2', 't1', 't16', 't14', 't13'];
    return isYang ? yangRing[rem12] : yinRing[rem12];
  }

  /**
   * An Văn Xương (Thiên Mục) - trang 71-72 (vòng 18 bước, lưu 2 ở Càn/Khôn hoặc Tốn/Cấn)
   */
  static anVanXuong(ky: number, isYang: boolean): string {
    const rem18 = ((ky - 1) % 18 + 18) % 18; // 0..17
    const yangRing = [
      't12', 't13', 't14', 't15', 't15', 't16', 't1', 't2', 't3',
      't4', 't5', 't6', 't7', 't8', 't9', 't10', 't11', 't11',
    ];
    const yinRing = [
      't4', 't5', 't6', 't7', 't7', 't8', 't9', 't10', 't11',
      't12', 't13', 't14', 't15', 't16', 't1', 't2', 't3', 't3',
    ];
    return isYang ? yangRing[rem18] : yinRing[rem18];
  }

  /**
   * An Thủy Kích (Khách Mục) - trang 72-73
   * Đếm từ Thần Kể thuận tới Văn Xương được bao nhiêu cung, từ Cấn (Dương) / Khôn (Âm) đếm thuận bấy nhiêu cung
   */
  static anThuyKich(thanKeCung: string, vanXuongCung: string, _isYang: boolean): string {
    const stepsInclusive = this.getClockwiseSteps16(thanKeCung, vanXuongCung) + 1;
    // Chuẩn Thái Ất Thần Kinh trang 72-73: cả Khối Dương lẫn Khối Âm đều khởi từ Cấn (t3)
    const baseCung = 't3';
    return this.movePalace(baseCung, stepsInclusive - 1, true);
  }

  /**
   * An Kể Định - trang 80, 244
   * Đếm từ Thần Hợp thuận tới Văn Xương bao nhiêu bước, từ Thái Tuế tiến bấy nhiêu bước
   */
  static anKeDinh(thanHopCung: string, vanXuongCung: string, thaiTueCung: string): string {
    const dist = this.getClockwiseSteps16(thanHopCung, vanXuongCung);
    return this.movePalace(thaiTueCung, dist, true);
  }

  /**
   * Tính Toán (Chủ Toán / Khách Toán / Định Toán) - trang 73-74
   */
  static calcToan(startCung: string, thaiAtCung: string): number {
    if (startCung === thaiAtCung) {
      return PALACE_TO_BIET_SO[startCung] || 1;
    }
    const startIdx = PALACES_RING_CLOCKWISE.indexOf(startCung);
    const taIdx = PALACES_RING_CLOCKWISE.indexOf(thaiAtCung);
    if (startIdx === -1 || taIdx === -1) return 1;

    let sum = 0;
    let idx = startIdx;
    let isStart = true;
    while (idx !== taIdx) {
      const pId = PALACES_RING_CLOCKWISE[idx];
      // Trang 73-74: Nếu cung xuất phát là gián thần thì tính 1 toán; các cung gián khác giữa đường tính 0
      sum += PALACE_TO_BIET_SO[pId] ?? (isStart ? 1 : 0);
      isStart = false;
      idx = (idx + 1) % 16;
    }
    return sum > 0 ? sum : 1;
  }

  /**
   * Tính cung Đại Tướng và Tham Tướng từ Toán số
   */
  static getDaiThamFromToan(toan: number): { daiNum: number; daiCung: string; thamNum: number; thamCung: string } {
    const unit = toan % 10;
    // Trang 74: Nếu số toán là 10, 20, 30, 40 thì lấy 1, 2, 3, 4 để an Đại Tướng; nếu 5, 15, 25, 35 thì lấy 5 (Trung cung)
    const baseNum = unit === 0 ? (Math.floor(toan / 10) % 10 || 5) : unit;
    const daiNum = baseNum === 0 || baseNum === 5 ? 5 : baseNum;
    const thamRaw = (daiNum * 3) % 10;
    const thamNum = thamRaw === 0 || thamRaw === 5 ? 5 : thamRaw;
    return {
      daiNum,
      daiCung: THAI_AT_TO_16_PALACES[daiNum] || 'trung',
      thamNum,
      thamCung: THAI_AT_TO_16_PALACES[thamNum] || 'trung',
    };
  }

  static describeToanNature(toan: number): { nature: string; isHoa: boolean; tamTai: string[]; nguAm: string } {
    const tamTai: string[] = [];
    const khuyetTags: string[] = [];
    let baseNature = '';
    let isHoa = false;

    const tens = Math.floor(toan / 10);
    const units = toan % 10;

    // Tam Tài của Toán (Trang 132-138 & 244):
    // - Vô Thiên (Không Trời): Toán từ 1..9 (chưa có hàng chục >= 10)
    // - Vô Địa (Không Đất): Hàng đơn vị từ 1..4 (1..4, 11..14, 21..24, 31..34 - chưa tới số 5)
    // - Vô Nhân (Không Người): Toán 10, 20, 30, 40 (hàng đơn vị bằng 0, chưa qua số 1)
    if (toan < 10) {
      khuyetTags.push('Vô Thiên');
      tamTai.push(`Toán ${toan} (từ 1 đến 9): Vô Thiên (Không Trời - thiếu thiên thời trợ lực).`);
    }
    if (units >= 1 && units <= 4) {
      khuyetTags.push('Vô Địa');
      tamTai.push(`Toán ${toan} (lẻ đơn vị 1..4 chưa tới 5): Vô Địa (Không Đất - nền tảng địa lợi chưa vững).`);
    }
    if (toan >= 10 && units === 0) {
      khuyetTags.push('Vô Nhân');
      tamTai.push(`Toán ${toan} (chẵn chục 10, 20, 30, 40): Vô Nhân (Không Người - thiếu nhân hòa trợ lực).`);
    }

    if (toan < 10) {
      baseNature = toan % 2 === 1 ? 'Dương Đơn' : 'Âm Đơn';
    } else if (units === 0) {
      baseNature = tens % 2 === 1 ? 'Dương Chẵn Chục' : 'Âm Chẵn Chục';
    } else if (tens % 2 === 1 && units % 2 === 1) {
      baseNature = 'Thuần Dương';
      tamTai.push(`Toán ${toan} Thuần Dương (Trùng Dương): khí cương mạnh, nên lấy nhu hòa chế ngự.`);
    } else if (tens % 2 === 0 && units % 2 === 0) {
      baseNature = 'Trùng Âm (Tạp Âm)';
      isHoa = false;
      tamTai.push(`Toán ${toan} Trùng Âm (Tạp Âm - Bất Hòa): khí âm thiên lệch, dễ trì trệ hoặc biến động ngầm.`);
    } else if (units === 5) {
      baseNature = 'Hòa Trung (Chứa số 5)';
      isHoa = false;
    } else {
      baseNature = 'Âm Dương Hòa';
      isHoa = true;
    }

    const nature = khuyetTags.length > 0 ? `${baseNature} (${khuyetTags.join(', ')})` : `${baseNature} (Tam Tài Đủ)`;

    // Ngũ Âm của Toán (Trang 108, 204-206): 1,2 Cung (Thổ); 3,4 Chủy (Hỏa); 5,6 Vũ (Thủy); 7,8 Thương (Kim); 9,0 Giốc (Mộc)
    const nguAmByUnit: Record<number, string> = {
      1: 'Cung (Thổ)',
      2: 'Cung (Thổ)',
      3: 'Chủy (Hỏa)',
      4: 'Chủy (Hỏa)',
      5: 'Vũ (Thủy)',
      6: 'Vũ (Thủy)',
      7: 'Thương (Kim)',
      8: 'Thương (Kim)',
      9: 'Giốc (Mộc)',
      0: 'Giốc (Mộc)',
    };
    return { nature, isHoa, tamTai, nguAm: nguAmByUnit[units] || 'Cung (Thổ)' };
  }

  static analyzeToan(
    chuToan: number,
    khachToan: number,
    dinhToan: number,
    thaiAtCung: string,
    vanXuongCung: string,
    khachMucCung: string,
    keDinhCung: string,
  ): ThaiAtToanAnalysis {
    const chuDesc = this.describeToanNature(chuToan);
    const khachDesc = this.describeToanNature(khachToan);
    const dinhDesc = this.describeToanNature(dinhToan);

    const warnings = [...chuDesc.tamTai, ...khachDesc.tamTai];
    if (vanXuongCung === thaiAtCung) {
      warnings.push('Văn Xương đồng cung Thái Ất (Yểm / Tù Chủ): lực Chủ Toán bị kiềm tỏa tại chỗ.');
    }
    if (khachMucCung === thaiAtCung) {
      const bietSo = PALACE_TO_BIET_SO[thaiAtCung] || 0;
      warnings.push(`Thủy Kích đồng cung Thái Ất (Yểm / Tù Khách): Khách Toán cơ sở là ${khachToan} (một số bảng Lập Thành cộng 10 thành ${bietSo + 10}, cùng hàng đơn vị ${bietSo}).`);
    }
    if (keDinhCung === thaiAtCung) {
      warnings.push('Kể Định đồng cung Thái Ất: định số quy tụ trực tiếp về gốc Thái Ất.');
    }

    const chuBiKhac = !chuDesc.isHoa && khachDesc.isHoa;
    const khachBiKhac = chuDesc.isHoa && !khachDesc.isHoa;
    let winnerSummary = '';
    if (chuToan > khachToan && chuDesc.isHoa) {
      winnerSummary = 'Chủ thắng Khách: Chủ Toán đắc Hòa và số lớn hơn, nội lực vững vàng, nên giữ thế chủ động thủ chính.';
    } else if (khachBiKhac) {
      winnerSummary = 'Chủ đắc Hòa, Khách bất hòa: Người biết giữ chính đạo và kỷ cương sẽ thắng thế dài lâu.';
    } else if (chuBiKhac || khachToan > chuToan) {
      winnerSummary = 'Khách vượng hơn Chủ: Hoàn cảnh bên ngoài biến động mạnh, cần mềm dẻo thích nghi và tránh đối đầu trực diện.';
    } else if (chuToan === khachToan) {
      winnerSummary = 'Chủ Khách ngang tài ngang sức: Cục diện cân bằng, thành bại quyết định bởi thời điểm và nhân hòa.';
    } else {
      winnerSummary = 'Chủ Khách đều có khuyết điểm (Bất Hòa): Cần tu dưỡng nội công, chờ thời vận chuyển dịch rồi hãy mưu đại sự.';
    }

    return {
      chuToan,
      khachToan,
      dinhToan,
      chuNature: chuDesc.nature,
      khachNature: khachDesc.nature,
      dinhNature: dinhDesc.nature,
      chuHoa: chuDesc.isHoa,
      khachHoa: khachDesc.isHoa,
      tamTaiWarnings: warnings,
      nguAmChu: chuDesc.nguAm,
      nguAmKhach: khachDesc.nguAm,
      winnerSummary,
    };
  }

  /**
   * An Bộ Tứ Thần (Tứ Thần, Trực Phù, Địa Ất, Thiên Ất) - chu kỳ 36 (3 bước/cung)
   */
  static anTuThanBo(ky: number): { tuThan: string; trucPhuTuThan: string; diaAt: string; thienAt: string } {
    const ring12 = ['t15', 't9', 't3', 't5', 'trung', 't13', 't11', 't1', 't7', 't8', 't12', 't4'];
    const rem36 = ((ky - 1) % 36 + 36) % 36;
    const slot = Math.floor(rem36 / 3); // 0..11
    return {
      tuThan: ring12[slot],
      trucPhuTuThan: ring12[(slot + 4) % 12],
      diaAt: ring12[(slot + 8) % 12],
      thienAt: ring12[(slot + 5) % 12],
    };
  }

  /**
   * An Thần Cơ (3 ngày/1 cung, khởi Ngọ đi thuận), Dân Cơ (1 ngày/1 cung, khởi Tuất đi thuận),
   * Quân Cơ (30 ngày/1 cung, khởi Ngọ đi thuận), Ngũ Phúc, Đại Du, Tiểu Du
   */
  static anDuTinhVaCo(ky: number, tichTrungCo: number, useTrungCoForCoTinh: boolean = false) {
    const ringChiFromNgo = ['t9', 't10', 't12', 't13', 't14', 't16', 't1', 't2', 't4', 't5', 't6', 't8'];
    const ringChiFromTuat = ['t14', 't16', 't1', 't2', 't4', 't5', 't6', 't8', 't9', 't10', 't12', 't13'];

    // Chuẩn sách trang 76-78: Tuế Kể (năm) dùng tichTrungCo; Nhân Mệnh (trang 244) dùng nhatKeKyDu
    const baseCo = useTrungCoForCoTinh ? tichTrungCo : ky;
    const rem36 = ((baseCo - 1) % 36 + 36) % 36;
    const thanCoCung = ringChiFromNgo[Math.floor(rem36 / 3)];
    const danCoCung = ringChiFromTuat[((baseCo - 1) % 12 + 12) % 12];
    const quanCoCung = ringChiFromNgo[Math.floor((((baseCo - 1) % 360 + 360) % 360) / 30)];

    // Ngũ Phúc (Trang 75-76, chu kỳ 225, 45/cung): 1 Kiền ('t15') -> 2 Cấn ('t3') -> 3 Tốn ('t7') -> 4 Khôn ('t11') -> 5 Giữa ('trung')
    const nguPhucSeq = ['t15', 't3', 't7', 't11', 'trung'];
    const rem225 = ((tichTrungCo - 1) % 225 + 225) % 225;
    const nguPhucCung = nguPhucSeq[Math.floor(rem225 / 45)];

    // Đại Du (Trang 100 & 103, chu kỳ 288, 36/cung qua 8 cung chính khởi từ Khôn 7 -> Khảm 8 -> Tốn 9 -> Kiền 1 -> Ly 2 -> Cấn 3 -> Chấn 4 -> Đoài 6)
    const chinhRing = ['t11', 't1', 't7', 't15', 't9', 't3', 't5', 't13'];
    const rem288 = ((tichTrungCo - 1) % 288 + 288) % 288;
    const daiDuCung = chinhRing[Math.floor(rem288 / 36)];

    // Tiểu Du (Trang 101 & 240, chu kỳ 24, 3/cung qua 8 cung chính theo Biệt số 1,2,3,4,6,7,8,9 khởi Càn)
    const tieuDuRing = ['t15', 't9', 't3', 't5', 't13', 't11', 't1', 't7'];
    const rem24 = ((ky - 1) % 24 + 24) % 24;
    const tieuDuCung = tieuDuRing[Math.floor(rem24 / 3)];

    return {
      thanCoCung,
      danCoCung,
      quanCoCung,
      nguPhucCung,
      daiDuCung,
      tieuDuCung,
    };
  }

  /**
   * An Bát Môn Trực Sử (trang 92-96)
   */
  static anBatMon(tichTue: number): { trucSuMon: string; batMonMap: Record<string, string> } {
    const rem240 = ((tichTue - 1) % 240 + 240) % 240;
    const cuaIdx = Math.floor(rem240 / 30); // 0..7
    const trucSuMon = BAT_MON[cuaIdx] || 'Khai';
    const cungCua = ['t15', 't1', 't3', 't5', 't7', 't9', 't11', 't13'];
    const batMonMap: Record<string, string> = {};
    for (let i = 0; i < 8; i++) {
      batMonMap[cungCua[i]] = BAT_MON[(cuaIdx + i) % 8];
    }
    return { trucSuMon, batMonMap };
  }

  /**
   * An Cửu Tinh Trực Phù (Phép Tôn - trang 81-85)
   * Đặt sao Trực Phù (theo chu kỳ 90, mỗi sao 10) vào cung Lục Nghi của Can (nếu Can là Giáp thì tra tuần Giáp), rồi xoay tiếp 8 sao còn lại.
   */
  static calcCuuTinhTrucPhu(
    ky: number,
    dayCan: string,
    dayGanZhi?: string,
  ): { star: string; palaceId: string; lucNghi: string }[] {
    const giapTuanMap: Record<string, string> = {
      'Giáp Tý': 'Mậu',
      'Giáp Tuất': 'Kỷ',
      'Giáp Thân': 'Canh',
      'Giáp Ngọ': 'Tân',
      'Giáp Thìn': 'Nhâm',
      'Giáp Dần': 'Quý',
    };
    const resolvedStem = dayCan === 'Giáp' && dayGanZhi ? (giapTuanMap[dayGanZhi] || 'Mậu') : (dayCan === 'Giáp' ? 'Mậu' : dayCan);
    const trucPhuIdx = Math.floor((((ky - 1) % 90 + 90) % 90) / 10); // 0..8
    const foundAnchor = CUU_TINH_TRUC_PHU.findIndex((item) => item.lucNghi === resolvedStem);
    const anchorIdx = foundAnchor >= 0 ? foundAnchor : 0;

    return Array.from({ length: CUU_TINH_TRUC_PHU.length }, (_, offset) => {
      const starItem = CUU_TINH_TRUC_PHU[(trucPhuIdx + offset) % CUU_TINH_TRUC_PHU.length];
      const palaceItem = CUU_TINH_TRUC_PHU[(anchorIdx + offset) % CUU_TINH_TRUC_PHU.length];
      return {
        star: starItem.star,
        palaceId: palaceItem.palaceId,
        lucNghi: starItem.lucNghi,
      };
    });
  }

  /**
   * Lấy thông tin Trụ & Điểm Nạp Giáp + Nạp Âm (trang 209-211)
   */
  static buildPillarInfo(label: string, rawGanZhi: string): ThaiAtPillarInfo {
    const gz = translateGanZhi(rawGanZhi);
    const [can, chi] = gz.split(' ');
    const jiaziIdx = SIXTY_JIAZI.indexOf(gz);
    const napAmPair = jiaziIdx >= 0 ? NAP_AM_30_PAIRS[Math.floor(jiaziIdx / 2)] : { name: 'Hải Trung Kim', element: 'Kim' as const };
    const canScore = CAN_NAP_GIAP_SCORES[can] || 11;
    const chiScore = CHI_NAP_GIAP_SCORES[chi] || 11;
    const napAmScore = ELEMENT_SCORES[napAmPair.element] || 11;
    return {
      label,
      can,
      chi,
      ganZhi: gz,
      napAm: napAmPair.name,
      napAmElement: napAmPair.element,
      canScore,
      chiScore,
      napAmScore,
      totalScore: canScore + chiScore + napAmScore,
    };
  }

  /**
   * Giải mã 6 hào của quẻ Dịch (bit 0..5 tương ứng Sơ..Thượng, 1 = Dương, 0 = Âm)
   */
  static getHexagramBits(hexNum: number): number[] {
    const def = HEXAGRAMS_64[((hexNum - 1) % 64 + 64) % 64] || HEXAGRAMS_64[0];
    const lower = TRIGRAM_BITS[def.lowerTrigram] || [1, 1, 1];
    const upper = TRIGRAM_BITS[def.upperTrigram] || [1, 1, 1];
    return [...lower, ...upper];
  }

  /**
   * Tra ngược 6 hào (0/1) về Quẻ Dịch 1..64
   */
  static findHexagramByBits(bits: number[]) {
    const lowerMatch = Object.entries(TRIGRAM_BITS).find(
      ([, arr]) => arr[0] === bits[0] && arr[1] === bits[1] && arr[2] === bits[2],
    )?.[0];
    const upperMatch = Object.entries(TRIGRAM_BITS).find(
      ([, arr]) => arr[0] === bits[3] && arr[1] === bits[4] && arr[2] === bits[5],
    )?.[0];
    return (
      HEXAGRAMS_64.find((h) => h.lowerTrigram === lowerMatch && h.upperTrigram === upperMatch) ||
      HEXAGRAMS_64[0]
    );
  }

  /**
   * Tính Hào Vào Việc (Hào Động) & Quẻ Biến theo Địa Chi (Thái Ất Thần Kinh trang 233-236)
   * - Chi Dương (Tý, Dần, Thìn, Ngọ, Thân, Tuất): đếm thuận từ dưới lên chỉ trên các hào Dương
   * - Chi Âm (Sửu, Mão, Tỵ, Mùi, Dậu, Hợi): đếm ngược từ trên xuống chỉ trên các hào Âm
   */
  static calcMovingLineAndChangedHexagram(hexNum: number, targetChi: string): ThaiAtMovingLineInfo {
    const bits = this.getHexagramBits(hexNum);
    const chiIdx = Math.max(0, BRANCHES_12.indexOf(targetChi));
    const steps = chiIdx + 1;
    const isYangChi = ['Tý', 'Dần', 'Thìn', 'Ngọ', 'Thân', 'Tuất'].includes(targetChi);

    let candidates: number[] = [];
    if (isYangChi) {
      for (let i = 1; i <= 6; i++) {
        if (bits[i - 1] === 1) candidates.push(i);
      }
      if (candidates.length === 0) candidates = [1, 2, 3, 4, 5, 6];
    } else {
      for (let i = 6; i >= 1; i--) {
        if (bits[i - 1] === 0) candidates.push(i);
      }
      if (candidates.length === 0) candidates = [6, 5, 4, 3, 2, 1];
    }

    const lineNumber = candidates[(steps - 1) % candidates.length];
    const bitVal = bits[lineNumber - 1];
    const yinYang: 'Dương' | 'Âm' = bitVal === 1 ? 'Dương' : 'Âm';
    const posName = LINE_POS_NAMES[lineNumber - 1] || `${lineNumber}`;
    const lineTitle =
      lineNumber === 1
        ? `Sơ ${yinYang === 'Dương' ? 'Cửu' : 'Lục'}`
        : lineNumber === 6
          ? `Thượng ${yinYang === 'Dương' ? 'Cửu' : 'Lục'}`
          : `${yinYang === 'Dương' ? 'Cửu' : 'Lục'} ${posName}`;
    const lineLabel = `Hào ${lineNumber} (${lineTitle})`;

    const flippedBits = [...bits];
    flippedBits[lineNumber - 1] = bitVal === 1 ? 0 : 1;
    const changedDef = this.findHexagramByBits(flippedBits);

    const timingMap: Record<number, string> = {
      1: 'Đầu năm (Tháng 1–2 Âm lịch): Khởi phát nền tảng, tránh nóng vội hành động lớn (quy ước tham khảo hiện đại — sách cổ không chia cứng theo tháng).',
      2: 'Đầu–Giữa năm (Tháng 3–4 Âm lịch): Trọng tâm gia đạo, nội bộ và cộng sự gần (quy ước tham khảo hiện đại — sách cổ không chia cứng theo tháng).',
      3: 'Giữa năm (Tháng 5–6 Âm lịch): Ngã rẽ chuyển giao nội ngoại, dễ biến động vị trí (quy ước tham khảo hiện đại — sách cổ không chia cứng theo tháng).',
      4: 'Giữa–Cuối năm (Tháng 7–8 Âm lịch): Giao dịch đối ngoại, cơ hội tiếp cận quý nhân (quy ước tham khảo hiện đại — sách cổ không chia cứng theo tháng).',
      5: 'Trọng tâm năm (Tháng 9–10 Âm lịch): Hào Quân vị chủ quyết định thành bại lớn nhất năm (quy ước tham khảo hiện đại — sách cổ không chia cứng theo tháng).',
      6: 'Cuối năm (Tháng 11–12 Âm lịch): Kết thúc chu kỳ, thu hoạch thành quả hoặc chuyển hướng (quy ước tham khảo hiện đại — sách cổ không chia cứng theo tháng).',
    };

    // Chuẩn sách trang 234: Dương vị (1,3,5) ứng hào Dương; Âm vị (2,4,6) ứng hào Âm mới là Đắc Vị / Đắc Chính
    const isCorrectPosition =
      (lineNumber % 2 === 1 && bitVal === 1) ||
      (lineNumber % 2 === 0 && bitVal === 0);

    return {
      lineNumber,
      yinYang,
      lineLabel,
      changedHexagramNumber: changedDef.number,
      changedHexagramName: changedDef.name,
      changedHexagramElement: changedDef.element,
      changedHexagramMeaning: changedDef.meaning,
      timingMeaning: timingMap[lineNumber] || timingMap[1],
      isCorrectPosition,
    };
  }

  /**
   * 6 Kỳ Biến Quẻ (và chu kỳ kế tiếp tới 90+ tuổi) của Quẻ Dựng Nghiệp (trang 235-236)
   * Mỗi hào Dương quản 9 năm, mỗi hào Âm quản 6 năm; sang hết 6 hào thì đổi sang quẻ biến (thuần Âm đi xuống từ Hào 6, thuần Dương đi lên từ Hào 1)
   */
  static calcSixKyBienQue(queDungNghiep: ThaiAtHexagramInfo, ngayChiuKhi: string): ThaiAtKyBienPeriod[] {
    const ngayChiuKhiChi = ngayChiuKhi.split(' ')[1] || 'Tý';
    const startMove = this.calcMovingLineAndChangedHexagram(queDungNghiep.number, ngayChiuKhiChi);
    let goingUp = ['Tý', 'Dần', 'Thìn', 'Ngọ', 'Thân', 'Tuất'].includes(ngayChiuKhiChi);
    let lineCursor = startMove.lineNumber;

    const periods: ThaiAtKyBienPeriod[] = [];
    let currentBits = this.getHexagramBits(queDungNghiep.number);
    let ageCursor = 1;

    for (let k = 0; k < 12; k++) {
      const lineNumber = lineCursor;
      const bitVal = currentBits[lineNumber - 1];
      const yearsPerLine = bitVal === 1 ? 9 : 6;
      const hexBefore = this.findHexagramByBits(currentBits);

      const nextBits = [...currentBits];
      nextBits[lineNumber - 1] = bitVal === 1 ? 0 : 1;
      const hexAfter = this.findHexagramByBits(nextBits);

      const posName = LINE_POS_NAMES[lineNumber - 1] || `${lineNumber}`;
      const lineTitle =
        lineNumber === 1
          ? `Sơ ${bitVal === 1 ? 'Cửu' : 'Lục'}`
          : lineNumber === 6
            ? `Thượng ${bitVal === 1 ? 'Cửu' : 'Lục'}`
            : `${bitVal === 1 ? 'Cửu' : 'Lục'} ${posName}`;

      const startAge = ageCursor;
      const endAge = startAge + yearsPerLine - 1;
      ageCursor = endAge + 1;

      periods.push({
        kyIndex: k + 1,
        startAge,
        endAge,
        lineNumber,
        lineLabel: `Hào ${lineNumber} (${lineTitle})`,
        yearsPerLine,
        hexagramNumber: hexBefore.number,
        hexagramName: hexBefore.name,
        meaning: hexBefore.meaning,
        changedHexagramNumber: hexAfter.number,
        changedHexagramName: hexAfter.name,
        changedMeaning: hexAfter.meaning,
      });

      currentBits = nextBits;
      if (ageCursor > 92) break;

      if ((k + 1) % 6 === 0) {
        const allZero = currentBits.every((b) => b === 0);
        const allOne = currentBits.every((b) => b === 1);
        if (allZero) {
          goingUp = false;
          lineCursor = 6;
        } else if (allOne) {
          goingUp = true;
          lineCursor = 1;
        } else {
          goingUp = !goingUp;
          lineCursor = goingUp ? 1 : 6;
        }
      } else {
        lineCursor = goingUp
          ? (lineCursor % 6) + 1
          : ((lineCursor - 2 + 6) % 6) + 1;
      }
    }

    return periods;
  }

  /**
   * Tính Quẻ Dựng Nghiệp, Quẻ Lưu Niên & Ngày Chịu Khí (trang 218-236)
   */
  static calcHexagramsAndChiuKhi(
    tongSoKe: number,
    dayScore: number,
    hourScore: number,
    dayGanZhi: string,
    agePassed: number,
    viewingYearChi: string = 'Ngọ',
  ): {
    queDungNghiep: ThaiAtHexagramInfo;
    queLuuNien: ThaiAtHexagramInfo;
    queLuuNienMovingLine: ThaiAtMovingLineInfo;
    ngayChiuKhi: string;
    soChiuKhi: number;
  } {
    const soChiuKhi = ((dayScore + hourScore + 55 - 1) % 60 + 60) % 60 + 1;
    const dayIdx = SIXTY_JIAZI.indexOf(dayGanZhi);
    const chiuKhiIdx = dayIdx >= 0 ? ((dayIdx - (soChiuKhi - 1)) % 60 + 60) % 60 : 0;
    const ngayChiuKhi = SIXTY_JIAZI[chiuKhiIdx];

    const dungNghiepNum = ((tongSoKe + 55 - 1) % 64 + 64) % 64 + 1;
    // Chuẩn sách trang 232-233: Số Quẻ Dựng Nghiệp + Tuổi âm = Số Quẻ Lưu Niên (1 Kiền + 30 tuổi = 31 Trạch Sơn Hàm)
    const luuNienNum = ((dungNghiepNum + Math.max(0, agePassed) - 1) % 64 + 64) % 64 + 1;

    const dungDef = HEXAGRAMS_64[dungNghiepNum - 1] || HEXAGRAMS_64[0];
    const luuDef = HEXAGRAMS_64[luuNienNum - 1] || HEXAGRAMS_64[0];
    const movingInfo = this.calcMovingLineAndChangedHexagram(luuNienNum, viewingYearChi);

    return {
      queDungNghiep: { ...dungDef },
      queLuuNien: {
        ...luuDef,
        movingLine: movingInfo.lineNumber,
        changedHexagramName: movingInfo.changedHexagramName,
      },
      queLuuNienMovingLine: movingInfo,
      ngayChiuKhi,
      soChiuKhi,
    };
  }

  /**
   * Tra Bảng Khí Vượng Tướng 9 Cung theo 8 Tiết Khí (trang 109)
   */
  static calcSolarTermQiState(
    solarYear: number,
    solarMonth: number,
    solarDay: number,
    palaceId: string,
  ): ThaiAtSolarTermQiState {
    const s = Solar.fromYmd(solarYear, solarMonth, solarDay);
    const prevJieQi = s.getLunar().getPrevJieQi(true)?.getName() || '';

    const jieQiToIdx: Record<string, number> = {
      '立春': 0, '雨水': 0, '惊蛰': 0,
      '春分': 1, '清明': 1, '谷雨': 1,
      '立夏': 2, '小满': 2, '芒种': 2,
      '夏至': 3, '小暑': 3, '大暑': 3,
      '立秋': 4, '处暑': 4, '白露': 4,
      '秋分': 5, '寒露': 5, '霜降': 5,
      '立冬': 6, '小雪': 6, '大雪': 6,
      '冬至': 7, '小寒': 7, '大寒': 7,
    };

    let termIdx = jieQiToIdx[prevJieQi];
    if (termIdx === undefined) {
      const md = solarMonth * 100 + solarDay;
      if (md >= 204 && md < 321) termIdx = 0;
      else if (md >= 321 && md < 505) termIdx = 1;
      else if (md >= 505 && md < 621) termIdx = 2;
      else if (md >= 621 && md < 807) termIdx = 3;
      else if (md >= 807 && md < 923) termIdx = 4;
      else if (md >= 923 && md < 1107) termIdx = 5;
      else if (md >= 1107 && md < 1222) termIdx = 6;
      else termIdx = 7;
    }

    const cornerPalaceNumMap: Record<string, number> = {
      t15: 1, t14: 1, t16: 1,
      t9: 2,
      t3: 3, t2: 3, t4: 3,
      t5: 4,
      t13: 6,
      t11: 7, t10: 7, t12: 7,
      t1: 8,
      t7: 9, t6: 9, t8: 9,
      trung: 1,
    };
    const palaceNum = PALACE_TO_BIET_SO[palaceId] || cornerPalaceNumMap[palaceId] || 1;
    const resolvedNum = palaceNum === 5 ? 1 : palaceNum;
    const ringPos = SOLAR_TERM_QI_RING.indexOf(resolvedNum);
    const stateIdx = ringPos >= 0 ? (ringPos - termIdx + 8) % 8 : 0;
    const qiState = QI_STATE_ORDER[stateIdx] || 'Vượng';

    return {
      solarTermName: SOLAR_TERM_8_LIST[termIdx],
      palaceNum: resolvedNum,
      qiState,
      qiMeaning: NINE_PALACE_QI_MEANINGS[qiState],
    };
  }

  /**
   * Tính Phi Lộc - Phi Mã (trang 237-240)
   */
  static calcPhiLocMa(yearCan: string): ThaiAtPhiLocMa {
    const base = CAN_LOC_MA_START[yearCan] || CAN_LOC_MA_START['Giáp'];
    const locSchedule: { age: number; chi: string; palaceId: string }[] = [];
    const maSchedule: { age: number; chi: string; palaceId: string }[] = [];

    for (let k = 0; k < 9; k++) {
      const age = base.startNum + k * 10;
      const locPalace = this.moveChiPalace(base.startPalaceId, k, true);
      const maPalace = this.moveChiPalace(base.startPalaceId, k, false);
      locSchedule.push({ age, chi: PALACE_TO_CHI[locPalace] || '', palaceId: locPalace });
      maSchedule.push({ age, chi: PALACE_TO_CHI[maPalace] || '', palaceId: maPalace });
    }

    const giaoTri = locSchedule.find((l, i) => maSchedule[i] && l.palaceId === maSchedule[i].palaceId && i > 0);
    return {
      canTuoi: yearCan,
      element: base.element,
      startNum: base.startNum,
      startChi: base.startChi,
      startPalaceId: base.startPalaceId,
      locChu: base.locChu,
      locSchedule,
      maSchedule,
      locMaGiaoTriPalaceId: giaoTri?.palaceId || base.startPalaceId,
    };
  }

  /**
   * Tính Hạn Dương Cửu (Can Ngày) & Hạn Bách Lục (Can Ngày Chịu Khí) - trang 217-219
   */
  static calcNguHoaHan(can: string, isClockwise: boolean): ThaiAtHanPeriod[] {
    const start = NGU_HOA_HAN_START[can] || NGU_HOA_HAN_START['Giáp'];
    const startPalace = CHI_TO_PALACE[start.startChi] || 't9';
    const periods: ThaiAtHanPeriod[] = [];
    let currentAge = start.startAge;
    periods.push({ age: currentAge, chi: start.startChi, palaceId: startPalace });

    // Theo ví dụ trang 218-219 & 244: mốc đầu là startAge (1..5), các cung kế tiếp cộng bước 10 năm
    for (let k = 1; k <= 8; k++) {
      const pId = this.moveChiPalace(startPalace, k, isClockwise);
      periods.push({
        age: start.startAge + k * 10,
        chi: PALACE_TO_CHI[pId] || '',
        palaceId: pId,
      });
    }
    return periods;
  }

  /**
   * Kiểm tra 2 cung có thuộc cùng 1 Góc Thông Thần hoặc đối xung 16 cung không
   */
  static isCornerConnected(c1: string, c2: string): boolean {
    if (c1 === c2) return true;
    return FOUR_CORNER_GROUPS.some((g) => g.includes(c1) && g.includes(c2));
  }

  /**
   * Thể thức Biến (đủ 13 thể thức & Tứ Quách Cố Đổ trang 118-126) & Cửa Đủ / Tướng Phát
   */
  static calcTheThucAndCuaDu(
    thaiAtCung: string,
    vanXuongCung: string,
    khachMucCung: string,
    keDinhCung: string,
    daiChuCung: string,
    thamChuCung: string,
    daiKhachCung: string,
    thamKhachCung: string,
    menhCung: string,
    thanCung: string,
    duStars: { thanCoCung: string; danCoCung: string; quanCoCung: string; nguPhucCung: string; daiDuCung: string; tieuDuCung: string },
    toanAnalysis: ThaiAtToanAnalysis,
    batMonMap?: Record<string, string>,
  ): { theThuc: string[]; cuaDuTuongPhat: string[]; binhPhap: string; tuQuachCoDo: boolean; starInteractions: string[] } {
    const theThuc: string[] = [];
    const cuaDuTuongPhat: string[] = [];
    const starInteractions: string[] = [];

    const checkPos = (label: string, pos: string) => {
      if (pos === thaiAtCung) {
        if (label === 'Thủy Kích') {
          theThuc.push(`Yểm / Kích (${label}): Thủy Kích đồng cung Thái Ất, chủ ngoại lực đánh thẳng vào trung khu, dễ gặp biến cố bất ngờ.`);
        } else {
          theThuc.push(`Yểm / Tù (${label}): ${label} đồng cung Thái Ất, khí bị kiềm tỏa tại chỗ.`);
        }
      } else if (this.getOppositePalace(pos) === thaiAtCung) {
        theThuc.push(`Đối / Cách (${label}): ${label} đối diện trực xung Thái Ất (cách 8 cung), chủ đối đầu và bước ngoặt mạnh.`);
      } else if (this.movePalace(pos, 1, true) === thaiAtCung) {
        // Đứng ngay sau Thái Ất 1 cung theo chiều thuận (chuẩn sách tr.125 & 248) -> Nội Bách
        theThuc.push(`Nội Bách (${label}): ${label} áp sát ngay sau Thái Ất 1 cung, chủ áp lực hoặc biến cố âm thầm từ nội bộ, hậu phương, gia đình hoặc cộng sự gần.`);
      } else if (this.movePalace(pos, 1, false) === thaiAtCung) {
        // Đứng ngay trước Thái Ất 1 cung theo chiều thuận (chuẩn sách tr.125 & 248) -> Ngoại Bách
        theThuc.push(`Ngoại Bách (${label}): ${label} áp sát ngay trước Thái Ất 1 cung, chủ áp lực hoặc biến động từ bên ngoài/ngoại cảnh đánh vào.`);
      }
    };

    checkPos('Văn Xương', vanXuongCung);
    checkPos('Thủy Kích', khachMucCung);
    checkPos('Kể Định', keDinhCung);

    let blockedCount = 0;
    const checkGeneral = (label: string, pos: string) => {
      if (pos === thaiAtCung) {
        blockedCount++;
        theThuc.push(`${label} Tù: ${label} đồng cung Thái Ất (bị Tù tại bản cung Thái Ất).`);
      }
      if (pos === vanXuongCung) {
        blockedCount++;
        theThuc.push(`${label} Chặn/Ngăn (Tính): ${label} đồng cung Văn Xương, chủ kế hoạch bị ách tắc hoặc tranh quyền.`);
      }
      if (pos === khachMucCung && pos !== thaiAtCung) {
        blockedCount++;
        theThuc.push(`${label} Kích (Chặn Thủy Kích): ${label} đồng cung Thủy Kích, cần phòng va chạm thị phi.`);
      }
    };
    checkGeneral('Đại Chủ', daiChuCung);
    checkGeneral('Tham Chủ', thamChuCung);
    checkGeneral('Đại Khách', daiKhachCung);
    checkGeneral('Tham Khách', thamKhachCung);

    if (vanXuongCung === khachMucCung) {
      const bietSo = PALACE_TO_BIET_SO[vanXuongCung];
      let verdict = 'đóng tại Gián thần — cần xét thêm góc thông thần và khí vượng tướng để phân Chủ/Khách thắng bại';
      if ([1, 8, 3, 7].includes(bietSo)) {
        verdict = `tại cung ${bietSo} — theo nguyên tác tr.248: Chủ thắng Khách bại`;
      } else if ([4, 9, 2, 6].includes(bietSo)) {
        verdict = `tại cung ${bietSo} — theo nguyên tác tr.248: Khách thắng Chủ bại`;
      }
      theThuc.push(`Nhị Mục Đồng Cung (Đấu / Hại Mục): Văn Xương hội Thủy Kích, Chủ Khách giao tranh trực diện (${verdict}).`);
    }

    const leftOfThaiAt = this.movePalace(thaiAtCung, 1, false);
    const rightOfThaiAt = this.movePalace(thaiAtCung, 1, true);
    if (
      (vanXuongCung === leftOfThaiAt && khachMucCung === rightOfThaiAt) ||
      (vanXuongCung === rightOfThaiAt && khachMucCung === leftOfThaiAt)
    ) {
      theThuc.push('Cắp / Hiệp (Thiên Địa Hiệp): Văn Xương và Thủy Kích kẹp hai bên Thái Ất.');
    }

    // Dẫn Cắp / Nắm Dẫn (Chấp Đề) / Dẫn Cách (Đề Cách) theo chuẩn sách trang 125
    const monAtThaiAt = batMonMap?.[thaiAtCung];
    const oppMonAtThaiAt = batMonMap?.[this.getOppositePalace(thaiAtCung)];
    if (monAtThaiAt && ['Khai', 'Sinh'].includes(monAtThaiAt)) {
      theThuc.push(`Chấp Đề (Nắm Dẫn - Cửa ${monAtThaiAt}): Thái Ất hợp cửa ${monAtThaiAt}, mưu sự đắc thời, quý nhân mở lối.`);
    } else if (monAtThaiAt === 'Hưu') {
      theThuc.push(`Hợp Cát Môn (Cửa Hưu): Thái Ất gặp cửa Hưu, thích hợp dưỡng sức, tích lực và chờ thời cơ.`);
    }
    if (oppMonAtThaiAt && ['Khai', 'Sinh'].includes(oppMonAtThaiAt)) {
      blockedCount++;
      theThuc.push(`Đề Cách (Dẫn Cách - đối xung cửa ${oppMonAtThaiAt}): Thái Ất đối xung cửa ${oppMonAtThaiAt}, dễ trở ngại thủ tục hoặc nghẽn thế.`);
    }
    if (monAtThaiAt && ['Đỗ', 'Tử', 'Thương', 'Kinh'].includes(monAtThaiAt)) {
      blockedCount++;
      theThuc.push(`Bế Cửa (Hung Môn - Cửa ${monAtThaiAt}): Thái Ất gặp Hung Môn tại bản cung, dễ hao tổn hoặc đình trệ.`);
    }

    if (this.isCornerConnected(duStars.nguPhucCung, thaiAtCung)) {
      theThuc.push('Đề Hiệp (Ngũ Phúc Thông Thái Ất): Cát tinh Ngũ Phúc trợ lực trực tiếp cho Thái Ất.');
    }

    if (this.isCornerConnected(menhCung, thaiAtCung)) {
      starInteractions.push('Mệnh cung thông khí trực tiếp với Thái Ất: Tự chủ nắm vận, dễ đứng mũi chịu sào tạo dựng sự nghiệp.');
    }
    if (this.isCornerConnected(menhCung, duStars.quanCoCung) || this.isCornerConnected(thanCung, duStars.quanCoCung)) {
      starInteractions.push('Quân Cơ trợ Mệnh/Thân: Có quý nhân cấp trên hoặc tổ chức lớn nâng đỡ trên con đường công danh.');
    }
    if (this.isCornerConnected(menhCung, duStars.danCoCung) || this.isCornerConnected(thanCung, duStars.danCoCung)) {
      starInteractions.push('Dân Cơ nhập Mệnh/Thân: Dễ tụ nhân tâm, đắc lộc từ khách hàng, đối tác và cộng đồng.');
    }
    if (this.isCornerConnected(menhCung, duStars.thanCoCung)) {
      starInteractions.push('Thần Cơ thủ Mệnh: Trực giác nhạy bén, mưu lược linh hoạt trong biến cố.');
    }
    if (thanCung === khachMucCung || duStars.daiDuCung === menhCung || duStars.tieuDuCung === menhCung) {
      theThuc.push('Du Tinh Động Mệnh Thân: Đại/Tiểu Du hoặc Thủy Kích chạm Mệnh Thân, chủ dịch chuyển chỗ ở hoặc công việc.');
      starInteractions.push('Đại/Tiểu Du hoặc Thủy Kích chạm Mệnh Thân: Cuộc đời có nhiều đợt dịch chuyển nơi ở, đi xa lập nghiệp.');
    }

    const chuNoi = NOI_CUNG_TRO_CHU.includes(daiChuCung) && NOI_CUNG_TRO_CHU.includes(thamChuCung);
    const khachNgoai = NGOAI_CUNG_TRO_KHACH.includes(daiKhachCung) && NGOAI_CUNG_TRO_KHACH.includes(thamKhachCung);
    if (daiChuCung !== thaiAtCung && thamChuCung !== thaiAtCung && daiChuCung !== vanXuongCung && thamChuCung !== vanXuongCung) {
      cuaDuTuongPhat.push(chuNoi ? 'Chủ Cửa Đủ Trợ Nội (Đại Chủ & Tham Chủ đắc thế Nội cung).' : 'Chủ Tướng Phát (Đại Chủ & Tham Chủ thông thoáng, không bị Tù/Ngăn).');
    } else {
      if (daiChuCung === thaiAtCung || thamChuCung === thaiAtCung) {
        cuaDuTuongPhat.push('Chủ Tướng Tù (Đại hoặc Tham Chủ đồng cung Thái Ất).');
      }
      if (daiChuCung === vanXuongCung || thamChuCung === vanXuongCung) {
        cuaDuTuongPhat.push('Chủ Tướng Ngăn/Chặn (Đại hoặc Tham Chủ đồng cung Văn Xương).');
      }
    }

    if (daiKhachCung !== thaiAtCung && thamKhachCung !== thaiAtCung && daiKhachCung !== khachMucCung && thamKhachCung !== khachMucCung) {
      cuaDuTuongPhat.push(khachNgoai ? 'Khách Cửa Đủ Trợ Ngoại (Đại Khách & Tham Khách đắc thế Ngoại cung).' : 'Khách Tướng Phát (Đại Khách & Tham Khách thông thoáng, không bị Tù/Ngăn).');
    } else {
      if (daiKhachCung === thaiAtCung || thamKhachCung === thaiAtCung) {
        cuaDuTuongPhat.push('Khách Tướng Tù (Đại hoặc Tham Khách đồng cung Thái Ất).');
      }
      if (daiKhachCung === khachMucCung || thamKhachCung === khachMucCung) {
        cuaDuTuongPhat.push('Khách Tướng Ngăn/Chặn (Đại hoặc Tham Khách đồng cung Thủy Kích).');
      }
    }

    // Chuẩn nguyên tác tr.125-126: Văn Xương/Thủy Kích Tù ở Thái Ất kèm Tướng chặn nhau, hoặc hội đủ Yểm–Bách–Tính–Cách
    const generals = [daiChuCung, thamChuCung, daiKhachCung, thamKhachCung];
    const generalsBlockEachOther = new Set(generals).size < generals.length;
    const hasEm = [vanXuongCung, khachMucCung, keDinhCung, ...generals].includes(thaiAtCung);
    const hasBach = [vanXuongCung, khachMucCung, keDinhCung].some(
      (p) => this.movePalace(p, 1, true) === thaiAtCung || this.movePalace(p, 1, false) === thaiAtCung,
    );
    const hasCach = [vanXuongCung, khachMucCung, keDinhCung].some((p) => this.getOppositePalace(p) === thaiAtCung);
    const hasTinh = blockedCount > 0 || generalsBlockEachOther;
    const exactTuQuach =
      (vanXuongCung === thaiAtCung && generalsBlockEachOther) ||
      (khachMucCung === thaiAtCung && generalsBlockEachOther) ||
      (hasEm && hasBach && hasTinh && hasCach);
    const refTuQuach =
      blockedCount >= 4 || (blockedCount >= 3 && !toanAnalysis.chuHoa && !toanAnalysis.khachHoa);
    const tuQuachCoDo = exactTuQuach || refTuQuach;
    if (exactTuQuach) {
      theThuc.push('Tứ Quách Cố Đổ (đúng nguyên tác tr.125): Hội thế Yểm/Tù kèm Tướng chặn nhau hoặc đủ 4 thế Yểm–Bách–Tính–Cách — nên cố thủ, giữ vững nền tảng hiện có, tránh mạo hiểm xuất kích.');
    } else if (refTuQuach) {
      theThuc.push('Tứ Quách Cố Đổ (cảnh báo tổng hợp tham khảo): Nhiều tướng bị Tù/Chặn hoặc gặp Hung Môn kèm Toán bất hòa — nên thận trọng, ưu tiên giữ vững nền tảng hiện có.');
    }

    if (cuaDuTuongPhat.length === 0) {
      cuaDuTuongPhat.push('Tam Tướng phân tán (cần xét thêm Tứ Thần, Quân Cơ, Thần Cơ trợ lực).');
    }

    if (theThuc.length === 0) {
      theThuc.push('Bình hòa: Không phạm các thế Yểm, Bách, Đối xung, Tù, Ngăn trực tiếp.');
    }

    const binhPhap = `${toanAnalysis.winnerSummary} ${cuaDuTuongPhat.join(' ')}`;
    return { theThuc, cuaDuTuongPhat, binhPhap, tuQuachCoDo, starInteractions };
  }

  /**
   * Tính Ngũ Vận Lục Khí theo Can Chi Năm (thống nhất Đông Y & Thái Ất)
   */
  static calcNguVanLucKhi(yearCan: string, yearChi: string, thaiAtCung: string): ThaiAtNguVanLucKhi {
    const trungVanMap: Record<string, { trungVan: string; thaiThieu: string; element: string; vanStatus: 'Thái Quá' | 'Bất Cập' }> = {
      'Giáp': { trungVan: 'Giáp Kỷ hóa Thổ', thaiThieu: 'Thái Cung', element: 'Thổ', vanStatus: 'Thái Quá' },
      'Kỷ': { trungVan: 'Giáp Kỷ hóa Thổ', thaiThieu: 'Thiếu Cung', element: 'Thổ', vanStatus: 'Bất Cập' },
      'Ất': { trungVan: 'Ất Canh hóa Kim', thaiThieu: 'Thiếu Thương', element: 'Kim', vanStatus: 'Bất Cập' },
      'Canh': { trungVan: 'Ất Canh hóa Kim', thaiThieu: 'Thái Thương', element: 'Kim', vanStatus: 'Thái Quá' },
      'Bính': { trungVan: 'Bính Tân hóa Thủy', thaiThieu: 'Thái Vũ', element: 'Thủy', vanStatus: 'Thái Quá' },
      'Tân': { trungVan: 'Bính Tân hóa Thủy', thaiThieu: 'Thiếu Vũ', element: 'Thủy', vanStatus: 'Bất Cập' },
      'Đinh': { trungVan: 'Đinh Nhâm hóa Mộc', thaiThieu: 'Thiếu Giác', element: 'Mộc', vanStatus: 'Bất Cập' },
      'Nhâm': { trungVan: 'Đinh Nhâm hóa Mộc', thaiThieu: 'Thái Giác', element: 'Mộc', vanStatus: 'Thái Quá' },
      'Mậu': { trungVan: 'Mậu Quý hóa Hỏa', thaiThieu: 'Thái Chủy', element: 'Hỏa', vanStatus: 'Thái Quá' },
      'Quý': { trungVan: 'Mậu Quý hóa Hỏa', thaiThieu: 'Thiếu Chủy', element: 'Hỏa', vanStatus: 'Bất Cập' },
    };

    const lucKhiMap: Record<string, { tuThien: string; taiTuyen: string; khiEl: string; taiTuyenEl: string }> = {
      'Tý': { tuThien: 'Thiếu Âm Quân Hỏa', taiTuyen: 'Dương Minh Táo Kim', khiEl: 'Hỏa', taiTuyenEl: 'Kim' },
      'Ngọ': { tuThien: 'Thiếu Âm Quân Hỏa', taiTuyen: 'Dương Minh Táo Kim', khiEl: 'Hỏa', taiTuyenEl: 'Kim' },
      'Sửu': { tuThien: 'Thái Âm Thấp Thổ', taiTuyen: 'Thái Dương Hàn Thủy', khiEl: 'Thổ', taiTuyenEl: 'Thủy' },
      'Mùi': { tuThien: 'Thái Âm Thấp Thổ', taiTuyen: 'Thái Dương Hàn Thủy', khiEl: 'Thổ', taiTuyenEl: 'Thủy' },
      'Dần': { tuThien: 'Thiếu Dương Tướng Hỏa', taiTuyen: 'Quyết Âm Phong Mộc', khiEl: 'Hỏa', taiTuyenEl: 'Mộc' },
      'Thân': { tuThien: 'Thiếu Dương Tướng Hỏa', taiTuyen: 'Quyết Âm Phong Mộc', khiEl: 'Hỏa', taiTuyenEl: 'Mộc' },
      'Mão': { tuThien: 'Dương Minh Táo Kim', taiTuyen: 'Thiếu Âm Quân Hỏa', khiEl: 'Kim', taiTuyenEl: 'Hỏa' },
      'Dậu': { tuThien: 'Dương Minh Táo Kim', taiTuyen: 'Thiếu Âm Quân Hỏa', khiEl: 'Kim', taiTuyenEl: 'Hỏa' },
      'Thìn': { tuThien: 'Thái Dương Hàn Thủy', taiTuyen: 'Thái Âm Thấp Thổ', khiEl: 'Thủy', taiTuyenEl: 'Thổ' },
      'Tuất': { tuThien: 'Thái Dương Hàn Thủy', taiTuyen: 'Thái Âm Thấp Thổ', khiEl: 'Thủy', taiTuyenEl: 'Thổ' },
      'Tỵ': { tuThien: 'Quyết Âm Phong Mộc', taiTuyen: 'Thiếu Dương Tướng Hỏa', khiEl: 'Mộc', taiTuyenEl: 'Hỏa' },
      'Hợi': { tuThien: 'Quyết Âm Phong Mộc', taiTuyen: 'Thiếu Dương Tướng Hỏa', khiEl: 'Mộc', taiTuyenEl: 'Hỏa' },
    };

    const van = trungVanMap[yearCan] || trungVanMap['Giáp'];
    const khi = lucKhiMap[yearChi] || lucKhiMap['Tý'];

    let vanKhiRelation = 'Bình';
    if (van.element === khi.khiEl) {
      vanKhiRelation = 'Tương Đồng (Thiên Phù)';
    } else if (GENERATES[khi.khiEl] === van.element) {
      vanKhiRelation = 'Thuận Hóa (Khí sinh Vận - Cát)';
    } else if (GENERATES[van.element] === khi.khiEl) {
      vanKhiRelation = 'Tiểu Nghịch (Vận sinh Khí)';
    } else if (CONTROLS[khi.khiEl] === van.element) {
      vanKhiRelation = 'Thiên Hình (Khí khắc Vận - Hung)';
    } else if (CONTROLS[van.element] === khi.khiEl) {
      vanKhiRelation = 'Bất Hòa (Vận khắc Khí)';
    }

    // Chuẩn sách trang 178-180 & Hoàng Đế Nội Kinh:
    // - Thiên Phù (12 năm): Vận đồng Tư Thiên
    // - Tuế Hội (8 năm chính vị): Đinh Mão, Mậu Ngọ, Giáp Thìn, Giáp Tuất, Kỷ Sửu, Kỷ Mùi, Ất Dậu, Bính Tý
    // - Thái Ất Thiên Phù (4 năm): giao của Thiên Phù & Tuế Hội (Kỷ Sửu, Kỷ Mùi, Mậu Ngọ, Ất Dậu)
    // - Đồng Thiên Phù (6 năm): Dương vận (Thái Quá) đồng Tại Tuyền (Giáp Thìn/Tuất, Nhâm Dần/Thân, Canh Tý/Ngọ)
    // - Đồng Tuế Hội (6 năm): Âm vận (Bất Cập) đồng Tại Tuyền (Quý Tỵ/Hợi/Mão/Dậu, Tân Sửu/Mùi)
    const yearGZ = `${yearCan} ${yearChi}`;
    const TUE_HOI_YEARS = new Set([
      'Đinh Mão', 'Mậu Ngọ', 'Giáp Thìn', 'Giáp Tuất',
      'Kỷ Sửu', 'Kỷ Mùi', 'Ất Dậu', 'Bính Tý',
    ]);
    const isThienPhu = van.element === khi.khiEl;
    const isTueHoi = TUE_HOI_YEARS.has(yearGZ);
    const isDongThienPhu = van.vanStatus === 'Thái Quá' && van.element === khi.taiTuyenEl;
    const isDongTueHoi = van.vanStatus === 'Bất Cập' && van.element === khi.taiTuyenEl;
    const specialTags: string[] = [];
    if (isThienPhu && isTueHoi) {
      specialTags.push('Thái Ất Thiên Phù');
    } else {
      if (isThienPhu) specialTags.push('Thiên Phù');
      if (isTueHoi) specialTags.push('Tuế Hội');
    }
    if (isDongThienPhu) specialTags.push('Đồng Thiên Phù');
    if (isDongTueHoi) specialTags.push('Đồng Tuế Hội');

    let thienPhuType: string | undefined = specialTags.length > 0 ? specialTags.join(' / ') : undefined;
    if (!thienPhuType) {
      if (DUONG_CUNG_NUMS.includes(PALACE_TO_BIET_SO[thaiAtCung] || 0) && van.vanStatus === 'Thái Quá') {
        thienPhuType = 'Dương Vượng Tọa Dương Cung';
      } else if (AM_CUNG_NUMS.includes(PALACE_TO_BIET_SO[thaiAtCung] || 0) && van.vanStatus === 'Bất Cập') {
        thienPhuType = 'Âm Tĩnh Tọa Âm Cung';
      }
    }

    const healthInfo = NGU_VAN_HEALTH_BY_CAN[yearCan];
    return {
      yearCanChi: `${yearCan} ${yearChi}`,
      trungVan: van.trungVan,
      thaiThieu: van.thaiThieu,
      vanStatus: van.vanStatus,
      tuThien: khi.tuThien,
      taiTuyen: khi.taiTuyen,
      vanKhiRelation,
      thienPhuType,
      healthProfile: healthInfo ? `${healthInfo.climate} ${healthInfo.organRisk}` : undefined,
    };
  }

  /**
   * Tính Quẻ Tháng 1..12 Âm lịch + Hào Động + Quẻ Biến + Bát Môn cho năm đang xem (trang 236-238)
   */
  static calcMonthlyForecasts(
    luuNienNum: number,
    viewingYear: number,
    tueKeKyDu: number,
    batMonMap: Record<string, string>,
  ): ThaiAtMonthlyForecast[] {
    const yearCanIdx = ((viewingYear - 4) % 10 + 10) % 10;
    const firstMonthStemIdx = ((yearCanIdx % 5) * 2 + 2) % 10;
    const auspiciousHexNums = new Set([1, 2, 5, 8, 11, 13, 14, 15, 16, 19, 24, 25, 26, 31, 32, 34, 35, 37, 40, 42, 45, 46, 48, 49, 50, 53, 55, 57, 61, 63]);
    const cautionHexNums = new Set([3, 6, 12, 21, 23, 28, 29, 33, 36, 38, 39, 43, 44, 47, 54, 56, 62, 64]);

    const forecasts: ThaiAtMonthlyForecast[] = [];
    for (let m = 1; m <= 12; m++) {
      const mStem = STEMS_10[(firstMonthStemIdx + (m - 1)) % 10];
      const mChi = BRANCHES_12[(m + 1) % 12];
      const monthCanChi = `${mStem} ${mChi}`;
      const { nguyenThang, cucThang } = this.calcNguyetKe(tueKeKyDu, m);
      const thaiAtThangCung = this.anThaiAt(cucThang, true);

      // Công thức sách trang 236: (Quẻ Lưu Niên + 2 + Tháng - 1) % 64 + 1
      const monthHexNum = ((luuNienNum + 2 + m - 1) % 64 + 64) % 64 + 1;
      const hexDef = HEXAGRAMS_64[monthHexNum - 1] || HEXAGRAMS_64[0];
      const movingLine = this.calcMovingLineAndChangedHexagram(monthHexNum, mChi);
      const batMonThang = batMonMap[thaiAtThangCung] || 'Hưu';

      let score = 0;
      if (['Khai', 'Hưu', 'Sinh'].includes(batMonThang)) score += 2;
      else if (batMonThang === 'Cảnh') score += 1;
      else score -= 2;

      if (auspiciousHexNums.has(monthHexNum)) score += 2;
      else if (cautionHexNums.has(monthHexNum)) score -= 2;

      if (auspiciousHexNums.has(movingLine.changedHexagramNumber)) score += 1;
      else if (cautionHexNums.has(movingLine.changedHexagramNumber)) score -= 1;

      if (movingLine.isCorrectPosition) score += 1;

      let luckTag: ThaiAtMonthlyForecast['luckTag'] = 'Bình Hòa';
      let actionAdvice = 'Tiến hành công việc đều đặn, giữ cân bằng thu chi và nhân sự.';
      if (score >= 4) {
        luckTag = 'Đại Cát';
        actionAdvice = 'Thời điểm vàng trong năm: nên ký hợp đồng, mở rộng dự án, cầu tài hoặc quyết việc trọng đại.';
      } else if (score >= 2) {
        luckTag = 'Thuận Lợi';
        actionAdvice = 'Cát khí vượng, thuận lợi cho gặp gỡ quý nhân, thăng tiến và giao dịch tài chính.';
      } else if (score <= -3) {
        luckTag = 'Bất Lợi';
        actionAdvice = 'Tháng xung sát cao: tuyệt đối tránh đầu tư rủi ro, hạn chế tranh chấp pháp lý và chú ý sức khỏe.';
      } else if (score <= -1) {
        luckTag = 'Cẩn Trọng';
        actionAdvice = 'Tiềm ẩn cản trở hoặc hao tán nhỏ, nên kiểm tra kỹ văn bản và phòng tiểu nhân.';
      }

      const palaceName = THAI_AT_16_PALACES.find((p) => p.id === thaiAtThangCung)?.name || thaiAtThangCung;
      const summary = `Quẻ ${hexDef.name} động ${movingLine.lineLabel} hóa ${movingLine.changedHexagramName}; Thái Ất tháng đóng ${palaceName} gặp cửa ${batMonThang}.`;

      forecasts.push({
        month: m,
        monthCanChi,
        cucThang,
        nguyenThang,
        thaiAtThangCung,
        hexagram: {
          ...hexDef,
          movingLine: movingLine.lineNumber,
          changedHexagramName: movingLine.changedHexagramName,
        },
        movingLine,
        batMonThang,
        actionAdvice,
        luckTag,
        summary,
      });
    }
    return forecasts;
  }

  /**
   * Phân tích hội tụ chi tiết cho một năm bất kỳ (Chốt năm - Chốt tháng - Chốt sự kiện cụ thể)
   */
  static analyzeAnnualYear(
    targetYear: number,
    ctx: {
      birthLunarYear: number;
      birthYearCan: string;
      birthYearChi: string;
      birthDayCan: string;
      birthDayChi: string;
      ngayChiuKhiCan: string;
      isMale: boolean;
      isClockwise: boolean;
      tongSoKe: number;
      dayScore: number;
      hourScore: number;
      dayGanZhi: string;
      palaces: Record<string, ThaiAtPalaceInfo>;
      menhCung: string;
      thanCung: string;
      phiLocMaInfo: ThaiAtPhiLocMa;
      hanDuongCuu: ThaiAtHanPeriod[];
      hanBachLuc: ThaiAtHanPeriod[];
      daiVan: { startAge: number; endAge: number; palaceId: string; chi?: string }[];
      sixKyBienQue: ThaiAtKyBienPeriod[];
    },
  ): ThaiAtAnnualPrediction {
    const age = Math.max(1, targetYear - ctx.birthLunarYear + 1);
    const yearCanIdx = ((targetYear - 4) % 10 + 10) % 10;
    const yearChiIdx = ((targetYear - 4) % 12 + 12) % 12;
    const yearCan = STEMS_10[yearCanIdx];
    const yearChi = BRANCHES_12[yearChiIdx];
    const yearGanZhi = `${yearCan} ${yearChi}`;

    const { tichTue, kyDu, nguyen, cuc, tichTrungCo } = this.calcTueKe(targetYear);
    const thaiAtNamCung = this.anThaiAt(cuc, true);
    const thanKeNamCung = this.anThanKe(kyDu, true);
    const vanXuongNamCung = this.anVanXuong(kyDu, true);
    const thuyKichNamCung = this.anThuyKich(thanKeNamCung, vanXuongNamCung, true);

    const thaiTueNamCung = CHI_TO_PALACE[yearChi] || 't1';
    const thanHopNamCung = CHI_TO_PALACE[LUC_HOP_CHI[yearChi] || 'Sửu'] || 't2';
    const keDinhNamCung = this.anKeDinh(thanHopNamCung, vanXuongNamCung, thaiTueNamCung);
    const thaiAmNamCung = CHI_TO_PALACE[BRANCHES_12[(yearChiIdx - 2 + 12) % 12]] || 't11';
    const phiPhuNamCung = getPhiPhuPalace(cuc);
    const duCoNam = this.anDuTinhVaCo(kyDu, tichTrungCo, true);

    const chuToanNam = this.calcToan(vanXuongNamCung, thaiAtNamCung);
    const khachToanNam = this.calcToan(thuyKichNamCung, thaiAtNamCung);
    const dinhToanNam = this.calcToan(keDinhNamCung, thaiAtNamCung);

    const toanAnalysisNam = this.analyzeToan(
      chuToanNam,
      khachToanNam,
      dinhToanNam,
      thaiAtNamCung,
      vanXuongNamCung,
      thuyKichNamCung,
      keDinhNamCung,
    );
    const chuGenNam = this.getDaiThamFromToan(chuToanNam);
    const khachGenNam = this.getDaiThamFromToan(khachToanNam);
    const { trucSuMon: batMonTrucSuNam, batMonMap: batMonMapNam } = this.anBatMon(tichTue);
    const batMonAtThaiAtCung = batMonMapNam[thaiAtNamCung] || batMonTrucSuNam;

    const { theThuc: theThucNam, tuQuachCoDo: tuQuachCoDoNam } = this.calcTheThucAndCuaDu(
      thaiAtNamCung,
      vanXuongNamCung,
      thuyKichNamCung,
      keDinhNamCung,
      chuGenNam.daiCung,
      chuGenNam.thamCung,
      khachGenNam.daiCung,
      khachGenNam.thamCung,
      ctx.menhCung,
      ctx.thanCung,
      duCoNam,
      toanAnalysisNam,
      batMonMapNam,
    );

    const chuDescNam = this.describeToanNature(chuToanNam);
    const nguAmToanChu = chuDescNam.nguAm;
    const nguAmMeaning = NGU_AM_TOAN_MEANINGS[nguAmToanChu]?.concreteRisk || '';

    // Đại Hạn & Tiểu Vận
    const dvObj = ctx.daiVan.find((v) => age >= v.startAge && age <= v.endAge) || ctx.daiVan[ctx.daiVan.length - 1];
    const daiHanPalaceId = dvObj?.palaceId || ctx.menhCung;
    const daiHanCungPhu = ctx.palaces[daiHanPalaceId]?.cungPhu || 'Mệnh';

    const tieuVanPalaceId = this.moveChiPalace(CHI_TO_PALACE[ctx.birthYearChi] || 't1', age - 1, ctx.isClockwise);
    const tieuVanCungPhu = ctx.palaces[tieuVanPalaceId]?.cungPhu || 'Mệnh';

    // Hạn Dương Cửu (Can Ngày) & Bách Lục (Can Ngày Chịu Khí) — Lớn 10 năm (Trai thuận/Gái nghịch) & Nhỏ 1 năm (Trai ngược/Gái thuận)
    const dcBase = NGU_HOA_HAN_START[ctx.birthDayCan] || NGU_HOA_HAN_START['Giáp'];
    const dcStartPalace = CHI_TO_PALACE[dcBase.startChi] || 't9';
    const dcLonSteps = age <= dcBase.startAge ? 0 : Math.floor((age - dcBase.startAge - 1) / 10) + 1;
    const hanDuongCuuLonPalaceId = this.moveChiPalace(dcStartPalace, dcLonSteps, ctx.isMale);
    const hanDuongCuuLonCungPhu = ctx.palaces[hanDuongCuuLonPalaceId]?.cungPhu || '';
    const hanDuongCuuNhoPalaceId = this.moveChiPalace(dcStartPalace, age - 1, !ctx.isMale);
    const hanDuongCuuNhoCungPhu = ctx.palaces[hanDuongCuuNhoPalaceId]?.cungPhu || '';

    const blBase = NGU_HOA_HAN_START[ctx.ngayChiuKhiCan] || NGU_HOA_HAN_START['Giáp'];
    const blStartPalace = CHI_TO_PALACE[blBase.startChi] || 't9';
    const blLonSteps = age <= blBase.startAge ? 0 : Math.floor((age - blBase.startAge - 1) / 10) + 1;
    const hanBachLucLonPalaceId = this.moveChiPalace(blStartPalace, blLonSteps, ctx.isMale);
    const hanBachLucLonCungPhu = ctx.palaces[hanBachLucLonPalaceId]?.cungPhu || '';
    const hanBachLucNhoPalaceId = this.moveChiPalace(blStartPalace, age - 1, !ctx.isMale);
    const hanBachLucNhoCungPhu = ctx.palaces[hanBachLucNhoPalaceId]?.cungPhu || '';

    const isDuongCuuMilestone =
      ctx.hanDuongCuu.some((h) => h.age === age) ||
      hanDuongCuuNhoPalaceId === ctx.menhCung ||
      hanDuongCuuNhoPalaceId === ctx.thanCung;
    const isBachLucMilestone =
      ctx.hanBachLuc.some((h) => h.age === age) ||
      hanBachLucNhoPalaceId === ctx.menhCung ||
      hanBachLucNhoPalaceId === ctx.thanCung;

    const phiLocHit = ctx.phiLocMaInfo.locSchedule.find((x) => x.age === age);
    const phiMaHit = ctx.phiLocMaInfo.maSchedule.find((x) => x.age === age);
    const locStepIdx = Math.floor(Math.max(0, age - ctx.phiLocMaInfo.startNum) / 10);
    const phiLocPalaceId = this.moveChiPalace(ctx.phiLocMaInfo.startPalaceId, locStepIdx, true);
    const phiMaPalaceId = this.moveChiPalace(ctx.phiLocMaInfo.startPalaceId, locStepIdx, false);
    const isPhiLocMilestone = Boolean(phiLocHit);
    const isPhiMaMilestone = Boolean(phiMaHit);
    const isLocMaGiaoTriYear =
      phiLocHit !== undefined && phiMaHit !== undefined && phiLocHit.palaceId === phiMaHit.palaceId;

    const activeKyBien = ctx.sixKyBienQue.find((k) => age >= k.startAge && age <= k.endAge) || ctx.sixKyBienQue[0];
    // Chuẩn sách trang 234: Hào vào việc của Quẻ Lưu Niên dùng Địa Chi cung Hạn lớn 106 (Bách Lục) tại tuổi đó
    const hanBachLucLonChi = PALACE_TO_CHI[hanBachLucLonPalaceId] || yearChi;
    const { queLuuNien, queLuuNienMovingLine } = this.calcHexagramsAndChiuKhi(
      ctx.tongSoKe,
      ctx.dayScore,
      ctx.hourScore,
      ctx.dayGanZhi,
      age,
      hanBachLucLonChi,
    );

    const nguVanLucKhiNam = this.calcNguVanLucKhi(yearCan, yearChi, thaiAtNamCung);
    const vanHealth = NGU_VAN_HEALTH_BY_CAN[yearCan];
    const healthOrganRisk = vanHealth ? `${vanHealth.organRisk} (${vanHealth.advice})` : '';
    const thuyKichYearOmen = getThuyKichOmen(yearCan, thuyKichNamCung);

    // So sánh xung / hợp Can Chi năm với Trụ Năm & Trụ Ngày
    const isLucXung = (c1: string, c2: string) => {
      const i1 = BRANCHES_12.indexOf(c1);
      const i2 = BRANCHES_12.indexOf(c2);
      return i1 >= 0 && i2 >= 0 && (i1 + 6) % 12 === i2;
    };
    const isThienKhacDiaXung = (can1: string, chi1: string, can2: string, chi2: string) => {
      const el1 = STEM_ELEMENTS[can1];
      const el2 = STEM_ELEMENTS[can2];
      return (CONTROLS[el1] === el2 || CONTROLS[el2] === el1) && isLucXung(chi1, chi2);
    };

    const xungBirthYear = isLucXung(yearChi, ctx.birthYearChi);
    const xungBirthDay = isLucXung(yearChi, ctx.birthDayChi);
    const tkdxBirthYear = isThienKhacDiaXung(yearCan, yearChi, ctx.birthYearCan, ctx.birthYearChi);
    const tkdxBirthDay = isThienKhacDiaXung(yearCan, yearChi, ctx.birthDayCan, ctx.birthDayChi);
    const phamThaiTue = yearChi === ctx.birthYearChi;

    // Hội tụ tín hiệu sự kiện cụ thể
    const convergedSignals: ThaiAtAnnualEventSignal[] = [];
    const getCungPhu = (pId: string) => ctx.palaces[pId]?.cungPhu || '';
    const getPalaceName = (pId: string) => ctx.palaces[pId]?.name || pId;

    // 1. Sự nghiệp & Tài lộc theo Thái Ất / Phi Lộc / Phi Mã / Đại Hạn / Tiểu Vận / Bát Môn
    const taiAtCungPhu = getCungPhu(thaiAtNamCung);
    const monGood = ['Khai', 'Hưu', 'Sinh'].includes(batMonAtThaiAtCung);
    const monBad = ['Thương', 'Đỗ', 'Tử', 'Kinh'].includes(batMonAtThaiAtCung);

    if (isLocMaGiaoTriYear || isPhiLocMilestone || isPhiMaMilestone) {
      const targetPalace = phiLocHit?.palaceId || phiMaHit?.palaceId || phiLocPalaceId;
      const cp = getCungPhu(targetPalace) || 'Tài Bạch';
      convergedSignals.push({
        category: isLocMaGiaoTriYear || cp === 'Tài Bạch' ? 'Tài lộc & Đầu tư' : 'Sự nghiệp & Công danh',
        severity: isLocMaGiaoTriYear ? 'Đại Cát' : 'Cát',
        title: isLocMaGiaoTriYear
          ? `Lộc Mã Giao Trì tại cung ${getPalaceName(targetPalace)} (${cp})`
          : `${isPhiLocMilestone ? 'Chuyển mốc Phi Lộc' : 'Chuyển mốc Phi Mã'} tại cung ${getPalaceName(targetPalace)} (${cp})`,
        cause: `Năm ${targetYear} (${age} tuổi âm) đúng kỳ ${isLocMaGiaoTriYear ? 'Lộc Mã hội tụ' : 'Phi Lộc / Phi Mã chuyển cung'}, phối Lộc Chủ ${ctx.phiLocMaInfo.locChu}.`,
        concretePrediction: isLocMaGiaoTriYear
          ? 'Năm bùng nổ lớn về tiền bạc, thăng tiến chức vụ hoặc ký kết thương vụ trọng đại thay đổi đẳng cấp tài chính.'
          : 'Có cơ hội tăng thu nhập đột phá, mở rộng nguồn thu mới, thay đổi chức danh hoặc dịch chuyển công tác theo hướng thăng tiến.',
      });
    }

    if (taiAtCungPhu && CUNG_PHU_EVENT_TEMPLATES[taiAtCungPhu]) {
      const tpl = CUNG_PHU_EVENT_TEMPLATES[taiAtCungPhu];
      const isGood = monGood && !tuQuachCoDoNam && thuyKichNamCung !== thaiAtNamCung;
      convergedSignals.push({
        category: tpl.category,
        severity: isGood ? 'Đại Cát' : monBad || thuyKichNamCung === thaiAtNamCung ? 'Cảnh Báo' : 'Trung Bình',
        title: `Thái Ất Lưu Niên đóng cung ${taiAtCungPhu} (${getPalaceName(thaiAtNamCung)}) gặp cửa ${batMonAtThaiAtCung}`,
        cause: `Cục năm ${cuc} đưa Thái Ất chiếu thẳng cung ${taiAtCungPhu} bản mệnh với Chủ Toán ${chuToanNam} (${nguAmToanChu}).`,
        concretePrediction: isGood ? tpl.cat : tpl.hung,
      });
    }

    // 2. Thủy Kích / Phi Phù / Dương Cửu / Bách Lục / Thiên Khắc Địa Xung -> Sức khỏe & Pháp lý
    const tkCungPhu = getCungPhu(thuyKichNamCung);
    const ppCungPhu = getCungPhu(phiPhuNamCung);
    const healthDanger =
      isDuongCuuMilestone ||
      isBachLucMilestone ||
      tkdxBirthDay ||
      tkdxBirthYear ||
      tkCungPhu === 'Tật Ách' ||
      tkCungPhu === 'Mệnh' ||
      ppCungPhu === 'Tật Ách' ||
      hanDuongCuuNhoPalaceId === ctx.menhCung ||
      hanBachLucNhoPalaceId === ctx.menhCung ||
      nguVanLucKhiNam.vanKhiRelation.includes('Thiên Hình');

    if (healthDanger) {
      const causes: string[] = [];
      if (isDuongCuuMilestone) causes.push(`Hạn Dương Cửu chạm mốc (${age}t)`);
      if (isBachLucMilestone) causes.push(`Hạn Bách Lục chạm mốc (${age}t)`);
      if (tkdxBirthYear || tkdxBirthDay) causes.push(`Năm ${yearGanZhi} Thiên Khắc Địa Xung với trụ sinh`);
      if (tkCungPhu) causes.push(`Thủy Kích năm tại cung ${tkCungPhu}`);
      if (ppCungPhu === 'Tật Ách') causes.push(`Phi Phù nhập Tật Ách`);
      if (nguVanLucKhiNam.vanKhiRelation.includes('Thiên Hình')) causes.push(`Ngũ Vận Lục Khí phạm Thiên Hình`);

      const severe =
        (isDuongCuuMilestone && isBachLucMilestone) ||
        tkdxBirthDay ||
        (tuQuachCoDoNam && (tkCungPhu === 'Tật Ách' || ppCungPhu === 'Tật Ách'));

      convergedSignals.push({
        category: 'Sức khỏe & Tai ách',
        severity: severe ? 'Đại Hung' : 'Cảnh Báo',
        title: `Cảnh báo Sức khỏe / Tai ách năm ${yearGanZhi} (${age} tuổi)`,
        cause: causes.join(' + '),
        concretePrediction: `${healthOrganRisk} Cần kiểm tra sức khỏe định kỳ từ đầu năm, thận trọng khi đi lại xa, tránh mổ xẻ hoặc lao lực quá độ.`,
      });
    }

    if (
      vanXuongNamCung === thuyKichNamCung ||
      thuyKichNamCung === thaiAtNamCung ||
      nguAmToanChu === 'Thương (Kim)' ||
      tkCungPhu === 'Nô Bộc' ||
      tkCungPhu === 'Huynh Đệ' ||
      ppCungPhu === 'Quan Lộc' ||
      ppCungPhu === 'Tài Bạch'
    ) {
      convergedSignals.push({
        category: 'Pháp lý & Thị phi',
        severity: thuyKichNamCung === thaiAtNamCung || vanXuongNamCung === thuyKichNamCung ? 'Đại Hung' : 'Cảnh Báo',
        title: `Thị phi / Tranh chấp & Hao tài (${nguAmToanChu})`,
        cause: `${thuyKichYearOmen} Phi Phù đóng ${getPalaceName(phiPhuNamCung)}${ppCungPhu ? ` (${ppCungPhu})` : ''}; Thủy Kích đóng ${getPalaceName(thuyKichNamCung)}${tkCungPhu ? ` (${tkCungPhu})` : ''}.`,
        concretePrediction:
          'Đề phòng tranh chấp hợp đồng, sai sót giấy tờ tài chính, tiểu nhân gièm pha hoặc mất tiền do bảo lãnh/hùn hạp thiếu minh bạch.',
      });
    }

    // 3. Đại Hạn & Tiểu Vận chồng lên Cung Phụ
    if (CUNG_PHU_EVENT_TEMPLATES[tieuVanCungPhu]) {
      const tpl = CUNG_PHU_EVENT_TEMPLATES[tieuVanCungPhu];
      const tvGood = monGood && !xungBirthYear && !xungBirthDay;
      convergedSignals.push({
        category: tpl.category,
        severity: tvGood ? 'Cát' : xungBirthYear || xungBirthDay || phamThaiTue ? 'Cảnh Báo' : 'Trung Bình',
        title: `Tiểu Vận nhập cung ${tieuVanCungPhu} (${getPalaceName(tieuVanPalaceId)}) • Đại Hạn ${daiHanCungPhu}`,
        cause: `Tiểu Vận ${age} tuổi đóng ${getPalaceName(tieuVanPalaceId)} (${tieuVanCungPhu}), Đại Hạn ở ${getPalaceName(daiHanPalaceId)} (${daiHanCungPhu})${xungBirthYear || xungBirthDay ? '; năm Lục Xung trụ sinh' : ''}.`,
        concretePrediction: tvGood ? tpl.cat : tpl.hung,
      });
    }

    // 4. Ngũ Âm Toán Chủ & Quẻ Lưu Niên
    const nguAmInfo = NGU_AM_TOAN_MEANINGS[nguAmToanChu];
    if (nguAmInfo) {
      convergedSignals.push({
        category:
          nguAmToanChu === 'Vũ (Thủy)'
            ? 'Hôn nhân & Gia đạo'
            : nguAmToanChu === 'Chủy (Hỏa)'
              ? 'Điền trạch & Di chuyển'
              : nguAmToanChu === 'Thương (Kim)'
                ? 'Sức khỏe & Tai ách'
                : nguAmToanChu === 'Giốc (Mộc)'
                  ? 'Điền trạch & Di chuyển'
                  : 'Sự nghiệp & Công danh',
        severity: toanAnalysisNam.chuHoa && monGood ? 'Cát' : 'Trung Bình',
        title: `Quẻ ${queLuuNien.name} động ${queLuuNienMovingLine.lineLabel} hóa ${queLuuNienMovingLine.changedHexagramName}`,
        cause: `Chủ Toán ${chuToanNam} thuộc âm ${nguAmToanChu} (${nguAmInfo.domain}). ${queLuuNienMovingLine.timingMeaning}`,
        concretePrediction: `${nguAmInfo.concreteRisk} Trọng tâm chuyển biến theo quẻ biến ${queLuuNienMovingLine.changedHexagramName}: ${queLuuNienMovingLine.changedHexagramMeaning}`,
      });
    }

    // Tính tháng đỉnh cao & tháng cẩn trọng trong năm
    const monthly = this.calcMonthlyForecasts(queLuuNien.number, targetYear, kyDu, batMonMapNam);
    const peakMonths = monthly
      .filter((m) => m.luckTag === 'Đại Cát' || m.luckTag === 'Thuận Lợi')
      .map((m) => m.month);
    const cautionMonths = monthly
      .filter((m) => m.luckTag === 'Bất Lợi' || m.luckTag === 'Cẩn Trọng')
      .map((m) => m.month);

    let netScore = 0;
    if (monGood) netScore += 2;
    if (monBad) netScore -= 2;
    if (toanAnalysisNam.chuHoa) netScore += 1;
    if (tuQuachCoDoNam) netScore -= 2;
    if (isLocMaGiaoTriYear) netScore += 3;
    if (isPhiLocMilestone || isPhiMaMilestone) netScore += 2;
    if (healthDanger) netScore -= 2;
    if (xungBirthYear || xungBirthDay || phamThaiTue) netScore -= 1;

    let yearRating: ThaiAtAnnualPrediction['yearRating'] = 'Bình Hòa';
    if (netScore >= 4) yearRating = 'Đại Vượng';
    else if (netScore >= 2) yearRating = 'Hanh Thông';
    else if (netScore <= -4) yearRating = 'Hung Hiểm';
    else if (netScore <= -1) yearRating = 'Biến Động';

    const peakText = peakMonths.length > 0 ? `Tháng tốt nhất: tháng ${peakMonths.slice(0, 4).join(', ')} ÂL` : 'Tiến bước ổn định giữa năm';
    const cautionText = cautionMonths.length > 0 ? `Tháng cẩn trọng: tháng ${cautionMonths.slice(0, 4).join(', ')} ÂL` : 'Ít xung sát lớn';
    const keySummary = `Năm ${targetYear} (${yearGanZhi}, ${age} tuổi) đánh giá ${yearRating}. Quẻ ${queLuuNien.name} động hào ${queLuuNienMovingLine.lineNumber} biến ${queLuuNienMovingLine.changedHexagramName}; Tiểu Vận tại ${tieuVanCungPhu}, cửa ${batMonAtThaiAtCung}. ${peakText}. ${cautionText}.`;

    return {
      year: targetYear,
      age,
      yearGanZhi,
      cucNam: cuc,
      nguyenNam: nguyen,
      thaiAtNamCung,
      vanXuongNamCung,
      thuyKichNamCung,
      keDinhNamCung,
      phiPhuNamCung,
      thaiTueNamCung,
      thaiAmNamCung,
      daiDuNamCung: duCoNam.daiDuCung,
      tieuDuNamCung: duCoNam.tieuDuCung,
      chuToanNam,
      khachToanNam,
      dinhToanNam,
      nguAmToanChu,
      nguAmMeaning,
      theThucNam,
      tuQuachCoDoNam,
      batMonTrucSuNam,
      batMonAtThaiAtCung,
      daiHanPalaceId,
      daiHanCungPhu,
      tieuVanPalaceId,
      tieuVanCungPhu,
      hanDuongCuuLonPalaceId,
      hanDuongCuuLonCungPhu,
      hanDuongCuuNhoPalaceId,
      hanDuongCuuNhoCungPhu,
      hanBachLucLonPalaceId,
      hanBachLucLonCungPhu,
      hanBachLucNhoPalaceId,
      hanBachLucNhoCungPhu,
      isDuongCuuMilestone,
      isBachLucMilestone,
      isPhiLocMilestone,
      isPhiMaMilestone,
      isLocMaGiaoTriYear,
      phiLocPalaceId,
      phiMaPalaceId,
      activeKyBien,
      queLuuNien,
      luuNienMovingLine: queLuuNienMovingLine,
      nguVanLucKhiNam,
      healthOrganRisk,
      thuyKichYearOmen,
      convergedSignals,
      yearRating,
      keySummary,
      peakMonths,
      cautionMonths,
    };
  }

  /**
   * Quét toàn bộ cuộc đời (tuổi 18..82) để tìm các NĂM TRỌNG ĐẠI hội tụ đa lớp Thái Ất Thần Kinh
   */
  static calcLifetimeMilestones(
    ctx: Parameters<typeof ThaiAtEngine.analyzeAnnualYear>[1],
  ): ThaiAtLifetimeMilestone[] {
    const candidates: ThaiAtLifetimeMilestone[] = [];
    for (let age = 18; age <= 80; age++) {
      const yr = ctx.birthLunarYear + age - 1;
      const pred = this.analyzeAnnualYear(yr, ctx);

      // 1. Đỉnh Cao Tài Lộc & Công Danh
      let wealthCareerScore = 0;
      const wcTriggers: string[] = [];
      if (pred.isLocMaGiaoTriYear) { wealthCareerScore += 5; wcTriggers.push('Lộc Mã Giao Trì'); }
      if (pred.isPhiLocMilestone) { wealthCareerScore += 3; wcTriggers.push('Chuyển cung Phi Lộc'); }
      if (pred.isPhiMaMilestone) { wealthCareerScore += 2; wcTriggers.push('Chuyển cung Phi Mã'); }
      if (['Tài Bạch', 'Quan Lộc', 'Mệnh'].includes(pred.tieuVanCungPhu)) { wealthCareerScore += 2; wcTriggers.push(`Tiểu Vận nhập ${pred.tieuVanCungPhu}`); }
      if (['Khai', 'Hưu', 'Sinh'].includes(pred.batMonAtThaiAtCung)) { wealthCareerScore += 2; wcTriggers.push(`Cửa ${pred.batMonAtThaiAtCung}`); }
      if ([1, 11, 14, 34, 35, 42, 46, 50, 55, 63].includes(pred.queLuuNien.number)) { wealthCareerScore += 2; wcTriggers.push(`Quẻ ${pred.queLuuNien.name}`); }
      if (wealthCareerScore >= 6) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Đỉnh Cao Tài Lộc & Công Danh',
          headline: `Bứt phá mạnh về công danh, tiền bạc hoặc nắm giữ trọng trách lớn`,
          triggers: wcTriggers,
          concreteOutcome: `Hội tụ ${wcTriggers.join(', ')} kèm quẻ biến ${pred.luuNienMovingLine.changedHexagramName}: dễ thăng chức, mở rộng quy mô tài chính hoặc trúng thương vụ đổi đời.${pred.peakMonths.length > 0 ? ` Rơi rõ nhất vào tháng ${pred.peakMonths.slice(0, 3).join(', ')} ÂL.` : ''}`,
          score: wealthCareerScore,
        });
      }

      // 2. Đại Hạn Sức Khỏe & Tai Ách
      let healthScore = 0;
      const hTriggers: string[] = [];
      if (pred.isDuongCuuMilestone) { healthScore += 3; hTriggers.push('Mốc Hạn Dương Cửu'); }
      if (pred.isBachLucMilestone) { healthScore += 3; hTriggers.push('Mốc Hạn Bách Lục'); }
      if (pred.tieuVanCungPhu === 'Tật Ách' || pred.daiHanCungPhu === 'Tật Ách') { healthScore += 2; hTriggers.push('Hạn nhập Tật Ách'); }
      if (['Thương', 'Tử', 'Kinh'].includes(pred.batMonAtThaiAtCung)) { healthScore += 2; hTriggers.push(`Cửa ${pred.batMonAtThaiAtCung}`); }
      if (pred.tuQuachCoDoNam) { healthScore += 2; hTriggers.push('Tứ Quách Cố Đổ'); }
      if (pred.nguVanLucKhiNam.vanKhiRelation.includes('Thiên Hình')) { healthScore += 2; hTriggers.push('Ngũ Vận Thiên Hình'); }
      if (healthScore >= 6) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Đại Hạn Sức Khỏe & Tai Ách',
          headline: `Năm hạn trọng yếu cần bảo vệ sức khỏe và tránh tai nạn bất ngờ`,
          triggers: hTriggers,
          concreteOutcome: `${pred.healthOrganRisk} Nên chủ động tầm soát từ đầu năm, thận trọng vào tháng ${pred.cautionMonths.slice(0, 3).join(', ') || 'giữa năm'} ÂL.`,
          score: healthScore,
        });
      }

      // 3. Bước Ngoặt Hôn Nhân & Gia Đạo
      let loveScore = 0;
      const lTriggers: string[] = [];
      if (pred.tieuVanCungPhu === 'Thê Thiếp' || pred.tieuVanCungPhu === 'Phu Quân') { loveScore += 3; lTriggers.push(`Tiểu Vận nhập ${pred.tieuVanCungPhu}`); }
      if (pred.nguAmToanChu === 'Vũ (Thủy)') { loveScore += 2; lTriggers.push('Ngũ Âm Vũ (Hôn nhân/Thê tài)'); }
      if ([8, 11, 31, 32, 37, 53, 54, 61].includes(pred.queLuuNien.number) || [31, 37, 53, 61].includes(pred.luuNienMovingLine.changedHexagramNumber)) {
        loveScore += 3;
        lTriggers.push(`Quẻ nhân duyên ${pred.queLuuNien.name}/${pred.luuNienMovingLine.changedHexagramName}`);
      }
      if (['Phụ Mẫu', 'Tử Tức'].includes(pred.tieuVanCungPhu)) { loveScore += 2; lTriggers.push(`Tiểu Vận chạm ${pred.tieuVanCungPhu}`); }
      if (loveScore >= 5) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Bước Ngoặt Hôn Nhân & Gia Đạo',
          headline: `Sự kiện lớn về tình cảm, kết hôn, sinh con hoặc biến cố gia đình`,
          triggers: lTriggers,
          concreteOutcome: `Ứng rõ việc kết hôn, hòa hợp lứa đôi hoặc tin vui/biến động trong gia đạo (con cái, cha mẹ).`,
          score: loveScore,
        });
      }

      // 4. Dịch Chuyển & Điền Sản
      let moveScore = 0;
      const mTriggers: string[] = [];
      if (pred.tieuVanCungPhu === 'Điền Trạch' || pred.daiHanCungPhu === 'Điền Trạch') { moveScore += 3; mTriggers.push('Hạn nhập Điền Trạch'); }
      if (pred.nguAmToanChu === 'Chủy (Hỏa)' || pred.nguAmToanChu === 'Giốc (Mộc)') { moveScore += 2; mTriggers.push(`Ngũ Âm ${pred.nguAmToanChu}`); }
      if (pred.daiDuNamCung === ctx.menhCung || pred.tieuDuNamCung === ctx.menhCung) { moveScore += 2; mTriggers.push('Du tinh chạm Mệnh'); }
      if ([46, 56, 59].includes(pred.queLuuNien.number)) { moveScore += 2; mTriggers.push(`Quẻ ${pred.queLuuNien.name}`); }
      if (moveScore >= 5) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Dịch Chuyển & Điền Sản',
          headline: `Mua bán nhà đất, xây dựng hoặc thay đổi nơi ở/môi trường làm việc`,
          triggers: mTriggers,
          concreteOutcome: `Dễ giao dịch bất động sản, sửa nhà, chuyển chỗ ở hoặc đi làm việc xa.`,
          score: moveScore,
        });
      }

      // 5. Biến Động Tài Chính & Pháp Lý
      let legalScore = 0;
      const lgTriggers: string[] = [];
      if (pred.vanXuongNamCung === pred.thuyKichNamCung) { legalScore += 3; lgTriggers.push('Nhị Mục Đấu'); }
      if (pred.thuyKichNamCung === pred.thaiAtNamCung) { legalScore += 3; lgTriggers.push('Thủy Kích Yểm Thái Ất'); }
      if (pred.nguAmToanChu === 'Thương (Kim)') { legalScore += 2; lgTriggers.push('Ngũ Âm Thương'); }
      if ([6, 21, 38, 47].includes(pred.queLuuNien.number)) { legalScore += 2; lgTriggers.push(`Quẻ ${pred.queLuuNien.name}`); }
      if (legalScore >= 5) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Biến Động Tài Chính & Pháp Lý',
          headline: `Cẩn trọng tranh chấp hợp đồng, kiện tụng hoặc biến động tiền bạc`,
          triggers: lgTriggers,
          concreteOutcome: `${pred.thuyKichYearOmen} Không nên hùn hạp mạo hiểm hay cho vay lớn trong năm này.`,
          score: legalScore,
        });
      }
    }

    // Lấy tối đa 2-3 mốc nổi bật nhất cho mỗi loại sự kiện, sắp xếp theo năm tăng dần
    const picked: ThaiAtLifetimeMilestone[] = [];
    const types: ThaiAtLifetimeMilestone['type'][] = [
      'Đỉnh Cao Tài Lộc & Công Danh',
      'Bước Ngoặt Hôn Nhân & Gia Đạo',
      'Đại Hạn Sức Khỏe & Tai Ách',
      'Dịch Chuyển & Điền Sản',
      'Biến Động Tài Chính & Pháp Lý',
    ];
    for (const t of types) {
      const top = candidates
        .filter((c) => c.type === t)
        .sort((a, b) => b.score - a.score || a.year - b.year)
        .slice(0, 3);
      picked.push(...top);
    }

    return picked.sort((a, b) => a.year - b.year);
  }

  /**
   * Hàm chính lập lá số Thái Ất Thần Kinh (chuẩn Nhân Mệnh Kể Ngày + Tứ Kể)
   */
  static calculateChart(input: ThaiAtInput): ThaiAtChart {
    const solar = Solar.fromYmdHms(input.solarYear, input.solarMonth, input.solarDay, input.solarHour, 0, 0);
    const lunar = solar.getLunar();
    // Giờ Tý muộn (23:00-23:59): đồng nhất chuyển ngày cho Can Chi ngày, Ngũ Thử Độn, Nhật Kể & Thời Kế
    const isLateTy = input.solarHour === 23;
    const dayDt = isLateTy
      ? new Date(toUtcMs(input.solarYear, input.solarMonth, input.solarDay) + DAY_MS)
      : new Date(toUtcMs(input.solarYear, input.solarMonth, input.solarDay));
    const daySolarY = dayDt.getUTCFullYear();
    const daySolarM = dayDt.getUTCMonth() + 1;
    const daySolarD = dayDt.getUTCDate();
    const effectiveDaySolar = isLateTy ? Solar.fromYmdHms(daySolarY, daySolarM, daySolarD, 0, 0, 0) : solar;
    const effectiveDayLunar = effectiveDaySolar.getLunar();

    const lunarYear = input.lunarYear || lunar.getYear();
    const lunarMonth = Math.abs(input.lunarMonth || lunar.getMonth());

    // Tứ Trụ & Nạp Giáp (theo Năm/Tháng Âm lịch chuẩn Ngũ Hổ Độn - trang 66, 203, 215)
    const yearPillar = this.buildPillarInfo('Năm', lunar.getYearInGanZhi());
    const yearCanIdx = Math.max(0, STEMS_10.indexOf(yearPillar.can));
    const firstMonthStemIdx = ((yearCanIdx % 5) * 2 + 2) % 10; // Giáp Kỷ khởi Bính Dần(2), Ất Canh khởi Mậu Dần(4)...
    const monthStem = STEMS_10[(firstMonthStemIdx + (lunarMonth - 1)) % 10];
    const monthBranch = BRANCHES_12[(lunarMonth + 1) % 12]; // Tháng 1=Dần, Tháng 2=Mão, ..., Tháng 12=Sửu
    const monthPillar = this.buildPillarInfo('Tháng', `${monthStem} ${monthBranch}`);
    const dayPillar = this.buildPillarInfo('Ngày', effectiveDayLunar.getDayInGanZhi());
    const dayCanIdx = Math.max(0, STEMS_10.indexOf(dayPillar.can));
    const firstHourStemIdx = ((dayCanIdx % 5) * 2) % 10; // Ngũ Thử Độn: Giáp Kỷ khởi Giáp Tý(0), Ất Canh khởi Bính Tý(2)...
    const hourBranch = translateChi(effectiveDayLunar.getTimeZhi());
    const hourBranchIdx = Math.max(0, BRANCHES_12.indexOf(hourBranch));
    const hourStem = STEMS_10[(firstHourStemIdx + hourBranchIdx) % 10];
    const hourPillar = this.buildPillarInfo('Giờ', `${hourStem} ${hourBranch}`);
    const fourPillars = [yearPillar, monthPillar, dayPillar, hourPillar];

    const canchi = `${yearPillar.ganZhi} / ${monthPillar.ganZhi} / ${dayPillar.ganZhi} / ${hourPillar.ganZhi}`;
    const tongSoKe = yearPillar.totalScore + monthPillar.totalScore + dayPillar.totalScore + hourPillar.totalScore;
    const ngayGioScore = dayPillar.totalScore + hourPillar.totalScore;

    // 1. Tứ Kể
    const { tichTue, kyDu, nguyen, cuc, tichTrungCo } = this.calcTueKe(lunarYear);
    const { tichThang, nguyetKyDu, nguyenThang, cucThang } = this.calcNguyetKe(kyDu, lunarMonth);
    const {
      nhatKeKyDu,
      nguyenNgay,
      cucNgay,
      ngaySoGiapTySauDongChi,
      isYangTime,
      tichGio,
      cucGio,
    } = this.calcNhatKeVaThoiKe(daySolarY, daySolarM, daySolarD, hourPillar.chi);

    const kyName = NGUYEN_NAMES[nguyen] || `Nguyên ${nguyen}`;
    const thoiKeThaiAtCung = this.anThaiAt(cucGio, isYangTime);

    // 2. Xác định Dương Nam / Âm Nữ (thuận) hay Âm Nam / Dương Nữ (nghịch)
    const isYangYear = ['Giáp', 'Bính', 'Mậu', 'Canh', 'Nhâm'].includes(yearPillar.can);
    const isMale = input.gender === 'nam';
    const isClockwise = (isYangYear && isMale) || (!isYangYear && !isMale);

    // 3. Khởi tạo 16 cung + Trung cung
    const palaces: Record<string, ThaiAtPalaceInfo> = {};
    THAI_AT_16_PALACES.forEach((p) => {
      palaces[p.id] = {
        id: p.id,
        name: p.name,
        palaceNum: p.bietSo,
        stars: [],
        isMenh: false,
        isThan: false,
      };
    });
    palaces['trung'] = {
      id: 'trung',
      name: 'Trung',
      palaceNum: 5,
      stars: [],
      isMenh: false,
      isThan: false,
    };

    // 4. An Mệnh, Thân & 12 Cung Phụ (trang 215-217)
    // Khởi từ Chi Năm, tính khoảng cách từ Chi Tháng (tháng 1=Dần..12=Sửu) đến Chi Giờ, thuận/nghịch theo âm dương nam nữ
    const yearChiIdx = BRANCHES_12.indexOf(yearPillar.chi);
    const monthChiIdx = (lunarMonth + 1) % 12; // Tháng 1=Dần(2), Tháng 2=Mão(3)...
    const hourChiIdx = BRANCHES_12.indexOf(hourPillar.chi);
    const hourStepsFromMonth = (hourChiIdx - monthChiIdx + 12) % 12;
    const menhChiIdx = ((yearChiIdx + (isClockwise ? hourStepsFromMonth : -hourStepsFromMonth)) % 12 + 12) % 12;
    const menhCung = CHI_TO_PALACE[BRANCHES_12[menhChiIdx]] || 't1';
    const thanCung = CHI_TO_PALACE[dayPillar.chi] || 't1'; // Thân đóng ở Chi Ngày (trang 217)

    if (palaces[menhCung]) palaces[menhCung].isMenh = true;
    if (palaces[thanCung]) palaces[thanCung].isThan = true;

    const cungPhuNames = [
      'Mệnh', 'Huynh Đệ', input.gender === 'nam' ? 'Thê Thiếp' : 'Phu Quân', 'Tử Tức',
      'Tài Bạch', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
      'Tật Ách', 'Phúc Đức', 'Tướng Mạo', 'Phụ Mẫu',
    ];
    cungPhuNames.forEach((name, i) => {
      const pId = this.moveChiPalace(menhCung, i, isClockwise);
      if (palaces[pId]) palaces[pId].cungPhu = name;
    });

    // 5. An Các Sao Chính Tinh Nhân Mệnh (theo Nhật Kể Khối Dương, nhatKeKyDu)
    const stars: ThaiAtStar[] = [];
    const pushStar = (star: ThaiAtStar) => {
      stars.push(star);
      if (palaces[star.palaceId]) palaces[star.palaceId].stars.push(star);
    };

    const thaiAtCung = this.anThaiAt(nhatKeKyDu, true);
    const thanKeCung = this.anThanKe(nhatKeKyDu, true);
    const vanXuongCung = this.anVanXuong(nhatKeKyDu, true);
    const khachMucCung = this.anThuyKich(thanKeCung, vanXuongCung, true);

    const thaiTueCung = CHI_TO_PALACE[dayPillar.chi] || 't1';
    const thanHopCung = CHI_TO_PALACE[LUC_HOP_CHI[dayPillar.chi] || 'Sửu'] || 't2';
    const dayChiIdx = BRANCHES_12.indexOf(dayPillar.chi);
    const thaiAmCung = CHI_TO_PALACE[BRANCHES_12[(dayChiIdx - 2 + 12) % 12]] || 't11';
    const keDinhCung = this.anKeDinh(thanHopCung, vanXuongCung, thaiTueCung);

    pushStar({ id: 'thai_at', name: STAR_NAMES.THAI_AT, type: 'chinh', palaceId: thaiAtCung });
    pushStar({ id: 'than_ke', name: STAR_NAMES.THAN_KE, type: 'chinh', palaceId: thanKeCung });
    pushStar({ id: 'van_xuong', name: STAR_NAMES.THIEN_MUC, type: 'chinh', palaceId: vanXuongCung });
    pushStar({ id: 'khach_muc', name: STAR_NAMES.KHACH_MUC, type: 'chinh', palaceId: khachMucCung });
    pushStar({ id: 'ke_dinh', name: STAR_NAMES.KE_DINH, type: 'chinh', palaceId: keDinhCung });

    // 6. Toán Chủ / Toán Khách / Toán Định & Đại/Tham Tướng
    const chuToan = this.calcToan(vanXuongCung, thaiAtCung);
    const khachToan = this.calcToan(khachMucCung, thaiAtCung);
    const dinhToan = this.calcToan(keDinhCung, thaiAtCung);

    const toanAnalysis = this.analyzeToan(
      chuToan, khachToan, dinhToan,
      thaiAtCung, vanXuongCung, khachMucCung, keDinhCung,
    );

    const chuGenerals = this.getDaiThamFromToan(chuToan);
    const khachGenerals = this.getDaiThamFromToan(khachToan);
    const dinhGenerals = this.getDaiThamFromToan(dinhToan);

    pushStar({ id: 'dai_tuong', name: STAR_NAMES.DAI_TUONG, type: 'chinh', palaceId: chuGenerals.daiCung });
    pushStar({ id: 'tieu_tuong', name: STAR_NAMES.TIEU_TUONG, type: 'chinh', palaceId: chuGenerals.thamCung });
    pushStar({ id: 'khach_dai_tuong', name: STAR_NAMES.KHACH_DAI_TUONG, type: 'chinh', palaceId: khachGenerals.daiCung });
    pushStar({ id: 'khach_tieu_tuong', name: STAR_NAMES.KHACH_TIEU_TUONG, type: 'chinh', palaceId: khachGenerals.thamCung });
    pushStar({ id: 'dinh_dai', name: STAR_NAMES.DINH_DAI, type: 'phu', palaceId: dinhGenerals.daiCung });
    pushStar({ id: 'dinh_tham', name: STAR_NAMES.DINH_THAM, type: 'phu', palaceId: dinhGenerals.thamCung });

    // 7. Tứ Thần, Du Tinh & Cơ Tinh
    const tuThanBo = this.anTuThanBo(nhatKeKyDu);
    const duCo = this.anDuTinhVaCo(nhatKeKyDu, tichTrungCo);
    const phiPhuCung = getPhiPhuPalace(cucNgay);

    pushStar({ id: 'tu_than', name: STAR_NAMES.TU_THAN, type: 'phu', palaceId: tuThanBo.tuThan });
    pushStar({ id: 'truc_phu_tu_than', name: STAR_NAMES.TRUC_PHU, type: 'phu', palaceId: tuThanBo.trucPhuTuThan });
    pushStar({ id: 'dia_at', name: STAR_NAMES.DIA_AT, type: 'phu', palaceId: tuThanBo.diaAt });
    pushStar({ id: 'thien_at', name: STAR_NAMES.THIEN_AT, type: 'phu', palaceId: tuThanBo.thienAt });

    pushStar({ id: 'than_co', name: STAR_NAMES.THAN_CO, type: 'du', palaceId: duCo.thanCoCung });
    pushStar({ id: 'dan_co', name: STAR_NAMES.DAN_CO, type: 'du', palaceId: duCo.danCoCung });
    pushStar({ id: 'quan_co', name: STAR_NAMES.QUAN_CO, type: 'du', palaceId: duCo.quanCoCung });
    pushStar({ id: 'ngu_phuc', name: STAR_NAMES.NGU_PHUC, type: 'du', palaceId: duCo.nguPhucCung });
    pushStar({ id: 'dai_du', name: STAR_NAMES.DAI_DU, type: 'du', palaceId: duCo.daiDuCung });
    pushStar({ id: 'tieu_du', name: STAR_NAMES.TIEU_DU, type: 'du', palaceId: duCo.tieuDuCung });

    pushStar({ id: 'thai_tue', name: STAR_NAMES.THAI_TUE, type: 'phu', palaceId: thaiTueCung });
    pushStar({ id: 'than_hop', name: STAR_NAMES.THAN_HOP, type: 'phu', palaceId: thanHopCung });
    pushStar({ id: 'thai_am', name: STAR_NAMES.THAI_AM, type: 'phu', palaceId: thaiAmCung });
    pushStar({ id: 'phi_phu', name: STAR_NAMES.PHI_PHU, type: 'phu', palaceId: phiPhuCung });

    // 8. Bát Môn & Cửu Tinh Trực Phù
    const { trucSuMon, batMonMap } = this.anBatMon(tichTue);
    Object.entries(batMonMap).forEach(([cId, mon]) => {
      if (palaces[cId]) palaces[cId].batMon = mon;
    });
    const cuuTinhTrucPhu = this.calcCuuTinhTrucPhu(nhatKeKyDu, dayPillar.can, dayPillar.ganZhi);

    // 9. Quẻ Dịch & Ngày Chịu Khí & 6 Kỳ Biến Quẻ & Khí Vượng Tướng Cửu Cung (theo năm muốn xem)
    const nowYear = new Date().getFullYear();
    const viewingYear = input.viewingYear && input.viewingYear > 1900 ? input.viewingYear : nowYear;
    const viewingAge = Math.max(1, viewingYear - lunarYear + 1);
    const viewingYearChi = BRANCHES_12[((viewingYear - 4) % 12 + 12) % 12];
    const prelimSoChiuKhi = ((dayPillar.totalScore + hourPillar.totalScore + 55 - 1) % 60 + 60) % 60 + 1;
    const prelimDayIdx = SIXTY_JIAZI.indexOf(dayPillar.ganZhi);
    const prelimChiuKhiIdx = prelimDayIdx >= 0 ? ((prelimDayIdx - (prelimSoChiuKhi - 1)) % 60 + 60) % 60 : 0;
    const prelimNgayChiuKhiCan = SIXTY_JIAZI[prelimChiuKhiIdx].split(' ')[0] || dayPillar.can;
    const prelimBlBase = NGU_HOA_HAN_START[prelimNgayChiuKhiCan] || NGU_HOA_HAN_START['Giáp'];
    const prelimBlStart = CHI_TO_PALACE[prelimBlBase.startChi] || 't9';
    const prelimBlSteps = viewingAge <= prelimBlBase.startAge ? 0 : Math.floor((viewingAge - prelimBlBase.startAge - 1) / 10) + 1;
    const prelimBlPalaceId = this.moveChiPalace(prelimBlStart, prelimBlSteps, isMale);
    // Chuẩn sách trang 234: Hào vào việc của Quẻ Lưu Niên dùng Chi cung Hạn lớn 106 (Bách Lục) tại tuổi đang xem
    const hanBachLucLonChi = PALACE_TO_CHI[prelimBlPalaceId] || viewingYearChi;
    const {
      queDungNghiep,
      queLuuNien,
      queLuuNienMovingLine,
      ngayChiuKhi,
      soChiuKhi,
    } = this.calcHexagramsAndChiuKhi(
      tongSoKe,
      dayPillar.totalScore,
      hourPillar.totalScore,
      dayPillar.ganZhi,
      viewingAge,
      hanBachLucLonChi,
    );
    const sixKyBienQue = this.calcSixKyBienQue(queDungNghiep, ngayChiuKhi);
    const natalSolarTermState = this.calcSolarTermQiState(
      input.solarYear,
      input.solarMonth,
      input.solarDay,
      thaiAtCung,
    );

    // 10. Phi Lộc - Phi Mã & Hạn Dương Cửu / Bách Lục (Trang 218-219: Hạn lớn 10 năm Trai thuận Gái nghịch)
    const phiLocMaInfo = this.calcPhiLocMa(yearPillar.can);
    const ngayChiuKhiCan = ngayChiuKhi.split(' ')[0] || dayPillar.can;
    const hanDuongCuu = this.calcNguHoaHan(dayPillar.can, isMale);
    const hanBachLuc = this.calcNguHoaHan(ngayChiuKhiCan, isMale);

    phiLocMaInfo.locSchedule.forEach((item) => {
      if (palaces[item.palaceId]) {
        palaces[item.palaceId].phiLocAges = [...(palaces[item.palaceId].phiLocAges || []), item.age];
      }
    });
    phiLocMaInfo.maSchedule.forEach((item) => {
      if (palaces[item.palaceId]) {
        palaces[item.palaceId].phiMaAges = [...(palaces[item.palaceId].phiMaAges || []), item.age];
      }
    });
    hanDuongCuu.forEach((h) => {
      if (palaces[h.palaceId]) {
        palaces[h.palaceId].hanDuongCuu = [...(palaces[h.palaceId].hanDuongCuu || []), h.age];
      }
    });
    hanBachLuc.forEach((h) => {
      if (palaces[h.palaceId]) {
        palaces[h.palaceId].hanBachLuc = [...(palaces[h.palaceId].hanBachLuc || []), h.age];
      }
    });

    // 11. Đại Hạn (5 năm tại Chi Tháng, sau đó mỗi năm 1 cung theo chiều thuận/nghịch - trang 240)
    const monthChi = BRANCHES_12[monthChiIdx];
    const monthChiPalace = CHI_TO_PALACE[monthChi] || menhCung;
    const daiVan: { startAge: number; endAge: number; palaceId: string; chi?: string }[] = [
      { startAge: 1, endAge: 5, palaceId: monthChiPalace, chi: monthChi },
    ];
    for (let age = 6; age <= 85; age++) {
      const pId = this.moveChiPalace(monthChiPalace, age - 5, isClockwise);
      daiVan.push({ startAge: age, endAge: age, palaceId: pId, chi: PALACE_TO_CHI[pId] });
    }

    // Tiểu Vận 12 năm từ năm đang xem - 2 đến +9
    const tieuVan: { year: number; age?: number; palaceId: string; chi?: string }[] = [];
    for (let offset = -2; offset < 10; offset++) {
      const yr = viewingYear + offset;
      const a = Math.max(1, yr - lunarYear + 1);
      const pId = this.moveChiPalace(CHI_TO_PALACE[yearPillar.chi] || 't1', a - 1, isClockwise);
      tieuVan.push({ year: yr, age: a, palaceId: pId, chi: PALACE_TO_CHI[pId] });
    }

    // 12. Thể Thức Biến & Tứ Quách Cố Đổ & Ngũ Vận Lục Khí
    const { theThuc, cuaDuTuongPhat, binhPhap, tuQuachCoDo, starInteractions } = this.calcTheThucAndCuaDu(
      thaiAtCung, vanXuongCung, khachMucCung, keDinhCung,
      chuGenerals.daiCung, chuGenerals.thamCung,
      khachGenerals.daiCung, khachGenerals.thamCung,
      menhCung, thanCung,
      duCo,
      toanAnalysis,
      batMonMap,
    );
    const nguVanLucKhi = this.calcNguVanLucKhi(yearPillar.can, yearPillar.chi, thaiAtCung);

    // 13. Quẻ 12 Tháng năm xem & Lộ trình Hội tụ Sự Kiện Từng Năm + Mốc Trọng Đại Đời Người
    const viewingYearTueKe = this.calcTueKe(viewingYear);
    const { batMonMap: viewingBatMonMap } = this.anBatMon(viewingYearTueKe.tichTue);
    const monthlyForecasts = this.calcMonthlyForecasts(
      queLuuNien.number,
      viewingYear,
      viewingYearTueKe.kyDu,
      viewingBatMonMap,
    );

    const annualCtx = {
      birthLunarYear: lunarYear,
      birthYearCan: yearPillar.can,
      birthYearChi: yearPillar.chi,
      birthDayCan: dayPillar.can,
      birthDayChi: dayPillar.chi,
      ngayChiuKhiCan,
      isMale,
      isClockwise,
      tongSoKe,
      dayScore: dayPillar.totalScore,
      hourScore: hourPillar.totalScore,
      dayGanZhi: dayPillar.ganZhi,
      palaces,
      menhCung,
      thanCung,
      phiLocMaInfo,
      hanDuongCuu,
      hanBachLuc,
      daiVan,
      sixKyBienQue,
    };

    const annualTimeline: ThaiAtAnnualPrediction[] = [];
    for (let yr = viewingYear - 3; yr <= viewingYear + 10; yr++) {
      if (yr >= lunarYear) {
        annualTimeline.push(this.analyzeAnnualYear(yr, annualCtx));
      }
    }
    const lifetimeMilestones = this.calcLifetimeMilestones(annualCtx);

    return {
      canchi,
      kyName,
      isClockwise,
      fourPillars,
      tichTrungCo,
      viewingYear,
      viewingAge,
      tichTue,
      kyDu,
      nguyen,
      cuc,
      tichThang,
      nguyetKyDu,
      nguyenThang,
      cucThang,
      nhatKeKyDu,
      nguyenNgay,
      cucNgay,
      ngaySoGiapTySauDongChi,
      isYangTime,
      tichGio,
      cucGio,
      thoiKeThaiAtCung,
      ngayGioScore,
      tongSoKe,
      chuToan,
      khachToan,
      dinhToan,
      toanAnalysis,
      thaiAtCung,
      thanKeCung,
      vanXuongCung,
      khachMucCung,
      keDinhCung,
      thaiTueCung,
      thanHopCung,
      thaiAmCung,
      phiPhuCung,
      batMonTrucSu: trucSuMon,
      cuaDuTuongPhat,
      cuuTinhTrucPhu,
      natalSolarTermState,
      tuQuachCoDo,
      starInteractions,
      queDungNghiep,
      sixKyBienQue,
      queLuuNien,
      queLuuNienMovingLine,
      ngayChiuKhi,
      soChiuKhi,
      phiLoc: phiLocMaInfo.locSchedule,
      phiMa: phiLocMaInfo.maSchedule,
      locChu: phiLocMaInfo.locChu,
      phiLocMaInfo,
      hanDuongCuu,
      hanBachLuc,
      nguVanLucKhi,
      stars,
      palaces,
      menhCung,
      thanCung,
      daiVan,
      tieuVan,
      monthlyForecasts,
      annualTimeline,
      lifetimeMilestones,
      theThuc,
      binhPhap,
    };
  }
}
