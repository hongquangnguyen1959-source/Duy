export interface BaziPillarInput {
  gan: string;
  zhi: string;
}

export interface DaYunInputItem {
  gan: string;
  zhi: string;
  startYear: number;
  startAge: number;
  startDateFormatted?: string;
}

export interface XiaoYunEntry {
  g: string;
  z: string;
  age: number;
}

export interface PillarInternalState {
  code: 'cai_dau' | 'tiet_cuoc' | 'dong_the' | 'can_sinh_chi' | 'chi_sinh_can';
  label: string;      // VD: "Cái Đầu (Can khắc Chi)"
  shortLabel: string; // VD: "Cái Đầu"
}

export interface NaYinInfo {
  name: string;    // VD: "Lộ Bàng Thổ"
  element: string; // "Kim" | "Mộc" | "Thủy" | "Hỏa" | "Thổ"
  relationToNatal?: string; // VD: "Tỷ hòa mệnh", "Sinh mệnh", "Khắc mệnh"
}

export interface PillarRuleSummary {
  pillarLabel: string; // Năm, Tháng, Ngày, Giờ
  canChi: string;
  tkdx: [string, string];
  thdh: string;
  // Tầng 3: Nội tại đồng trụ
  internalState: PillarInternalState;
  // Tầng 4: Nạp âm & Không vong
  naYin: NaYinInfo;
  isKongWang: boolean;
}

export interface NatalFourLayerSummary {
  kongWangZhis: [string, string]; // 2 chi Tuần Không theo Nhật Trụ
  yearKongWangZhis: [string, string]; // 2 chi Tuần Không theo Niên Trụ
  natalNaYin: NaYinInfo; // Bản mệnh Nạp Âm (Trụ Năm)
  layer1Can: string[]; // Ngũ hợp (hóa/trói), tương khắc, tương sinh, phục/phản ngâm trong nguyên cục
  layer2Chi: string[]; // Lục hợp, Tam hợp/Bán hợp, Tam hội, Lục xung, Hình, Hại, Phá, Ám hợp trong nguyên cục
}

export interface YearFourLayerDetail {
  // Tầng 1: Thiên Can (Ngũ hợp hóa/trói, Tương khắc, Tương sinh, Phục/Phản ngâm)
  layer1Can: string[];
  // Tầng 2: Địa Chi (Lục hợp, Tam/Bán hợp, Tam hội, Xung, Hình 4 dạng, Lục hại/xuyên, Lục phá, Ám hợp)
  layer2Chi: string[];
  // Tầng 3: Can Chi đồng trụ của Lưu Niên (Cái Đầu / Tiệt Cước / Đồng Thể / Sinh)
  layer3Internal: PillarInternalState;
  // Tầng 4: Không Vong, Thần Sát đi kèm, Nạp Âm
  layer4KongWang: boolean;
  layer4ShenSha: string[];
  layer4NaYin: NaYinInfo;
}

export interface DaiVanYearRow {
  year: number;
  age: number;
  isFirstOfBlock: boolean;
  isCurrentYear: boolean;
  lnGan: string;
  lnZhi: string;
  lnCanChi: string;
  tvGan: string;
  tvZhi: string;
  tvCanChi: string;
  // Cột Ghi chú (Lưu Niên)
  lnTueVan: boolean;
  lnPhucNgamTargets: string[];
  lnTkdxTargets: string[];
  lnThdhTargets: string[];
  lnCombos: string[];
  lnSeverity: 'critical' | 'strong' | 'mild' | 'good' | 'none';
  // Cột Chi tiết Hình - Xung - Khắc - Phá (cốt lõi)
  interactionText: string;
  interactionSeverity: 'strong' | 'normal';
  // Chi tiết đầy đủ 4 Tầng Tử Bình cho năm đang xét
  fourLayers: YearFourLayerDetail;
  // Cột Ghi chú Tiểu Vận
  tvTueVan: boolean;
  tvPhucNgamTargets: string[];
  tvTkdxTargets: string[];
  tvThdhTargets: string[];
  tvCombos: string[];
  tvSeverity: 'strong' | 'good' | 'none';
  // Có phải năm biến động mạnh hay không (dùng cho bộ lọc nhanh)
  isMajorEvent: boolean;
}

export interface DaiVanBlock {
  blockIndex: number;
  isPreDaiVan: boolean;
  gan: string;
  zhi: string;
  canChi: string;
  thapThan: string;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  startDateFormatted?: string;
  shenSha: string[];
  phucNgamPillars: string[];
  tkdxPillars: string[];
  thdhPillars: string[];
  dvInteractions: string[];
  // Tầng 1-2 mở rộng cho Đại Vận (Hợp, Hại, Phá, Ám hợp, Phục/Phản ngâm)
  dvExtraRelations: string[];
  // Tầng 3: Can Chi đồng trụ của Đại Vận
  internalState: PillarInternalState;
  // Tầng 4: Không Vong & Nạp Âm của Đại Vận
  isKongWang: boolean;
  naYin: NaYinInfo;
  rows: DaiVanYearRow[];
}

export interface BaziDaiVanDetailResult {
  pillarRules: PillarRuleSummary[];
  natalSummary: NatalFourLayerSummary;
  natalWarnings: string[];
  blocks: DaiVanBlock[];
}

const GANS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const ZHIS = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tị', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;

// Ngũ hành của 12 Địa Chi (bản khí): 0=Mộc, 1=Hỏa, 2=Thổ, 3=Kim, 4=Thủy
const ZHI_ELEMENT_IDX: number[] = [
  4, // Tý - Thủy
  2, // Sửu - Thổ
  0, // Dần - Mộc
  0, // Mão - Mộc
  2, // Thìn - Thổ
  1, // Tị - Hỏa
  1, // Ngọ - Hỏa
  2, // Mùi - Thổ
  3, // Thân - Kim
  3, // Dậu - Kim
  2, // Tuất - Thổ
  4, // Hợi - Thủy
];

const PILLAR_KEYS = ['năm', 'tháng', 'ngày', 'giờ'] as const;
const PILLAR_LABELS_UPPER = ['NĂM', 'THÁNG', 'NGÀY', 'GIỜ'] as const;

// Thiên Can Ngũ Hợp: [canA, canB, hóa hành idx (0=Mộc,1=Hỏa,2=Thổ,3=Kim,4=Thủy)]
const CAN_NGU_HOP: { a: number; b: number; elemIdx: number; elemName: string }[] = [
  { a: 0, b: 5, elemIdx: 2, elemName: 'Thổ' },   // Giáp - Kỷ hóa Thổ
  { a: 1, b: 6, elemIdx: 3, elemName: 'Kim' },   // Ất - Canh hóa Kim
  { a: 2, b: 7, elemIdx: 4, elemName: 'Thủy' },  // Bính - Tân hóa Thủy
  { a: 3, b: 8, elemIdx: 0, elemName: 'Mộc' },   // Đinh - Nhâm hóa Mộc
  { a: 4, b: 9, elemIdx: 1, elemName: 'Hỏa' },   // Mậu - Quý hóa Hỏa
];

// Chi đắc lệnh trợ Hóa Thần theo từng Ngũ Hành (0:Mộc, 1:Hỏa, 2:Thổ, 3:Kim, 4:Thủy)
const HOA_THAN_SUPPORT_ZHIS: Record<number, number[]> = {
  0: [2, 3, 11, 7],    // Mộc: Dần, Mão, Hợi, Mùi
  1: [5, 6, 2, 10],    // Hỏa: Tị, Ngọ, Dần, Tuất
  2: [4, 10, 1, 7, 5, 6], // Thổ: Thìn, Tuất, Sửu, Mùi, Tị, Ngọ
  3: [8, 9, 1, 4],     // Kim: Thân, Dậu, Sửu, Thìn
  4: [11, 0, 8, 4],    // Thủy: Hợi, Tý, Thân, Thìn
};

const LUC_HOP_MAP: Record<number, number> = {
  0: 1, 1: 0,   // Tý - Sửu
  2: 11, 11: 2, // Dần - Hợi
  3: 10, 10: 3, // Mão - Tuất
  4: 9, 9: 4,   // Thìn - Dậu
  5: 8, 8: 5,   // Tị - Thân
  6: 7, 7: 6,   // Ngọ - Mùi
};

const LUC_HOP_ELEM: Record<string, string> = {
  '0-1': 'Thổ',
  '2-11': 'Mộc',
  '3-10': 'Hỏa',
  '4-9': 'Kim',
  '5-8': 'Thủy',
  '6-7': 'Hỏa/Thổ',
};

// Lục Hại (Xuyên - 6 cặp): Tý-Mùi, Sửu-Ngọ, Dần-Tị, Mão-Thìn, Thân-Hợi, Dậu-Tuất
const LUC_HAI_PAIRS: [number, number][] = [
  [0, 7],   // Tý - Mùi
  [1, 6],   // Sửu - Ngọ
  [2, 5],   // Dần - Tị
  [3, 4],   // Mão - Thìn
  [8, 11],  // Thân - Hợi
  [9, 10],  // Dậu - Tuất
];

// Lục Phá (6 cặp): Tý-Dậu, Sửu-Thìn, Dần-Hợi, Mão-Ngọ, Tị-Thân, Tuất-Mùi
const LUC_PHA_PAIRS: [number, number][] = [
  [0, 9],   // Tý - Dậu
  [1, 4],   // Sửu - Thìn
  [2, 11],  // Dần - Hợi
  [3, 6],   // Mão - Ngọ
  [5, 8],   // Tị - Thân
  [7, 10],  // Mùi - Tuất
];

// Ám Hợp (Tàng Can ngầm hợp - chuẩn Tử Bình & Manh Phái)
const AM_HOP_PAIRS: [number, number][] = [
  [1, 2],   // Dần - Sửu
  [3, 8],   // Mão - Thân
  [6, 11],  // Ngọ - Hợi
  [0, 5],   // Tý - Tị
  [0, 2],   // Dần - Tý
];

const SELF_PUNISH_ZHIS = new Set([4, 6, 9, 11]); // Thìn, Ngọ, Dậu, Hợi

