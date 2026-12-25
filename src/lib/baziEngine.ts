// Extracted verbatim from Thayquang Tứ Trụ (Bát Tự) engine
import { Solar } from "lunar-javascript";
export const GANS = [
  "Giáp",
  "Ất",
  "Bính",
  "Đinh",
  "Mậu",
  "Kỷ",
  "Canh",
  "Tân",
  "Nhâm",
  "Quý",
];
export const ZHIS = [
  "Tý",
  "Sửu",
  "Dần",
  "Mão",
  "Thìn",
  "Tỵ",
  "Ngọ",
  "Mùi",
  "Thân",
  "Dậu",
  "Tuất",
  "Hợi",
];

export const GAN_INFO: Record<string, { element: string; polarity: "Yang" | "Yin" }> =
  {
    Giáp: { element: "Mộc", polarity: "Yang" },
    Ất: { element: "Mộc", polarity: "Yin" },
    Bính: { element: "Hỏa", polarity: "Yang" },
    Đinh: { element: "Hỏa", polarity: "Yin" },
    Mậu: { element: "Thổ", polarity: "Yang" },
    Kỷ: { element: "Thổ", polarity: "Yin" },
    Canh: { element: "Kim", polarity: "Yang" },
    Tân: { element: "Kim", polarity: "Yin" },
    Nhâm: { element: "Thủy", polarity: "Yang" },
    Quý: { element: "Thủy", polarity: "Yin" },
  };

export const ZHI_INFO: Record<string, { element: string; polarity: "Yang" | "Yin" }> =
  {
    Tý: { element: "Thủy", polarity: "Yang" },
    Sửu: { element: "Thổ", polarity: "Yin" },
    Dần: { element: "Mộc", polarity: "Yang" },
    Mão: { element: "Mộc", polarity: "Yin" },
    Thìn: { element: "Thổ", polarity: "Yang" },
    Tỵ: { element: "Hỏa", polarity: "Yin" },
    Ngọ: { element: "Hỏa", polarity: "Yang" },
    Mùi: { element: "Thổ", polarity: "Yin" },
    Thân: { element: "Kim", polarity: "Yang" },
    Dậu: { element: "Kim", polarity: "Yin" },
    Tuất: { element: "Thổ", polarity: "Yang" },
    Hợi: { element: "Thủy", polarity: "Yin" },
  };

export const TANG_DON: Record<string, string[]> = {
  Tý: ["Quý"],
  Sửu: ["Kỷ", "Quý", "Tân"],
  Dần: ["Giáp", "Bính", "Mậu"],
  Mão: ["Ất"],
  Thìn: ["Mậu", "Ất", "Quý"],
  Tỵ: ["Bính", "Canh", "Mậu"],
  Ngọ: ["Đinh", "Kỷ"],
  Mùi: ["Kỷ", "Đinh", "Ất"],
  Thân: ["Canh", "Nhâm", "Mậu"],
  Dậu: ["Tân"],
  Tuất: ["Mậu", "Tân", "Đinh"],
  Hợi: ["Nhâm", "Giáp"],
};

export const TRUONG_SINH_STAGES = [
  "Trường sinh",
  "Mộc dục",
  "Quan đới",
  "Lâm quan",
  "Đế vượng",
  "Suy",
  "Bệnh",
  "Tử",
  "Mộ",
  "Tuyệt",
  "Thai",
  "Dưỡng",
];

export const TRUONG_SINH_START: Record<
  string,
  { startZhi: string; direction: 1 | -1 }
> = {
  Giáp: { startZhi: "Hợi", direction: 1 },
  Bính: { startZhi: "Dần", direction: 1 },
  Mậu: { startZhi: "Dần", direction: 1 },
  Canh: { startZhi: "Tỵ", direction: 1 },
  Nhâm: { startZhi: "Thân", direction: 1 },
  Ất: { startZhi: "Ngọ", direction: -1 },
  Đinh: { startZhi: "Dậu", direction: -1 },
  Kỷ: { startZhi: "Dậu", direction: -1 },
  Tân: { startZhi: "Tý", direction: -1 },
  Quý: { startZhi: "Mão", direction: -1 },
};

export function normalizeBaziZhi(zhi: string): string {
  return zhi === "Tị" ? "Tỵ" : zhi;
}

export function getTruongSinh(gan: string, zhi: string) {
  const config = TRUONG_SINH_START[gan];
  if (!config) return "";
  const normZhi = normalizeBaziZhi(zhi);
  const startIndex = ZHIS.indexOf(config.startZhi);
  const targetIndex = ZHIS.indexOf(normZhi);
  if (startIndex < 0 || targetIndex < 0) return "";
  let steps = (targetIndex - startIndex + 12) % 12;
  if (config.direction === -1) {
    steps = (startIndex - targetIndex + 12) % 12;
  }
  return TRUONG_SINH_STAGES[steps];
}

export function getThapThan(dayGan: string, targetGan: string) {
  const dayInfo = GAN_INFO[dayGan];
  const targetInfo = GAN_INFO[targetGan];
  if (!dayInfo || !targetInfo) return "";

  const elements = ["Mộc", "Hỏa", "Thổ", "Kim", "Thủy"];
  const dayElemIdx = elements.indexOf(dayInfo.element);
  const targetElemIdx = elements.indexOf(targetInfo.element);
  const diff = (targetElemIdx - dayElemIdx + 5) % 5;

  // Âm gặp Âm, Dương gặp Dương (Cùng dấu) => Tỷ, Thực, T.Tài, Sát, Kiêu
  // Âm gặp Dương, Dương gặp Âm (Khác dấu) => Kiếp, Thương, C.Tài, Quan, Ấn
  const samePolarity = dayInfo.polarity === targetInfo.polarity;

  if (diff === 0) return samePolarity ? "Tỷ" : "Kiếp";
  if (diff === 1) return samePolarity ? "Thực" : "Thương";
  if (diff === 2) return samePolarity ? "T.Tài" : "C.Tài";
  if (diff === 3) return samePolarity ? "Sát" : "Quan";
  if (diff === 4) return samePolarity ? "Kiêu" : "Ấn";

  return "";
}

export const ZHI_XUNG: Record<string, string> = {
  Tý: "Ngọ",
  Ngọ: "Tý",
  Sửu: "Mùi",
  Mùi: "Sửu",
  Dần: "Thân",
  Thân: "Dần",
  Mão: "Dậu",
  Dậu: "Mão",
  Thìn: "Tuất",
  Tuất: "Thìn",
  Tỵ: "Hợi",
  Hợi: "Tỵ",
};

export const ZHI_HOP: Record<string, string> = {
  Tý: "Sửu",
  Sửu: "Tý",
  Dần: "Hợi",
  Hợi: "Dần",
  Mão: "Tuất",
  Tuất: "Mão",
  Thìn: "Dậu",
  Dậu: "Thìn",
  Tỵ: "Thân",
  Thân: "Tỵ",
  Ngọ: "Mùi",
  Mùi: "Ngọ",
};

