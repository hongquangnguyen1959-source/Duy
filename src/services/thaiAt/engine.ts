import { Solar } from 'lunar-javascript';
import {
  ThaiAtAnnualEventSignal,
  ThaiAtAnnualPrediction,
  ThaiAtChart,
  ThaiAtDomainAssessment,
  ThaiAtDomainKey,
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
   * Kiểm tra Tam Hợp Địa Chi (khác chi)
   */
  private static isTamHopChi(c1: string, c2: string): boolean {
    if (!c1 || !c2 || c1 === c2) return false;
    const groups = [
      ['Thân', 'Tý', 'Thìn'],
      ['Dần', 'Ngọ', 'Tuất'],
      ['Tỵ', 'Dậu', 'Sửu'],
      ['Hợi', 'Mão', 'Mùi'],
    ];
    return groups.some((g) => g.includes(c1) && g.includes(c2));
  }

  /**
   * Tính Quẻ Tháng 1..12 Âm lịch + Hào Động + Quẻ Biến + Bát Môn + đối chiếu Cung Phụ & Tứ Trụ (trang 236-238)
   */
  static calcMonthlyForecasts(
    luuNienNum: number,
    viewingYear: number,
    tueKeKyDu: number,
    batMonMap: Record<string, string>,
    monthCtx?: {
      palaces?: Record<string, ThaiAtPalaceInfo>;
      birthYearCan?: string;
      birthYearChi?: string;
      birthDayCan?: string;
      birthDayChi?: string;
      thaiAtNamCung?: string;
      thuyKichNamCung?: string;
    },
  ): ThaiAtMonthlyForecast[] {
    const yearCanIdx = ((viewingYear - 4) % 10 + 10) % 10;
    const firstMonthStemIdx = ((yearCanIdx % 5) * 2 + 2) % 10;
    const auspiciousHexNums = new Set([1, 2, 5, 8, 11, 13, 14, 15, 16, 19, 24, 25, 26, 31, 32, 34, 35, 37, 40, 42, 45, 46, 48, 49, 50, 53, 55, 57, 61, 63]);
    const cautionHexNums = new Set([3, 6, 12, 21, 23, 28, 29, 33, 36, 38, 39, 43, 44, 47, 54, 56, 62, 64]);

    const isLucXung = (c1: string, c2: string) => {
      const i1 = BRANCHES_12.indexOf(c1);
      const i2 = BRANCHES_12.indexOf(c2);
      return i1 >= 0 && i2 >= 0 && (i1 + 6) % 12 === i2;
    };
    const isTkdx = (can1: string, chi1: string, can2: string, chi2: string) => {
      const e1 = STEM_ELEMENTS[can1];
      const e2 = STEM_ELEMENTS[can2];
      return Boolean(e1 && e2 && (CONTROLS[e1] === e2 || CONTROLS[e2] === e1) && isLucXung(chi1, chi2));
    };

    const cungPhuToDomain = (cp?: string): ThaiAtDomainKey | undefined => {
      if (!cp) return undefined;
      if (cp === 'Quan Lộc' || cp === 'Mệnh' || cp === 'Tướng Mạo') return 'Sự nghiệp & Công danh';
      if (cp === 'Tài Bạch') return 'Tài lộc & Đầu tư';
      if (cp === 'Thê Thiếp' || cp === 'Phu Quân' || cp === 'Tử Tức' || cp === 'Phụ Mẫu' || cp === 'Phúc Đức') return 'Hôn nhân & Gia đạo';
      if (cp === 'Tật Ách') return 'Sức khỏe & Tai ách';
      if (cp === 'Điền Trạch') return 'Điền trạch & Di chuyển';
      if (cp === 'Nô Bộc' || cp === 'Huynh Đệ') return 'Pháp lý & Thị phi';
      return undefined;
    };

    const forecasts: ThaiAtMonthlyForecast[] = [];
    for (let m = 1; m <= 12; m++) {
      const mStem = STEMS_10[(firstMonthStemIdx + (m - 1)) % 10];
      const mChi = BRANCHES_12[(m + 1) % 12];
      const monthCanChi = `${mStem} ${mChi}`;
      const { nguyenThang, cucThang } = this.calcNguyetKe(tueKeKyDu, m);
      const thaiAtThangCung = this.anThaiAt(cucThang, true);
      const thaiAtThangCungPhu = monthCtx?.palaces?.[thaiAtThangCung]?.cungPhu || undefined;

      // Công thức sách trang 236: (Quẻ Lưu Niên + 2 + Tháng - 1) % 64 + 1
      const monthHexNum = ((luuNienNum + 2 + m - 1) % 64 + 64) % 64 + 1;
      const hexDef = HEXAGRAMS_64[monthHexNum - 1] || HEXAGRAMS_64[0];
      const movingLine = this.calcMovingLineAndChangedHexagram(monthHexNum, mChi);
      const batMonThang = batMonMap[thaiAtThangCung] || 'Hưu';
      const monGood = ['Khai', 'Hưu', 'Sinh'].includes(batMonThang);
      const monBad = ['Thương', 'Đỗ', 'Tử', 'Kinh'].includes(batMonThang);

      let score = 0;
      if (batMonThang === 'Khai' || batMonThang === 'Sinh') score += 2;
      else if (batMonThang === 'Hưu') score += 1.5;
      else if (batMonThang === 'Cảnh') score += 0.5;
      else if (batMonThang === 'Đỗ' || batMonThang === 'Kinh') score -= 1.5;
      else score -= 2;

      if (auspiciousHexNums.has(monthHexNum)) score += 2;
      else if (cautionHexNums.has(monthHexNum)) score -= 2;

      if (auspiciousHexNums.has(movingLine.changedHexagramNumber)) score += 1;
      else if (cautionHexNums.has(movingLine.changedHexagramNumber)) score -= 1;

      score += movingLine.isCorrectPosition ? 1 : -0.5;

      // Tương tác Thái Ất tháng với 12 Cung Phụ bản mệnh
      if (thaiAtThangCungPhu) {
        if (['Mệnh', 'Tài Bạch', 'Quan Lộc', 'Thê Thiếp', 'Phu Quân'].includes(thaiAtThangCungPhu)) {
          score += monGood ? 1 : monBad ? -1 : 0;
        } else if (thaiAtThangCungPhu === 'Tật Ách') {
          score += monBad ? -1.5 : -0.5;
        } else if (thaiAtThangCungPhu === 'Nô Bộc' || thaiAtThangCungPhu === 'Huynh Đệ') {
          score += monBad ? -1 : 0;
        }
      }

      // Tương tác Can Chi tháng với Tứ Trụ sinh
      const birthRels: string[] = [];
      if (monthCtx?.birthYearChi && monthCtx?.birthYearCan) {
        if (isTkdx(mStem, mChi, monthCtx.birthYearCan, monthCtx.birthYearChi)) {
          score -= 2;
          birthRels.push('TKĐX trụ Năm');
        } else if (isLucXung(mChi, monthCtx.birthYearChi)) {
          score -= 1.5;
          birthRels.push('Lục Xung trụ Năm');
        } else if (LUC_HOP_CHI[mChi] === monthCtx.birthYearChi) {
          score += 1;
          birthRels.push('Lục Hợp trụ Năm');
        } else if (this.isTamHopChi(mChi, monthCtx.birthYearChi)) {
          score += 0.7;
          birthRels.push('Tam Hợp trụ Năm');
        }
      }
      if (monthCtx?.birthDayChi && monthCtx?.birthDayCan) {
        if (isTkdx(mStem, mChi, monthCtx.birthDayCan, monthCtx.birthDayChi)) {
          score -= 2.5;
          birthRels.push('TKĐX trụ Ngày');
        } else if (isLucXung(mChi, monthCtx.birthDayChi)) {
          score -= 1.5;
          birthRels.push('Lục Xung trụ Ngày');
        } else if (LUC_HOP_CHI[mChi] === monthCtx.birthDayChi) {
          score += 1;
          birthRels.push('Lục Hợp trụ Ngày');
        } else if (this.isTamHopChi(mChi, monthCtx.birthDayChi)) {
          score += 0.7;
          birthRels.push('Tam Hợp trụ Ngày');
        }
      }

      // Tương tác Thái Ất tháng với Thái Ất năm & Thủy Kích năm
      const yearRels: string[] = [];
      if (monthCtx?.thaiAtNamCung) {
        if (thaiAtThangCung === monthCtx.thaiAtNamCung) {
          score += 1;
          yearRels.push('Trùng Thái Ất năm');
        } else if (this.getOppositePalace(thaiAtThangCung) === monthCtx.thaiAtNamCung) {
          score -= 0.7;
          yearRels.push('Xung Thái Ất năm');
        } else if (this.isCornerConnected(thaiAtThangCung, monthCtx.thaiAtNamCung)) {
          score += 0.5;
          yearRels.push('Thông góc Thái Ất năm');
        }
      }
      if (monthCtx?.thuyKichNamCung) {
        if (thaiAtThangCung === monthCtx.thuyKichNamCung) {
          score -= 1.5;
          yearRels.push('Chạm Thủy Kích năm');
        } else if (this.getOppositePalace(thaiAtThangCung) === monthCtx.thuyKichNamCung) {
          score -= 1;
          yearRels.push('Xung Thủy Kích năm');
        }
      }

      score = Math.round(score * 10) / 10;

      // Xác định lĩnh vực trọng tâm của tháng
      let focusDomain: ThaiAtDomainKey = cungPhuToDomain(thaiAtThangCungPhu) || 'Sự nghiệp & Công danh';
      if (!thaiAtThangCungPhu) {
        if ([8, 11, 31, 32, 37, 53, 54, 61].includes(monthHexNum)) focusDomain = 'Hôn nhân & Gia đạo';
        else if ([6, 21, 38, 43, 47].includes(monthHexNum)) focusDomain = 'Pháp lý & Thị phi';
        else if ([23, 28, 29, 36, 39, 62].includes(monthHexNum)) focusDomain = 'Sức khỏe & Tai ách';
        else if ([2, 46, 56, 59].includes(monthHexNum)) focusDomain = 'Điền trạch & Di chuyển';
        else if ([14, 26, 42, 45, 50, 55].includes(monthHexNum)) focusDomain = 'Tài lộc & Đầu tư';
      }

      const palaceName = THAI_AT_16_PALACES.find((p) => p.id === thaiAtThangCung)?.name || thaiAtThangCung;
      const summary = `Quẻ ${hexDef.name} động ${movingLine.lineLabel} (${movingLine.isCorrectPosition ? 'Đắc vị' : 'Thất vị'}) hóa ${movingLine.changedHexagramName}; Thái Ất tháng tại ${palaceName}${thaiAtThangCungPhu ? ` (${thaiAtThangCungPhu})` : ''} gặp cửa ${batMonThang}.`;

      forecasts.push({
        month: m,
        monthCanChi,
        cucThang,
        nguyenThang,
        thaiAtThangCung,
        thaiAtThangCungPhu,
        hexagram: {
          ...hexDef,
          movingLine: movingLine.lineNumber,
          changedHexagramName: movingLine.changedHexagramName,
        },
        movingLine,
        batMonThang,
        score,
        birthRelation: birthRels.join(', ') || undefined,
        yearRelation: yearRels.join(', ') || undefined,
        focusDomain,
        rankTag: 'Bình thường',
        actionAdvice: '',
        luckTag: 'Bình Hòa',
        summary,
      });
    }

    // Xếp hạng sắc nét: CHỈ lọc Top 2–3 tháng thuận nhất & Top 2–3 tháng rủi ro nhất (không chồng chéo)
    const sortedDesc = [...forecasts].sort(
      (a, b) =>
        (b.score || 0) - (a.score || 0) ||
        (b.movingLine.isCorrectPosition ? 1 : 0) - (a.movingLine.isCorrectPosition ? 1 : 0) ||
        a.month - b.month,
    );
    const qualifiedTop = sortedDesc.filter((f) => (f.score || 0) >= 2).slice(0, 3);
    const topList = qualifiedTop.length >= 2 ? qualifiedTop : sortedDesc.filter((f) => (f.score || 0) > 0).slice(0, 2);
    const topSet = new Set(topList.map((f) => f.month));

    const sortedAsc = [...forecasts]
      .filter((f) => !topSet.has(f.month))
      .sort(
        (a, b) =>
          (a.score || 0) - (b.score || 0) ||
          (a.movingLine.isCorrectPosition ? 1 : 0) - (b.movingLine.isCorrectPosition ? 1 : 0) ||
          a.month - b.month,
      );
    const qualifiedBot = sortedAsc.filter((f) => (f.score || 0) <= -1).slice(0, 3);
    const botList = qualifiedBot.length >= 2 ? qualifiedBot : sortedAsc.filter((f) => (f.score || 0) < 0).slice(0, 2);
    const botSet = new Set(botList.map((f) => f.month));

    for (const f of forecasts) {
      const sc = f.score || 0;
      if (topSet.has(f.month)) {
        f.rankTag = 'Top thuận';
        f.luckTag = sc >= 4.5 ? 'Đại Cát' : 'Thuận Lợi';
        f.actionAdvice = `Cửa sổ thuận nhất năm về ${f.focusDomain}: ưu tiên chốt việc trọng điểm, ký kết hoặc triển khai bước tiến mới.`;
      } else if (botSet.has(f.month)) {
        f.rankTag = 'Top rủi ro';
        f.luckTag = sc <= -2.5 ? 'Bất Lợi' : 'Cẩn Trọng';
        f.actionAdvice = `Tháng rủi ro cao về ${f.focusDomain}: hoãn quyết định lớn, siết chặt kiểm tra giấy tờ/chi tiêu và phòng hao tổn.`;
      } else {
        f.rankTag = 'Bình thường';
        if (sc >= 3.5) {
          f.luckTag = 'Thuận Lợi';
          f.actionAdvice = `Khá thuận về ${f.focusDomain}, hợp đẩy nhanh việc đang dang dở hơn là mở hướng hoàn toàn mới.`;
        } else if (sc <= -1.5) {
          f.luckTag = 'Cẩn Trọng';
          f.actionAdvice = `Nên thận trọng với ${f.focusDomain}, giữ nhịp phòng thủ và tránh tranh cãi.`;
        } else {
          f.luckTag = 'Bình Hòa';
          f.actionAdvice = `Nhịp ổn định về ${f.focusDomain}, hợp tích lũy và chuẩn bị cho các tháng Top thuận.`;
        }
      }
    }

    return forecasts;
  }

  /**
   * Chuẩn hóa % hội tụ nội tại (16..92%, tuyệt đối không phóng đại 100%)
   */
  private static calcConvergenceMetrics(
    layersHit: number,
    signalStrength: number,
  ): { probabilityPct: number; confidence: 'Rất cao' | 'Cao' | 'Trung bình' | 'Thấp' } {
    const clampedLayers = Math.max(0, Math.min(5, layersHit));
    const baseByLayer = [16, 26, 42, 56, 70, 82];
    const capByLayer = [20, 36, 52, 68, 80, 92];
    const bonus = Math.min(10, Math.max(0, Math.round(signalStrength * 1.4)));
    const probabilityPct = Math.min(capByLayer[clampedLayers], baseByLayer[clampedLayers] + bonus);
    const confidence: 'Rất cao' | 'Cao' | 'Trung bình' | 'Thấp' =
      clampedLayers >= 5 || probabilityPct >= 75
        ? 'Rất cao'
        : clampedLayers >= 3 || probabilityPct >= 54
          ? 'Cao'
          : clampedLayers >= 2 || probabilityPct >= 38
            ? 'Trung bình'
            : 'Thấp';
    return { probabilityPct, confidence };
  }

  /**
   * Phân tích hội tụ chi tiết cho một năm bất kỳ (5 tầng độc lập, xếp hạng 6 lĩnh vực, khử nhiễu báo động giả)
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
      natalThaiAtCung?: string;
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

    const isDc10Year = ctx.hanDuongCuu.some((h) => h.age === age);
    const isBl10Year = ctx.hanBachLuc.some((h) => h.age === age);
    const isDuongCuuMilestone =
      isDc10Year || hanDuongCuuNhoCungPhu === 'Tật Ách' || hanDuongCuuNhoPalaceId === ctx.menhCung;
    const isBachLucMilestone =
      isBl10Year || hanBachLucNhoCungPhu === 'Tật Ách' || hanBachLucNhoPalaceId === ctx.menhCung;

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
    const healthOrganRisk = vanHealth ? `${vanHealth.organRisk} — ${vanHealth.advice}` : '';
    const thuyKichYearOmen = getThuyKichOmen(yearCan, thuyKichNamCung);

    // Tương tác xung / hợp / phạm Thái Tuế Can Chi năm với Trụ Năm & Trụ Ngày
    const isLucXung = (c1: string, c2: string) => {
      const i1 = BRANCHES_12.indexOf(c1);
      const i2 = BRANCHES_12.indexOf(c2);
      return i1 >= 0 && i2 >= 0 && (i1 + 6) % 12 === i2;
    };
    const isThienKhacDiaXung = (can1: string, chi1: string, can2: string, chi2: string) => {
      const el1 = STEM_ELEMENTS[can1];
      const el2 = STEM_ELEMENTS[can2];
      return Boolean(el1 && el2 && (CONTROLS[el1] === el2 || CONTROLS[el2] === el1) && isLucXung(chi1, chi2));
    };

    const xungBirthYear = isLucXung(yearChi, ctx.birthYearChi);
    const xungBirthDay = isLucXung(yearChi, ctx.birthDayChi);
    const tkdxBirthYear = isThienKhacDiaXung(yearCan, yearChi, ctx.birthYearCan, ctx.birthYearChi);
    const tkdxBirthDay = isThienKhacDiaXung(yearCan, yearChi, ctx.birthDayCan, ctx.birthDayChi);
    const phamThaiTue = yearChi === ctx.birthYearChi;
    const hopBirthYear = LUC_HOP_CHI[yearChi] === ctx.birthYearChi;
    const hopBirthDay = LUC_HOP_CHI[yearChi] === ctx.birthDayChi;
    const tamHopBirthYear = this.isTamHopChi(yearChi, ctx.birthYearChi);
    const tamHopBirthDay = this.isTamHopChi(yearChi, ctx.birthDayChi);

    const pillarRelations: string[] = [];
    if (phamThaiTue) pillarRelations.push('Phạm Thái Tuế (trùng Chi Năm)');
    if (tkdxBirthYear) pillarRelations.push('Thiên Khắc Địa Xung trụ Năm');
    else if (xungBirthYear) pillarRelations.push('Lục Xung trụ Năm');
    if (tkdxBirthDay) pillarRelations.push('Thiên Khắc Địa Xung trụ Ngày');
    else if (xungBirthDay) pillarRelations.push('Lục Xung trụ Ngày');
    if (hopBirthYear) pillarRelations.push('Lục Hợp trụ Năm');
    else if (tamHopBirthYear) pillarRelations.push('Tam Hợp trụ Năm');
    if (hopBirthDay) pillarRelations.push('Lục Hợp trụ Ngày');
    else if (tamHopBirthDay) pillarRelations.push('Tam Hợp trụ Ngày');

    const natalThaiAtRelation = !ctx.natalThaiAtCung
      ? undefined
      : thaiAtNamCung === ctx.natalThaiAtCung
        ? 'Trùng cung Thái Ất gốc (kích hoạt mạnh chủ đề bản mệnh)'
        : this.getOppositePalace(thaiAtNamCung) === ctx.natalThaiAtCung
          ? 'Đối xung Thái Ất gốc (bước ngoặt đổi chiều mạnh)'
          : this.isCornerConnected(thaiAtNamCung, ctx.natalThaiAtCung)
            ? 'Cùng Góc Thông Thần Thái Ất gốc (đồng bộ thuận đà)'
            : 'Khác trục Thái Ất gốc';

    const getCungPhu = (pId: string) => ctx.palaces[pId]?.cungPhu || '';
    const getPalaceName = (pId: string) => ctx.palaces[pId]?.name || pId;
    const taiAtCungPhu = getCungPhu(thaiAtNamCung);
    const tkCungPhu = getCungPhu(thuyKichNamCung);
    const ppCungPhu = getCungPhu(phiPhuNamCung);
    const phiLocCungPhu = getCungPhu(phiLocPalaceId);
    const phiMaCungPhu = getCungPhu(phiMaPalaceId);
    const monGood = ['Khai', 'Hưu', 'Sinh'].includes(batMonAtThaiAtCung);
    const monNeutral = batMonAtThaiAtCung === 'Cảnh';
    const monBad = ['Thương', 'Đỗ', 'Tử', 'Kinh'].includes(batMonAtThaiAtCung);
    const isCorrect = queLuuNienMovingLine.isCorrectPosition;
    const isThienHinh = nguVanLucKhiNam.vanKhiRelation.includes('Thiên Hình');
    const isThuanHoa =
      nguVanLucKhiNam.vanKhiRelation.includes('Thuận Hóa') ||
      nguVanLucKhiNam.vanKhiRelation.includes('Tương Đồng') ||
      Boolean(nguVanLucKhiNam.thienPhuType?.includes('Thiên Phù') || nguVanLucKhiNam.thienPhuType?.includes('Tuế Hội'));
    const nhiMucDau = vanXuongNamCung === thuyKichNamCung;
    const tkAtThaiAt = thuyKichNamCung === thaiAtNamCung;
    const nhiMucBietSo = PALACE_TO_BIET_SO[vanXuongNamCung];
    const nhiMucChuWins = nhiMucDau && [1, 8, 3, 7].includes(nhiMucBietSo);
    const nhiMucKhachWins = nhiMucDau && [4, 9, 2, 6].includes(nhiMucBietSo);
    const hasHopBirth = hopBirthYear || hopBirthDay || tamHopBirthYear || tamHopBirthDay;
    const hasXungBirth = xungBirthYear || xungBirthDay || tkdxBirthYear || tkdxBirthDay;

    // Tính tháng đỉnh cao & tháng cẩn trọng đã khử nhiễu (Top 2–3 mỗi phía)
    const monthly = this.calcMonthlyForecasts(queLuuNien.number, targetYear, kyDu, batMonMapNam, {
      palaces: ctx.palaces,
      birthYearCan: ctx.birthYearCan,
      birthYearChi: ctx.birthYearChi,
      birthDayCan: ctx.birthDayCan,
      birthDayChi: ctx.birthDayChi,
      thaiAtNamCung,
      thuyKichNamCung,
    });
    const peakMonths = monthly.filter((m) => m.rankTag === 'Top thuận').map((m) => m.month);
    const cautionMonths = monthly.filter((m) => m.rankTag === 'Top rủi ro').map((m) => m.month);

    // =========================================================================
    // ĐÁNH GIÁ HỘI TỤ 5 TẦNG CHO TỪNG LĨNH VỰC TRONG 6 LĨNH VỰC ĐỜI SỐNG
    // =========================================================================
    const pickDirection = (pos: number, neg: number): 'Thuận lợi' | 'Bất lợi' | 'Hai mặt' => {
      if (pos >= 2 && neg >= 2 && Math.abs(pos - neg) <= 1) return 'Hai mặt';
      if (pos > neg) return 'Thuận lợi';
      if (neg > pos) return 'Bất lợi';
      return 'Hai mặt';
    };

    const makeDomain = (
      domain: ThaiAtDomainKey,
      layers: { hit: boolean; text: string }[],
      pos: number,
      neg: number,
      directionOverride: 'Thuận lợi' | 'Bất lợi' | 'Hai mặt' | undefined,
      scenarioBuilder: (dir: 'Thuận lợi' | 'Bất lợi' | 'Hai mặt') => string,
      discriminantBuilder: (dir: 'Thuận lợi' | 'Bất lợi' | 'Hai mặt') => string,
    ): ThaiAtDomainAssessment => {
      const hitItems = layers.filter((l) => l.hit);
      const layersHit = hitItems.length;
      const direction = directionOverride || pickDirection(pos, neg);
      const { probabilityPct, confidence } = this.calcConvergenceMetrics(layersHit, Math.abs(pos - neg) + Math.max(pos, neg) * 0.4);
      return {
        domain,
        direction,
        layersHit,
        totalLayers: 5,
        probabilityPct,
        confidence,
        primaryScenario: scenarioBuilder(direction),
        evidence: hitItems.map((i) => i.text),
        discriminant: discriminantBuilder(direction),
        netPolarity: Math.round((pos - neg) * 10) / 10,
      };
    };

    const qNum = queLuuNien.number;
    const cNum = queLuuNienMovingLine.changedHexagramNumber;
    const toanShort = `Chủ Toán ${chuToanNam} (${toanAnalysisNam.chuHoa ? 'Hòa' : 'Bất hòa'}) vs Khách ${khachToanNam} (${toanAnalysisNam.khachHoa ? 'Hòa' : 'Bất hòa'})`;

    // 1. Sự nghiệp & Công danh
    let carPos = 0;
    let carNeg = 0;
    const carL1: string[] = [];
    if (taiAtCungPhu === 'Quan Lộc' || taiAtCungPhu === 'Mệnh') {
      carL1.push(`Thái Ất năm đóng ${taiAtCungPhu}`);
      if (monGood) carPos += 1.5; else if (monBad) carNeg += 1.5;
    }
    if (tieuVanCungPhu === 'Quan Lộc' || tieuVanCungPhu === 'Mệnh') {
      carL1.push(`Tiểu Vận tại ${tieuVanCungPhu}`);
      carPos += 1;
    }
    if (daiHanCungPhu === 'Quan Lộc' || daiHanCungPhu === 'Mệnh') {
      carL1.push(`Đại Hạn tại ${daiHanCungPhu}`);
      carPos += 0.8;
    }
    if (isLocMaGiaoTriYear || isPhiMaMilestone || phiMaCungPhu === 'Quan Lộc') {
      carL1.push(isLocMaGiaoTriYear ? 'Lộc Mã Giao Trì' : isPhiMaMilestone ? 'Chuyển mốc Phi Mã' : 'Phi Mã chiếu Quan Lộc');
      carPos += isLocMaGiaoTriYear ? 2.5 : 1.5;
    }
    const carL2: string[] = [];
    if (monGood && (carL1.length > 0 || taiAtCungPhu === 'Tài Bạch')) {
      carL2.push(`Cửa ${batMonAtThaiAtCung} trợ thời`);
      carPos += 1.5;
    } else if (monBad && (carL1.length > 0 || tuQuachCoDoNam)) {
      carL2.push(`Cửa ${batMonAtThaiAtCung}${tuQuachCoDoNam ? ' kèm Tứ Quách Cố Đổ' : ''}`);
      carNeg += tuQuachCoDoNam ? 2.5 : 1.5;
    }
    if (tkCungPhu === 'Quan Lộc' || ppCungPhu === 'Quan Lộc') {
      carL2.push(`${tkCungPhu === 'Quan Lộc' ? 'Thủy Kích' : 'Phi Phù(tk)'} đóng Quan Lộc`);
      carNeg += tkCungPhu === 'Quan Lộc' ? 2 : 1;
    }
    const carL3: string[] = [];
    if (nguAmToanChu === 'Cung (Thổ)') {
      carL3.push('Ngũ Âm Cung (cấp trên/chức vụ)');
      if (toanAnalysisNam.chuHoa) carPos += 1.5; else carNeg += 1;
    } else if (toanAnalysisNam.chuHoa && carL1.length > 0) {
      carL3.push(`Chủ Toán ${chuToanNam} Hòa`);
      carPos += 1;
    }
    const carL4: string[] = [];
    if ([1, 11, 14, 34, 35, 42, 46, 50, 55, 63].includes(qNum) || [1, 11, 14, 35, 46, 50, 55, 63].includes(cNum)) {
      carL4.push(`Quẻ công danh ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName} (${isCorrect ? 'Đắc vị' : 'Thất vị'})`);
      carPos += isCorrect ? 2 : 1;
    } else if ([12, 23, 33, 36, 39, 47].includes(qNum) || [12, 23, 36, 47].includes(cNum)) {
      carL4.push(`Quẻ trở ngại ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      carNeg += 1.5;
    }
    const carL5: string[] = [];
    if (isThuanHoa && carL1.length > 0) { carL5.push(`Ngũ Vận ${nguVanLucKhiNam.vanKhiRelation}`); carPos += 1; }
    if (isThienHinh) { carL5.push('Ngũ Vận Thiên Hình'); carNeg += 1.2; }
    if (ctx.natalThaiAtCung && thaiAtNamCung === ctx.natalThaiAtCung) { carL5.push('Thái Ất năm trùng gốc'); carPos += 1; }
    if (hasHopBirth && carL1.length > 0) { carL5.push('Hợp trụ sinh'); carPos += 0.8; }
    if (tkdxBirthYear || tkdxBirthDay) { carL5.push('TKĐX trụ sinh'); carNeg += 1.5; }

    const careerDomain = makeDomain(
      'Sự nghiệp & Công danh',
      [
        { hit: carL1.length > 0, text: `Cung/Vận: ${carL1.join(', ')}` },
        { hit: carL2.length > 0, text: `Cửa/Sát: ${carL2.join(', ')}` },
        { hit: carL3.length > 0, text: `Toán/Ngũ Âm: ${carL3.join(', ')}` },
        { hit: carL4.length > 0, text: `Quẻ: ${carL4.join(', ')}` },
        { hit: carL5.length > 0, text: `Gốc–Năm: ${carL5.join(', ')}` },
      ],
      carPos,
      carNeg,
      undefined,
      (dir) =>
        dir === 'Thuận lợi'
          ? `Ưu tiên bứt phá chức vụ, mở rộng quyền hạn hoặc chốt dự án trọng điểm (mạnh nhất T${peakMonths.slice(0, 2).join(', T') || 'giữa năm'}).`
          : dir === 'Bất lợi'
            ? `Cẩn trọng biến động ghế ngồi, áp lực cấp trên hoặc kẹt thủ tục — không nên đổi việc vội vào T${cautionMonths.slice(0, 2).join(', T') || 'tháng xấu'}.`
            : `Vừa có cơ hội tăng vai trò vừa chịu áp lực tái cấu trúc/cạnh tranh: giữ chắc vị trí cốt lõi trước khi mở rộng.`,
      (dir) => `${toanShort}; cửa ${batMonAtThaiAtCung}; hào động ${isCorrect ? 'Đắc vị' : 'Thất vị'} nên hướng ${dir} chiếm ưu thế.`,
    );

    // 2. Tài lộc & Đầu tư
    let weaPos = 0;
    let weaNeg = 0;
    const weaL1: string[] = [];
    if (isLocMaGiaoTriYear) { weaL1.push('Lộc Mã Giao Trì'); weaPos += 3.5; }
    else if (isPhiLocMilestone) { weaL1.push('Chuyển mốc Phi Lộc 10 năm'); weaPos += 2; }
    else if (phiLocCungPhu === 'Tài Bạch') { weaL1.push('Phi Lộc tọa Tài Bạch'); weaPos += 1; }
    if (taiAtCungPhu === 'Tài Bạch') { weaL1.push('Thái Ất năm đóng Tài Bạch'); if (monGood) weaPos += 1.5; else if (monBad) weaNeg += 1.5; }
    if (tieuVanCungPhu === 'Tài Bạch') { weaL1.push('Tiểu Vận tại Tài Bạch'); if (monBad || hasXungBirth) weaNeg += 1.5; else weaPos += 1.5; }
    if (daiHanCungPhu === 'Tài Bạch') { weaL1.push('Đại Hạn tại Tài Bạch'); weaPos += 0.8; }
    if (hanDuongCuuLonCungPhu === 'Tài Bạch' && hanDuongCuuNhoCungPhu === 'Tài Bạch') {
      weaL1.push('Dương Cửu lớn+nhỏ cùng kích Tài Bạch');
      weaPos += 0.8; weaNeg += 1.2;
    }
    const weaL2: string[] = [];
    if (monGood && weaL1.length > 0) { weaL2.push(`Cửa ${batMonAtThaiAtCung} mở tài`); weaPos += 1.5; }
    if (tkCungPhu === 'Tài Bạch' || ppCungPhu === 'Tài Bạch') {
      weaL2.push(`${tkCungPhu === 'Tài Bạch' ? 'Thủy Kích' : 'Phi Phù(tk)'} đóng Tài Bạch`);
      weaNeg += tkCungPhu === 'Tài Bạch' ? 2.2 : 1.3;
    }
    if (tuQuachCoDoNam && weaL1.length > 0) { weaL2.push('Tứ Quách Cố Đổ (bế tắc)'); weaNeg += 1.5; }
    const weaL3: string[] = [];
    if (nguAmToanChu === 'Vũ (Thủy)') {
      weaL3.push('Ngũ Âm Vũ (thê tài/dòng tiền)');
      if (toanAnalysisNam.chuHoa) weaPos += 1.5; else weaNeg += 1;
    } else if (toanAnalysisNam.chuHoa && weaL1.length > 0) {
      weaL3.push(`Chủ Toán ${chuToanNam} Hòa`);
      weaPos += 1;
    }
    const weaL4: string[] = [];
    if ([1, 14, 26, 35, 42, 45, 46, 50, 55, 63].includes(qNum) || [14, 42, 50, 55].includes(cNum)) {
      weaL4.push(`Quẻ tài lộc ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      weaPos += isCorrect ? 1.8 : 1;
    } else if ([23, 41, 43, 47, 62].includes(qNum) || [23, 41, 47].includes(cNum)) {
      weaL4.push(`Quẻ hao tổn ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      weaNeg += 1.8;
    }
    const weaL5: string[] = [];
    if (hasHopBirth && weaL1.length > 0) { weaL5.push('Hợp trụ sinh (thu hút nguồn lực)'); weaPos += 1; }
    if (isThuanHoa && weaL1.length > 0) { weaL5.push('Ngũ Vận thuận hóa'); weaPos += 0.8; }
    if (tkdxBirthDay || tkdxBirthYear) { weaL5.push('TKĐX trụ sinh (dễ chi đột xuất)'); weaNeg += 1.5; }

    const wealthDomain = makeDomain(
      'Tài lộc & Đầu tư',
      [
        { hit: weaL1.length > 0, text: `Cung/Vận: ${weaL1.join(', ')}` },
        { hit: weaL2.length > 0, text: `Cửa/Sát: ${weaL2.join(', ')}` },
        { hit: weaL3.length > 0, text: `Toán/Ngũ Âm: ${weaL3.join(', ')}` },
        { hit: weaL4.length > 0, text: `Quẻ: ${weaL4.join(', ')}` },
        { hit: weaL5.length > 0, text: `Gốc–Năm: ${weaL5.join(', ')}` },
      ],
      weaPos,
      weaNeg,
      undefined,
      (dir) =>
        dir === 'Thuận lợi'
          ? `Tài vận sáng: dễ tăng thu nhập, thu hồi vốn hoặc chốt thương vụ lợi nhuận cao (điểm rơi T${peakMonths.slice(0, 2).join(', T') || 'giữa năm'}).`
          : dir === 'Bất lợi'
            ? `Cảnh báo kẹt vốn / hao tài ngoài dự kiến hoặc đầu tư sai nhịp — khóa chặt rủi ro, tránh giải ngân lớn T${cautionMonths.slice(0, 2).join(', T') || 'tháng xấu'}.`
            : `Dòng tiền vào–ra cùng lớn: có cơ hội kiếm tiền nhưng dễ thất thoát nếu mở rộng quá đà hoặc tin người hùn hạp.`,
      (dir) => `${isLocMaGiaoTriYear ? 'Lộc Mã Giao Trì hiếm gặp; ' : ''}${toanShort}; cửa ${batMonAtThaiAtCung} nghiêng ${dir}.`,
    );

    // 3. Hôn nhân & Gia đạo
    let lovPos = 0;
    let lovNeg = 0;
    const isSpousePalace = (cp: string) => cp === 'Thê Thiếp' || cp === 'Phu Quân';
    const isFamilyPalace = (cp: string) => isSpousePalace(cp) || cp === 'Tử Tức' || cp === 'Phụ Mẫu';
    const lovL1: string[] = [];
    if (isSpousePalace(tieuVanCungPhu)) { lovL1.push(`Tiểu Vận nhập ${tieuVanCungPhu}`); lovPos += 1.5; }
    else if (tieuVanCungPhu === 'Tử Tức' || tieuVanCungPhu === 'Phụ Mẫu') { lovL1.push(`Tiểu Vận chạm ${tieuVanCungPhu}`); lovPos += 0.8; }
    if (isFamilyPalace(taiAtCungPhu)) {
      lovL1.push(`Thái Ất năm đóng ${taiAtCungPhu}`);
      if (monBad) lovNeg += 1.5; else lovPos += 1.2;
    }
    if (hanBachLucLonCungPhu === 'Tử Tức' && hanBachLucNhoCungPhu === 'Tử Tức') {
      lovL1.push('Bách Lục lớn+nhỏ cùng kích Tử Tức');
      lovPos += 0.8;
    }
    const lovL2: string[] = [];
    if ((isFamilyPalace(tkCungPhu) || isFamilyPalace(ppCungPhu)) && (monBad || tkAtThaiAt || hasXungBirth)) {
      lovL2.push(`${isFamilyPalace(tkCungPhu) ? `Thủy Kích tại ${tkCungPhu}` : `Phi Phù(tk) tại ${ppCungPhu}`}`);
      lovNeg += 2;
    } else if (isFamilyPalace(tkCungPhu)) {
      lovL2.push(`Thủy Kích chạm ${tkCungPhu}`);
      lovNeg += 1.2;
    }
    if (monGood && lovL1.length > 0) { lovL2.push(`Cửa ${batMonAtThaiAtCung} hòa khí`); lovPos += 1.2; }
    if (monNeutral && lovL1.length > 0 && lovNeg === 0) { lovL2.push('Cửa Cảnh (vui vẻ/hiển lộ)'); lovPos += 0.8; }
    if (monBad && lovL1.length > 0) { lovL2.push(`Cửa ${batMonAtThaiAtCung} gây căng thẳng`); lovNeg += 1.5; }
    const lovL3: string[] = [];
    if (nguAmToanChu === 'Vũ (Thủy)') {
      lovL3.push('Ngũ Âm Vũ (hôn nhân/tình duyên)');
      lovPos += 1.5;
    } else if (nguAmToanChu === 'Cung (Thổ)' && lovL1.some((t) => t.includes('Phụ Mẫu'))) {
      lovL3.push('Ngũ Âm Cung (cha mẹ)');
      if (monBad) lovNeg += 1; else lovPos += 1;
    }
    const lovL4: string[] = [];
    const goodLoveHex = [8, 11, 31, 32, 37, 53, 61];
    const badLoveHex = [6, 12, 38, 44, 54];
    if (goodLoveHex.includes(qNum) || [31, 37, 53, 61].includes(cNum)) {
      lovL4.push(`Quẻ nhân duyên cát ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      lovPos += isCorrect ? 2.5 : 1.8;
    } else if (badLoveHex.includes(qNum) || [6, 38, 44].includes(cNum)) {
      lovL4.push(`Quẻ bất hòa ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      lovNeg += 2.2;
    }
    const lovL5: string[] = [];
    if (hasHopBirth && lovL1.length > 0) { lovL5.push('Hợp trụ sinh (thuận duyên)'); lovPos += 1.2; }
    if (tkdxBirthDay || (xungBirthDay && lovL1.length > 0)) { lovL5.push('Xung trụ Ngày (dễ va chạm tình cảm)'); lovNeg += 2; }
    else if (phamThaiTue && lovL1.length > 0) { lovL5.push('Phạm Thái Tuế'); lovNeg += 1; }

    const familySubPositive =
      lovL1.some((t) => t.includes('Tử Tức')) && !isSpousePalace(tieuVanCungPhu)
        ? 'tin vui con cái / mở rộng gia đình'
        : 'hỷ tín tình cảm, tiến tới kết hôn hoặc gắn kết bền chặt vợ chồng';

    const loveDomain = makeDomain(
      'Hôn nhân & Gia đạo',
      [
        { hit: lovL1.length > 0, text: `Cung/Vận: ${lovL1.join(', ')}` },
        { hit: lovL2.length > 0, text: `Cửa/Sát: ${lovL2.join(', ')}` },
        { hit: lovL3.length > 0, text: `Toán/Ngũ Âm: ${lovL3.join(', ')}` },
        { hit: lovL4.length > 0, text: `Quẻ: ${lovL4.join(', ')}` },
        { hit: lovL5.length > 0, text: `Gốc–Năm: ${lovL5.join(', ')}` },
      ],
      lovPos,
      lovNeg,
      undefined,
      (dir) =>
        dir === 'Thuận lợi'
          ? `Thiên về ${familySubPositive} (rõ nhất quanh T${peakMonths.slice(0, 2).join(', T') || 'giữa năm'}).`
          : dir === 'Bất lợi'
            ? `Căng thẳng quan điểm trong gia đạo / xa cách hoặc lo lắng cho người thân — tránh tranh cãi đỉnh điểm T${cautionMonths.slice(0, 2).join(', T') || 'tháng xấu'}.`
            : `Vừa có bước tiến tình cảm/gia đình vừa phát sinh va chạm nhẹ: lắng nghe để giữ hòa khí thay vì tự ái.`,
      (dir) =>
        dir === 'Thuận lợi'
          ? `Quẻ/Cung gia đạo cát và không bị TKĐX/Hung Môn đánh trực diện nên kịch bản hỷ tín thắng thế.`
          : `Có xung sát/quẻ bất hòa hoặc Thủy Kích chạm cung người thân nên nghiêng về phòng ngừa căng thẳng.`,
    );

    // 4. Sức khỏe & Tai ách (ĐÃ KHỬ NHIỄU: chỉ cảnh báo khi hội tụ >= 2 tầng thực sự!)
    let heaRisk = 0;
    const heaL1: string[] = [];
    if (isDc10Year) { heaL1.push('Mốc 10 năm Hạn Dương Cửu'); heaRisk += 2; }
    if (isBl10Year) { heaL1.push('Mốc 10 năm Hạn Bách Lục'); heaRisk += 2; }
    if (taiAtCungPhu === 'Tật Ách' || tieuVanCungPhu === 'Tật Ách' || daiHanCungPhu === 'Tật Ách') {
      heaL1.push(`Vận hạn nhập Tật Ách (${[taiAtCungPhu === 'Tật Ách' ? 'Thái Ất' : '', tieuVanCungPhu === 'Tật Ách' ? 'Tiểu Vận' : '', daiHanCungPhu === 'Tật Ách' ? 'Đại Hạn' : ''].filter(Boolean).join('/')})`);
      heaRisk += 2;
    }
    if (hanDuongCuuNhoCungPhu === 'Tật Ách' || hanBachLucNhoCungPhu === 'Tật Ách') {
      heaL1.push('Hạn nhỏ Dương Cửu/Bách Lục chạm Tật Ách');
      heaRisk += 1.5;
    } else if (hanDuongCuuNhoPalaceId === hanBachLucNhoPalaceId && (hanDuongCuuNhoPalaceId === ctx.menhCung || hanDuongCuuNhoPalaceId === ctx.thanCung)) {
      heaL1.push('Hai hạn nhỏ trùng nhau tại Mệnh/Thân');
      heaRisk += 1.8;
    }
    const heaL2: string[] = [];
    if (tkCungPhu === 'Tật Ách' || ppCungPhu === 'Tật Ách') {
      heaL2.push(`${tkCungPhu === 'Tật Ách' ? 'Thủy Kích' : 'Phi Phù(tk)'} đóng Tật Ách`);
      heaRisk += tkCungPhu === 'Tật Ách' ? 2.2 : 1.3;
    } else if (tkCungPhu === 'Mệnh' && (monBad || tkAtThaiAt)) {
      heaL2.push('Thủy Kích đóng Mệnh kèm sát khí');
      heaRisk += 1.8;
    }
    if (['Tử', 'Thương', 'Kinh'].includes(batMonAtThaiAtCung)) {
      heaL2.push(`Cửa ${batMonAtThaiAtCung}`);
      heaRisk += 1.3;
    }
    if (tuQuachCoDoNam) { heaL2.push('Tứ Quách Cố Đổ'); heaRisk += 1.5; }
    const heaL3: string[] = [];
    if (nguAmToanChu === 'Thương (Kim)') {
      heaL3.push('Ngũ Âm Thương (tai nạn/phẫu thuật)');
      heaRisk += 1.8;
    } else if (nguAmToanChu === 'Giốc (Mộc)') {
      heaL3.push('Ngũ Âm Giốc (dịch tễ/bệnh dịch/tang chế — tr.207)');
      heaRisk += 1.6;
    }
    const heaL4: string[] = [];
    if ([3, 23, 28, 29, 36, 39, 47, 62].includes(qNum) || [23, 28, 29, 36, 47].includes(cNum)) {
      heaL4.push(`Quẻ gian nguy ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}${!isCorrect ? ' (Thất vị)' : ''}`);
      heaRisk += !isCorrect ? 1.8 : 1.2;
    }
    const heaL5: string[] = [];
    if (tkdxBirthDay) { heaL5.push('TKĐX trụ Ngày (đánh trực diện bản thân)'); heaRisk += 2.5; }
    else if (tkdxBirthYear) { heaL5.push('TKĐX trụ Năm'); heaRisk += 1.8; }
    if (isThienHinh) { heaL5.push('Ngũ Vận Thiên Hình'); heaRisk += 1.5; }
    if (ctx.natalThaiAtCung && this.getOppositePalace(thaiAtNamCung) === ctx.natalThaiAtCung) {
      heaL5.push('Thái Ất năm đối xung gốc');
      heaRisk += 1.2;
    }
    const heaLayersCount = [heaL1, heaL2, heaL3, heaL4, heaL5].filter((a) => a.length > 0).length;
    const healthDanger = heaLayersCount >= 2 || tkdxBirthDay || (isDc10Year && isBl10Year);
    const healthSevere = heaLayersCount >= 3 || (tkdxBirthDay && heaLayersCount >= 2) || (isDc10Year && isBl10Year);

    const healthDomain = makeDomain(
      'Sức khỏe & Tai ách',
      [
        { hit: heaL1.length > 0, text: `Cung/Hạn: ${heaL1.join(', ')}` },
        { hit: heaL2.length > 0, text: `Cửa/Sát: ${heaL2.join(', ')}` },
        { hit: heaL3.length > 0, text: `Ngũ Âm: ${heaL3.join(', ')}` },
        { hit: heaL4.length > 0, text: `Quẻ: ${heaL4.join(', ')}` },
        { hit: heaL5.length > 0, text: `Gốc–Năm: ${heaL5.join(', ')}` },
      ],
      healthDanger ? 0 : 1.5,
      healthDanger ? heaRisk : 0,
      healthDanger ? 'Bất lợi' : 'Thuận lợi',
      (dir) =>
        dir === 'Bất lợi'
          ? `Tăng rủi ro sức khỏe/va chạm (${healthOrganRisk}) — tầm soát sớm và đặc biệt cẩn trọng T${cautionMonths.slice(0, 2).join(', T') || 'tháng xấu'}.`
          : `Ít tín hiệu tai ách lớn (${heaLayersCount}/5 tầng), chỉ cần dưỡng sức theo tạng phủ năm ${yearCan}.`,
      (dir) =>
        dir === 'Bất lợi'
          ? `Hội tụ ${heaLayersCount}/5 tầng cảnh báo sức khỏe thực chất (đã lọc bỏ nhiễu hạn nhỏ đơn lẻ).`
          : `Không đủ ngưỡng hội tụ cảnh báo (>=2 tầng), nền sức khỏe tương đối yên.`,
    );

    // 5. Điền trạch & Di chuyển (chỉ dùng Chủy cho bất động sản, KHÔNG lẫn Giốc!)
    let movPos = 0;
    let movNeg = 0;
    const movL1: string[] = [];
    if (taiAtCungPhu === 'Điền Trạch') { movL1.push('Thái Ất năm đóng Điền Trạch'); if (monBad) movNeg += 1.5; else movPos += 1.5; }
    if (tieuVanCungPhu === 'Điền Trạch') { movL1.push('Tiểu Vận tại Điền Trạch'); if (monBad) movNeg += 1; else movPos += 1.5; }
    if (daiHanCungPhu === 'Điền Trạch') { movL1.push('Đại Hạn tại Điền Trạch'); movPos += 1; }
    if (duCoNam.daiDuCung === ctx.menhCung || duCoNam.tieuDuCung === ctx.menhCung || duCoNam.daiDuCung === ctx.thanCung) {
      movL1.push('Đại/Tiểu Du động Mệnh/Thân');
      movPos += 0.8; movNeg += 0.5;
    }
    const movL2: string[] = [];
    if (tkCungPhu === 'Điền Trạch' || ppCungPhu === 'Điền Trạch') {
      movL2.push(`${tkCungPhu === 'Điền Trạch' ? 'Thủy Kích' : 'Phi Phù(tk)'} đóng Điền Trạch`);
      movNeg += 1.8;
    }
    if (monGood && movL1.length > 0) { movL2.push(`Cửa ${batMonAtThaiAtCung} thuận an cư`); movPos += 1.2; }
    if (monBad && movL1.length > 0) { movL2.push(`Cửa ${batMonAtThaiAtCung} dễ trục trặc sửa chữa/giấy tờ`); movNeg += 1.5; }
    const movL3: string[] = [];
    if (nguAmToanChu === 'Chủy (Hỏa)') {
      movL3.push('Ngũ Âm Chủy (gia trạch/bất động sản/hợp đồng)');
      if (toanAnalysisNam.chuHoa) movPos += 1.5; else movNeg += 1;
    }
    const movL4: string[] = [];
    const settleHex = [2, 46, 53, 63];
    const travelHex = [56, 59];
    if (settleHex.includes(qNum) || [46, 53].includes(cNum)) {
      movL4.push(`Quẻ an cư/tăng sản ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      movPos += 1.8;
    } else if (travelHex.includes(qNum) || travelHex.includes(cNum)) {
      movL4.push(`Quẻ dịch chuyển ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      movPos += 0.8; movNeg += 1;
    }
    const movL5: string[] = [];
    if (xungBirthYear || xungBirthDay) { movL5.push('Lục Xung trụ sinh (tăng xu hướng đi xa/chuyển chỗ)'); movNeg += 1; }
    if (hasHopBirth && movL1.length > 0) { movL5.push('Hợp trụ sinh (dễ ổn định tài sản)'); movPos += 1; }

    const propertyDomain = makeDomain(
      'Điền trạch & Di chuyển',
      [
        { hit: movL1.length > 0, text: `Cung/Du tinh: ${movL1.join(', ')}` },
        { hit: movL2.length > 0, text: `Cửa/Sát: ${movL2.join(', ')}` },
        { hit: movL3.length > 0, text: `Ngũ Âm: ${movL3.join(', ')}` },
        { hit: movL4.length > 0, text: `Quẻ: ${movL4.join(', ')}` },
        { hit: movL5.length > 0, text: `Gốc–Năm: ${movL5.join(', ')}` },
      ],
      movPos,
      movNeg,
      undefined,
      (dir) =>
        dir === 'Thuận lợi'
          ? `Thuận lợi mua bán nhà đất, tu sửa cơ ngơi hoặc nhận bàn giao tài sản cố định (chốt tốt nhất T${peakMonths.slice(0, 2).join(', T') || 'giữa năm'}).`
          : dir === 'Bất lợi'
            ? `Dễ phải chuyển chỗ ở/làm việc bất đắc dĩ hoặc tốn kém, vướng giấy tờ nhà đất (cẩn trọng T${cautionMonths.slice(0, 2).join(', T') || 'tháng xấu'}).`
            : `Có giao dịch/thay đổi nơi ở lớn nhưng đi kèm chi phí hoặc thủ tục kéo dài — rà kỹ pháp lý trước khi xuống tiền.`,
      (dir) => `Dựa trên Điền Trạch + Du tinh + Ngũ Âm Chủy (đã tách riêng khỏi Giốc/dịch tễ) nên nghiêng về ${dir}.`,
    );

    // 6. Pháp lý & Thị phi
    let legRisk = 0;
    const legL1: string[] = [];
    if (tkCungPhu === 'Nô Bộc' || tkCungPhu === 'Huynh Đệ') {
      legL1.push(`Thủy Kích đóng ${tkCungPhu}`);
      legRisk += 1.8;
    }
    if (ppCungPhu === 'Quan Lộc' || ppCungPhu === 'Tài Bạch') {
      legL1.push(`Phi Phù(tk) đóng ${ppCungPhu}`);
      legRisk += 1.1;
    }
    if (tieuVanCungPhu === 'Nô Bộc' || tieuVanCungPhu === 'Huynh Đệ') {
      legL1.push(`Tiểu Vận tại ${tieuVanCungPhu}`);
      if (monBad || hasXungBirth) legRisk += 1.5;
    }
    const legL2: string[] = [];
    if (nhiMucDau) { legL2.push(`Nhị Mục Đồng Cung (${nhiMucChuWins ? 'Chủ thắng' : nhiMucKhachWins ? 'Khách thắng' : 'Gián thần'})`); legRisk += 2.5; }
    if (tkAtThaiAt) { legL2.push('Thủy Kích Yểm Thái Ất'); legRisk += 2.5; }
    if (tuQuachCoDoNam) { legL2.push('Tứ Quách Cố Đổ'); legRisk += 1.4; }
    if (theThucNam.some((t) => t.startsWith('Đề Cách'))) { legL2.push('Đề Cách (nghẽn thủ tục)'); legRisk += 1.2; }
    const legL3: string[] = [];
    if (nguAmToanChu === 'Thương (Kim)') { legL3.push('Ngũ Âm Thương (kiện tụng/tranh chấp)'); legRisk += 1.8; }
    else if (nguAmToanChu === 'Chủy (Hỏa)' && (nhiMucDau || tkAtThaiAt || legL1.length > 0)) {
      legL3.push('Ngũ Âm Chủy (văn tự/hợp đồng) kèm sát khí');
      legRisk += 1.2;
    }
    if (!toanAnalysisNam.chuHoa && (nhiMucDau || tkAtThaiAt || legL1.length > 0)) {
      legL3.push(`Chủ Toán ${chuToanNam} bất hòa`);
      legRisk += 0.9;
    }
    const legL4: string[] = [];
    if ([6, 10, 21, 38, 43, 47].includes(qNum) || [6, 21, 38, 47].includes(cNum)) {
      legL4.push(`Quẻ tranh chấp ${queLuuNien.name}->${queLuuNienMovingLine.changedHexagramName}`);
      legRisk += !isCorrect ? 2 : 1.3;
    }
    const legL5: string[] = [];
    if (tkdxBirthDay || tkdxBirthYear) { legL5.push('TKĐX trụ sinh'); legRisk += 1.6; }
    if (phamThaiTue) { legL5.push('Phạm Thái Tuế'); legRisk += 0.8; }
    if (ctx.natalThaiAtCung && this.getOppositePalace(thaiAtNamCung) === ctx.natalThaiAtCung) {
      legL5.push('Thái Ất năm đối xung gốc');
      legRisk += 1.1;
    }
    const legLayersCount = [legL1, legL2, legL3, legL4, legL5].filter((a) => a.length > 0).length;
    const legalDanger = legLayersCount >= 2 || nhiMucDau || tkAtThaiAt;
    const legalDir: 'Thuận lợi' | 'Bất lợi' | 'Hai mặt' =
      !legalDanger ? 'Thuận lợi' : nhiMucChuWins && toanAnalysisNam.chuHoa ? 'Hai mặt' : 'Bất lợi';

    const legalDomain = makeDomain(
      'Pháp lý & Thị phi',
      [
        { hit: legL1.length > 0, text: `Cung/Vận: ${legL1.join(', ')}` },
        { hit: legL2.length > 0, text: `Thể thức: ${legL2.join(', ')}` },
        { hit: legL3.length > 0, text: `Toán/Ngũ Âm: ${legL3.join(', ')}` },
        { hit: legL4.length > 0, text: `Quẻ: ${legL4.join(', ')}` },
        { hit: legL5.length > 0, text: `Gốc–Năm: ${legL5.join(', ')}` },
      ],
      legalDanger ? (nhiMucChuWins ? 1.5 : 0) : 1.5,
      legalDanger ? legRisk : 0,
      legalDir,
      (dir) =>
        dir === 'Bất lợi'
          ? `Rủi ro tranh chấp hợp đồng, sai sót giấy tờ hoặc tiểu nhân/đối tác gây hao tài (${thuyKichYearOmen.split(';')[0]}) — phòng chặt T${cautionMonths.slice(0, 2).join(', T') || 'tháng xấu'}.`
          : dir === 'Hai mặt'
            ? `Có va chạm/tranh chấp trực diện nhưng thế Chủ chiếm ưu thế (Nhị Mục cung ${nhiMucBietSo}, Toán Hòa): đi đường chính thống dễ thắng thế.`
            : `Ít rủi ro kiện tụng nghiêm trọng (${legLayersCount}/5 tầng), chỉ cần minh bạch sổ sách thường kỳ.`,
      (dir) =>
        dir === 'Bất lợi'
          ? `Hội tụ ${legLayersCount}/5 tầng thị phi/sát thể (${nhiMucKhachWins ? 'Khách thắng Chủ bại' : 'Chủ thế dễ bị động'}).`
          : dir === 'Hai mặt'
            ? `Nhị Mục cung ${nhiMucBietSo} lợi Chủ kèm Chủ Toán Hòa nên dù đấu vẫn có cửa thắng.`
            : `Không có Nhị Mục Đấu / Yểm Thái Ất hay hội tụ >=2 tầng pháp lý.`,
    );

    const domainRankings = [
      careerDomain,
      wealthDomain,
      loveDomain,
      healthDomain,
      propertyDomain,
      legalDomain,
    ].sort(
      (a, b) =>
        b.probabilityPct - a.probabilityPct ||
        b.layersHit - a.layersHit ||
        Math.abs(b.netPolarity) - Math.abs(a.netPolarity),
    );

    const top1 = domainRankings[0];
    const top2 = domainRankings[1];
    const topScenarioSummary = `#1 ${top1.domain} [${top1.direction}] ${top1.probabilityPct}% (${top1.layersHit}/5 tầng) — ${top1.primaryScenario} | #2 ${top2.domain} [${top2.direction}] ${top2.probabilityPct}% (${top2.layersHit}/5 tầng)`;

    // =========================================================================
    // HỘI TỤ TÍN HIỆU ĐỒNG BỘ VỚI domainRankings (KHÔNG TỰ MÂU THUẪN CÁT–HUNG)
    // =========================================================================
    const convergedSignals: ThaiAtAnnualEventSignal[] = [];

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
          ? 'Điểm rơi rất cao về bứt phá tài chính, thăng tiến hoặc chốt thương vụ lớn.'
          : 'Mở chu kỳ 10 năm mới về thu nhập, vai trò công việc hoặc dịch chuyển thăng tiến.',
      });
    }

    if (taiAtCungPhu && CUNG_PHU_EVENT_TEMPLATES[taiAtCungPhu]) {
      const tpl = CUNG_PHU_EVENT_TEMPLATES[taiAtCungPhu];
      const domainMatch = domainRankings.find((d) => d.domain === tpl.category);
      const isGood = domainMatch ? domainMatch.direction === 'Thuận lợi' : (monGood && !tuQuachCoDoNam && !tkAtThaiAt);
      convergedSignals.push({
        category: tpl.category,
        severity: isGood ? (monGood ? 'Đại Cát' : 'Cát') : monBad || tkAtThaiAt ? 'Cảnh Báo' : 'Trung Bình',
        title: `Thái Ất Lưu Niên đóng cung ${taiAtCungPhu} (${getPalaceName(thaiAtNamCung)}) gặp cửa ${batMonAtThaiAtCung}`,
        cause: `Cục năm ${cuc} đưa Thái Ất chiếu cung ${taiAtCungPhu} với Chủ Toán ${chuToanNam} (${nguAmToanChu}).`,
        concretePrediction: isGood ? tpl.cat : tpl.hung,
      });
    }

    if (healthDanger) {
      convergedSignals.push({
        category: 'Sức khỏe & Tai ách',
        severity: healthSevere ? 'Đại Hung' : 'Cảnh Báo',
        title: `Cảnh báo Sức khỏe / Tai ách năm ${yearGanZhi} (${age} tuổi — ${heaLayersCount}/5 tầng)`,
        cause: healthDomain.evidence.join(' + '),
        concretePrediction: healthDomain.primaryScenario,
      });
    }

    if (legalDanger) {
      convergedSignals.push({
        category: 'Pháp lý & Thị phi',
        severity: tkAtThaiAt || nhiMucKhachWins ? 'Đại Hung' : 'Cảnh Báo',
        title: `Thị phi / Pháp lý (${nguAmToanChu} — ${legLayersCount}/5 tầng)`,
        cause: `${thuyKichYearOmen} Phi Phù(tk): ${getPalaceName(phiPhuNamCung)}${ppCungPhu ? ` (${ppCungPhu})` : ''}; Thủy Kích: ${getPalaceName(thuyKichNamCung)}${tkCungPhu ? ` (${tkCungPhu})` : ''}.`,
        concretePrediction: legalDomain.primaryScenario,
      });
    }

    if (CUNG_PHU_EVENT_TEMPLATES[tieuVanCungPhu]) {
      const tpl = CUNG_PHU_EVENT_TEMPLATES[tieuVanCungPhu];
      const domainMatch = domainRankings.find((d) => d.domain === tpl.category);
      const tvGood = domainMatch
        ? domainMatch.direction === 'Thuận lợi'
        : monGood || (monNeutral && !hasXungBirth && tkCungPhu !== tieuVanCungPhu && !tuQuachCoDoNam);
      convergedSignals.push({
        category: tpl.category,
        severity: tvGood ? 'Cát' : hasXungBirth || phamThaiTue || monBad ? 'Cảnh Báo' : 'Trung Bình',
        title: `Tiểu Vận nhập cung ${tieuVanCungPhu} (${getPalaceName(tieuVanPalaceId)}) • Đại Hạn ${daiHanCungPhu}`,
        cause: `Tiểu Vận ${age}t tại ${getPalaceName(tieuVanPalaceId)} (${tieuVanCungPhu}), Đại Hạn ở ${getPalaceName(daiHanPalaceId)} (${daiHanCungPhu})${pillarRelations.length ? `; ${pillarRelations.join(', ')}` : ''}.`,
        concretePrediction: domainMatch && domainMatch.direction === 'Hai mặt' ? domainMatch.primaryScenario : tvGood ? tpl.cat : tpl.hung,
      });
    }

    const nguAmInfo = NGU_AM_TOAN_MEANINGS[nguAmToanChu];
    if (nguAmInfo) {
      const nguAmCat: ThaiAtDomainKey =
        nguAmToanChu === 'Vũ (Thủy)'
          ? 'Hôn nhân & Gia đạo'
          : nguAmToanChu === 'Chủy (Hỏa)'
            ? 'Điền trạch & Di chuyển'
            : nguAmToanChu === 'Thương (Kim)' || nguAmToanChu === 'Giốc (Mộc)'
              ? 'Sức khỏe & Tai ách'
              : 'Sự nghiệp & Công danh';
      const domainMatch = domainRankings.find((d) => d.domain === nguAmCat);
      convergedSignals.push({
        category: nguAmCat,
        severity: toanAnalysisNam.chuHoa && monGood ? 'Cát' : 'Trung Bình',
        title: `Quẻ ${queLuuNien.name} động ${queLuuNienMovingLine.lineLabel} (${isCorrect ? 'Đắc vị' : 'Thất vị'}) hóa ${queLuuNienMovingLine.changedHexagramName}`,
        cause: `Chủ Toán ${chuToanNam} âm ${nguAmToanChu} (${nguAmInfo.domain}). ${queLuuNienMovingLine.timingMeaning}`,
        concretePrediction: `${domainMatch ? domainMatch.primaryScenario + ' ' : ''}${nguAmInfo.concreteRisk} Chiều biến hóa theo ${queLuuNienMovingLine.changedHexagramName}: ${queLuuNienMovingLine.changedHexagramMeaning}`,
      });
    }

    // Điểm tổng thể có độ phân hóa rõ ràng theo trọng số domain + cờ chính
    let netScore = 0;
    if (batMonAtThaiAtCung === 'Khai' || batMonAtThaiAtCung === 'Sinh') netScore += 2.5;
    else if (batMonAtThaiAtCung === 'Hưu') netScore += 1.5;
    else if (monBad) netScore -= 2.2;
    if (toanAnalysisNam.chuHoa) netScore += 1.2;
    if (tuQuachCoDoNam) netScore -= 2.2;
    if (isLocMaGiaoTriYear) netScore += 3.5;
    else if (isPhiLocMilestone || isPhiMaMilestone) netScore += 2;
    if (healthSevere) netScore -= 3;
    else if (healthDanger) netScore -= 1.8;
    if (legalDanger) netScore -= nhiMucChuWins ? 0.5 : 1.5;
    if (hasHopBirth) netScore += 1;
    if (tkdxBirthDay || tkdxBirthYear) netScore -= 2;
    else if (xungBirthYear || xungBirthDay || phamThaiTue) netScore -= 1;
    if (top1.direction === 'Thuận lợi' && top1.layersHit >= 3) netScore += 2;
    if (top1.direction === 'Bất lợi' && top1.layersHit >= 3) netScore -= 2;
    const convergenceScore = Math.round(netScore * 10) / 10;

    let yearRating: ThaiAtAnnualPrediction['yearRating'] = 'Bình Hòa';
    if (convergenceScore >= 4) yearRating = 'Đại Vượng';
    else if (convergenceScore >= 1.8) yearRating = 'Hanh Thông';
    else if (convergenceScore <= -4) yearRating = 'Hung Hiểm';
    else if (convergenceScore <= -1.5) yearRating = 'Biến Động';

    const peakText = peakMonths.length > 0 ? `Top tháng thuận: T${peakMonths.join(', T')} ÂL` : 'Tiến bước đều giữa năm';
    const cautionText = cautionMonths.length > 0 ? `Top tháng rủi ro: T${cautionMonths.join(', T')} ÂL` : 'Ít tháng xung sát mạnh';
    const keySummary = `Năm ${targetYear} (${yearGanZhi}, ${age}t) [${yearRating} | ${convergenceScore > 0 ? '+' : ''}${convergenceScore}]: ${topScenarioSummary}. ${peakText}. ${cautionText}.`;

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
      chuNature: toanAnalysisNam.chuNature,
      khachNature: toanAnalysisNam.khachNature,
      toanWinnerSummary: toanAnalysisNam.winnerSummary,
      tamTaiWarnings: toanAnalysisNam.tamTaiWarnings,
      nguAmToanChu,
      nguAmMeaning,
      theThucNam,
      tuQuachCoDoNam,
      batMonTrucSuNam,
      batMonAtThaiAtCung,
      natalThaiAtRelation,
      pillarRelations,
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
      domainRankings,
      topScenarioSummary,
      convergenceScore,
      yearRating,
      keySummary,
      peakMonths,
      cautionMonths,
    };
  }

  /**
   * Quét toàn bộ cuộc đời (tuổi 18..80) dựa trên bộ chấm điểm hội tụ 5 tầng của analyzeAnnualYear
   */
  static calcLifetimeMilestones(
    ctx: Parameters<typeof ThaiAtEngine.analyzeAnnualYear>[1],
  ): ThaiAtLifetimeMilestone[] {
    const candidates: ThaiAtLifetimeMilestone[] = [];
    for (let age = 18; age <= 80; age++) {
      const yr = ctx.birthLunarYear + age - 1;
      const pred = this.analyzeAnnualYear(yr, ctx);
      const ranks = pred.domainRankings || [];
      const findDomain = (k: ThaiAtDomainKey) => ranks.find((d) => d.domain === k);

      // 1. Đỉnh Cao Tài Lộc & Công Danh
      const car = findDomain('Sự nghiệp & Công danh');
      const wea = findDomain('Tài lộc & Đầu tư');
      const bestPos = [car, wea]
        .filter((d): d is ThaiAtDomainAssessment => Boolean(d && d.direction === 'Thuận lợi' && d.layersHit >= 3))
        .sort((a, b) => b.probabilityPct - a.probabilityPct || b.netPolarity - a.netPolarity)[0];
      if (bestPos) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Đỉnh Cao Tài Lộc & Công Danh',
          subtype: bestPos.domain === 'Tài lộc & Đầu tư' ? 'Bùng nổ tài chính / Đầu tư' : 'Thăng tiến công danh / Quyền hạn',
          headline: bestPos.primaryScenario,
          triggers: bestPos.evidence,
          concreteOutcome: `${bestPos.primaryScenario} (${bestPos.discriminant})`,
          score: Math.round(bestPos.probabilityPct / 10) + bestPos.layersHit,
          layersHit: bestPos.layersHit,
          totalLayers: bestPos.totalLayers,
          probabilityPct: bestPos.probabilityPct,
          confidence: bestPos.confidence,
          keyMonths: pred.peakMonths.slice(0, 3),
        });
      }

      // 2. Đại Hạn Sức Khỏe & Tai Ách
      const hea = findDomain('Sức khỏe & Tai ách');
      if (hea && hea.direction === 'Bất lợi' && hea.layersHit >= 3) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Đại Hạn Sức Khỏe & Tai Ách',
          subtype: hea.layersHit >= 4 ? 'Hạn sức khỏe nặng cần tầm soát sát' : 'Cảnh giác sức khỏe / Tai ách',
          headline: hea.primaryScenario,
          triggers: hea.evidence,
          concreteOutcome: `${hea.primaryScenario} (${hea.discriminant})`,
          score: Math.round(hea.probabilityPct / 10) + hea.layersHit,
          layersHit: hea.layersHit,
          totalLayers: hea.totalLayers,
          probabilityPct: hea.probabilityPct,
          confidence: hea.confidence,
          keyMonths: pred.cautionMonths.slice(0, 3),
        });
      }

      // 3. Bước Ngoặt Hôn Nhân & Gia Đạo (tách rõ Hỷ tín vs Căng thẳng!)
      const lov = findDomain('Hôn nhân & Gia đạo');
      if (lov && lov.layersHit >= 3) {
        const isPos = lov.direction === 'Thuận lợi';
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Bước Ngoặt Hôn Nhân & Gia Đạo',
          subtype: isPos
            ? 'Hỷ tín kết hôn / Hòa hợp / Tin vui gia đạo'
            : lov.direction === 'Bất lợi'
              ? 'Căng thẳng / Rạn nứt / Lo âu người thân'
              : 'Bước ngoặt tình cảm hai mặt',
          headline: lov.primaryScenario,
          triggers: lov.evidence,
          concreteOutcome: `${lov.primaryScenario} (${lov.discriminant})`,
          score: Math.round(lov.probabilityPct / 10) + lov.layersHit,
          layersHit: lov.layersHit,
          totalLayers: lov.totalLayers,
          probabilityPct: lov.probabilityPct,
          confidence: lov.confidence,
          keyMonths: (isPos ? pred.peakMonths : pred.cautionMonths).slice(0, 3),
        });
      }

      // 4. Dịch Chuyển & Điền Sản (tách rõ Mua/Xây thuận lợi vs Chuyển chỗ/Tranh chấp!)
      const mov = findDomain('Điền trạch & Di chuyển');
      if (mov && mov.layersHit >= 2 && mov.probabilityPct >= 46) {
        const isPos = mov.direction === 'Thuận lợi';
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Dịch Chuyển & Điền Sản',
          subtype: isPos
            ? 'Mua nhà đất / Xây dựng / Ổn định nơi ở'
            : 'Chuyển chỗ ở / Biến động hoặc giấy tờ đất',
          headline: mov.primaryScenario,
          triggers: mov.evidence,
          concreteOutcome: `${mov.primaryScenario} (${mov.discriminant})`,
          score: Math.round(mov.probabilityPct / 10) + mov.layersHit,
          layersHit: mov.layersHit,
          totalLayers: mov.totalLayers,
          probabilityPct: mov.probabilityPct,
          confidence: mov.confidence,
          keyMonths: (isPos ? pred.peakMonths : pred.cautionMonths).slice(0, 3),
        });
      }

      // 5. Biến Động Tài Chính & Pháp Lý
      const leg = findDomain('Pháp lý & Thị phi');
      if (leg && leg.direction !== 'Thuận lợi' && leg.layersHit >= 3) {
        candidates.push({
          year: yr,
          age,
          yearGanZhi: pred.yearGanZhi,
          type: 'Biến Động Tài Chính & Pháp Lý',
          subtype: leg.direction === 'Hai mặt' ? 'Va chạm nhưng Chủ có cửa thắng' : 'Rủi ro tranh chấp / Kiện tụng / Hao tài',
          headline: leg.primaryScenario,
          triggers: leg.evidence,
          concreteOutcome: `${leg.primaryScenario} (${leg.discriminant})`,
          score: Math.round(leg.probabilityPct / 10) + leg.layersHit,
          layersHit: leg.layersHit,
          totalLayers: leg.totalLayers,
          probabilityPct: leg.probabilityPct,
          confidence: leg.confidence,
          keyMonths: pred.cautionMonths.slice(0, 3),
        });
      }
    }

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
        .sort((a, b) => (b.probabilityPct || 0) - (a.probabilityPct || 0) || b.score - a.score || a.year - b.year)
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

    // 13. Lộ trình Hội tụ Sự Kiện Từng Năm, Quẻ 12 Tháng năm xem (đã đối chiếu Cung Phụ & Tứ Trụ) + Mốc Trọng Đại Đời Người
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
      natalThaiAtCung: thaiAtCung,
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
    const viewingYearPred =
      annualTimeline.find((y) => y.year === viewingYear) || this.analyzeAnnualYear(viewingYear, annualCtx);

    const viewingYearTueKe = this.calcTueKe(viewingYear);
    const { batMonMap: viewingBatMonMap } = this.anBatMon(viewingYearTueKe.tichTue);
    const monthlyForecasts = this.calcMonthlyForecasts(
      queLuuNien.number,
      viewingYear,
      viewingYearTueKe.kyDu,
      viewingBatMonMap,
      {
        palaces,
        birthYearCan: yearPillar.can,
        birthYearChi: yearPillar.chi,
        birthDayCan: dayPillar.can,
        birthDayChi: dayPillar.chi,
        thaiAtNamCung: viewingYearPred.thaiAtNamCung,
        thuyKichNamCung: viewingYearPred.thuyKichNamCung,
      },
    );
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