const TAM_HOP_GROUPS: { indices: [number, number, number]; label: string; elemName: string }[] = [
  { indices: [2, 6, 10], label: '*dần ngọ tuất', elemName: 'Hỏa' },
  { indices: [8, 0, 4], label: '*thân tý thìn', elemName: 'Thủy' },
  { indices: [5, 9, 1], label: '*tị dậu sửu', elemName: 'Kim' },
  { indices: [11, 3, 7], label: '*hợi mão mùi', elemName: 'Mộc' },
];

const TAM_HOI_GROUPS: { indices: [number, number, number]; label: string; elemName: string }[] = [
  { indices: [2, 3, 4], label: '#dần mão thìn', elemName: 'Mộc' },
  { indices: [5, 6, 7], label: '#tị ngọ mùi', elemName: 'Hỏa' },
  { indices: [8, 9, 10], label: '#thân dậu tuất', elemName: 'Kim' },
  { indices: [11, 0, 1], label: '#hợi tý sửu', elemName: 'Thủy' },
];

// 30 cặp Nạp Âm Lục Thập Hoa Giáp (0..29)
const NAYIN_30: { name: string; element: string }[] = [
  { name: 'Hải Trung Kim', element: 'Kim' },
  { name: 'Lư Trung Hỏa', element: 'Hỏa' },
  { name: 'Đại Lâm Mộc', element: 'Mộc' },
  { name: 'Lộ Bàng Thổ', element: 'Thổ' },
  { name: 'Kiếm Phong Kim', element: 'Kim' },
  { name: 'Sơn Đầu Hỏa', element: 'Hỏa' },
  { name: 'Giản Hạ Thủy', element: 'Thủy' },
  { name: 'Thành Đầu Thổ', element: 'Thổ' },
  { name: 'Bạch Lạp Kim', element: 'Kim' },
  { name: 'Dương Liễu Mộc', element: 'Mộc' },
  { name: 'Tuyền Trung Thủy', element: 'Thủy' },
  { name: 'Ốc Thượng Thổ', element: 'Thổ' },
  { name: 'Tích Lịch Hỏa', element: 'Hỏa' },
  { name: 'Tùng Bách Mộc', element: 'Mộc' },
  { name: 'Trường Lưu Thủy', element: 'Thủy' },
  { name: 'Sa Trung Kim', element: 'Kim' },
  { name: 'Sơn Hạ Hỏa', element: 'Hỏa' },
  { name: 'Bình Địa Mộc', element: 'Mộc' },
  { name: 'Bích Thượng Thổ', element: 'Thổ' },
  { name: 'Kim Bạch Kim', element: 'Kim' },
  { name: 'Phúc Đăng Hỏa', element: 'Hỏa' },
  { name: 'Thiên Hà Thủy', element: 'Thủy' },
  { name: 'Đại Trạch Thổ', element: 'Thổ' },
  { name: 'Thoa Xuyến Kim', element: 'Kim' },
  { name: 'Tang Đố Mộc', element: 'Mộc' },
  { name: 'Đại Khê Thủy', element: 'Thủy' },
  { name: 'Sa Trung Thổ', element: 'Thổ' },
  { name: 'Thiên Thượng Hỏa', element: 'Hỏa' },
  { name: 'Thạch Lựu Mộc', element: 'Mộc' },
  { name: 'Đại Hải Thủy', element: 'Thủy' },
];

// Chuẩn hóa chính tả Tỵ -> Tị, Tí -> Tý để khớp hoàn toàn với quy ước bảng PDF
export function normalizeZhi(z: string): string {
  const s = (z || '').trim();
  if (s === 'Tỵ' || s === 'Tị') return 'Tị';
  if (s === 'Tí' || s === 'Tý') return 'Tý';
  return s;
}

export function normalizeGan(g: string): string {
  return (g || '').trim();
}

function getGanIdx(g: string): number {
  return GANS.indexOf(normalizeGan(g));
}

function getZhiIdx(z: string): number {
  return ZHIS.indexOf(normalizeZhi(z));
}