export const GAN_HOP: Record<string, string> = {
  Giáp: "Kỷ",
  Kỷ: "Giáp",
  Ất: "Canh",
  Canh: "Ất",
  Bính: "Tân",
  Tân: "Bính",
  Đinh: "Nhâm",
  Nhâm: "Đinh",
  Mậu: "Quý",
  Quý: "Mậu",
};

export const ELEMENT_KHAC: Record<string, string> = {
  Mộc: "Thổ",
  Thổ: "Thủy",
  Thủy: "Hỏa",
  Hỏa: "Kim",
  Kim: "Mộc",
};

export function isThienKhacDiaXung(g1: string, z1: string, g2: string, z2: string) {
  const nz1 = normalizeBaziZhi(z1);
  const nz2 = normalizeBaziZhi(z2);
  if (ZHI_XUNG[nz1] !== nz2) return false;
  const info1 = GAN_INFO[g1];
  const info2 = GAN_INFO[g2];
  if (!info1 || !info2) return false;
  if (info1.polarity !== info2.polarity) return false;
  return ELEMENT_KHAC[info1.element] === info2.element || ELEMENT_KHAC[info2.element] === info1.element;
}

export function isThienHopDiaHop(g1: string, z1: string, g2: string, z2: string) {
  const nz1 = normalizeBaziZhi(z1);
  const nz2 = normalizeBaziZhi(z2);
  return GAN_HOP[g1] === g2 && ZHI_HOP[nz1] === nz2;
}

export function getInteractionBgClass(gan: string, zhi: string, pillars: any[]) {
  const isTKDX = pillars.some((p) =>
    isThienKhacDiaXung(gan, zhi, p.gan, p.zhi),
  );
  const isTHDH = pillars.some((p) => isThienHopDiaHop(gan, zhi, p.gan, p.zhi));
  if (isTKDX) return "bg-[#FADBD8]"; // Soft Red for Clash
  if (isTHDH) return "bg-[#D1F2EB]"; // Soft Green for Harmony
  return "";
}

export function getInteractionTextClass(gan: string, zhi: string, pillars: any[]) {
  const isTKDX = pillars.some((p) =>
    isThienKhacDiaXung(gan, zhi, p.gan, p.zhi),
  );
  const isTHDH = pillars.some((p) => isThienHopDiaHop(gan, zhi, p.gan, p.zhi));
  if (isTKDX || isTHDH) return "text-slate-900 font-bold";
  return "text-slate-500 font-medium";
}

export function getThapThanClass(dayElement: string, targetElement: string) {
  if (!dayElement || !targetElement) return "";
  const elements = ["Mộc", "Hỏa", "Thổ", "Kim", "Thủy"];
  const dayIdx = elements.indexOf(dayElement);
  const targetIdx = elements.indexOf(targetElement);
  const diff = (targetIdx - dayIdx + 5) % 5;

  switch (diff) {
    case 0:
      return "Tỷ Kiếp";
    case 1:
      return "Thực Thương";
    case 2:
      return "Tài Tinh";
    case 3:
      return "Quan Sát";
    case 4:
      return "Ấn Tinh";
    default:
      return "";
  }
}

export const NINE_STAR_MAP: Record<string, string> = {
  一: "1",
  二: "2",
  三: "3",
  四: "4",
  五: "5",
  六: "6",
  七: "7",
  八: "8",
  九: "9",
};

export const NAYIN_MAP: Record<string, string> = {
  海中金: "Hải Trung Kim",
  炉中火: "Lư Trung Hỏa",
  大林木: "Đại Lâm Mộc",
  路旁土: "Lộ Bàng Thổ",
  剑锋金: "Kiếm Phong Kim",
  山头火: "Sơn Đầu Hỏa",
  涧下水: "Giản Hạ Thủy",
  城头土: "Thành Đầu Thổ",
  白蜡金: "Bạch Lạp Kim",
  杨柳木: "Dương Liễu Mộc",
  泉中水: "Tuyền Trung Thủy",
  屋上土: "Ốc Thượng Thổ",
  霹雳火: "Tích Lịch Hỏa",
  松柏木: "Tùng Bách Mộc",
  长流水: "Trường Lưu Thủy",
  沙中金: "Sa Trung Kim",
  山下火: "Sơn Hạ Hỏa",
  平地木: "Bình Địa Mộc",
  壁上土: "Bích Thượng Thổ",
  金箔金: "Kim Bạch Kim",
  覆灯火: "Phúc Đăng Hỏa",
  天河水: "Thiên Hà Thủy",
  大驿土: "Đại Dịch Thổ",
  钗钏金: "Thoa Xuyến Kim",
  桑柘木: "Tang Đố Mộc",
  大溪水: "Đại Khê Thủy",
  沙中土: "Sa Trung Thổ",
  天上火: "Thiên Thượng Hỏa",
  石榴木: "Thạch Lựu Mộc",
  大海水: "Đại Hải Thủy",
  "Giản Hạ Thủy": "Giản Hạ Thủy",
  "Tuyền Trung Thủy": "Tuyền Trung Thủy",
  "Trường Lưu Thủy": "Trường Lưu Thủy",
  "Thiên Hà Thủy": "Thiên Hà Thủy",
  "Đại Khê Thủy": "Đại Khê Thủy",
  "Đại Hải Thủy": "Đại Hải Thủy",
  "Sơn Đầu Hỏa": "Sơn Đầu Hỏa",
  "Sơn Hạ Hỏa": "Sơn Hạ Hỏa",
  "Lư Trung Hỏa": "Lư Trung Hỏa",
  "Tích Lịch Hỏa": "Tích Lịch Hỏa",
  "Thiên Thượng Hỏa": "Thiên Thượng Hỏa",
  "Phúc Đăng Hỏa": "Phúc Đăng Hỏa",
  "Kiếm Phong Kim": "Kiếm Phong Kim",
  "Bạch Lạp Kim": "Bạch Lạp Kim",
  "Sa Trung Kim": "Sa Trung Kim",
  "Kim Bạch Kim": "Kim Bạch Kim",
  "Thoa Xuyến Kim": "Thoa Xuyến Kim",
  "Hải Trung Kim": "Hải Trung Kim",
  "Đại Lâm Mộc": "Đại Lâm Mộc",
  "Tùng Bách Mộc": "Tùng Bách Mộc",
  "Dương Liễu Mộc": "Dương Liễu Mộc",
  "Bình Địa Mộc": "Bình Địa Mộc",
  "Tang Đố Mộc": "Tang Đố Mộc",
  "Thạch Lựu Mộc": "Thạch Lựu Mộc",
  "Lộ Bàng Thổ": "Lộ Bàng Thổ",
  "Thành Đầu Thổ": "Thành Đầu Thổ",
  "Ốc Thượng Thổ": "Ốc Thượng Thổ",
  "Bích Thượng Thổ": "Bích Thượng Thổ",
  "Đại Dịch Thổ": "Đại Dịch Thổ",
  "Sa Trung Thổ": "Sa Trung Thổ",
};

