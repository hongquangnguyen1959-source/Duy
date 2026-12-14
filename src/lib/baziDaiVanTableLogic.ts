export interface BaziPillarInput {
  gan: string;
  zhi: string;
}

export interface DaYunInputItem {
  gan: string;
  zhi: string;
  startYear: number;
  startAge: number;
}

export interface XiaoYunEntry {
  g: string;
  z: string;
  age: number;
}

export interface PillarRuleSummary {
  pillarLabel: string; // Năm, Tháng, Ngày, Giờ
  canChi: string;
  tkdx: [string, string];
  thdh: string;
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
  lnTkdxTargets: string[];
  lnThdhTargets: string[];
  lnCombos: string[];
  lnSeverity: 'critical' | 'strong' | 'mild' | 'good' | 'none';
  // Cột Chi tiết Hình - Xung - Khắc - Phá
  interactionText: string;
  interactionSeverity: 'strong' | 'normal';
  // Cột Ghi chú Tiểu Vận
  tvTueVan: boolean;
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
  shenSha: string[];
  tkdxPillars: string[];
  thdhPillars: string[];
  dvInteractions: string[];
  rows: DaiVanYearRow[];
}

export interface BaziDaiVanDetailResult {
  pillarRules: PillarRuleSummary[];
  natalWarnings: string[];
  blocks: DaiVanBlock[];
}

const GANS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const ZHIS = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tị', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

const PILLAR_KEYS = ['năm', 'tháng', 'ngày', 'giờ'] as const;
const PILLAR_LABELS_UPPER = ['NĂM', 'THÁNG', 'NGÀY', 'GIỜ'] as const;

const LUC_HOP_MAP: Record<number, number> = {
  0: 1, 1: 0,   // Tý - Sửu
  2: 11, 11: 2, // Dần - Hợi
  3: 10, 10: 3, // Mão - Tuất
  4: 9, 9: 4,   // Thìn - Dậu
  5: 8, 8: 5,   // Tị - Thân
  6: 7, 7: 6,   // Ngọ - Mùi
};

const SELF_PUNISH_ZHIS = new Set([4, 6, 9, 11]); // Thìn, Ngọ, Dậu, Hợi

const TAM_HOP_GROUPS: { indices: [number, number, number]; label: string }[] = [
  { indices: [2, 6, 10], label: '*dần ngọ tuất' },
  { indices: [8, 0, 4], label: '*thân tý thìn' },
  { indices: [5, 9, 1], label: '*tị dậu sửu' },
  { indices: [11, 3, 7], label: '*hợi mão mùi' },
];