function mod10(n: number): number {
  return ((n % 10) + 10) % 10;
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function mod60(n: number): number {
  return ((n % 60) + 60) % 60;
}

function getGanElementIdx(gIdx: number): number {
  return Math.floor(gIdx / 2); // 0:Mộc, 1:Hỏa, 2:Thổ, 3:Kim, 4:Thủy
}

function getElementIdxByName(elem: string): number {
  return ELEMENTS.indexOf(elem as (typeof ELEMENTS)[number]);
}

function lowerGan(idx: number): string {
  return GANS[idx].toLowerCase();
}

function lowerZhi(idx: number): string {
  return ZHIS[idx].toLowerCase();
}

function formatCountToken(count: number, word: string): string {
  return count > 1 ? `${count}${word}` : word;
}

function pairKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

// Tính Nạp Âm từ (gIdx, zIdx)
export function getNaYinInfo(gIdx: number, zIdx: number, natalElem?: string): NaYinInfo {
  if (gIdx < 0 || zIdx < 0 || (gIdx % 2) !== (zIdx % 2)) {
    return { name: '', element: '' };
  }
  const sexagenaryIdx = mod60(6 * gIdx - 5 * zIdx);
  const entry = NAYIN_30[Math.floor(sexagenaryIdx / 2)] || { name: '', element: '' };
  let relationToNatal: string | undefined;

  if (natalElem && entry.element) {
    const eCur = getElementIdxByName(entry.element);
    const eNat = getElementIdxByName(natalElem);
    if (eCur >= 0 && eNat >= 0) {
      if (eCur === eNat) relationToNatal = 'tỷ hòa mệnh';
      else if ((eCur + 1) % 5 === eNat) relationToNatal = 'sinh mệnh';
      else if ((eNat + 1) % 5 === eCur) relationToNatal = 'mệnh sinh';
      else if ((eCur + 2) % 5 === eNat) relationToNatal = 'khắc mệnh';
      else if ((eNat + 2) % 5 === eCur) relationToNatal = 'mệnh khắc';
    }
  }

  return {
    name: entry.name,
    element: entry.element,
    relationToNatal,
  };
}

// Tính Tuần Không (2 chi Không Vong) từ 1 trụ (gIdx, zIdx)
export function getKongWangIndices(gIdx: number, zIdx: number): [number, number] {
  if (gIdx < 0 || zIdx < 0) return [-1, -1];
  const tuanStart = mod12(zIdx - gIdx);
  return [mod12(tuanStart + 10), mod12(tuanStart + 11)];
}

// TẦNG 3: Tương tác nội tại Can Chi Đồng Trụ (Cái Đầu / Tiệt Cước / Đồng Thể / Sinh)
export function getPillarInternalState(gIdx: number, zIdx: number): PillarInternalState {
  if (gIdx < 0 || zIdx < 0) {
    return { code: 'dong_the', label: '', shortLabel: '' };
  }
  const gElem = getGanElementIdx(gIdx);
  const zElem = ZHI_ELEMENT_IDX[zIdx];

  if (gElem === zElem) {
    return {
      code: 'dong_the',
      label: 'Đồng Thể (Can Chi cùng hành)',
      shortLabel: 'Đồng Thể',
    };
  }
  if ((gElem + 2) % 5 === zElem) {
    // Can khắc Chi -> Cái Đầu (VD: Canh Dần, Tân Mão)
    return {
      code: 'cai_dau',
      label: 'Cái Đầu (Can khắc Chi)',
      shortLabel: 'Cái Đầu',
    };
  }
  if ((zElem + 2) % 5 === gElem) {
    // Chi khắc Can -> Tiệt Cước (VD: Giáp Thân, Ất Dậu)
    return {
      code: 'tiet_cuoc',
      label: 'Tiệt Cước (Chi khắc Can)',
      shortLabel: 'Tiệt Cước',
    };
  }
  if ((zElem + 1) % 5 === gElem) {
    return {
      code: 'chi_sinh_can',
      label: 'Chi sinh Can (đắc sinh)',
      shortLabel: 'Chi sinh Can',
    };
  }
  return {
    code: 'can_sinh_chi',
    label: 'Can sinh Chi (tiết khí)',
    shortLabel: 'Can sinh Chi',
  };
}

// Tính Thập Thần đầy đủ theo phong cách bảng PDF (Kiêu Thần, Thất Sát, Chính Quan...)
function getFullThapThan(dayGan: string, targetGan: string): string {
  const dIdx = getGanIdx(dayGan);
  const tIdx = getGanIdx(targetGan);
  if (dIdx < 0 || tIdx < 0) return '';

  const dElem = Math.floor(dIdx / 2); // 0: Mộc, 1: Hỏa, 2: Thổ, 3: Kim, 4: Thủy
  const tElem = Math.floor(tIdx / 2);
  const samePolarity = (dIdx % 2) === (tIdx % 2);

  if (dElem === tElem) return samePolarity ? 'TỶ KIÊN' : 'KIẾP TÀI';
  if ((dElem + 1) % 5 === tElem) return samePolarity ? 'THỰC THẦN' : 'THƯƠNG QUAN';
  if ((dElem + 2) % 5 === tElem) return samePolarity ? 'THIÊN TÀI' : 'CHÍNH TÀI';
  if ((tElem + 2) % 5 === dElem) return samePolarity ? 'THẤT SÁT' : 'CHÍNH QUAN';
  if ((tElem + 1) % 5 === dElem) return samePolarity ? 'KIÊU THẦN' : 'CHÍNH ẤN';
  return '';
}

// Kiểm tra 2 trụ có Thiên Khắc Địa Xung (TKĐX / Phản Ngâm) hay không:
function isTkdx(g1: number, z1: number, g2: number, z2: number): boolean {
  if (g1 < 0 || z1 < 0 || g2 < 0 || z2 < 0) return false;
  if (mod12(z1 - z2) !== 6) return false;
  const gDiff = mod10(g1 - g2);
  return gDiff === 4 || gDiff === 6;
}

// Kiểm tra 2 trụ có Thiên Hợp Địa Hợp (THĐH) hay không:
function isThdh(g1: number, z1: number, g2: number, z2: number): boolean {
  if (g1 < 0 || z1 < 0 || g2 < 0 || z2 < 0) return false;
  if (mod10(g1 - g2) !== 5) return false;
  return LUC_HOP_MAP[z1] === z2;
}

// Tính 2 trụ TKĐX và 1 trụ THĐH cho một trụ
function getPillarTkdxThdh(gan: string, zhi: string): { tkdx: [string, string]; thdh: string } {
  const gIdx = getGanIdx(gan);
  const zIdx = getZhiIdx(zhi);
  if (gIdx < 0 || zIdx < 0) {
    return { tkdx: ['', ''], thdh: '' };
  }
  const oppZhi = ZHIS[mod12(zIdx + 6)];
  const g1 = GANS[mod10(gIdx + 4)];
  const g2 = GANS[mod10(gIdx + 6)];
  const hopGan = GANS[mod10(gIdx + 5)];
  const hopZhi = ZHIS[LUC_HOP_MAP[zIdx]];
  return {
    tkdx: [`${g1} ${oppZhi}`, `${g2} ${oppZhi}`],
    thdh: `${hopGan} ${hopZhi}`,
  };
}

// TẦNG 4: Đầy đủ Thần Sát đặc biệt đi kèm một Địa Chi (cho cả Đại Vận & Lưu Niên)
function getFullShenShaForZhi(
  dayGan: string,
  yearZhi: string,
  dayZhi: string,
  targetZhi: string,
  uppercase = true
): string[] {
  const res: string[] = [];
  const dGan = normalizeGan(dayGan);
  const yZ = normalizeZhi(yearZhi);
  const dZ = normalizeZhi(dayZhi);
  const z = normalizeZhi(targetZhi);
  if (!z) return res;

  const pushLabel = (label: string) => {
    res.push(uppercase ? label.toUpperCase() : label);
  };

  // 1. Thiên Ất Quý Nhân (theo Nhật Can)
  const thienAtMap: Record<string, string[]> = {
    Giáp: ['Sửu', 'Mùi'], Mậu: ['Sửu', 'Mùi'], Canh: ['Sửu', 'Mùi'],
    Ất: ['Tý', 'Thân'], Kỷ: ['Tý', 'Thân'],
    Bính: ['Hợi', 'Dậu'], Đinh: ['Hợi', 'Dậu'],
    Tân: ['Dần', 'Ngọ'],
    Nhâm: ['Mão', 'Tị'], Quý: ['Mão', 'Tị'],
  };
  if (thienAtMap[dGan]?.includes(z)) pushLabel('Thiên Ất');

  // 2. Lộc Thần (theo Nhật Can)
  const locMap: Record<string, string> = {
    Giáp: 'Dần', Ất: 'Mão', Bính: 'Tị', Đinh: 'Ngọ', Mậu: 'Tị',
    Kỷ: 'Ngọ', Canh: 'Thân', Tân: 'Dậu', Nhâm: 'Hợi', Quý: 'Tý',
  };
  if (locMap[dGan] === z) pushLabel('Lộc Thần');

  // 3. Dương Nhẫn (Ngũ Dương Can) / Âm Nhẫn (Ngũ Âm Can)
  const duongNhanMap: Record<string, string> = {
    Giáp: 'Mão', Bính: 'Ngọ', Mậu: 'Ngọ', Canh: 'Dậu', Nhâm: 'Tý',
  };
  const amNhanMap: Record<string, string> = {
    Ất: 'Dần', Đinh: 'Tị', Kỷ: 'Tị', Tân: 'Thân', Quý: 'Hợi',
  };
  if (duongNhanMap[dGan] === z) pushLabel('Dương Nhẫn');
  else if (amNhanMap[dGan] === z) pushLabel('Âm Nhẫn');

  // 4. Dịch Mã / Trạch Mã (tra theo Nhật Chi & Niên Chi)
  const getDichMa = (baseZ: string) => {
    if (['Hợi', 'Mão', 'Mùi'].includes(baseZ)) return 'Tị';
    if (['Dần', 'Ngọ', 'Tuất'].includes(baseZ)) return 'Thân';
    if (['Tị', 'Dậu', 'Sửu'].includes(baseZ)) return 'Hợi';
    if (['Thân', 'Tý', 'Thìn'].includes(baseZ)) return 'Dần';
    return '';
  };
  if (getDichMa(dZ) === z || getDichMa(yZ) === z) pushLabel('Dịch Mã');

  // 5. Đào Hoa (tra theo Nhật Chi & Niên Chi)
  const getDaoHoa = (baseZ: string) => {
    if (['Hợi', 'Mão', 'Mùi'].includes(baseZ)) return 'Tý';
    if (['Dần', 'Ngọ', 'Tuất'].includes(baseZ)) return 'Mão';
    if (['Tị', 'Dậu', 'Sửu'].includes(baseZ)) return 'Ngọ';
    if (['Thân', 'Tý', 'Thìn'].includes(baseZ)) return 'Dậu';
    return '';
  };
  if (getDaoHoa(dZ) === z || getDaoHoa(yZ) === z) pushLabel('Đào Hoa');

  // 6. Hồng Loan (tra theo Niên Chi: mod12(3 - yearZhiIdx))
  const yZIdx = getZhiIdx(yZ);
  if (yZIdx >= 0 && ZHIS[mod12(3 - yZIdx)] === z) {
    pushLabel('Hồng Loan');
  }

  // 7. Hoa Cái (tra theo Nhật Chi & Niên Chi)
  const getHoaCai = (baseZ: string) => {
    if (['Hợi', 'Mão', 'Mùi'].includes(baseZ)) return 'Mùi';
    if (['Dần', 'Ngọ', 'Tuất'].includes(baseZ)) return 'Tuất';
    if (['Tị', 'Dậu', 'Sửu'].includes(baseZ)) return 'Sửu';
    if (['Thân', 'Tý', 'Thìn'].includes(baseZ)) return 'Thìn';
    return '';
  };
  if (getHoaCai(dZ) === z || getHoaCai(yZ) === z) pushLabel('Hoa Cái');

  // 8. Kiếp Sát (tra theo Nhật Chi & Niên Chi)
  const getKiepSat = (baseZ: string) => {
    if (['Hợi', 'Mão', 'Mùi'].includes(baseZ)) return 'Thân';
    if (['Dần', 'Ngọ', 'Tuất'].includes(baseZ)) return 'Hợi';
    if (['Tị', 'Dậu', 'Sửu'].includes(baseZ)) return 'Dần';
    if (['Thân', 'Tý', 'Thìn'].includes(baseZ)) return 'Tị';
    return '';
  };
  if (getKiepSat(dZ) === z || getKiepSat(yZ) === z) pushLabel('Kiếp Sát');

  // 9. Văn Xương (theo Nhật Can)
  const vanXuongMap: Record<string, string> = {
    Giáp: 'Tị', Ất: 'Ngọ', Bính: 'Thân', Đinh: 'Dậu', Mậu: 'Thân',
    Kỷ: 'Dậu', Canh: 'Hợi', Tân: 'Tý', Nhâm: 'Dần', Quý: 'Mão',
  };
  if (vanXuongMap[dGan] === z) pushLabel('Văn Xương');

  return res;
}

// Tính Can Chi của một năm Dương lịch chuẩn (1984 = Giáp Tý)
export function getYearCanChi(year: number): { gan: string; zhi: string } {
  const gIdx = mod10(year - 4);
  const zIdx = mod12(year - 4);
  return { gan: GANS[gIdx], zhi: ZHIS[zIdx] };
}

// Xét Thiên Can Ngũ Hợp có Hợp Hóa hay Hợp Trói (dựa trên Nguyệt Lệnh & Can khắc Hóa Thần)
function evaluateCanNguHop(
  canA: number,
  canB: number,
  monthZhiIdx: number,
  contextGans: number[],
  contextZhis: number[]
): { label: string; isTransformed: boolean } | null {
  const rule = CAN_NGU_HOP.find(
    (r) => (r.a === canA && r.b === canB) || (r.a === canB && r.b === canA)
  );
  if (!rule) return null;

  const supportZhis = HOA_THAN_SUPPORT_ZHIS[rule.elemIdx] || [];
  const monthSupports = monthZhiIdx >= 0 && supportZhis.includes(monthZhiIdx);
  const zhiSupportCount = contextZhis.filter((z) => supportZhis.includes(z)).length;
  // Hành khắc Hóa Thần: (elem + 3) % 5
  const killerElem = (rule.elemIdx + 3) % 5;
  const killerCanCount = contextGans.filter((g) => g >= 0 && getGanElementIdx(g) === killerElem).length;

  const isTransformed = (monthSupports || zhiSupportCount >= 3) && killerCanCount < 2;
  const pairText = `${lowerGan(rule.a)}-${lowerGan(rule.b)}`;
  return {
    label: isTransformed
      ? `${pairText} hợp hóa ${rule.elemName}`
      : `${pairText} hợp trói`,
    isTransformed,
  };
}

// Tìm Tam Hợp / Tam Hội được kích hoạt bởi 1 Chi cụ thể (activeZhiIdx) khi ghép cùng tập cơ sở (baseZhiIndices)
function findTriggeredCombos(baseZhiIndices: number[], activeZhiIdx: number): string[] {
  if (activeZhiIdx < 0) return [];
  const baseSet = new Set(baseZhiIndices);
  const fullSet = new Set([...baseZhiIndices, activeZhiIdx]);
  const found: string[] = [];

  for (const grp of TAM_HOP_GROUPS) {
    if (
      grp.indices.includes(activeZhiIdx) &&
      grp.indices.every((idx) => fullSet.has(idx)) &&
      !grp.indices.every((idx) => baseSet.has(idx))
    ) {
      found.push(grp.label);
    }
  }
  for (const grp of TAM_HOI_GROUPS) {
    if (
      grp.indices.includes(activeZhiIdx) &&
      grp.indices.every((idx) => fullSet.has(idx)) &&
      !grp.indices.every((idx) => baseSet.has(idx))
    ) {
      found.push(grp.label);
    }
  }
  return found;
}

// Tính tương tác Hình / Xung / Phá + Tầng 1-2 mở rộng giữa Đại Vận (dvG, dvZ) với 4 trụ Nguyên Cục
function computeDaiVanNatalInteractions(
  natalGans: number[],
  natalZhis: number[],
  monthZhiIdx: number,
  dvG: number,
  dvZ: number
): { core: string[]; extra: string[] } {
  const core: string[] = [];
  const extra: string[] = [];
  if (dvG < 0 || dvZ < 0) return { core, extra };

  const allZhis = [...natalZhis, dvZ];
  const allGans = [...natalGans, dvG];

  const countZhi = (z: number) => allZhis.filter((x) => x === z).length;
  const countGan = (g: number) => allGans.filter((x) => x === g).length;

  // --- Phục Ngâm Can / Phục Ngâm Chi của Đại Vận với 4 trụ Nguyên Cục ---
  // (Phục ngâm toàn trụ Can Chi & Phản ngâm TKĐX đã hiển thị bằng thẻ riêng trên cột Đại Vận)
  const canOnlyPhucTargets: string[] = [];
  const zhiOnlyPhucTargets: string[] = [];
  natalGans.forEach((ng, idx) => {
    const nz = natalZhis[idx];
    const isFullSame = ng === dvG && nz === dvZ;
    if (!isFullSame && ng === dvG) canOnlyPhucTargets.push(PILLAR_KEYS[idx]);
    if (!isFullSame && nz === dvZ) zhiOnlyPhucTargets.push(PILLAR_KEYS[idx]);
  });
  if (canOnlyPhucTargets.length > 0) {
    extra.push(`Phục ngâm Can ${lowerGan(dvG)} (${canOnlyPhucTargets.join(',')})`);
  }
  if (zhiOnlyPhucTargets.length > 0) {
    extra.push(`Phục ngâm Chi ${lowerZhi(dvZ)} (${zhiOnlyPhucTargets.join(',')})`);
  }

  // 1. Tự hình Đại Vận với Nguyên Cục
  if (SELF_PUNISH_ZHIS.has(dvZ)) {
    const c = countZhi(dvZ);
    if (c >= 2) {
      core.push(
        c === 2
          ? `TỰ HÌNH ${ZHIS[dvZ].toUpperCase()}`
          : `TỰ HÌNH ${c} ${ZHIS[dvZ].toUpperCase()}`
      );
    }
  }

  // 2. Tam hình với Nguyên Cục
  const zSet = new Set(allZhis);
  if ([2, 5, 8].includes(dvZ) && [2, 5, 8].every((x) => zSet.has(x))) {
    core.push('TAM HÌNH DẦN TỊ THÂN');
  }
  if ([1, 10, 7].includes(dvZ) && [1, 10, 7].every((x) => zSet.has(x))) {
    core.push('TAM HÌNH SỬU TUẤT MÙI');
  }

  // 3. Lục xung Đại Vận với Nguyên Cục
  const oppZ = mod12(dvZ + 6);
  const oppZCount = natalZhis.filter((x) => x === oppZ).length;
  if (oppZCount > 0) {
    const dvZCount = countZhi(dvZ);
    const leftStr = dvZCount > 1 ? `${dvZCount} ${ZHIS[dvZ].toUpperCase()}` : ZHIS[dvZ].toUpperCase();
    const rightStr = oppZCount > 1 ? `${oppZCount} ${ZHIS[oppZ].toUpperCase()}` : ZHIS[oppZ].toUpperCase();
    core.push(`${leftStr} XUNG ${rightStr}`);
  }

  // 4. Hình 2 ngôi đầy đủ (Tý-Mão vô lễ, Dần-Tị, Tị-Thân, Sửu-Tuất, Tuất-Mùi)
  const twoPunishPairs: [number, number][] = [
    [0, 3], [2, 5], [5, 8], [1, 10], [10, 7],
  ];
  for (const [a, b] of twoPunishPairs) {
    if (dvZ === a && natalZhis.includes(b)) {
      core.push(`${ZHIS[a].toUpperCase()} HÌNH ${ZHIS[b].toUpperCase()}`);
    } else if (dvZ === b && natalZhis.includes(a)) {
      core.push(`${ZHIS[b].toUpperCase()} HÌNH ${ZHIS[a].toUpperCase()}`);
    }
  }

  // 5. Thiên Can Đại Vận Khắc / Phá / Xung với 4 trụ Nguyên Cục
  const dvGCount = countGan(dvG);
  const targetPha = mod10(dvG + 4);
  const targetXung = mod10(dvG + 6);

  const natXungCount = natalGans.filter((x) => x === targetXung).length;
  if (natXungCount > 0) {
    const leftStr = dvGCount > 1 ? `${dvGCount} ${GANS[dvG].toUpperCase()}` : GANS[dvG].toUpperCase();
    const rightStr = natXungCount > 1 ? `${natXungCount} ${GANS[targetXung].toUpperCase()}` : GANS[targetXung].toUpperCase();
    core.push(`${leftStr} XUNG ${rightStr}`);
  }

  const natPhaCount = natalGans.filter((x) => x === targetPha).length;
  if (natPhaCount > 0) {
    const leftStr = dvGCount > 1 ? `${dvGCount} ${GANS[dvG].toUpperCase()}` : GANS[dvG].toUpperCase();
    const rightStr = natPhaCount > 1 ? `${natPhaCount} ${GANS[targetPha].toUpperCase()}` : GANS[targetPha].toUpperCase();
    core.push(`${leftStr} PHÁ ${rightStr}`);
  }

  // --- Mở rộng Tầng 1-2 cho Đại Vận: Ngũ Hợp Can, Lục Hợp Chi, Lục Hại, Lục Phá, Ám Hợp ---
  const hopGan = mod10(dvG + 5);
  if (natalGans.includes(hopGan)) {
    const evalHop = evaluateCanNguHop(dvG, hopGan, monthZhiIdx, allGans, allZhis);
    if (evalHop) extra.push(evalHop.label);
  }

  const lucHopZ = LUC_HOP_MAP[dvZ];
  if (lucHopZ !== undefined && natalZhis.includes(lucHopZ)) {
    extra.push(`${lowerZhi(dvZ)}-${lowerZhi(lucHopZ)} lục hợp`);
  }

  for (const [a, b] of LUC_HAI_PAIRS) {
    if (dvZ === a && natalZhis.includes(b)) extra.push(`${lowerZhi(a)} hại ${lowerZhi(b)}`);
    else if (dvZ === b && natalZhis.includes(a)) extra.push(`${lowerZhi(b)} hại ${lowerZhi(a)}`);
  }

  for (const [a, b] of LUC_PHA_PAIRS) {
    if (dvZ === a && natalZhis.includes(b)) extra.push(`${lowerZhi(a)} phá ${lowerZhi(b)}`);
    else if (dvZ === b && natalZhis.includes(a)) extra.push(`${lowerZhi(b)} phá ${lowerZhi(a)}`);
  }

  for (const [a, b] of AM_HOP_PAIRS) {
    if (dvZ === a && natalZhis.includes(b)) extra.push(`${lowerZhi(a)}-${lowerZhi(b)} ám hợp`);
    else if (dvZ === b && natalZhis.includes(a)) extra.push(`${lowerZhi(b)}-${lowerZhi(a)} ám hợp`);
  }

  return { core, extra };
}

// Tính chi tiết đầy đủ 4 Tầng Tử Bình cho 1 năm (7 trụ: 4 gốc + ĐV + LN + TV)
function computeYearInteractionsAndFourLayers(params: {
  natalGans: number[];
  natalZhis: number[];
  monthZhiIdx: number;
  dayGan: string;
  yearZhi: string;
  dayZhi: string;
  natalNaYinElem: string;
  kongWangIndices: [number, number];
  isPreDaiVan: boolean;
  dvG: number;
  dvZ: number;
  lnG: number;
  lnZ: number;
  tvG: number;
  tvZ: number;
}): {
  text: string;
  severity: 'strong' | 'normal';
  fourLayers: YearFourLayerDetail;
} {
  const {
    natalGans,
    natalZhis,
    monthZhiIdx,
    dayGan,
    yearZhi,
    dayZhi,
    natalNaYinElem,
    kongWangIndices,
    isPreDaiVan,
    dvG,
    dvZ,
    lnG,
    lnZ,
    tvG,
    tvZ,
  } = params;

  const allZhis = [...natalZhis, dvZ, lnZ, tvZ].filter((x) => x >= 0);
  const allGans = [...natalGans, dvG, lnG, tvG].filter((x) => x >= 0);
  const zSet = new Set(allZhis);

  const zhiCount = (z: number) => allZhis.filter((x) => x === z).length;
  const ganCount = (g: number) => allGans.filter((x) => x === g).length;

  const activeZhis = new Set([lnZ, tvZ]);

  const coreParts: string[] = [];
  const layer1Can: string[] = [];
  const layer2Chi: string[] = [];
  let isStrong = false;

  // =========================================================================
  // PHẦN A: CHUỖI CỐT LÕI HÌNH - XUNG - KHẮC - PHÁ (giữ chuẩn PDF gốc)
  // =========================================================================

  // 1. Tự hình (Thìn, Ngọ, Dậu, Hợi)
  for (const sz of [11, 6, 4, 9]) {
    const c = zhiCount(sz);
    if (c < 2) continue;
    const oppSz = mod12(sz + 6);
    const triggeredBySelf = activeZhis.has(sz);
    const triggeredByOpp = c >= 3 && activeZhis.has(oppSz);
    if (triggeredBySelf || triggeredByOpp) {
      if (c === 2) {
        coreParts.push(`tự hình ${lowerZhi(sz)}`);
      } else {
        coreParts.push(`tự hình ${c} ${lowerZhi(sz)}`);
        isStrong = true;
      }
    }
  }

  // 2. Lục xung Địa Chi
  const clashPairsDone = new Set<string>();
  const addZhiClash = (zA: number, zB: number) => {
    const key = pairKey(zA, zB);
    if (clashPairsDone.has(key)) return;
    const cA = zhiCount(zA);
    const cB = zhiCount(zB);
    if (cA === 0 || cB === 0) return;
    clashPairsDone.add(key);
    coreParts.push(`${formatCountToken(cA, lowerZhi(zA))} xung ${formatCountToken(cB, lowerZhi(zB))}`);
    if (cA >= 3 || cB >= 3) isStrong = true;
  };
  if (lnZ >= 0 && zhiCount(mod12(lnZ + 6)) > 0) addZhiClash(lnZ, mod12(lnZ + 6));
  if (tvZ >= 0 && zhiCount(mod12(tvZ + 6)) > 0) addZhiClash(tvZ, mod12(tvZ + 6));

  // 3. Tam Hình (Dần-Tị-Thân & Sửu-Tuất-Mùi) & Tương Hình 2 ngôi đầy đủ
  const hasDanTiThan = [2, 5, 8].every((x) => zSet.has(x)) && [2, 5, 8].some((x) => activeZhis.has(x));
  if (hasDanTiThan) {
    coreParts.push('tam hình dần tị thân');
    isStrong = true;
  }
  const hasSuuTuatMui = [1, 10, 7].every((x) => zSet.has(x)) && [1, 10, 7].some((x) => activeZhis.has(x));
  if (hasSuuTuatMui) {
    coreParts.push('tam hình sửu tuất mùi');
    isStrong = true;
  }

  // Tương hình 2 ngôi đầy đủ (Tý-Mão vô lễ; Dần-Tị, Tị-Thân; Sửu-Tuất, Tuất-Mùi)
  const twoPunish: [number, number][] = [
    [0, 3],   // Vô lễ chi hình: Tý - Mão
    [2, 5],   // Bất xá (2 ngôi): Dần - Tị
    [5, 8],   // Bất xá (2 ngôi): Tị - Thân
    [1, 10],  // Thế lợi (2 ngôi): Sửu - Tuất
    [10, 7],  // Thế lợi (2 ngôi): Tuất - Mùi
  ];
  for (const [a, b] of twoPunish) {
    if (zSet.has(a) && zSet.has(b) && (activeZhis.has(a) || activeZhis.has(b))) {
      // Nếu đã đủ Tam hình Sửu-Tuất-Mùi thì không cần lặp lại 2 ngôi Sửu-Tuất / Tuất-Mùi
      if (hasSuuTuatMui && (a === 1 || b === 7)) continue;
      // Giữ Tị-Thân & Dần-Tị rõ ràng nếu chưa đủ Tam hình
      if (hasDanTiThan && a === 2 && b === 5) continue;
      const first = activeZhis.has(a) ? a : b;
      const second = first === a ? b : a;
      coreParts.push(`${lowerZhi(first)} hình ${lowerZhi(second)}`);
    }
  }

  // 4. Thiên Can Khắc (phá) & Xung đồng cực
  const ganPairsDone = new Set<string>();
  const addGanRelation = (sourceG: number, targetG: number) => {
    const key = pairKey(sourceG, targetG);
    if (ganPairsDone.has(key)) return;
    const cSrc = ganCount(sourceG);
    const cTgt = ganCount(targetG);
    if (cSrc === 0 || cTgt === 0) return;
    ganPairsDone.add(key);

    const diff = mod10(targetG - sourceG);
    const verb = diff === 4 ? 'phá' : 'xung';
    coreParts.push(`${formatCountToken(cSrc, lowerGan(sourceG))} ${verb} ${formatCountToken(cTgt, lowerGan(targetG))}`);
    if (cSrc >= 3 || cTgt >= 3) isStrong = true;
  };
  const checkGanSamePolarity = (g: number) => {
    if (g < 0) return;
    if (ganCount(mod10(g + 4)) > 0) addGanRelation(g, mod10(g + 4));
    if (ganCount(mod10(g + 6)) > 0) addGanRelation(g, mod10(g + 6));
  };
  checkGanSamePolarity(lnG);
  checkGanSamePolarity(tvG);

  // =========================================================================
  // PHẦN B: TẦNG 1 — THIÊN CAN (Ngũ hợp hóa/trói, Tương khắc khác cực, Tương sinh, Phục/Phản ngâm)
  // =========================================================================
  const natalAndDvGans = isPreDaiVan ? natalGans : [...natalGans, dvG];
  const natalAndDvZhis = isPreDaiVan ? natalZhis : [...natalZhis, dvZ];

  // 1a. Phục Ngâm & Phản Ngâm Lưu Niên (Can Chi toàn trụ + Thiên Can phục ngâm) với 4 trụ gốc, ĐV & TV
  const lnPhucTargets: string[] = [];
  const lnPhanTargets: string[] = [];
  const lnCanOnlyPhucTargets: string[] = [];
  natalGans.forEach((ng, idx) => {
    const nz = natalZhis[idx];
    if (lnG === ng && lnZ === nz) {
      lnPhucTargets.push(PILLAR_KEYS[idx]);
    } else if (lnG >= 0 && lnG === ng) {
      lnCanOnlyPhucTargets.push(PILLAR_KEYS[idx]);
    }
    if (isTkdx(lnG, lnZ, ng, nz)) lnPhanTargets.push(PILLAR_KEYS[idx]);
  });
  if (!isPreDaiVan && dvG >= 0 && dvZ >= 0) {
    if (lnG === dvG && lnZ === dvZ) {
      lnPhucTargets.push('đv');
    } else if (lnG >= 0 && lnG === dvG) {
      lnCanOnlyPhucTargets.push('đv');
    }
    if (isTkdx(lnG, lnZ, dvG, dvZ)) lnPhanTargets.push('đv');
  }
  if (tvG >= 0 && tvZ >= 0) {
    if (lnG === tvG && lnZ === tvZ) {
      lnPhucTargets.push('tv');
    } else if (lnG >= 0 && lnG === tvG) {
      lnCanOnlyPhucTargets.push('tv');
    }
    if (isTkdx(lnG, lnZ, tvG, tvZ)) lnPhanTargets.push('tv');
  }

  if (lnPhucTargets.length > 0) {
    layer1Can.push(`Phục ngâm Can Chi (${lnPhucTargets.join(',')})`);
  }
  if (lnCanOnlyPhucTargets.length > 0 && lnG >= 0) {
    layer1Can.push(`Phục ngâm Can ${lowerGan(lnG)} (${lnCanOnlyPhucTargets.join(',')})`);
  }
  if (lnPhanTargets.length > 0) {
    layer1Can.push(`Phản ngâm Can Chi (${lnPhanTargets.join(',')})`);
  }

  // 1b. Thiên Can Ngũ Hợp (Xét Hợp Hóa vs Hợp Trói) — LN hợp với Nguyên Cục / ĐV
  if (lnG >= 0) {
    const hopTarget = mod10(lnG + 5);
    if (natalAndDvGans.includes(hopTarget)) {
      const hopEval = evaluateCanNguHop(lnG, hopTarget, monthZhiIdx, allGans, allZhis);
      if (hopEval) layer1Can.push(hopEval.label);
    }
  }

  // 1c. Thiên Can Tương Khắc (khác cực: Ất-Mậu, Đinh-Canh, Kỷ-Nhâm, Tân-Giáp, Quý-Bính)
  if (lnG >= 0) {
    const lnElem = getGanElementIdx(lnG);
    const seenOppClash = new Set<string>();
    for (const og of natalAndDvGans) {
      if (og < 0) continue;
      if ((lnG % 2) === (og % 2)) continue; // đồng cực đã ở phần core (phá/X)
      if (mod10(lnG - og) === 5) continue;   // ngũ hợp đã ở mục 1b
      const oElem = getGanElementIdx(og);
      const key = pairKey(lnG, og);
      if (seenOppClash.has(key)) continue;
      if ((lnElem + 2) % 5 === oElem) {
        seenOppClash.add(key);
        layer1Can.push(`${lowerGan(lnG)} khắc ${lowerGan(og)}`);
      } else if ((oElem + 2) % 5 === lnElem) {
        seenOppClash.add(key);
        layer1Can.push(`${lowerGan(og)} khắc ${lowerGan(lnG)}`);
      }
    }
  }

  // 1d. Thiên Can Tương Sinh (Can LN sinh / được sinh với Nguyên Cục & ĐV)
  if (lnG >= 0) {
    const lnElem = getGanElementIdx(lnG);
    const seenSinh = new Set<string>();
    for (const og of natalAndDvGans) {
      if (og < 0) continue;
      const oElem = getGanElementIdx(og);
      const key = pairKey(lnG, og);
      if (seenSinh.has(key)) continue;
      if ((lnElem + 1) % 5 === oElem) {
        seenSinh.add(key);
        layer1Can.push(`${lowerGan(lnG)} sinh ${lowerGan(og)}`);
      } else if ((oElem + 1) % 5 === lnElem) {
        seenSinh.add(key);
        layer1Can.push(`${lowerGan(og)} sinh ${lowerGan(lnG)}`);
      }
    }
  }

  // =========================================================================
  // PHẦN C: TẦNG 2 — ĐỊA CHI ĐẦY ĐỦ (Phục ngâm Chi, Lục Hợp, Bán Tam Hợp, Lục Hại/Xuyên, Lục Phá, Ám Hợp)
  // =========================================================================
  if (lnZ >= 0) {
    // 2.0. Địa Chi Phục Ngâm (trùng Chi nhưng khác Can — trùng cả Can Chi đã ghi rõ ở T1)
    const lnZhiOnlyPhucTargets: string[] = [];
    natalZhis.forEach((nz, idx) => {
      if (nz === lnZ && natalGans[idx] !== lnG) {
        lnZhiOnlyPhucTargets.push(PILLAR_KEYS[idx]);
      }
    });
    if (!isPreDaiVan && dvZ === lnZ && dvG !== lnG) {
      lnZhiOnlyPhucTargets.push('đv');
    }
    if (tvZ >= 0 && tvZ === lnZ && tvG !== lnG) {
      lnZhiOnlyPhucTargets.push('tv');
    }
    if (lnZhiOnlyPhucTargets.length > 0) {
      layer2Chi.push(`Phục ngâm Chi ${lowerZhi(lnZ)} (${lnZhiOnlyPhucTargets.join(',')})`);
    }

    const baseZhiSet = new Set(natalAndDvZhis.filter((x) => x >= 0));

    // 2a. Lục Hợp
    const lucHopPartner = LUC_HOP_MAP[lnZ];
    if (lucHopPartner !== undefined && baseZhiSet.has(lucHopPartner)) {
      const eName = LUC_HOP_ELEM[pairKey(lnZ, lucHopPartner)] || '';
      layer2Chi.push(`Lục hợp ${lowerZhi(lnZ)}-${lowerZhi(lucHopPartner)}${eName ? ` (${eName})` : ''}`);
    }

    // 2b. Bán Tam Hợp & Củng Hợp (khi chưa thành Tam Hợp đủ 3 chi trong nhóm đó)
    const fullWithLn = new Set([...baseZhiSet, lnZ]);
    for (const grp of TAM_HOP_GROUPS) {
      if (!grp.indices.includes(lnZ)) continue;
      const hasAll3 = grp.indices.every((idx) => fullWithLn.has(idx));
      if (hasAll3) {
        layer2Chi.push(`Tam hợp ${grp.indices.map(lowerZhi).join('-')} (${grp.elemName})`);
        continue;
      }
      const [sinhZ, vuongZ, moZ] = grp.indices;
      // Bán hợp gần (có Đế Vượng)
      if (
        (lnZ === sinhZ && baseZhiSet.has(vuongZ)) ||
        (lnZ === vuongZ && baseZhiSet.has(sinhZ))
      ) {
        layer2Chi.push(`Bán hợp ${lowerZhi(sinhZ)}-${lowerZhi(vuongZ)} (${grp.elemName})`);
      }
      if (
        (lnZ === vuongZ && baseZhiSet.has(moZ)) ||
        (lnZ === moZ && baseZhiSet.has(vuongZ))
      ) {
        layer2Chi.push(`Bán hợp ${lowerZhi(vuongZ)}-${lowerZhi(moZ)} (${grp.elemName})`);
      }
      // Củng hợp / Bán hợp cách (Sinh - Mộ, khuyết Đế Vượng)
      if (
        !fullWithLn.has(vuongZ) &&
        ((lnZ === sinhZ && baseZhiSet.has(moZ)) || (lnZ === moZ && baseZhiSet.has(sinhZ)))
      ) {
        layer2Chi.push(`Bán hợp cách ${lowerZhi(sinhZ)}-${lowerZhi(moZ)} (${grp.elemName})`);
      }
    }

    // 2c. Tam Hội
    for (const grp of TAM_HOI_GROUPS) {
      if (grp.indices.includes(lnZ) && grp.indices.every((idx) => fullWithLn.has(idx))) {
        layer2Chi.push(`Tam hội ${grp.indices.map(lowerZhi).join('-')} (${grp.elemName})`);
      }
    }

    // 2d. Lục Hại (Xuyên)
    for (const [a, b] of LUC_HAI_PAIRS) {
      if (lnZ === a && baseZhiSet.has(b)) {
        layer2Chi.push(`Hại (xuyên) ${lowerZhi(a)}-${lowerZhi(b)}`);
      } else if (lnZ === b && baseZhiSet.has(a)) {
        layer2Chi.push(`Hại (xuyên) ${lowerZhi(b)}-${lowerZhi(a)}`);
      }
    }

    // 2e. Lục Phá
    for (const [a, b] of LUC_PHA_PAIRS) {
      if (lnZ === a && baseZhiSet.has(b)) {
        layer2Chi.push(`Lục phá ${lowerZhi(a)}-${lowerZhi(b)}`);
      } else if (lnZ === b && baseZhiSet.has(a)) {
        layer2Chi.push(`Lục phá ${lowerZhi(b)}-${lowerZhi(a)}`);
      }
    }

    // 2f. Ám Hợp
    for (const [a, b] of AM_HOP_PAIRS) {
      if (lnZ === a && baseZhiSet.has(b)) {
        layer2Chi.push(`Ám hợp ${lowerZhi(a)}-${lowerZhi(b)}`);
      } else if (lnZ === b && baseZhiSet.has(a)) {
        layer2Chi.push(`Ám hợp ${lowerZhi(b)}-${lowerZhi(a)}`);
      }
    }
  }

  // =========================================================================
  // PHẦN D: TẦNG 3 & TẦNG 4 CHO LƯU NIÊN
  // =========================================================================
  const layer3Internal = getPillarInternalState(lnG, lnZ);
  const layer4KongWang = lnZ >= 0 && kongWangIndices.includes(lnZ);
  const layer4ShenSha = lnZ >= 0 ? getFullShenShaForZhi(dayGan, yearZhi, dayZhi, ZHIS[lnZ], false) : [];
  const layer4NaYin = getNaYinInfo(lnG, lnZ, natalNaYinElem);

  return {
    text: coreParts.join(', '),
    severity: isStrong ? 'strong' : 'normal',
    fourLayers: {
      layer1Can,
      layer2Chi,
      layer3Internal,
      layer4KongWang,
      layer4ShenSha,
      layer4NaYin,
    },
  };
}

// Tóm tắt tương tác Tầng 1 & Tầng 2 ngay trong 4 Trụ Nguyên Cục
function buildNatalFourLayerSummary(
  natalGans: number[],
  natalZhis: number[]
): NatalFourLayerSummary {
  const monthZhiIdx = natalZhis[1] ?? -1;
  const dayKv = getKongWangIndices(natalGans[2] ?? -1, natalZhis[2] ?? -1);
  const yearKv = getKongWangIndices(natalGans[0] ?? -1, natalZhis[0] ?? -1);
  const natalNaYin = getNaYinInfo(natalGans[0] ?? -1, natalZhis[0] ?? -1);

  const layer1Can: string[] = [];
  const layer2Chi: string[] = [];

  // Tầng 1 Nguyên Cục
  const seenCanHop = new Set<string>();
  const seenCanClash = new Set<string>();
  const seenCanSinh = new Set<string>();
  const fullPhucPairs = new Set<string>();
  for (let i = 0; i < natalGans.length; i++) {
    for (let j = i + 1; j < natalGans.length; j++) {
      const a = natalGans[i];
      const b = natalGans[j];
      if (a < 0 || b < 0) continue;

      // Phục ngâm / Phản ngâm toàn trụ Can Chi nội bộ
      if (a === b && natalZhis[i] === natalZhis[j]) {
        fullPhucPairs.add(`${i}-${j}`);
        layer1Can.push(`Phục ngâm Can Chi ${PILLAR_KEYS[i]}-${PILLAR_KEYS[j]}`);
      } else if (isTkdx(a, natalZhis[i], b, natalZhis[j])) {
        layer1Can.push(`Phản ngâm Can Chi ${PILLAR_KEYS[i]}-${PILLAR_KEYS[j]}`);
      }

      const key = pairKey(a, b);
      // Ngũ hợp
      if (mod10(a - b) === 5 && !seenCanHop.has(key)) {
        seenCanHop.add(key);
        const ev = evaluateCanNguHop(a, b, monthZhiIdx, natalGans, natalZhis);
        if (ev) layer1Can.push(ev.label);
        continue;
      }
      // Tương khắc
      const eA = getGanElementIdx(a);
      const eB = getGanElementIdx(b);
      if (((eA + 2) % 5 === eB || (eB + 2) % 5 === eA) && !seenCanClash.has(key)) {
        seenCanClash.add(key);
        const src = (eA + 2) % 5 === eB ? a : b;
        const tgt = src === a ? b : a;
        layer1Can.push(`${lowerGan(src)} khắc ${lowerGan(tgt)}`);
      }
      // Tương sinh
      if (((eA + 1) % 5 === eB || (eB + 1) % 5 === eA) && !seenCanSinh.has(key)) {
        seenCanSinh.add(key);
        const src = (eA + 1) % 5 === eB ? a : b;
        const tgt = src === a ? b : a;
        layer1Can.push(`${lowerGan(src)} sinh ${lowerGan(tgt)}`);
      }
    }
  }

  // Thiên Can Phục Ngâm trong Nguyên Cục (cùng Can, khác Chi)
  const ganPositions = new Map<number, number[]>();
  natalGans.forEach((g, idx) => {
    if (g < 0) return;
    const arr = ganPositions.get(g) || [];
    arr.push(idx);
    ganPositions.set(g, arr);
  });
  ganPositions.forEach((idxs, g) => {
    if (idxs.length >= 2) {
      // Nếu tất cả các cặp đã là fullPhucPairs thì bỏ qua để không trùng lặp
      const hasNonFullPair = idxs.some((a, ai) =>
        idxs.slice(ai + 1).some((b) => !fullPhucPairs.has(`${a}-${b}`))
      );
      if (hasNonFullPair) {
        layer1Can.push(`Phục ngâm Can ${lowerGan(g)} (${idxs.map((i) => PILLAR_KEYS[i]).join('-')})`);
      }
    }
  });

  // Tầng 2 Nguyên Cục
  // Địa Chi Phục Ngâm trong Nguyên Cục (cùng Chi, khác Can)
  const zhiPositions = new Map<number, number[]>();
  natalZhis.forEach((z, idx) => {
    if (z < 0) return;
    const arr = zhiPositions.get(z) || [];
    arr.push(idx);
    zhiPositions.set(z, arr);
  });
  zhiPositions.forEach((idxs, z) => {
    if (idxs.length >= 2) {
      const hasNonFullPair = idxs.some((a, ai) =>
        idxs.slice(ai + 1).some((b) => !fullPhucPairs.has(`${a}-${b}`))
      );
      if (hasNonFullPair) {
        layer2Chi.push(`Phục ngâm Chi ${lowerZhi(z)} (${idxs.map((i) => PILLAR_KEYS[i]).join('-')})`);
      }
    }
  });

  const zSet = new Set(natalZhis.filter((x) => x >= 0));
  for (const grp of TAM_HOP_GROUPS) {
    if (grp.indices.every((x) => zSet.has(x))) {
      layer2Chi.push(`Tam hợp ${grp.indices.map(lowerZhi).join('-')} (${grp.elemName})`);
    } else {
      const [s, v, m] = grp.indices;
      if (zSet.has(s) && zSet.has(v)) layer2Chi.push(`Bán hợp ${lowerZhi(s)}-${lowerZhi(v)} (${grp.elemName})`);
      if (zSet.has(v) && zSet.has(m)) layer2Chi.push(`Bán hợp ${lowerZhi(v)}-${lowerZhi(m)} (${grp.elemName})`);
      if (!zSet.has(v) && zSet.has(s) && zSet.has(m)) layer2Chi.push(`Bán hợp cách ${lowerZhi(s)}-${lowerZhi(m)} (${grp.elemName})`);
    }
  }
  for (const grp of TAM_HOI_GROUPS) {
    if (grp.indices.every((x) => zSet.has(x))) {
      layer2Chi.push(`Tam hội ${grp.indices.map(lowerZhi).join('-')} (${grp.elemName})`);
    }
  }

  // Tự hình nguyên cục
  for (const sz of [11, 6, 4, 9]) {
    const cnt = natalZhis.filter((x) => x === sz).length;
    if (cnt >= 2) layer2Chi.push(`Tự hình ${cnt} ${lowerZhi(sz)}`);
  }
  if ([2, 5, 8].every((x) => zSet.has(x))) layer2Chi.push('Tam hình Dần-Tị-Thân');
  if ([1, 10, 7].every((x) => zSet.has(x))) layer2Chi.push('Tam hình Sửu-Tuất-Mùi');

  const seenLH = new Set<string>();
  const seenLX = new Set<string>();
  const seenH2 = new Set<string>();
  const seenHai = new Set<string>();
  const seenPha = new Set<string>();
  const seenAm = new Set<string>();

  for (let i = 0; i < natalZhis.length; i++) {
    for (let j = i + 1; j < natalZhis.length; j++) {
      const a = natalZhis[i];
      const b = natalZhis[j];
      if (a < 0 || b < 0) continue;
      const key = pairKey(a, b);
      if (LUC_HOP_MAP[a] === b && !seenLH.has(key)) {
        seenLH.add(key);
        layer2Chi.push(`Lục hợp ${lowerZhi(a)}-${lowerZhi(b)}`);
      }
      if (mod12(a - b) === 6 && !seenLX.has(key)) {
        seenLX.add(key);
        layer2Chi.push(`Lục xung ${lowerZhi(a)}-${lowerZhi(b)}`);
      }
      for (const [p1, p2] of [[0, 3], [2, 5], [5, 8], [1, 10], [10, 7]] as [number, number][]) {
        if (((a === p1 && b === p2) || (a === p2 && b === p1)) && !seenH2.has(key)) {
          seenH2.add(key);
          layer2Chi.push(`Tương hình ${lowerZhi(p1)}-${lowerZhi(p2)}`);
        }
      }
      for (const [h1, h2] of LUC_HAI_PAIRS) {
        if (((a === h1 && b === h2) || (a === h2 && b === h1)) && !seenHai.has(key)) {
          seenHai.add(key);
          layer2Chi.push(`Lục hại (xuyên) ${lowerZhi(h1)}-${lowerZhi(h2)}`);
        }
      }
      for (const [f1, f2] of LUC_PHA_PAIRS) {
        if (((a === f1 && b === f2) || (a === f2 && b === f1)) && !seenPha.has(key)) {
          seenPha.add(key);
          layer2Chi.push(`Lục phá ${lowerZhi(f1)}-${lowerZhi(f2)}`);
        }
      }
      for (const [m1, m2] of AM_HOP_PAIRS) {
        if (((a === m1 && b === m2) || (a === m2 && b === m1)) && !seenAm.has(key)) {
          seenAm.add(key);
          layer2Chi.push(`Ám hợp ${lowerZhi(m1)}-${lowerZhi(m2)}`);
        }
      }
    }
  }

  return {
    kongWangZhis: [
      dayKv[0] >= 0 ? ZHIS[dayKv[0]] : '',
      dayKv[1] >= 0 ? ZHIS[dayKv[1]] : '',
    ],
    yearKongWangZhis: [
      yearKv[0] >= 0 ? ZHIS[yearKv[0]] : '',
      yearKv[1] >= 0 ? ZHIS[yearKv[1]] : '',
    ],
    natalNaYin,
    layer1Can,
    layer2Chi,
  };
}

// Tạo các câu cảnh báo nguyên cục giống phần cuối PDF 1
function buildNatalWarnings(natalGans: number[], natalZhis: number[]): string[] {
  const warnings: string[] = [];

  const zhiCounts: Record<number, number> = {};
  natalZhis.forEach((z) => {
    if (z >= 0) zhiCounts[z] = (zhiCounts[z] || 0) + 1;
  });
  Object.entries(zhiCounts).forEach(([zStr, cnt]) => {
    const zIdx = Number(zStr);
    if (cnt >= 3 || (cnt >= 2 && SELF_PUNISH_ZHIS.has(zIdx))) {
      const oppIdx = mod12(zIdx + 6);
      warnings.push(
        `Tứ trụ có ${cnt} ${ZHIS[zIdx]}, khi nào gặp đại vận, lưu niên (năm) ${ZHIS[oppIdx]}, ${ZHIS[zIdx]} thì lưu ý năm, tháng, ngày, giờ ${ZHIS[oppIdx]} - ${ZHIS[zIdx]}.`
      );
    }
  });

  const seenZClash = new Set<string>();
  for (let i = 0; i < natalZhis.length; i++) {
    for (let j = i + 1; j < natalZhis.length; j++) {
      const a = natalZhis[i];
      const b = natalZhis[j];
      if (a >= 0 && b >= 0 && mod12(a - b) === 6) {
        const key = pairKey(a, b);
        if (!seenZClash.has(key)) {
          seenZClash.add(key);
          warnings.push(
            `Tứ trụ có ${ZHIS[a]} - ${ZHIS[b]} xung, khi nào gặp đại vận, lưu niên (năm) ${ZHIS[a]}, ${ZHIS[b]} thì lưu ý năm, tháng, ngày, giờ ${ZHIS[a]} - ${ZHIS[b]}.`
          );
        }
      }
    }
  }

  const seenGClash = new Set<string>();
  for (let i = 0; i < natalGans.length; i++) {
    for (let j = i + 1; j < natalGans.length; j++) {
      const a = natalGans[i];
      const b = natalGans[j];
      if (a >= 0 && b >= 0) {
        const d = mod10(a - b);
        if (d === 4 || d === 6) {
          const key = pairKey(a, b);
          if (!seenGClash.has(key)) {
            seenGClash.add(key);
            const first = mod10(b - a) === 4 ? a : b;
            const second = first === a ? b : a;
            warnings.push(
              `Tứ trụ có ${GANS[first]} ${GANS[second]} xung, khi nào gặp đại vận, lưu niên (năm) ${GANS[first]}, ${GANS[second]} thì lưu ý năm, tháng, ngày, giờ ${GANS[first]} - ${GANS[second]}.`
            );
          }
        }
      }
    }
  }

  return warnings;
}

export function buildBaziDaiVanDetailTable(params: {
  pillars: BaziPillarInput[]; // [Year, Month, Day, Hour]
  dayGan: string;
  birthYear: number;
  startYear: number;
  daYunList: DaYunInputItem[];
  xiaoYunMap: Record<number, XiaoYunEntry>;
}): BaziDaiVanDetailResult {
  const { pillars, dayGan, birthYear, startYear, daYunList, xiaoYunMap } = params;
  const nowYear = new Date().getFullYear();

  const normalizedPillars = pillars.slice(0, 4).map((p) => ({
    gan: normalizeGan(p.gan),
    zhi: normalizeZhi(p.zhi),
    gIdx: getGanIdx(p.gan),
    zIdx: getZhiIdx(p.zhi),
  }));

  const natalGans = normalizedPillars.map((p) => p.gIdx);
  const natalZhis = normalizedPillars.map((p) => p.zIdx);
  const monthZhiIdx = natalZhis[1] ?? -1;
  const yearZhi = normalizedPillars[0]?.zhi || '';
  const dayZhi = normalizedPillars[2]?.zhi || '';

  const dayKvIndices = getKongWangIndices(natalGans[2] ?? -1, natalZhis[2] ?? -1);
  const natalNaYin = getNaYinInfo(natalGans[0] ?? -1, natalZhis[0] ?? -1);

  // 1. Bảng TKĐX, THĐH, Can Chi Đồng Trụ (Tầng 3), Nạp Âm & Không Vong (Tầng 4) cho 4 Trụ
  const pillarNames = ['Năm', 'Tháng', 'Ngày', 'Giờ'];
  const pillarRules: PillarRuleSummary[] = normalizedPillars.map((p, idx) => {
    const { tkdx, thdh } = getPillarTkdxThdh(p.gan, p.zhi);
    return {
      pillarLabel: pillarNames[idx],
      canChi: `${p.gan} ${p.zhi}`,
      tkdx,
      thdh,
      internalState: getPillarInternalState(p.gIdx, p.zIdx),
      naYin: getNaYinInfo(p.gIdx, p.zIdx, idx === 0 ? undefined : natalNaYin.element),
      isKongWang: idx !== 2 && p.zIdx >= 0 && dayKvIndices.includes(p.zIdx),
    };
  });

  // 2. Tóm tắt Nguyên Cục 4 Tầng & Cảnh báo Nguyên Cục
  const natalSummary = buildNatalFourLayerSummary(natalGans, natalZhis);
  const natalWarnings = buildNatalWarnings(natalGans, natalZhis);

  // 3. Xây dựng các Khối Đại Vận (Tiền Đại Vận nếu startYear > birthYear + 10 Đại Vận)
  const firstDyStartAge = daYunList[0]?.startAge;
  const ageShift =
    firstDyStartAge !== undefined ? firstDyStartAge - startYear : -birthYear;

  const rawBlockSpecs: {
    isPreDaiVan: boolean;
    gan: string;
    zhi: string;
    startYear: number;
    endYear: number;
    startAgeOverride?: number;
    startDateFormatted?: string;
  }[] = [];

  if (startYear > birthYear && normalizedPillars[1]) {
    rawBlockSpecs.push({
      isPreDaiVan: true,
      gan: normalizedPillars[1].gan,
      zhi: normalizedPillars[1].zhi,
      startYear: birthYear,
      endYear: startYear - 1,
    });
  }

  const maxDaYunCount = 10;
  daYunList.slice(0, maxDaYunCount).forEach((dy, idx) => {
    const bStart = startYear + idx * 10;
    rawBlockSpecs.push({
      isPreDaiVan: false,
      gan: normalizeGan(dy.gan),
      zhi: normalizeZhi(dy.zhi),
      startYear: bStart,
      endYear: bStart + 9,
      startAgeOverride: dy.startAge,
      startDateFormatted: dy.startDateFormatted,
    });
  });

  const blocks: DaiVanBlock[] = rawBlockSpecs.map((spec, blockIndex) => {
    const dvG = getGanIdx(spec.gan);
    const dvZ = getZhiIdx(spec.zhi);
    const thapThan = getFullThapThan(dayGan, spec.gan);
    const shenSha = getFullShenShaForZhi(dayGan, yearZhi, dayZhi, spec.zhi, true);
    const internalState = getPillarInternalState(dvG, dvZ);
    const isKongWang = dvZ >= 0 && dayKvIndices.includes(dvZ);
    const naYin = getNaYinInfo(dvG, dvZ, natalNaYin.element);

    const phucNgamPillars: string[] = [];
    const tkdxPillars: string[] = [];
    const thdhPillars: string[] = [];
    if (!spec.isPreDaiVan) {
      normalizedPillars.forEach((p, idx) => {
        if (dvG >= 0 && dvZ >= 0 && dvG === p.gIdx && dvZ === p.zIdx) {
          phucNgamPillars.push(`PHỤC NGÂM ${PILLAR_LABELS_UPPER[idx]}`);
        }
        if (isTkdx(dvG, dvZ, p.gIdx, p.zIdx)) {
          tkdxPillars.push(`TKĐX ${PILLAR_LABELS_UPPER[idx]}`);
        }
        if (isThdh(dvG, dvZ, p.gIdx, p.zIdx)) {
          thdhPillars.push(`THĐH ${PILLAR_LABELS_UPPER[idx]}`);
        }
      });
    }

    const dvIntObj = spec.isPreDaiVan
      ? { core: [], extra: [] }
      : computeDaiVanNatalInteractions(natalGans, natalZhis, monthZhiIdx, dvG, dvZ);

    const rows: DaiVanYearRow[] = [];
    for (let y = spec.startYear; y <= spec.endYear; y++) {
      const age = Math.max(0, y + ageShift);
      const isFirstOfBlock = y === spec.startYear;
      const ln = getYearCanChi(y);
      const lnG = getGanIdx(ln.gan);
      const lnZ = getZhiIdx(ln.zhi);

      const xy = xiaoYunMap[y];
      const tvGan = normalizeGan(xy?.g || '');
      const tvZhi = normalizeZhi(xy?.z || '');
      const tvG = getGanIdx(tvGan);
      const tvZ = getZhiIdx(tvZhi);

      // --- Cột Ghi chú Lưu Niên ---
      const lnTueVan = !spec.isPreDaiVan && lnG === dvG && lnZ === dvZ;
      const lnPhucNgamTargets: string[] = [];
      const lnTkdxTargets: string[] = [];
      const lnThdhTargets: string[] = [];
      let lnNatalTkdxCount = 0;

      normalizedPillars.forEach((p, idx) => {
        if (lnG >= 0 && lnZ >= 0 && lnG === p.gIdx && lnZ === p.zIdx) {
          lnPhucNgamTargets.push(PILLAR_KEYS[idx]);
        }
        if (isTkdx(lnG, lnZ, p.gIdx, p.zIdx)) {
          lnTkdxTargets.push(PILLAR_KEYS[idx]);
          lnNatalTkdxCount++;
        }
        if (isThdh(lnG, lnZ, p.gIdx, p.zIdx)) {
          lnThdhTargets.push(PILLAR_KEYS[idx]);
        }
      });

      if (lnG >= 0 && lnZ >= 0 && lnG === tvG && lnZ === tvZ) {
        lnPhucNgamTargets.push('tv');
      }
      if (!spec.isPreDaiVan && isTkdx(lnG, lnZ, dvG, dvZ)) {
        lnTkdxTargets.push('đv');
      }
      if (isTkdx(lnG, lnZ, tvG, tvZ)) {
        lnTkdxTargets.push('tv');
      }

      const lnCombos = findTriggeredCombos([...natalZhis, dvZ], lnZ);

      // --- Cột Ghi chú Tiểu Vận ---
      const tvTueVan = !spec.isPreDaiVan && tvG === dvG && tvZ === dvZ;
      const tvPhucNgamTargets: string[] = [];
      const tvTkdxTargets: string[] = [];
      const tvThdhTargets: string[] = [];

      normalizedPillars.forEach((p, idx) => {
        if (tvG >= 0 && tvZ >= 0 && tvG === p.gIdx && tvZ === p.zIdx) {
          tvPhucNgamTargets.push(PILLAR_KEYS[idx]);
        }
        if (isTkdx(tvG, tvZ, p.gIdx, p.zIdx)) {
          tvTkdxTargets.push(PILLAR_KEYS[idx]);
        }
        if (isThdh(tvG, tvZ, p.gIdx, p.zIdx)) {
          tvThdhTargets.push(PILLAR_KEYS[idx]);
        }
      });

      if (tvG >= 0 && tvZ >= 0 && tvG === lnG && tvZ === lnZ) {
        tvPhucNgamTargets.push('ln');
      }
      if (!spec.isPreDaiVan && isTkdx(tvG, tvZ, dvG, dvZ)) {
        tvTkdxTargets.push('đv');
      }

      const tvCombos = findTriggeredCombos([...natalZhis, dvZ], tvZ);

      const lnHasNonTvTkdx = lnTkdxTargets.some((t) => t !== 'tv');
      let lnSeverity: DaiVanYearRow['lnSeverity'] = 'none';
      if (lnTueVan || lnNatalTkdxCount >= 2) {
        lnSeverity = 'critical';
      } else if (lnHasNonTvTkdx || lnPhucNgamTargets.some((t) => t !== 'tv')) {
        lnSeverity = 'strong';
      } else if (lnThdhTargets.length > 0) {
        lnSeverity = 'good';
      } else if (lnTkdxTargets.length > 0 || lnPhucNgamTargets.length > 0) {
        lnSeverity = 'mild';
      }

      let tvSeverity: DaiVanYearRow['tvSeverity'] = 'none';
      if (tvTkdxTargets.length > 0 || tvPhucNgamTargets.length > 0) {
        tvSeverity = 'strong';
      } else if (tvThdhTargets.length > 0 || tvTueVan) {
        tvSeverity = 'good';
      }

      // --- Cột giữa: Hình - Xung - Khắc - Phá + Đầy đủ 4 Tầng Tử Bình ---
      const {
        text: interactionText,
        severity: interactionSeverity,
        fourLayers,
      } = computeYearInteractionsAndFourLayers({
        natalGans,
        natalZhis,
        monthZhiIdx,
        dayGan,
        yearZhi,
        dayZhi,
        natalNaYinElem: natalNaYin.element,
        kongWangIndices: dayKvIndices,
        isPreDaiVan: spec.isPreDaiVan,
        dvG,
        dvZ,
        lnG,
        lnZ,
        tvG,
        tvZ,
      });

      const isMajorEvent =
        lnSeverity === 'critical' ||
        lnSeverity === 'strong' ||
        lnPhucNgamTargets.length > 0 ||
        lnThdhTargets.length > 0 ||
        interactionSeverity === 'strong' ||
        tvPhucNgamTargets.length > 0 ||
        tvTkdxTargets.length > 0 ||
        tvThdhTargets.length > 0 ||
        tvTueVan ||
        lnCombos.length > 0 ||
        tvCombos.length > 0;

      rows.push({
        year: y,
        age,
        isFirstOfBlock,
        isCurrentYear: y === nowYear,
        lnGan: ln.gan,
        lnZhi: ln.zhi,
        lnCanChi: `${ln.gan} ${ln.zhi}`,
        tvGan,
        tvZhi,
        tvCanChi: `${tvGan} ${tvZhi}`.trim(),
        lnTueVan,
        lnPhucNgamTargets,
        lnTkdxTargets,
        lnThdhTargets,
        lnCombos,
        lnSeverity,
        interactionText,
        interactionSeverity,
        fourLayers,
        tvTueVan,
        tvPhucNgamTargets,
        tvTkdxTargets,
        tvThdhTargets,
        tvCombos,
        tvSeverity,
        isMajorEvent,
      });
    }

    return {
      blockIndex,
      isPreDaiVan: spec.isPreDaiVan,
      gan: spec.gan,
      zhi: spec.zhi,
      canChi: `${spec.gan} ${spec.zhi}`,
      thapThan,
      startYear: spec.startYear,
      endYear: spec.endYear,
      startAge: spec.startAgeOverride ?? Math.max(0, spec.startYear + ageShift),
      endAge:
        spec.startAgeOverride !== undefined
          ? spec.startAgeOverride + 9
          : Math.max(0, spec.endYear + ageShift),
      startDateFormatted: spec.startDateFormatted,
      shenSha,
      phucNgamPillars,
      tkdxPillars,
      thdhPillars,
      dvInteractions: dvIntObj.core,
      dvExtraRelations: dvIntObj.extra,
      internalState,
      isKongWang,
      naYin,
      rows,
    };
  });

  return {
    pillarRules,
    natalSummary,
    natalWarnings,
    blocks,
  };
}