export const ELEMENT_COLORS: Record<string, string> = {
  Kim: "#999",
  Mộc: "#10b981",
  Thủy: "#3b82f6",
  Hỏa: "#ef4444",
  Thổ: "#f59e0b",
};

export function getThaiNguyen(monthGan: string, monthZhi: string) {
  const ganIdx = (GANS.indexOf(monthGan) + 1) % 10;
  const zhiIdx = (ZHIS.indexOf(monthZhi) + 3) % 12;
  return `${GANS[ganIdx]} ${ZHIS[zhiIdx]}`;
}

export function getMenhCung(monthZhiIdx: number, hourZhiIdx: number, yearGan: string) {
  // Mệnh Cung calculation starting index from Dần (寅) = 1
  // ZHIS: Tý=0, Sửu=1, Dần=2, Mão=3, Thìn=4, Tị=5, Ngọ=6, Mùi=7, Thân=8, Dậu=9, Tuất=10, Hợi=11
  const m = ((monthZhiIdx - 2 + 12) % 12) + 1;
  const h = ((hourZhiIdx - 2 + 12) % 12) + 1;
  const sum = m + h;
  let res = sum <= 14 ? 14 - sum : 26 - sum;
  if (res === 0) res = 12;

  // Convert back to ZHIS index (Dần=1 -> index 2)
  const branchIdx = (res + 1) % 12;
  const branch = ZHIS[branchIdx];

  const yearGanIdx = GANS.indexOf(yearGan);
  const month1CanIdx = ((yearGanIdx % 5) * 2 + 2) % 10;
  const diff = (branchIdx - 2 + 12) % 12;
  const stemIdx = (month1CanIdx + diff) % 10;
  const stem = GANS[stemIdx];

  return `${stem} ${branch}`;
}

export function getKhongVong(gan: string, zhi: string) {
  const gIdx = GANS.indexOf(gan);
  const zIdx = ZHIS.indexOf(zhi);
  let res = zIdx - gIdx;
  if (res < 0) res += 12;
  const kv1 = (res + 10) % 12;
  const kv2 = (res + 11) % 12;
  return `${ZHIS[kv1]} - ${ZHIS[kv2]}`;
}