const TAM_HOI_GROUPS: { indices: [number, number, number]; label: string }[] = [
  { indices: [2, 3, 4], label: '#dần mão thìn' },
  { indices: [5, 6, 7], label: '#tị ngọ mùi' },
  { indices: [8, 9, 10], label: '#thân dậu tuất' },
  { indices: [11, 0, 1], label: '#hợi tý sửu' },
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

function lowerGan(idx: number): string {
  return GANS[idx].toLowerCase();
}

function lowerZhi(idx: number): string {
  return ZHIS[idx].toLowerCase();
}

function formatCountToken(count: number, word: string): string {
  return count > 1 ? `${count}${word}` : word;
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

// Kiểm tra 2 trụ có Thiên Khắc Địa Xung (TKĐX) hay không:
// Chi đối xung (+6) và Can đồng cực tương khắc (+4 hoặc +6)
function isTkdx(g1: number, z1: number, g2: number, z2: number): boolean {
  if (g1 < 0 || z1 < 0 || g2 < 0 || z2 < 0) return false;
  if (mod12(z1 - z2) !== 6) return false;
  const gDiff = mod10(g1 - g2);
  return gDiff === 4 || gDiff === 6;
}

// Kiểm tra 2 trụ có Thiên Hợp Địa Hợp (THĐH) hay không:
// Can ngũ hợp (+5) và Chi lục hợp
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

// Thần Sát nổi bật của một Chi Đại Vận (theo chuẩn Tử Bình cổ điển & PDF mẫu)
function getDaiVanShenSha(dayGan: string, yearZhi: string, dayZhi: string, dvZhi: string): string[] {
  const res: string[] = [];
  const dGan = normalizeGan(dayGan);
  const yZ = normalizeZhi(yearZhi);
  const dZ = normalizeZhi(dayZhi);
  const z = normalizeZhi(dvZhi);

  // 1. Thiên Ất Quý Nhân (theo Nhật Can)
  const thienAtMap: Record<string, string[]> = {
    Giáp: ['Sửu', 'Mùi'],
    Mậu: ['Sửu', 'Mùi'],
    Canh: ['Sửu', 'Mùi'],
    Ất: ['Tý', 'Thân'],
    Kỷ: ['Tý', 'Thân'],
    Bính: ['Hợi', 'Dậu'],
    Đinh: ['Hợi', 'Dậu'],
    Tân: ['Dần', 'Ngọ'],
    Nhâm: ['Mão', 'Tị'],
    Quý: ['Mão', 'Tị'],
  };
  if (thienAtMap[dGan]?.includes(z)) {
    res.push('THIÊN ẤT');
  }

  // 2. Lộc Thần (theo Nhật Can)
  const locMap: Record<string, string> = {
    Giáp: 'Dần', Ất: 'Mão', Bính: 'Tị', Đinh: 'Ngọ', Mậu: 'Tị',
    Kỷ: 'Ngọ', Canh: 'Thân', Tân: 'Dậu', Nhâm: 'Hợi', Quý: 'Tý',
  };
  if (locMap[dGan] === z) {
    res.push('LỘC THẦN');
  }

  // 3. Đào Hoa (tra theo Nhật Chi chuẩn Tử Bình: Hợi Mão Mùi -> Tý, Dần Ngọ Tuất -> Mão, Tị Dậu Sửu -> Ngọ, Thân Tý Thìn -> Dậu)
  const getDaoHoa = (baseZ: string) => {
    if (['Hợi', 'Mão', 'Mùi'].includes(baseZ)) return 'Tý';
    if (['Dần', 'Ngọ', 'Tuất'].includes(baseZ)) return 'Mão';
    if (['Tị', 'Dậu', 'Sửu'].includes(baseZ)) return 'Ngọ';
    if (['Thân', 'Tý', 'Thìn'].includes(baseZ)) return 'Dậu';
    return '';
  };
  if (getDaoHoa(dZ) === z) {
    res.push('ĐÀO HOA');
  }

  // 4. Trạch Mã / Dịch Mã (tra theo Nhật Chi: Hợi Mão Mùi -> Tị, Dần Ngọ Tuất -> Thân, Tị Dậu Sửu -> Hợi, Thân Tý Thìn -> Dần)
  const getDichMa = (baseZ: string) => {
    if (['Hợi', 'Mão', 'Mùi'].includes(baseZ)) return 'Tị';
    if (['Dần', 'Ngọ', 'Tuất'].includes(baseZ)) return 'Thân';
    if (['Tị', 'Dậu', 'Sửu'].includes(baseZ)) return 'Hợi';
    if (['Thân', 'Tý', 'Thìn'].includes(baseZ)) return 'Dần';
    return '';
  };
  if (getDichMa(dZ) === z) {
    res.push('TRẠCH MÃ');
  }
  void yZ;

  // 5. Văn Xương (theo Nhật Can)
  const vanXuongMap: Record<string, string> = {
    Giáp: 'Tị', Ất: 'Ngọ', Bính: 'Thân', Đinh: 'Dậu', Mậu: 'Thân',
    Kỷ: 'Dậu', Canh: 'Hợi', Tân: 'Tý', Nhâm: 'Dần', Quý: 'Mão',
  };
  if (vanXuongMap[dGan] === z) {
    res.push('VĂN XƯƠNG');
  }

  return res;
}

// Tính Can Chi của một năm Dương lịch chuẩn (1984 = Giáp Tý)
export function getYearCanChi(year: number): { gan: string; zhi: string } {
  const gIdx = mod10(year - 4);
  const zIdx = mod12(year - 4);
  return { gan: GANS[gIdx], zhi: ZHIS[zIdx] };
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

// Tính tương tác Hình / Xung / Phá giữa Đại Vận (dvG, dvZ) với 4 trụ Nguyên Cục (để hiển thị trong cột Đại Vận)
function computeDaiVanNatalInteractions(
  natalGans: number[],
  natalZhis: number[],
  dvG: number,
  dvZ: number
): string[] {
  const lines: string[] = [];
  if (dvG < 0 || dvZ < 0) return lines;

  const allZhis = [...natalZhis, dvZ];
  const allGans = [...natalGans, dvG];

  const countZhi = (z: number) => allZhis.filter((x) => x === z).length;
  const countGan = (g: number) => allGans.filter((x) => x === g).length;

  // 1. Tự hình Đại Vận với Nguyên Cục
  if (SELF_PUNISH_ZHIS.has(dvZ)) {
    const c = countZhi(dvZ);
    if (c >= 2) {
      lines.push(c === 2 ? `HÌNH ${ZHIS[dvZ].toUpperCase()}` : `${c - 1}H ${ZHIS[dvZ].toUpperCase()}`);
    }
  }

  // 2. Tam hình với Nguyên Cục
  const zSet = new Set(allZhis);
  if ([2, 5, 8].includes(dvZ) && [2, 5, 8].every((x) => zSet.has(x))) {
    lines.push('3H DẦN TỊ THÂN');
  }
  if ([1, 10, 7].includes(dvZ) && [1, 10, 7].every((x) => zSet.has(x))) {
    lines.push('3H SỬU TUẤT MÙI');
  }

  // 3. Lục xung Đại Vận với Nguyên Cục
  const oppZ = mod12(dvZ + 6);
  const oppZCount = natalZhis.filter((x) => x === oppZ).length;
  if (oppZCount > 0) {
    const dvZCount = countZhi(dvZ);
    const leftStr = dvZCount > 1 ? `${dvZCount} ${ZHIS[dvZ].toUpperCase()}` : ZHIS[dvZ].toUpperCase();
    const rightStr = oppZCount > 1 ? `${oppZCount} ${ZHIS[oppZ].toUpperCase()}` : ZHIS[oppZ].toUpperCase();
    lines.push(`${leftStr} XUNG ${rightStr}`);
  }

  // 4. Hình 2 ngôi thực chiến (Tý-Mão vô lễ hình, Tị-Thân hình hợp)
  const twoPunishPairs: [number, number][] = [
    [0, 3], [5, 8],
  ];
  for (const [a, b] of twoPunishPairs) {
    if (dvZ === a && natalZhis.includes(b)) {
      lines.push(`${ZHIS[a].toUpperCase()} HÌNH ${ZHIS[b].toUpperCase()}`);
    } else if (dvZ === b && natalZhis.includes(a)) {
      lines.push(`${ZHIS[b].toUpperCase()} HÌNH ${ZHIS[a].toUpperCase()}`);
    }
  }

  // 5. Thiên Can Đại Vận Khắc / Phá / Xung với 4 trụ Nguyên Cục
  const dvGCount = countGan(dvG);
  const targetPha = mod10(dvG + 4); // dvG khắc targetPha -> PHÁ
  const targetXung = mod10(dvG + 6); // targetXung khắc dvG -> XUNG

  const natXungCount = natalGans.filter((x) => x === targetXung).length;
  if (natXungCount > 0) {
    const leftStr = dvGCount > 1 ? `${dvGCount} ${GANS[dvG].toUpperCase()}` : GANS[dvG].toUpperCase();
    const rightStr = natXungCount > 1 ? `${natXungCount} ${GANS[targetXung].toUpperCase()}` : GANS[targetXung].toUpperCase();
    lines.push(`${leftStr} XUNG ${rightStr}`);
  }

  const natPhaCount = natalGans.filter((x) => x === targetPha).length;
  if (natPhaCount > 0) {
    const leftStr = dvGCount > 1 ? `${dvGCount} ${GANS[dvG].toUpperCase()}` : GANS[dvG].toUpperCase();
    const rightStr = natPhaCount > 1 ? `${natPhaCount} ${GANS[targetPha].toUpperCase()}` : GANS[targetPha].toUpperCase();
    lines.push(`${leftStr} PHÁ ${rightStr}`);
  }

  return lines;
}

// Tính chuỗi chi tiết Hình - Xung - Khắc - Phá trong 1 năm (7 trụ: 4 gốc + ĐV + LN + TV)
// Chỉ hiển thị các quan hệ có Lưu Niên hoặc Tiểu Vận trực tiếp tham gia/kích hoạt
function computeYearInteractions(
  natalGans: number[],
  natalZhis: number[],
  dvG: number,
  dvZ: number,
  lnG: number,
  lnZ: number,
  tvG: number,
  tvZ: number
): { text: string; severity: 'strong' | 'normal' } {
  const allZhis = [...natalZhis, dvZ, lnZ, tvZ].filter((x) => x >= 0);
  const allGans = [...natalGans, dvG, lnG, tvG].filter((x) => x >= 0);

  const zhiCount = (z: number) => allZhis.filter((x) => x === z).length;
  const ganCount = (g: number) => allGans.filter((x) => x === g).length;

  const activeZhis = new Set([lnZ, tvZ]);
  const activeGans = new Set([lnG, tvG]);

  const parts: string[] = [];
  let isStrong = false;

  // --- 1. TỰ HÌNH (Thìn, Ngọ, Dậu, Hợi) ---
  // Kích hoạt khi chi tự hình xuất hiện ở LN/TV (count >= 2), HOẶC khi nguyên cục+ĐV có >= 3 chi tự hình và gặp chi đối xung ở LN/TV
  const selfPunishChecked = new Set<number>();
  for (const sz of [11, 6, 4, 9]) { // Hợi, Ngọ, Thìn, Dậu
    const c = zhiCount(sz);
    if (c < 2) continue;
    const oppSz = mod12(sz + 6);
    const triggeredBySelf = activeZhis.has(sz);
    const triggeredByOpp = c >= 3 && activeZhis.has(oppSz);
    if (triggeredBySelf || triggeredByOpp) {
      selfPunishChecked.add(sz);
      if (c === 2) {
        parts.push(`H ${lowerZhi(sz)}`);
      } else {
        parts.push(`${c - 1}H ${lowerZhi(sz)}`);
        isStrong = true;
      }
    }
  }

  // --- 2. LỤC XUNG ĐỊA CHI ---
  const clashPairsDone = new Set<string>();
  const addZhiClash = (zA: number, zB: number) => {
    const key = [Math.min(zA, zB), Math.max(zA, zB)].join('-');
    if (clashPairsDone.has(key)) return;
    const cA = zhiCount(zA);
    const cB = zhiCount(zB);
    if (cA === 0 || cB === 0) return;
    clashPairsDone.add(key);
    parts.push(`${formatCountToken(cA, lowerZhi(zA))} X ${formatCountToken(cB, lowerZhi(zB))}`);
    if (cA >= 3 || cB >= 3) {
      isStrong = true;
    }
  };

  // Ưu tiên chi Lưu Niên đứng trước, rồi Tiểu Vận
  if (lnZ >= 0) {
    const oppLn = mod12(lnZ + 6);
    if (zhiCount(oppLn) > 0) {
      addZhiClash(lnZ, oppLn);
    }
  }
  if (tvZ >= 0) {
    const oppTv = mod12(tvZ + 6);
    if (zhiCount(oppTv) > 0) {
      addZhiClash(tvZ, oppTv);
    }
  }

  // --- 3. TAM HÌNH (Dần-Tị-Thân & Sửu-Tuất-Mùi) & TƯƠNG HÌNH 2 NGÔI ---
  const zSet = new Set(allZhis);
  // Tam Hình Vô Ân: Dần(2) - Tị(5) - Thân(8)
  if (
    [2, 5, 8].every((x) => zSet.has(x)) &&
    [2, 5, 8].some((x) => activeZhis.has(x))
  ) {
    parts.push('3H dần tị thân');
    isStrong = true;
  }
  // Tam Hình Ỷ Thế: Sửu(1) - Tuất(10) - Mùi(7)
  if (
    [1, 10, 7].every((x) => zSet.has(x)) &&
    [1, 10, 7].some((x) => activeZhis.has(x))
  ) {
    parts.push('3H sửu tuất mùi');
    isStrong = true;
  }

  // Tương Hình 2 ngôi thực chiến (Tý-Mão vô lễ hình, Tị-Thân hình hợp)
  const twoPunish: [number, number][] = [
    [0, 3],   // Tý H Mão
    [5, 8],   // Tị H Thân
  ];
  for (const [a, b] of twoPunish) {
    if (zSet.has(a) && zSet.has(b) && (activeZhis.has(a) || activeZhis.has(b))) {
      // Sắp xếp chi xuất hiện ở LN/TV đứng trước
      const first = activeZhis.has(a) ? a : b;
      const second = first === a ? b : a;
      parts.push(`${lowerZhi(first)} H ${lowerZhi(second)}`);
    }
  }

  // --- 4. THIÊN CAN KHẮC (phá) & XUNG (X) ---
  // Xét các cặp Can đồng cực (cách nhau 4 hoặc 6 bước trên vòng 10 Can) có mặt trong 7 trụ và có LN hoặc TV tham gia
  const ganPairsDone = new Set<string>();
  const addGanRelation = (sourceG: number, targetG: number) => {
    const key = [Math.min(sourceG, targetG), Math.max(sourceG, targetG)].join('-');
    if (ganPairsDone.has(key)) return;
    const cSrc = ganCount(sourceG);
    const cTgt = ganCount(targetG);
    if (cSrc === 0 || cTgt === 0) return;
    ganPairsDone.add(key);

    const diff = mod10(targetG - sourceG);
    const verb = diff === 4 ? 'phá' : 'X'; // source khắc target -> phá; source bị target khắc -> X
    parts.push(`${formatCountToken(cSrc, lowerGan(sourceG))} ${verb} ${formatCountToken(cTgt, lowerGan(targetG))}`);
    if (cSrc >= 3 || cTgt >= 3) {
      isStrong = true;
    }
  };

  // Thứ tự duyệt giống PDF:
  // Nếu Tiểu Vận trùng Can Nguyên cục gây kích hoạt (vd 2kỷ X ất), hoặc Lưu Niên khắc/xung, duyệt theo thứ tự tự nhiên:
  // Ưu tiên: (1) Can LN phá/X với các Can hiện diện, (2) Can TV phá/X với các Can hiện diện
  const checkGanInteractions = (g: number) => {
    if (g < 0) return;
    const phaTarget = mod10(g + 4);
    const xungTarget = mod10(g + 6);
    if (ganCount(phaTarget) > 0) addGanRelation(g, phaTarget);
    if (ganCount(xungTarget) > 0) addGanRelation(g, xungTarget);
  };

  checkGanInteractions(lnG);
  checkGanInteractions(tvG);

  // Kiểm tra thêm trường hợp 1 Can trong 4 trụ gốc bị nhân đôi do activeGans (đã phủ bởi checkGanInteractions ở trên)
  void activeGans;
  void selfPunishChecked;

  return {
    text: parts.join(', '),
    severity: isStrong ? 'strong' : 'normal',
  };
}

// Tạo các câu cảnh báo nguyên cục giống phần cuối PDF 1
function buildNatalWarnings(natalGans: number[], natalZhis: number[]): string[] {
  const warnings: string[] = [];

  // 1. Chi xuất hiện >= 3 lần (hoặc >= 2 lần thuộc Tự Hình)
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

  // 2. Chi xung nhau ngay trong Tứ Trụ
  const seenZClash = new Set<string>();
  for (let i = 0; i < natalZhis.length; i++) {
    for (let j = i + 1; j < natalZhis.length; j++) {
      const a = natalZhis[i];
      const b = natalZhis[j];
      if (a >= 0 && b >= 0 && mod12(a - b) === 6) {
        const key = [Math.min(a, b), Math.max(a, b)].join('-');
        if (!seenZClash.has(key)) {
          seenZClash.add(key);
          warnings.push(
            `Tứ trụ có ${ZHIS[a]} - ${ZHIS[b]} xung, khi nào gặp đại vận, lưu niên (năm) ${ZHIS[a]}, ${ZHIS[b]} thì lưu ý năm, tháng, ngày, giờ ${ZHIS[a]} - ${ZHIS[b]}.`
          );
        }
      }
    }
  }

  // 3. Can xung / khắc đồng cực ngay trong Tứ Trụ
  const seenGClash = new Set<string>();
  for (let i = 0; i < natalGans.length; i++) {
    for (let j = i + 1; j < natalGans.length; j++) {
      const a = natalGans[i];
      const b = natalGans[j];
      if (a >= 0 && b >= 0) {
        const d = mod10(a - b);
        if (d === 4 || d === 6) {
          const key = [Math.min(a, b), Math.max(a, b)].join('-');
          if (!seenGClash.has(key)) {
            seenGClash.add(key);
            // Xếp Can khắc đứng trước (vd Ất Kỷ xung)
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
  const yearZhi = normalizedPillars[0]?.zhi || '';
  const dayZhi = normalizedPillars[2]?.zhi || '';

  // 1. Bảng TKĐX & THĐH cho 4 Trụ
  const pillarNames = ['Năm', 'Tháng', 'Ngày', 'Giờ'];
  const pillarRules: PillarRuleSummary[] = normalizedPillars.map((p, idx) => {
    const { tkdx, thdh } = getPillarTkdxThdh(p.gan, p.zhi);
    return {
      pillarLabel: pillarNames[idx],
      canChi: `${p.gan} ${p.zhi}`,
      tkdx,
      thdh,
    };
  });

  // 2. Cảnh báo Nguyên cục
  const natalWarnings = buildNatalWarnings(natalGans, natalZhis);

  // 3. Xây dựng các Khối Đại Vận (gồm Tiền Đại Vận nếu startYear > birthYear + 9 Đại Vận tiếp theo)
  const rawBlockSpecs: {
    isPreDaiVan: boolean;
    gan: string;
    zhi: string;
    startYear: number;
    endYear: number;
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

  const maxDaYunCount = 9;
  daYunList.slice(0, maxDaYunCount).forEach((dy, idx) => {
    const bStart = startYear + idx * 10;
    rawBlockSpecs.push({
      isPreDaiVan: false,
      gan: normalizeGan(dy.gan),
      zhi: normalizeZhi(dy.zhi),
      startYear: bStart,
      endYear: bStart + 9,
    });
  });

  const blocks: DaiVanBlock[] = rawBlockSpecs.map((spec, blockIndex) => {
    const dvG = getGanIdx(spec.gan);
    const dvZ = getZhiIdx(spec.zhi);
    const thapThan = getFullThapThan(dayGan, spec.gan);
    const shenSha = spec.isPreDaiVan
      ? []
      : getDaiVanShenSha(dayGan, yearZhi, dayZhi, spec.zhi);

    const tkdxPillars: string[] = [];
    const thdhPillars: string[] = [];
    if (!spec.isPreDaiVan) {
      normalizedPillars.forEach((p, idx) => {
        if (isTkdx(dvG, dvZ, p.gIdx, p.zIdx)) {
          tkdxPillars.push(`TKĐX ${PILLAR_LABELS_UPPER[idx]}`);
        }
        if (isThdh(dvG, dvZ, p.gIdx, p.zIdx)) {
          thdhPillars.push(`THĐH ${PILLAR_LABELS_UPPER[idx]}`);
        }
      });
    }

    const dvInteractions = spec.isPreDaiVan
      ? []
      : computeDaiVanNatalInteractions(natalGans, natalZhis, dvG, dvZ);

    const rows: DaiVanYearRow[] = [];
    for (let y = spec.startYear; y <= spec.endYear; y++) {
      const age = y - birthYear + 1;
      const isFirstOfBlock = y === spec.startYear;
      const ln = getYearCanChi(y);
      const lnG = getGanIdx(ln.gan);
      const lnZ = getZhiIdx(ln.zhi);

      const xy = xiaoYunMap[y];
      const tvGan = normalizeGan(xy?.g || '');
      const tvZhi = normalizeZhi(xy?.z || '');
      const tvG = getGanIdx(tvGan);
      const tvZ = getZhiIdx(tvZhi);

      // --- Kiểm tra cột Ghi chú (Lưu Niên) ---
      const lnTueVan = !spec.isPreDaiVan && lnG === dvG && lnZ === dvZ;
      const lnTkdxTargets: string[] = [];
      const lnThdhTargets: string[] = [];
      let lnNatalTkdxCount = 0;

      normalizedPillars.forEach((p, idx) => {
        if (isTkdx(lnG, lnZ, p.gIdx, p.zIdx)) {
          lnTkdxTargets.push(PILLAR_KEYS[idx]);
          lnNatalTkdxCount++;
        }
        if (isThdh(lnG, lnZ, p.gIdx, p.zIdx)) {
          lnThdhTargets.push(PILLAR_KEYS[idx]);
        }
      });

      if (!spec.isPreDaiVan && isTkdx(lnG, lnZ, dvG, dvZ)) {
        lnTkdxTargets.push('đv');
      }
      if (isTkdx(lnG, lnZ, tvG, tvZ)) {
        lnTkdxTargets.push('tv');
      }

      // Tam hợp / Tam hội cho Lưu Niên (xét 4 trụ gốc + ĐV + LN)
      const lnCombos = findTriggeredCombos([...natalZhis, dvZ], lnZ);

      // --- Kiểm tra cột Ghi chú Tiểu Vận ---
      const tvTueVan = !spec.isPreDaiVan && tvG === dvG && tvZ === dvZ;
      const tvTkdxTargets: string[] = [];
      const tvThdhTargets: string[] = [];
      let tvNatalTkdxCount = 0;

      normalizedPillars.forEach((p, idx) => {
        if (isTkdx(tvG, tvZ, p.gIdx, p.zIdx)) {
          tvTkdxTargets.push(PILLAR_KEYS[idx]);
          tvNatalTkdxCount++;
        }
        if (isThdh(tvG, tvZ, p.gIdx, p.zIdx)) {
          tvThdhTargets.push(PILLAR_KEYS[idx]);
        }
      });

      if (!spec.isPreDaiVan && isTkdx(tvG, tvZ, dvG, dvZ)) {
        tvTkdxTargets.push('đv');
      }

      // Tam hợp / Tam hội cho Tiểu Vận (xét 4 trụ gốc + ĐV + TV)
      const tvCombos = findTriggeredCombos([...natalZhis, dvZ], tvZ);

      // --- Đánh giá mức độ màu sắc cột Ghi chú LN ---
      const lnHasNonTvTkdx = lnTkdxTargets.some((t) => t !== 'tv');
      let lnSeverity: DaiVanYearRow['lnSeverity'] = 'none';
      if (lnTueVan || lnNatalTkdxCount >= 2) {
        lnSeverity = 'critical';
      } else if (lnHasNonTvTkdx) {
        lnSeverity = 'strong';
      } else if (lnThdhTargets.length > 0) {
        lnSeverity = 'good';
      } else if (lnTkdxTargets.length > 0) {
        lnSeverity = 'mild';
      }
      void tvNatalTkdxCount;

      // --- Đánh giá mức độ màu sắc cột Ghi chú TV ---
      let tvSeverity: DaiVanYearRow['tvSeverity'] = 'none';
      if (tvTkdxTargets.length > 0) {
        tvSeverity = 'strong';
      } else if (tvThdhTargets.length > 0 || tvTueVan) {
        tvSeverity = 'good';
      }

      // --- Cột giữa: Chi tiết Hình - Xung - Khắc - Phá ---
      const { text: interactionText, severity: interactionSeverity } = computeYearInteractions(
        natalGans,
        natalZhis,
        dvG,
        dvZ,
        lnG,
        lnZ,
        tvG,
        tvZ
      );

      const isMajorEvent =
        lnSeverity === 'critical' ||
        lnSeverity === 'strong' ||
        lnThdhTargets.length > 0 ||
        interactionSeverity === 'strong' ||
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
        lnTkdxTargets,
        lnThdhTargets,
        lnCombos,
        lnSeverity,
        interactionText,
        interactionSeverity,
        tvTueVan,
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
      startAge: spec.startYear - birthYear + 1,
      endAge: spec.endYear - birthYear + 1,
      shenSha,
      tkdxPillars,
      thdhPillars,
      dvInteractions,
      rows,
    };
  });

  return {
    pillarRules,
    natalWarnings,
    blocks,
  };
}