export function getShenSha(
  dayGan: string,
  yearZhi: string,
  monthZhi: string,
  dayZhi: string,
  hourZhi: string,
  yearGan: string,
  pillars: any[],
) {
  const stars: Record<"year" | "month" | "day" | "hour", string[]> = {
    year: [],
    month: [],
    day: [],
    hour: [],
  };

  const addStar = (key: "year" | "month" | "day" | "hour", star: string) => {
    if (!stars[key].includes(star)) {
      stars[key].push(star);
    }
  };

  const yZ = normalizeBaziZhi(yearZhi);
  const mZ = normalizeBaziZhi(monthZhi);
  const dZ = normalizeBaziZhi(dayZhi);
  const hZ = normalizeBaziZhi(hourZhi);
  const zhis = [yZ, mZ, dZ, hZ];
  const gans = [pillars[0].gan, pillars[1].gan, pillars[2].gan, pillars[3].gan];
  const keys: ("year" | "month" | "day" | "hour")[] = [
    "year",
    "month",
    "day",
    "hour",
  ];

  // 1. Thiên Ất Quý Nhân chuẩn cổ thư (Giáp Mậu Canh Ngưu Dương; Ất Kỷ Thử Hầu; Bính Đinh Trư Kê; Nhâm Quý Thố Xà; Lục Tân Mã Hổ)
  const thienAtTable: Record<string, string[]> = {
    Giáp: ["Sửu", "Mùi"],
    Mậu: ["Sửu", "Mùi"],
    Canh: ["Sửu", "Mùi"],
    Ất: ["Tý", "Thân"],
    Kỷ: ["Tý", "Thân"],
    Bính: ["Hợi", "Dậu"],
    Đinh: ["Hợi", "Dậu"],
    Tân: ["Dần", "Ngọ"],
    Nhâm: ["Mão", "Tỵ"],
    Quý: ["Mão", "Tỵ"],
  };
  zhis.forEach((z, i) => {
    if (thienAtTable[dayGan]?.includes(z)) addStar(keys[i], "Thiên Ất QN");
    if (thienAtTable[yearGan]?.includes(z)) addStar(keys[i], "Niên Quý Nhân");
  });

  // 2. Thái Cực Quý Nhân (Nhật Can hoặc Niên Can)
  const thaiCucTable: Record<string, string[]> = {
    Giáp: ["Tý", "Ngọ"],
    Ất: ["Tý", "Ngọ"],
    Bính: ["Mão", "Dậu"],
    Đinh: ["Mão", "Dậu"],
    Mậu: ["Thìn", "Tuất", "Sửu", "Mùi"],
    Kỷ: ["Thìn", "Tuất", "Sửu", "Mùi"],
    Canh: ["Dần", "Hợi"],
    Tân: ["Dần", "Hợi"],
    Nhâm: ["Tỵ", "Thân"],
    Quý: ["Tỵ", "Thân"],
  };
  zhis.forEach((z, i) => {
    if (thaiCucTable[dayGan]?.includes(z) || thaiCucTable[yearGan]?.includes(z)) {
      addStar(keys[i], "Thái Cực QN");
    }
  });

  // 3. Thiên Đức Quý Nhân (Chi Tháng tra Can/Chi)
  const thienDucTable: Record<string, string> = {
    Tý: "Tỵ",
    Sửu: "Canh",
    Dần: "Đinh",
    Mão: "Thân",
    Thìn: "Nhâm",
    Tỵ: "Tân",
    Ngọ: "Hợi",
    Mùi: "Giáp",
    Thân: "Quý",
    Dậu: "Dần",
    Tuất: "Bính",
    Hợi: "Ất",
  };
  const tdVal = thienDucTable[mZ];
  zhis.forEach((z, i) => {
    if (z === tdVal || gans[i] === tdVal) addStar(keys[i], "Thiên Đức");
  });

  // 4. Nguyệt Đức Quý Nhân (Chi Tháng tra Thiên Can)
  const nguyetDucTable: Record<string, string> = {
    Dần: "Bính",
    Ngọ: "Bính",
    Tuất: "Bính",
    Thân: "Nhâm",
    Tý: "Nhâm",
    Thìn: "Nhâm",
    Hợi: "Giáp",
    Mão: "Giáp",
    Mùi: "Giáp",
    Tỵ: "Canh",
    Dậu: "Canh",
    Sửu: "Canh",
  };
  const ndVal = nguyetDucTable[mZ];
  gans.forEach((g, i) => {
    if (g === ndVal) addStar(keys[i], "Nguyệt Đức");
  });

  // 5. Hoa Cái chuẩn cổ thư (Mộ Khố của Tam Hợp cục: Dần Ngọ Tuất->Tuất, Thân Tý Thìn->Thìn, Tỵ Dậu Sửu->Sửu, Hợi Mão Mùi->Mùi)
  const hoaCaiRule = (zhi: string) => {
    if (["Dần", "Ngọ", "Tuất"].includes(zhi)) return "Tuất";
    if (["Thân", "Tý", "Thìn"].includes(zhi)) return "Thìn";
    if (["Tỵ", "Dậu", "Sửu"].includes(zhi)) return "Sửu";
    if (["Hợi", "Mão", "Mùi"].includes(zhi)) return "Mùi";
    return "";
  };
  const hcDay = hoaCaiRule(dZ);
  const hcYear = hoaCaiRule(yZ);
  zhis.forEach((z, i) => {
    if (z === hcDay || z === hcYear) addStar(keys[i], "Hoa Cái");
  });

  // 6. Đào Hoa / Hàm Trì chuẩn cổ thư (Dần Ngọ Tuất->Mão, Thân Tý Thìn->Dậu, Tỵ Dậu Sửu->Ngọ, Hợi Mão Mùi->Tý)
  const daoHoaRule = (zhi: string) => {
    if (["Dần", "Ngọ", "Tuất"].includes(zhi)) return "Mão";
    if (["Thân", "Tý", "Thìn"].includes(zhi)) return "Dậu";
    if (["Tỵ", "Dậu", "Sửu"].includes(zhi)) return "Ngọ";
    if (["Hợi", "Mão", "Mùi"].includes(zhi)) return "Tý";
    return "";
  };
  const dhDay = daoHoaRule(dZ);
  const dhYear = daoHoaRule(yZ);
  zhis.forEach((z, i) => {
    if (z === dhDay || z === dhYear) addStar(keys[i], "Đào Hoa");
  });

  // 7. Kiếp Sát & Vong Thần (Chi Ngày hoặc Chi Năm)
  const kietSatRule = (zhi: string) => {
    if (["Dần", "Ngọ", "Tuất"].includes(zhi)) return "Hợi";
    if (["Thân", "Tý", "Thìn"].includes(zhi)) return "Tỵ";
    if (["Hợi", "Mão", "Mùi"].includes(zhi)) return "Thân";
    if (["Tỵ", "Dậu", "Sửu"].includes(zhi)) return "Dần";
    return "";
  };
  const vongThanRule = (zhi: string) => {
    if (["Dần", "Ngọ", "Tuất"].includes(zhi)) return "Tỵ";
    if (["Thân", "Tý", "Thìn"].includes(zhi)) return "Hợi";
    if (["Hợi", "Mão", "Mùi"].includes(zhi)) return "Dần";
    if (["Tỵ", "Dậu", "Sửu"].includes(zhi)) return "Thân";
    return "";
  };
  const ksDay = kietSatRule(dZ);
  const ksYear = kietSatRule(yZ);
  const vtDay = vongThanRule(dZ);
  const vtYear = vongThanRule(yZ);
  zhis.forEach((z, i) => {
    if (z === ksDay || z === ksYear) addStar(keys[i], "Kiếp Sát");
    if (z === vtDay || z === vtYear) addStar(keys[i], "Vong Thần");
  });

  // 8. Không Vong (Nhật Trụ tuần)
  const dayIndex = GANS.indexOf(dayGan);
  const dayZhiIndex = ZHIS.indexOf(dZ);
  const kvStart = (dayZhiIndex - dayIndex + 12) % 12;
  const kv1 = ZHIS[(kvStart + 10) % 12];
  const kv2 = ZHIS[(kvStart + 11) % 12];
  zhis.forEach((z, i) => {
    if (z === kv1 || z === kv2) addStar(keys[i], "Không Vong");
  });

  // 9. Thái Tuế
  zhis.forEach((z, i) => {
    if (z === yZ) addStar(keys[i], "Thái Tuế");
  });

  // 10. Văn Xương / Học Sỹ
  const vanXuongMap: Record<string, string> = {
    Giáp: "Tỵ",
    Ất: "Ngọ",
    Bính: "Thân",
    Đinh: "Dậu",
    Mậu: "Thân",
    Kỷ: "Dậu",
    Canh: "Hợi",
    Tân: "Tý",
    Nhâm: "Dần",
    Quý: "Mão",
  };
  zhis.forEach((z, i) => {
    if (z === vanXuongMap[dayGan]) addStar(keys[i], "Văn Xương");
    if (z === vanXuongMap[yearGan]) addStar(keys[i], "Học Sỹ");
  });

  // 11. Lộc Thần (Nhật Lộc) / Tuế Lộc & Dương Nhẫn (Ngũ Dương Can)
  const locThanMap: Record<string, string> = {
    Giáp: "Dần",
    Ất: "Mão",
    Bính: "Tỵ",
    Đinh: "Ngọ",
    Mậu: "Tỵ",
    Kỷ: "Ngọ",
    Canh: "Thân",
    Tân: "Dậu",
    Nhâm: "Hợi",
    Quý: "Tý",
  };
  const duongNhanMap: Record<string, string> = {
    Giáp: "Mão",
    Bính: "Ngọ",
    Mậu: "Ngọ",
    Canh: "Dậu",
    Nhâm: "Tý",
  };
  zhis.forEach((z, i) => {
    if (z === locThanMap[dayGan]) addStar(keys[i], "Lộc Thần");
    if (z === locThanMap[yearGan]) addStar(keys[i], "Tuế Lộc");
    if (z === duongNhanMap[dayGan]) addStar(keys[i], "Dương Nhẫn");
  });

  // 12. Kim Dư & Quốc Ấn Quý Nhân (Nhật Can)
  const kimDuMap: Record<string, string> = {
    Giáp: "Thìn",
    Ất: "Tỵ",
    Bính: "Mùi",
    Đinh: "Thân",
    Mậu: "Mùi",
    Kỷ: "Thân",
    Canh: "Tuất",
    Tân: "Hợi",
    Nhâm: "Sửu",
    Quý: "Dần",
  };
  const quocAnMap: Record<string, string> = {
    Giáp: "Tuất",
    Ất: "Hợi",
    Bính: "Sửu",
    Đinh: "Dần",
    Mậu: "Sửu",
    Kỷ: "Dần",
    Canh: "Thìn",
    Tân: "Tỵ",
    Nhâm: "Mùi",
    Quý: "Thân",
  };
  zhis.forEach((z, i) => {
    if (z === kimDuMap[dayGan]) addStar(keys[i], "Kim Dư");
    if (z === quocAnMap[dayGan]) addStar(keys[i], "Quốc Ấn");
  });

  // 13. Hồng Loan & Thiên Hỷ (Chi Năm)
  const hongLoanMap: Record<string, string> = {
    Tý: "Mão",
    Sửu: "Dần",
    Dần: "Sửu",
    Mão: "Tý",
    Thìn: "Hợi",
    Tỵ: "Tuất",
    Ngọ: "Dậu",
    Mùi: "Thân",
    Thân: "Mùi",
    Dậu: "Ngọ",
    Tuất: "Tỵ",
    Hợi: "Thìn",
  };
  const thienHyMap: Record<string, string> = {
    Tý: "Dậu",
    Sửu: "Thân",
    Dần: "Mùi",
    Mão: "Ngọ",
    Thìn: "Tỵ",
    Tỵ: "Thìn",
    Ngọ: "Mão",
    Mùi: "Dần",
    Thân: "Sửu",
    Dậu: "Tý",
    Tuất: "Hợi",
    Hợi: "Tuất",
  };
  zhis.forEach((z, i) => {
    if (z === hongLoanMap[yZ]) addStar(keys[i], "Hồng Loan");
    if (z === thienHyMap[yZ]) addStar(keys[i], "Thiên Hỷ");
  });

  // 14. Cô Thần - Quả Tú (Chi Năm)
  const coThanMap: Record<string, string> = {
    Dần: "Tỵ",
    Mão: "Tỵ",
    Thìn: "Tỵ",
    Tỵ: "Thân",
    Ngọ: "Thân",
    Mùi: "Thân",
    Thân: "Hợi",
    Dậu: "Hợi",
    Tuất: "Hợi",
    Hợi: "Dần",
    Tý: "Dần",
    Sửu: "Dần",
  };
  const quaTuMap: Record<string, string> = {
    Dần: "Sửu",
    Mão: "Sửu",
    Thìn: "Sửu",
    Tỵ: "Thìn",
    Ngọ: "Thìn",
    Mùi: "Thìn",
    Thân: "Mùi",
    Dậu: "Mùi",
    Tuất: "Mùi",
    Hợi: "Tuất",
    Tý: "Tuất",
    Sửu: "Tuất",
  };
  zhis.forEach((z, i) => {
    if (z === coThanMap[yZ]) addStar(keys[i], "Cô Thần");
    if (z === quaTuMap[yZ]) addStar(keys[i], "Quả Tú");
  });

  // 15. Tướng Tinh
  const tuongTinhTable: Record<string, string> = {
    Dần: "Ngọ",
    Ngọ: "Ngọ",
    Tuất: "Ngọ",
    Thân: "Tý",
    Tý: "Tý",
    Thìn: "Tý",
    Hợi: "Mão",
    Mão: "Mão",
    Mùi: "Mão",
    Tỵ: "Dậu",
    Dậu: "Dậu",
    Sửu: "Dậu",
  };
  const ttDay = tuongTinhTable[dZ];
  const ttYear = tuongTinhTable[yZ];
  zhis.forEach((z, i) => {
    if (z === ttDay || z === ttYear) addStar(keys[i], "Tướng Tinh");
  });

  // 16. Quan Phù (Vòng Thái Tuế - vị trí thứ 5)
  const yearZhiIdx = ZHIS.indexOf(yZ);
  zhis.forEach((z, i) => {
    const zIdx = ZHIS.indexOf(z);
    const diff = (zIdx - yearZhiIdx + 12) % 12;
    if (diff === 4) addStar(keys[i], "Quan Phù");
  });

  // 17. Dịch Mã (Standard)
  const dichMaRule = (zhi: string) => {
    if (["Dần", "Ngọ", "Tuất"].includes(zhi)) return "Thân";
    if (["Thân", "Tý", "Thìn"].includes(zhi)) return "Dần";
    if (["Hợi", "Mão", "Mùi"].includes(zhi)) return "Tỵ";
    if (["Tỵ", "Dậu", "Sửu"].includes(zhi)) return "Hợi";
    return "";
  };
  const dmDay = dichMaRule(dZ);
  const dmYear = dichMaRule(yZ);
  zhis.forEach((z, i) => {
    if (z === dmDay || z === dmYear) addStar(keys[i], "Dịch Mã");
  });

  // 18. Khôi Canh & Thiên Xá (tại Trụ Ngày)
  const dayPillarStr = `${dayGan} ${dZ}`;
  if (["Canh Thìn", "Canh Tuất", "Nhâm Thìn", "Mậu Tuất"].includes(dayPillarStr)) {
    addStar("day", "Khôi Canh");
  }
  const isSpring = ["Dần", "Mão", "Thìn"].includes(mZ);
  const isSummer = ["Tỵ", "Ngọ", "Mùi"].includes(mZ);
  const isAutumn = ["Thân", "Dậu", "Tuất"].includes(mZ);
  const isWinter = ["Hợi", "Tý", "Sửu"].includes(mZ);
  if (
    (isSpring && dayPillarStr === "Mậu Dần") ||
    (isSummer && dayPillarStr === "Giáp Ngọ") ||
    (isAutumn && dayPillarStr === "Mậu Thân") ||
    (isWinter && dayPillarStr === "Giáp Tý")
  ) {
    addStar("day", "Thiên Xá");
  }

  return stars;
}

export function getBaziBirthYear(lunar: any): number {
  if (!lunar) return new Date().getFullYear();
  try {
    const solar = lunar.getSolar();
    const sYear = solar.getYear();
    const solarUtc8 = Solar.fromYmdHms(
      solar.getYear(),
      solar.getMonth(),
      solar.getDay(),
      solar.getHour(),
      solar.getMinute(),
      solar.getSecond()
    ).nextHour(1);
    const ecUtc8 = solarUtc8.getLunar().getEightChar();
    ecUtc8.setSect(2);
    const cnGans = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
    const cnZhis = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
    const yGanIdx = cnGans.indexOf(ecUtc8.getYearGan());
    const yZhiIdx = cnZhis.indexOf(ecUtc8.getYearZhi());
    if (yGanIdx >= 0 && yZhiIdx >= 0) {
      for (const cand of [sYear, sYear - 1, sYear + 1]) {
        const gCand = (((cand - 4) % 10) + 10) % 10;
        const zCand = (((cand - 4) % 12) + 12) % 12;
        if (gCand === yGanIdx && zCand === yZhiIdx) {
          return cand;
        }
      }
    }
    const midYearEc = Solar.fromYmdHms(sYear, 7, 1, 12, 0, 0).getLunar().getEightChar();
    return ecUtc8.getYear() === midYearEc.getYear() ? sYear : sYear - 1;
  } catch {
    return lunar.getYear();
  }
}

export function getActiveJieQiName(lunar: any): string {
  if (!lunar) return "";
  try {
    const prevJQ = lunar.getPrevJieQi(false);
    const rawName = prevJQ ? prevJQ.getName() : lunar.getJieQi();
    return JIE_QI_MAP[rawName] || rawName || "";
  } catch {
    const raw = lunar.getJieQi?.() || "";
    return JIE_QI_MAP[raw] || raw || "";
  }
}

export function analyzeNatalBaziInteractions(pillars: any[]) {
  const empty = {
    stemCombines: [] as string[],
    stemClashes: [] as string[],
    branchSixCombines: [] as string[],
    branchHalfOrTriCombines: [] as string[],
    branchClashes: [] as string[],
    branchHarms: [] as string[],
    branchPunishments: [] as string[],
    branchBreaks: [] as string[],
    branchHiddenCombines: [] as string[],
    pillarSelfCombines: [] as string[],
    moKhoPositions: [] as string[],
    locPositions: [] as string[],
    duongNhanPositions: [] as string[],
    yangDryCount: 0,
    yinWetCount: 0,
    yangDryChars: [] as string[],
    yinWetChars: [] as string[],
  };
  if (!pillars || pillars.length < 4) return empty;

  const pNames = ["Năm", "Tháng", "Ngày", "Giờ"];
  const pRoles = ["Tân Vị", "Tân Vị", "Chủ Vị", "Chủ Vị"];
  const dayGan = pillars[2].gan;

  const CAN_HOP_HOA: Record<string, string> = {
    "Giáp-Kỷ": "Hợp Thổ", "Kỷ-Giáp": "Hợp Thổ",
    "Ất-Canh": "Hợp Kim", "Canh-Ất": "Hợp Kim",
    "Bính-Tân": "Hợp Thủy", "Tân-Bính": "Hợp Thủy",
    "Đinh-Nhâm": "Hợp Mộc", "Nhâm-Đinh": "Hợp Mộc",
    "Mậu-Quý": "Hợp Hỏa", "Quý-Mậu": "Hợp Hỏa",
  };
  const ZHI_HAI: Record<string, string> = {
    Tý: "Mùi", Mùi: "Tý", Sửu: "Ngọ", Ngọ: "Sửu",
    Dần: "Tỵ", Tỵ: "Dần", Mão: "Thìn", Thìn: "Mão",
    Thân: "Hợi", Hợi: "Thân", Dậu: "Tuất", Tuất: "Dậu",
  };
  const ZHI_PHA: Record<string, string> = {
    Tý: "Dậu", Dậu: "Tý", Mão: "Ngọ", Ngọ: "Mão",
    Thìn: "Sửu", Sửu: "Thìn", Tuất: "Mùi", Mùi: "Tuất",
    Dần: "Hợi", Hợi: "Dần", Tỵ: "Thân", Thân: "Tỵ",
  };
  const ZHI_AM_HOP: Record<string, string> = {
    Dần: "Sửu", Sửu: "Dần", Ngọ: "Hợi", Hợi: "Ngọ", Mão: "Thân", Thân: "Mão",
  };
  const TU_HOP_SET = new Set([
    "Đinh Hợi", "Kỷ Hợi", "Mậu Tý", "Giáp Ngọ", "Tân Tỵ",
    "Nhâm Ngọ", "Quý Tỵ", "Bính Tuất", "Nhâm Tuất",
  ]);
  const MO_KHO_DESC: Record<string, string> = {
    Thìn: "Thủy Khố (Thấp Thổ)",
    Tuất: "Hỏa Khố (Táo Thổ)",
    Sửu: "Kim Khố (Thấp Thổ)",
    Mùi: "Mộc Khố (Táo Thổ)",
  };
  const LOC_MAP: Record<string, string> = {
    Giáp: "Dần", Ất: "Mão", Bính: "Tỵ", Đinh: "Ngọ", Mậu: "Tỵ",
    Kỷ: "Ngọ", Canh: "Thân", Tân: "Dậu", Nhâm: "Hợi", Quý: "Tý",
  };
  const DN_MAP: Record<string, string> = {
    Giáp: "Mão", Bính: "Ngọ", Mậu: "Ngọ", Canh: "Dậu", Nhâm: "Tý",
  };

  const gans = pillars.map((p) => p.gan);
  const zhis = pillars.map((p) => normalizeBaziZhi(p.zhi));

  // Tự Hợp, Mộ Khố, Lộc, Dương Nhẫn & Phân Băng Đảng (Phe Mộc-Hỏa-Táo Thổ vs Phe Kim-Thủy-Thấp Thổ)
  for (let i = 0; i < 4; i++) {
    const g = gans[i];
    const z = zhis[i];
    if (TU_HOP_SET.has(`${g} ${z}`)) {
      empty.pillarSelfCombines.push(`Trụ ${pNames[i]} (${g} ${z} — ${pRoles[i]})`);
    }
    if (MO_KHO_DESC[z]) {
      empty.moKhoPositions.push(`Trụ ${pNames[i]} (${z}: ${MO_KHO_DESC[z]} — ${pRoles[i]})`);
    }
    if (LOC_MAP[dayGan] === z) {
      empty.locPositions.push(`Trụ ${pNames[i]} (${z} — ${pRoles[i]})`);
    }
    if (DN_MAP[dayGan] === z) {
      empty.duongNhanPositions.push(`Trụ ${pNames[i]} (${z} — ${pRoles[i]})`);
    }

    const gEl = GAN_INFO[g]?.element;
    if (gEl === "Mộc" || gEl === "Hỏa" || g === "Mậu") {
      empty.yangDryCount++;
      empty.yangDryChars.push(`${g}(${pNames[i]})`);
    } else if (gEl === "Kim" || gEl === "Thủy" || g === "Kỷ") {
      empty.yinWetCount++;
      empty.yinWetChars.push(`${g}(${pNames[i]})`);
    }

    if (["Dần", "Mão", "Tỵ", "Ngọ", "Mùi", "Tuất"].includes(z)) {
      empty.yangDryCount++;
      empty.yangDryChars.push(`${z}(${pNames[i]})`);
    } else if (["Thân", "Dậu", "Hợi", "Tý", "Thìn", "Sửu"].includes(z)) {
      empty.yinWetCount++;
      empty.yinWetChars.push(`${z}(${pNames[i]})`);
    }
  }

  // Pairwise interactions
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const g1 = gans[i], g2 = gans[j];
      const z1 = zhis[i], z2 = zhis[j];
      const pairLabel = `${pNames[i]}–${pNames[j]}`;

      if (GAN_HOP[g1] === g2) {
        empty.stemCombines.push(`${g1}–${g2} (${pairLabel}, ${CAN_HOP_HOA[`${g1}-${g2}`] || "Ngũ Hợp"})`);
      } else if (
        GAN_INFO[g1]?.polarity === GAN_INFO[g2]?.polarity &&
        (ELEMENT_KHAC[GAN_INFO[g1]?.element] === GAN_INFO[g2]?.element ||
          ELEMENT_KHAC[GAN_INFO[g2]?.element] === GAN_INFO[g1]?.element)
      ) {
        empty.stemClashes.push(`${g1}–${g2} (${pairLabel})`);
      }

      if (ZHI_HOP[z1] === z2) {
        empty.branchSixCombines.push(`${z1}–${z2} (${pairLabel})`);
      }
      if (ZHI_XUNG[z1] === z2) {
        empty.branchClashes.push(`${z1}–${z2} (${pairLabel})`);
      }
      if (ZHI_HAI[z1] === z2) {
        empty.branchHarms.push(`${z1}–${z2} (${pairLabel})`);
      }
      if (ZHI_PHA[z1] === z2) {
        empty.branchBreaks.push(`${z1}–${z2} (${pairLabel})`);
      }
      if (ZHI_AM_HOP[z1] === z2) {
        empty.branchHiddenCombines.push(`${z1}–${z2} (${pairLabel})`);
      }

      if ((z1 === "Tý" && z2 === "Mão") || (z1 === "Mão" && z2 === "Tý")) {
        empty.branchPunishments.push(`Vô Lễ Chi Hình ${z1}–${z2} (${pairLabel})`);
      } else if (z1 === z2 && ["Thìn", "Ngọ", "Dậu", "Hợi"].includes(z1)) {
        empty.branchPunishments.push(`Tự Hình ${z1}–${z2} (${pairLabel})`);
      } else if (z1 !== z2 && ["Dần", "Tỵ", "Thân"].includes(z1) && ["Dần", "Tỵ", "Thân"].includes(z2)) {
        empty.branchPunishments.push(`Vô Ân Hình ${z1}–${z2} (${pairLabel})`);
      } else if (z1 !== z2 && ["Sửu", "Tuất", "Mùi"].includes(z1) && ["Sửu", "Tuất", "Mùi"].includes(z2)) {
        empty.branchPunishments.push(`Trì Thế Hình ${z1}–${z2} (${pairLabel})`);
      }
    }
  }

  // Tam Hợp / Bán Hợp / Tam Hội
  const zhiSet = new Set(zhis);
  const tamHopGroups = [
    { members: ["Thân", "Tý", "Thìn"], el: "Thủy cục", center: "Tý" },
    { members: ["Hợi", "Mão", "Mùi"], el: "Mộc cục", center: "Mão" },
    { members: ["Dần", "Ngọ", "Tuất"], el: "Hỏa cục", center: "Ngọ" },
    { members: ["Tỵ", "Dậu", "Sửu"], el: "Kim cục", center: "Dậu" },
  ];
  tamHopGroups.forEach((grp) => {
    const present = grp.members.filter((m) => zhiSet.has(m));
    if (present.length === 3) {
      empty.branchHalfOrTriCombines.push(`Tam Hợp ${present.join("-")} hóa ${grp.el}`);
    } else if (present.length === 2 && present.includes(grp.center)) {
      empty.branchHalfOrTriCombines.push(`Bán Hợp ${present.join("-")} (${grp.el})`);
    }
  });
  const tamHoiGroups = [
    { members: ["Dần", "Mão", "Thìn"], el: "Đông phương Mộc" },
    { members: ["Tỵ", "Ngọ", "Mùi"], el: "Nam phương Hỏa" },
    { members: ["Thân", "Dậu", "Tuất"], el: "Tây phương Kim" },
    { members: ["Hợi", "Tý", "Sửu"], el: "Bắc phương Thủy" },
  ];
  tamHoiGroups.forEach((grp) => {
    if (grp.members.every((m) => zhiSet.has(m))) {
      empty.branchHalfOrTriCombines.push(`Tam Hội ${grp.members.join("-")} (${grp.el})`);
    }
  });

  return empty;
}

export const JIE_QI_MAP: Record<string, string> = {
  立春: "Lập Xuân",
  雨水: "Vũ Thủy",
  惊蛰: "Kinh Trập",
  春分: "Xuân Phân",
  清明: "Thanh Minh",
  谷雨: "Cốc Vũ",
  立夏: "Lập Hạ",
  小满: "Tiểu Mãn",
  芒种: "Mang Chủng",
  夏至: "Hạ Chí",
  小暑: "Tiểu Thử",
  大暑: "Đại Thử",
  立秋: "Lập Thu",
  处暑: "Xử Thử",
  白露: "Bạch Lộ",
  秋分: "Thu Phân",
  寒露: "Hàn Lộ",
  霜降: "Sương Giáng",
  立冬: "Lập Đông",
  小雪: "Tiểu Tuyết",
  大雪: "Đại Tuyết",
  冬至: "Đông Chí",
  小寒: "Tiểu Hàn",
  大寒: "Đại Hàn",
};


export const translateGanZhi = (text: string) => {
  const map: Record<string, string> = {
    甲: "Giáp",
    乙: "Ất",
    丙: "Bính",
    丁: "Đinh",
    戊: "Mậu",
    己: "Kỷ",
    庚: "Canh",
    辛: "Tân",
    壬: "Nhâm",
    癸: "Quý",
    子: "Tý",
    丑: "Sửu",
    寅: "Dần",
    卯: "Mão",
    辰: "Thìn",
    巳: "Tỵ",
    午: "Ngọ",
    未: "Mùi",
    申: "Thân",
    酉: "Dậu",
    戌: "Tuất",
    亥: "Hợi",
  };
  return text
    .split("")
    .map((char) => map[char] || char)
    .join(" ");
};

export function calculateElementDistribution(pillars: any[]) {
  const distribution: Record<string, number> = {
    Mộc: 0,
    Hỏa: 0,
    Thổ: 0,
    Kim: 0,
    Thủy: 0,
  };

  // Trọng số chuẩn Tử Bình: Nguyệt Lệnh (Chi Tháng) nắm khí lực cao nhất (34%),
  // Chi Ngày tọa hạ Nhật Chủ (14%), Chi Năm & Chi Giờ (12% mỗi chi), 4 Thiên Can (7% mỗi can) => Tổng 100%
  const stemWeight = 7;
  const branchWeights = [12, 34, 14, 12];

  pillars.forEach((p, idx) => {
    const stemElement = GAN_INFO[p.gan]?.element;
    if (stemElement) {
      distribution[stemElement] += stemWeight;
    }

    const bWeight = branchWeights[idx] ?? 12;
    const zNorm = normalizeBaziZhi(p.zhi);
    const hiddenStems = TANG_DON[zNorm] || [];
    if (hiddenStems.length === 1) {
      const el = GAN_INFO[hiddenStems[0]]?.element;
      if (el) distribution[el] += bWeight;
    } else if (hiddenStems.length === 2) {
      const el1 = GAN_INFO[hiddenStems[0]]?.element;
      const el2 = GAN_INFO[hiddenStems[1]]?.element;
      if (el1) distribution[el1] += bWeight * 0.7;
      if (el2) distribution[el2] += bWeight * 0.3;
    } else if (hiddenStems.length === 3) {
      const el1 = GAN_INFO[hiddenStems[0]]?.element;
      const el2 = GAN_INFO[hiddenStems[1]]?.element;
      const el3 = GAN_INFO[hiddenStems[2]]?.element;
      if (el1) distribution[el1] += bWeight * 0.6;
      if (el2) distribution[el2] += bWeight * 0.3;
      if (el3) distribution[el3] += bWeight * 0.1;
    }
  });

  return Object.entries(distribution)
    .map(([name, value]) => ({ name, value: Number(value.toFixed(1)) }))
    .filter((item) => item.value > 0);
}

export const ELEMENT_MOTHER: Record<string, string> = {
  Mộc: "Thủy",
  Hỏa: "Mộc",
  Thổ: "Hỏa",
  Kim: "Thổ",
  Thủy: "Kim",
};

export interface ExactGiaoVanResult {
  isForward: boolean;
  targetJieNameRaw: string;
  targetJieNameVi: string;
  diffMinutes: number;
  diffDaysVal: number;
  diffHoursVal: number;
  diffMinsVal: number;
  offsetYears: number;
  offsetMonths: number;
  offsetDays: number;
  firstGiaoVanDate: Date;
  giaoVanDay: number;
  giaoVanMonth: number;
  firstStartYear: number;
  baziBirthYear: number;
  firstStartAge: number;
  yearLastDigit: number;
  formattedDate: string;
  giaoVanNote: string;
}

/**
 * Tính Khởi Đại Vận (Giao Vận) chuẩn theo 12 Tiết Lệnh (bỏ qua 12 Trung Khí), múi giờ Việt Nam (UTC+7) và tỷ lệ 1:120:
 * - Chiều đi: Dương Nam / Âm Nữ => Thuận (tới Tiết Lệnh kế tiếp); Âm Nam / Dương Nữ => Nghịch (lùi về Tiết Lệnh gần nhất trước đó).
 * - Đồng bộ múi giờ: `lunar-javascript` trả thời điểm Tiết Lệnh theo giờ Bắc Kinh (UTC+8), trong khi giờ sinh nhập tại Việt Nam là UTC+7.
 *   Do đó cần quy đổi giờ sinh sang UTC+8 (+1 giờ) khi tra Tiết Lệnh và tính khoảng cách phút, tránh sai lệch 60 phút (= 5 ngày khởi vận).
 * - 4320 phút (3 ngày) = 1 năm; 360 phút (6 giờ) = 1 tháng; 12 phút = 1 ngày (Math.round, cộng dồn 30 ngày -> tháng, 12 tháng -> năm).
 * - Cộng trực tiếp (offsetYears, offsetMonths, offsetDays) theo lịch dương vào ngày sinh gốc (clamp ngày cuối tháng).
 */
export function calculateExactGiaoVan(
  lunar: any,
  yearGan: string,
  gender: "male" | "female"
): ExactGiaoVanResult {
  const isYangYear = GAN_INFO[yearGan]?.polarity === "Yang";
  const isForward =
    (isYangYear && gender === "male") || (!isYangYear && gender === "female");

  const solarBirth = lunar.getSolar();
  const birthUtc7Ms = Date.UTC(
    solarBirth.getYear(),
    solarBirth.getMonth() - 1,
    solarBirth.getDay(),
    solarBirth.getHour(),
    solarBirth.getMinute(),
    solarBirth.getSecond()
  );
  // Đồng bộ giờ sinh VN (UTC+7) sang múi giờ chuẩn của lunar-javascript (UTC+8)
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

  const diffMinutes = Math.abs(jqUtc8Ms - birthUtc8Ms) / (1000 * 60);
  const totalWholeMinutes = Math.floor(diffMinutes);
  const diffDaysVal = Math.floor(totalWholeMinutes / (24 * 60));
  const remainMinAfterDays = totalWholeMinutes % (24 * 60);
  const diffHoursVal = Math.floor(remainMinAfterDays / 60);
  const diffMinsVal = remainMinAfterDays % 60;

  // Quy đổi tỷ lệ 1:120
  let offsetYears = Math.floor(diffMinutes / 4320);
  const remAfterYears = diffMinutes - offsetYears * 4320;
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

  // Áp dụng nguyên tắc trừ 1 năm khởi đại vận (tính theo tuổi mụ: ví dụ 2 tuổi = cộng 1 năm vào ngày sinh)
  // (clamp ngày cuối tháng trước khi cộng ngày lẻ để không bị tràn tháng 2 / tháng 30 ngày)
  const effectiveOffsetYears = Math.max(0, offsetYears - 1);
  const rawYear = solarBirth.getYear() + effectiveOffsetYears;
  const totalMonthsFromZero = solarBirth.getMonth() - 1 + offsetMonths;
  const targetYear = rawYear + Math.floor(totalMonthsFromZero / 12);
  const targetMonthIdx = ((totalMonthsFromZero % 12) + 12) % 12;
  const maxDayInTargetMonth = new Date(targetYear, targetMonthIdx + 1, 0).getDate();
  const clampedDay = Math.min(solarBirth.getDay(), maxDayInTargetMonth);

  const firstGiaoVanDate = new Date(targetYear, targetMonthIdx, clampedDay);
  firstGiaoVanDate.setDate(firstGiaoVanDate.getDate() + offsetDays);

  const giaoVanDay = firstGiaoVanDate.getDate();
  const giaoVanMonth = firstGiaoVanDate.getMonth() + 1;
  const firstStartYear = firstGiaoVanDate.getFullYear();
  const baziBirthYear = getBaziBirthYear(lunar);
  const firstStartAge = firstStartYear - baziBirthYear + 1;
  const yearLastDigit = ((firstStartYear % 10) + 10) % 10;

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const formattedDate = `${pad2(giaoVanDay)}/${pad2(giaoVanMonth)}/${firstStartYear}`;
  const deductNote = offsetYears >= 1 ? " (trừ 1 năm)" : "";
  const giaoVanNote = `Khởi vận ${offsetYears} tuổi ${offsetMonths} tháng ${offsetDays} ngày${deductNote} — Giao vận vào ngày ${formattedDate} (các năm có đuôi số ${yearLastDigit} vào tháng ${pad2(giaoVanMonth)})`;

  const targetJieNameRaw = jieQi.getName();
  const targetJieNameVi = JIE_QI_MAP[targetJieNameRaw] || targetJieNameRaw;

  return {
    isForward,
    targetJieNameRaw,
    targetJieNameVi,
    diffMinutes,
    diffDaysVal,
    diffHoursVal,
    diffMinsVal,
    offsetYears,
    offsetMonths,
    offsetDays,
    firstGiaoVanDate,
    giaoVanDay,
    giaoVanMonth,
    firstStartYear,
    baziBirthYear,
    firstStartAge,
    yearLastDigit,
    formattedDate,
    giaoVanNote,
  };
}

