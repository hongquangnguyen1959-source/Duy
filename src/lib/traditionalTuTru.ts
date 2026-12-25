import { Solar } from "lunar-javascript";
import {
  GANS,
  ZHIS,
  GAN_INFO,
  ZHI_INFO,
  TANG_DON,
  NAYIN_MAP,
  ZHI_XUNG,
  ZHI_HOP,
  GAN_HOP,
  ELEMENT_MOTHER,
  normalizeBaziZhi,
  getTruongSinh,
  getThapThan,
  getThaiNguyen,
  getMenhCung,
  getBaziBirthYear,
  calculateElementDistribution,
  calculateExactGiaoVan,
  translateGanZhi,
} from "./baziEngine";

// ===== 1. Viết tắt chuẩn bảng Tứ Trụ truyền thống =====

export const SHORT_TRUONG_SINH: Record<string, string> = {
  "Trường sinh": "Sinh",
  "Mộc dục": "Dục",
  "Quan đới": "Đới",
  "Lâm quan": "Lâm",
  "Đế vượng": "Vượng",
  "Suy": "Suy",
  "Bệnh": "Bệnh",
  "Tử": "Tử",
  "Mộ": "Mộ",
  "Tuyệt": "Tuyệt",
  "Thai": "Thai",
  "Dưỡng": "Dưỡng",
};

export const FULL_TRADITIONAL_THAP_THAN: Record<string, string> = {
  "Tỷ": "Tỷ Kiên",
  "Tỷ Kiên": "Tỷ Kiên",
  "Kiếp": "Kiếp Tài",
  "Kiếp Tài": "Kiếp Tài",
  "Thực": "Thực Thần",
  "Thực Thần": "Thực Thần",
  "Thương": "Thương Quan",
  "Thương Quan": "Thương Quan",
  "C.Tài": "Chính Tài",
  "Chính Tài": "Chính Tài",
  "Tài": "Chính Tài",
  "T.Tài": "Thiên Tài",
  "Thiên Tài": "Thiên Tài",
  "Quan": "Chính Quan",
  "Chính Quan": "Chính Quan",
  "Sát": "Thất Sát",
  "Thất Sát": "Thất Sát",
  "Ấn": "Chính Ấn",
  "Chính Ấn": "Chính Ấn",
  "Kiêu": "Kiêu Thần",
  "Thiên Ấn": "Kiêu Thần",
  "Kiêu Thần": "Kiêu Thần",
};

export const SHORT_THAP_THAN: Record<string, string> = {
  "Tỷ": "Tỷ",
  "Tỷ Kiên": "Tỷ",
  "Kiếp": "Kiếp",
  "Kiếp Tài": "Kiếp",
  "Thực": "Thực",
  "Thực Thần": "Thực",
  "Thương": "Thương",
  "Thương Quan": "Thương",
  "C.Tài": "Tài",
  "Chính Tài": "Tài",
  "Tài": "Tài",
  "T.Tài": "T.Tài",
  "Thiên Tài": "T.Tài",
  "Quan": "Quan",
  "Chính Quan": "Quan",
  "Sát": "Sát",
  "Thất Sát": "Sát",
  "Ấn": "Ấn",
  "Chính Ấn": "Ấn",
  "Kiêu": "Kiêu",
  "Thiên Ấn": "Kiêu",
  "Kiêu Thần": "Kiêu",
};

// Trong bảng truyền thống gọi đầy đủ (và Thiên Ấn -> Kiêu Thần)
export function formatTraditionalThapThan(tt: string): string {
  return FULL_TRADITIONAL_THAP_THAN[tt] || tt;
}

export function formatShortThapThan(tt: string): string {
  return SHORT_THAP_THAN[tt] || tt;
}

export function formatShortTruongSinh(stage: string): string {
  return SHORT_TRUONG_SINH[stage] || stage;
}

// Ký hiệu Ngũ Hành Nạp Âm 1 chữ: Kim(K), Mộc(M), Thủy(T), Hỏa(H), Thổ(O)
export function getNaYinElementCode(naYin: string): string {
  const s = (naYin || "").trim();
  if (s.endsWith("Kim")) return "K";
  if (s.endsWith("Mộc")) return "M";
  if (s.endsWith("Thủy")) return "T";
  if (s.endsWith("Hỏa")) return "H";
  if (s.endsWith("Thổ")) return "O";
  return "";
}

// Bảng Lục Thập Hoa Giáp -> Nạp Âm (dùng để tra Mạng / Thai Nguyên)
const SIXTY_JIAZI_NAYIN: string[] = [
  "Hải Trung Kim", "Hải Trung Kim",
  "Lư Trung Hỏa", "Lư Trung Hỏa",
  "Đại Lâm Mộc", "Đại Lâm Mộc",
  "Lộ Bàng Thổ", "Lộ Bàng Thổ",
  "Kiếm Phong Kim", "Kiếm Phong Kim",
  "Sơn Đầu Hỏa", "Sơn Đầu Hỏa",
  "Giản Hạ Thủy", "Giản Hạ Thủy",
  "Thành Đầu Thổ", "Thành Đầu Thổ",
  "Bạch Lạp Kim", "Bạch Lạp Kim",
  "Dương Liễu Mộc", "Dương Liễu Mộc",
  "Tuyền Trung Thủy", "Tuyền Trung Thủy",
  "Ốc Thượng Thổ", "Ốc Thượng Thổ",
  "Tích Lịch Hỏa", "Tích Lịch Hỏa",
  "Tùng Bách Mộc", "Tùng Bách Mộc",
  "Trường Lưu Thủy", "Trường Lưu Thủy",
  "Sa Trung Kim", "Sa Trung Kim",
  "Sơn Hạ Hỏa", "Sơn Hạ Hỏa",
  "Bình Địa Mộc", "Bình Địa Mộc",
  "Bích Thượng Thổ", "Bích Thượng Thổ",
  "Kim Bạch Kim", "Kim Bạch Kim",
  "Phúc Đăng Hỏa", "Phúc Đăng Hỏa",
  "Thiên Hà Thủy", "Thiên Hà Thủy",
  "Đại Dịch Thổ", "Đại Dịch Thổ",
  "Thoa Xuyến Kim", "Thoa Xuyến Kim",
  "Tang Đố Mộc", "Tang Đố Mộc",
  "Đại Khê Thủy", "Đại Khê Thủy",
  "Sa Trung Thổ", "Sa Trung Thổ",
  "Thiên Thượng Hỏa", "Thiên Thượng Hỏa",
  "Thạch Lựu Mộc", "Thạch Lựu Mộc",
  "Đại Hải Thủy", "Đại Hải Thủy",
];

export function getNaYinFromGanZhi(gan: string, zhi: string): string {
  const gIdx = GANS.indexOf(gan);
  const zIdx = ZHIS.indexOf(normalizeBaziZhi(zhi));
  if (gIdx < 0 || zIdx < 0) return "";
  // Tìm vị trí trong 60 Hoa Giáp: k % 10 === gIdx và k % 12 === zIdx
  for (let k = 0; k < 60; k++) {
    if (k % 10 === gIdx && k % 12 === zIdx) {
      return SIXTY_JIAZI_NAYIN[k] || "";
    }
  }
  return "";
}

// Hiển thị Địa Chi chuẩn hóa thống nhất (Tỵ) trên toàn bộ bảng Tứ Trụ
export function displayZhiTrad(zhi: string): string {
  return normalizeBaziZhi(zhi);
}

export function displayGanZhiTrad(gan: string, zhi: string): string {
  return `${gan} ${displayZhiTrad(zhi)}`;
}

// ===== 2. Cung Sanh & Cung Phi (Cưới) =====

export function getCungSanh(yearGan: string, yearZhi: string): string {
  const canIndex = GANS.indexOf(yearGan);
  const chiIndex = ZHIS.indexOf(normalizeBaziZhi(yearZhi));
  if (canIndex < 0 || chiIndex < 0) return "";
  const giapMap: Record<number, { start: number; fallback: string }> = {
    0: { start: 3, fallback: "Khảm" },  // Giáp Tý
    10: { start: 6, fallback: "Ly" },   // Giáp Tuất
    8: { start: 2, fallback: "Chấn" },  // Giáp Thân
    6: { start: 9, fallback: "Cấn" },   // Giáp Ngọ
    4: { start: 4, fallback: "Đoài" },  // Giáp Thìn
    2: { start: 8, fallback: "Khôn" },  // Giáp Dần
  };
  const giapChiIndex = (chiIndex - canIndex + 12) % 12;
  const giapInfo = giapMap[giapChiIndex];
  if (!giapInfo) return "";
  let targetNum = (giapInfo.start + canIndex) % 9;
  if (targetNum === 0) targetNum = 9;
  if (targetNum === 5) return giapInfo.fallback;
  const trigramMap: Record<number, string> = {
    1: "Khảm",
    2: "Khôn",
    3: "Chấn",
    4: "Tốn",
    6: "Càn",
    7: "Đoài",
    8: "Cấn",
    9: "Ly",
  };
  return trigramMap[targetNum] || "";
}

export function getCungPhi(birthYear: number, gender: "male" | "female"): string {
  const sumMod = ((birthYear - 1) % 9) + 1;
  let k = gender === "male" ? (11 - sumMod) % 9 : (4 + sumMod) % 9;
  if (k <= 0) k += 9;
  if (k === 5) return gender === "male" ? "Khôn" : "Cấn";
  const trigramMap: Record<number, string> = {
    1: "Khảm",
    2: "Khôn",
    3: "Chấn",
    4: "Tốn",
    6: "Càn",
    7: "Đoài",
    8: "Cấn",
    9: "Ly",
  };
  return trigramMap[k] || "";
}

// ===== 3. Cách Cục, Mệnh Vượng/Nhược, Dụng Thần, Kỵ Thần =====

const ELEMENT_CHILD: Record<string, string> = {
  Mộc: "Hỏa",
  Hỏa: "Thổ",
  Thổ: "Kim",
  Kim: "Thủy",
  Thủy: "Mộc",
};

const ELEMENT_CONTROLS: Record<string, string> = {
  Mộc: "Thổ",
  Thổ: "Thủy",
  Thủy: "Hỏa",
  Hỏa: "Kim",
  Kim: "Mộc",
};

const ELEMENT_CONTROLLED_BY: Record<string, string> = {
  Mộc: "Kim",
  Hỏa: "Thủy",
  Thổ: "Mộc",
  Kim: "Hỏa",
  Thủy: "Thổ",
};

export function determineCachCucAndDungThan(pillars: any[]) {
  const dayGan = pillars[2]?.gan || "";
  const monthZhi = normalizeBaziZhi(pillars[1]?.zhi || "");
  const dayElement = GAN_INFO[dayGan]?.element || "";

  // Tính Cường / Nhược theo tỷ lệ hỗ trợ (Tỷ Kiếp + Ấn)
  const dist = calculateElementDistribution(pillars);
  const motherEl = ELEMENT_MOTHER[dayElement] || "";
  const selfVal = dist.find((d) => d.name === dayElement)?.value || 0;
  const motherVal = dist.find((d) => d.name === motherEl)?.value || 0;
  const totalSupport = selfVal + motherVal;
  const isVuong = totalSupport >= 45;
  const menhStrength = isVuong ? "Mệnh Vượng" : "Mệnh Nhược";

  // Xác định Cách Cục theo Tàng Can Nguyệt Lệnh (ưu tiên thấu Can ở Năm/Tháng/Giờ, sau đến bản khí/trung khí)
  const hiddenMonth = TANG_DON[monthZhi] || [];
  const otherGans = [pillars[0]?.gan, pillars[1]?.gan, pillars[3]?.gan].filter(Boolean);
  let chosenHidden = hiddenMonth[0] || "";
  // Kiểm tra can tàng thấu ra (trừ Tỷ Kiếp)
  for (const hg of hiddenMonth) {
    const tt = formatTraditionalThapThan(getThapThan(dayGan, hg));
    if (tt !== "Tỷ Kiên" && tt !== "Kiếp Tài" && otherGans.includes(hg)) {
      chosenHidden = hg;
      break;
    }
  }
  let cachName = formatTraditionalThapThan(getThapThan(dayGan, chosenHidden));
  if (cachName === "Tỷ Kiên") cachName = "Kiến Lộc";
  else if (cachName === "Kiếp Tài") cachName = "Nguyệt Kiếp";
  else if (cachName === "Kiêu Thần") cachName = "Thiên Ấn";

  // Dụng thần & Kỵ thần theo Phù Ức có xét thêm Điều Hậu mùa nóng & tránh chồng ngũ hành đã quá vượng
  const childEl = ELEMENT_CHILD[dayElement] || "";
  const wealthEl = ELEMENT_CONTROLS[dayElement] || "";
  const officerEl = ELEMENT_CONTROLLED_BY[dayElement] || "";
  const getVal = (el: string) => dist.find((d) => d.name === el)?.value || 0;
  const isSummerHeat = ["Tỵ", "Ngọ", "Mùi"].includes(monthZhi) && getVal("Hỏa") >= 25;

  let dungThan = "";
  let kyThan = "";
  if (!isVuong) {
    // Mệnh Nhược -> ưu tiên Ấn (hóa Sát sinh thân khi Quan Sát mạnh) / Tỷ Kiếp (đồng hành)
    const supportOrder =
      getVal(officerEl) >= getVal(wealthEl) && getVal(officerEl) >= getVal(childEl)
        ? [motherEl, dayElement]
        : [dayElement, motherEl];
    dungThan = supportOrder.filter(Boolean).join(", ");
    // Kỵ thần: các hành tiết/khắc mạnh nhất trong nhóm Quan Sát / Tài / Thực Thương
    const drainCandidates = [
      { el: officerEl, val: getVal(officerEl) },
      { el: wealthEl, val: getVal(wealthEl) },
      { el: childEl, val: getVal(childEl) },
    ].sort((a, b) => b.val - a.val);
    kyThan = drainCandidates
      .slice(0, 2)
      .filter((c) => c.el && c.val > 0)
      .map((c) => c.el)
      .join(", ") || officerEl;
  } else {
    // Mệnh Vượng -> xét đủ 3 nhóm Thực Thương / Tài / Quan Sát; mùa Hè Hỏa vượng ưu tiên Thủy Điều Hậu và tránh chồng hành >= 30%
    const drainOptions = [childEl, wealthEl, officerEl].filter(Boolean);
    const ranked = drainOptions
      .map((el) => {
        const v = getVal(el);
        let priority = 0;
        if (isSummerHeat && el === "Thủy") priority += 3;
        if (v < 25) priority += 2;
        if (v >= 30) priority -= 3;
        if (el === officerEl && !isSummerHeat && v < 25) priority += 1;
        return { el, val: v, priority };
      })
      .sort((a, b) => b.priority - a.priority || a.val - b.val);
    dungThan = ranked
      .slice(0, 2)
      .map((r) => r.el)
      .join(", ");
    kyThan = [dayElement, motherEl].filter(Boolean).join(", ");
  }

  return {
    menhStrength,
    cachCuc: `Cách ${cachName}`,
    dungThan,
    kyThan,
    isVuong,
  };
}

// ===== 4. TKĐX và THĐH cho từng Trụ =====

export function getTKDXPair(gan: string, zhi: string): [string, string] {
  const gIdx = GANS.indexOf(gan);
  const normZ = normalizeBaziZhi(zhi);
  const oppZ = ZHI_XUNG[normZ] || "";
  if (gIdx < 0 || !oppZ) return ["", ""];
  const g1 = GANS[(gIdx + 4) % 10]; // Can mà `gan` khắc (cùng cực tính)
  const g2 = GANS[(gIdx + 6) % 10]; // Can khắc `gan` (cùng cực tính)
  return [displayGanZhiTrad(g1, oppZ), displayGanZhiTrad(g2, oppZ)];
}

export function getTHDH(gan: string, zhi: string): string {
  const hopG = GAN_HOP[gan] || "";
  const hopZ = ZHI_HOP[normalizeBaziZhi(zhi)] || "";
  if (!hopG || !hopZ) return "";
  return displayGanZhiTrad(hopG, hopZ);
}

// Kiểm tra 2 Can Chi có TKĐX hay THĐH không
export function isPairTKDX(g1: string, z1: string, g2: string, z2: string): boolean {
  const i1 = GANS.indexOf(g1);
  const i2 = GANS.indexOf(g2);
  if (i1 < 0 || i2 < 0) return false;
  const nz1 = normalizeBaziZhi(z1);
  const nz2 = normalizeBaziZhi(z2);
  if (ZHI_XUNG[nz1] !== nz2) return false;
  const diff = (i2 - i1 + 10) % 10;
  return diff === 4 || diff === 6;
}

export function isPairTHDH(g1: string, z1: string, g2: string, z2: string): boolean {
  const nz1 = normalizeBaziZhi(z1);
  const nz2 = normalizeBaziZhi(z2);
  return GAN_HOP[g1] === g2 && ZHI_HOP[nz1] === nz2;
}

// ===== 5. Thần Sát truyền thống cho 4 Trụ & Đại Vận =====

export function getPillarTradShenSha(pillars: any[]) {
  const yearGan = pillars[0]?.gan || "";
  const yearZhi = normalizeBaziZhi(pillars[0]?.zhi || "");
  const monthZhi = normalizeBaziZhi(pillars[1]?.zhi || "");
  const dayGan = pillars[2]?.gan || "";
  const dayZhi = normalizeBaziZhi(pillars[2]?.zhi || "");

  const thienAtMap: Record<string, string[]> = {
    Giáp: ["Sửu", "Mùi"], Mậu: ["Sửu", "Mùi"], Canh: ["Sửu", "Mùi"],
    Ất: ["Tý", "Thân"], Kỷ: ["Tý", "Thân"],
    Bính: ["Hợi", "Dậu"], Đinh: ["Hợi", "Dậu"],
    Nhâm: ["Mão", "Tỵ"], Quý: ["Mão", "Tỵ"],
    Tân: ["Dần", "Ngọ"],
  };
  const phucTinhMap: Record<string, string[]> = {
    Giáp: ["Dần", "Tý"], Bính: ["Dần", "Tý"],
    Ất: ["Mão", "Sửu"], Quý: ["Mão", "Sửu"],
    Mậu: ["Thân"], Kỷ: ["Mùi"], Đinh: ["Hợi"],
    Canh: ["Ngọ"], Tân: ["Tỵ"], Nhâm: ["Thìn"],
  };
  // Từ Quán chính tông Tử Bình: tra cặp Can-Chi Nạp Âm đồng khí tại vị trí Lâm Quan
  const tuQuanPillarMap: Record<string, string> = {
    Giáp: "Canh Dần", Ất: "Tân Mão", Bính: "Ất Tỵ", Đinh: "Mậu Ngọ",
    Mậu: "Đinh Tỵ", Kỷ: "Canh Ngọ", Canh: "Nhâm Thân", Tân: "Quý Dậu",
    Nhâm: "Quý Hợi", Quý: "Nhâm Tuất",
  };
  const locMap: Record<string, string> = {
    Giáp: "Dần", Ất: "Mão", Bính: "Tỵ", Đinh: "Ngọ",
    Mậu: "Tỵ", Kỷ: "Ngọ", Canh: "Thân", Tân: "Dậu",
    Nhâm: "Hợi", Quý: "Tý",
  };
  const thaiCucMap: Record<string, string[]> = {
    Giáp: ["Tý", "Ngọ"], Ất: ["Tý", "Ngọ"],
    Bính: ["Mão", "Dậu"], Đinh: ["Mão", "Dậu"],
    Mậu: ["Thìn", "Tuất", "Sửu", "Mùi"], Kỷ: ["Thìn", "Tuất", "Sửu", "Mùi"],
    Canh: ["Dần", "Hợi"], Tân: ["Dần", "Hợi"],
    Nhâm: ["Tỵ", "Thân"], Quý: ["Tỵ", "Thân"],
  };
  const vanXuongMap: Record<string, string> = {
    Giáp: "Tỵ", Ất: "Ngọ", Bính: "Thân", Đinh: "Dậu",
    Mậu: "Thân", Kỷ: "Dậu", Canh: "Hợi", Tân: "Tý",
    Nhâm: "Dần", Quý: "Mão",
  };
  const daoHoaMap: Record<string, string> = {
    Thân: "Dậu", Tý: "Dậu", Thìn: "Dậu",
    Dần: "Mão", Ngọ: "Mão", Tuất: "Mão",
    Tỵ: "Ngọ", Dậu: "Ngọ", Sửu: "Ngọ",
    Hợi: "Tý", Mão: "Tý", Mùi: "Tý",
  };
  const trachMaMap: Record<string, string> = {
    Thân: "Dần", Tý: "Dần", Thìn: "Dần",
    Dần: "Thân", Ngọ: "Thân", Tuất: "Thân",
    Tỵ: "Hợi", Dậu: "Hợi", Sửu: "Hợi",
    Hợi: "Tỵ", Mão: "Tỵ", Mùi: "Tỵ",
  };
  const tuongTinhMap: Record<string, string> = {
    Thân: "Tý", Tý: "Tý", Thìn: "Tý",
    Dần: "Ngọ", Ngọ: "Ngọ", Tuất: "Ngọ",
    Tỵ: "Dậu", Dậu: "Dậu", Sửu: "Dậu",
    Hợi: "Mão", Mão: "Mão", Mùi: "Mão",
  };
  const kiepSatMap: Record<string, string> = {
    Thân: "Tỵ", Tý: "Tỵ", Thìn: "Tỵ",
    Dần: "Hợi", Ngọ: "Hợi", Tuất: "Hợi",
    Tỵ: "Dần", Dậu: "Dần", Sửu: "Dần",
    Hợi: "Thân", Mão: "Thân", Mùi: "Thân",
  };
  const hoaCaiMap: Record<string, string> = {
    Thân: "Thìn", Tý: "Thìn", Thìn: "Thìn",
    Dần: "Tuất", Ngọ: "Tuất", Tuất: "Tuất",
    Tỵ: "Sửu", Dậu: "Sửu", Sửu: "Sửu",
    Hợi: "Mùi", Mão: "Mùi", Mùi: "Mùi",
  };
  const thienDucMap: Record<string, string> = {
    Dần: "Đinh", Mão: "Thân", Thìn: "Nhâm", Tỵ: "Tân",
    Ngọ: "Hợi", Mùi: "Giáp", Thân: "Quý", Dậu: "Dần",
    Tuất: "Bính", Hợi: "Ất", Tý: "Tỵ", Sửu: "Canh",
  };
  const nguyetDucMap: Record<string, string> = {
    Dần: "Bính", Ngọ: "Bính", Tuất: "Bính",
    Thân: "Nhâm", Tý: "Nhâm", Thìn: "Nhâm",
    Hợi: "Giáp", Mão: "Giáp", Mùi: "Giáp",
    Tỵ: "Canh", Dậu: "Canh", Sửu: "Canh",
  };

  const evaluateZhi = (gan: string, zhi: string) => {
    const z = normalizeBaziZhi(zhi);
    const gz = `${gan} ${z}`;
    const catThan: string[] = [];
    const khacThan: string[] = [];

    const addCat = (s: string) => { if (!catThan.includes(s)) catThan.push(s); };
    const addKhac = (s: string) => { if (!khacThan.includes(s)) khacThan.push(s); };

    if (thienAtMap[dayGan]?.includes(z) || thienAtMap[yearGan]?.includes(z)) addCat("Thiên Ất");
    if (phucTinhMap[dayGan]?.includes(z) || phucTinhMap[yearGan]?.includes(z)) addCat("Phúc Tinh");
    if (tuQuanPillarMap[dayGan] === gz || tuQuanPillarMap[yearGan] === gz) addCat("Từ Quán");
    if (locMap[dayGan] === z) addCat("Lộc Thần");
    if (thaiCucMap[dayGan]?.includes(z) || thaiCucMap[yearGan]?.includes(z)) addCat("Thái Cực");
    if (vanXuongMap[dayGan] === z || vanXuongMap[yearGan] === z) addCat("Văn Xương");

    const td = thienDucMap[monthZhi];
    if (td && (gan === td || z === td)) addCat("Thiên Đức QN");
    const nd = nguyetDucMap[monthZhi];
    if (nd && gan === nd) addCat("Nguyệt Đức QN");

    if (tuongTinhMap[yearZhi] === z || tuongTinhMap[dayZhi] === z) addKhac("Tướng Tinh");
    if (kiepSatMap[yearZhi] === z || kiepSatMap[dayZhi] === z) addKhac("Kiếp Sát");
    if (trachMaMap[yearZhi] === z || trachMaMap[dayZhi] === z) addKhac("Trạch Mã");
    if (daoHoaMap[yearZhi] === z || daoHoaMap[dayZhi] === z) addKhac("Đào Hoa");
    if (hoaCaiMap[yearZhi] === z || hoaCaiMap[dayZhi] === z) addKhac("Hoa Cái");

    return { catThan, khacThan };
  };

  // Thần Sát Đại Vận theo chuẩn bảng truyền thống: tính theo Trụ Ngày (Can Ngày & Chi Ngày)
  const evaluateDaYunStars = (_gan: string, zhi: string): string[] => {
    const z = normalizeBaziZhi(zhi);
    const stars: string[] = [];
    const add = (s: string) => { if (!stars.includes(s)) stars.push(s); };
    if (thienAtMap[dayGan]?.includes(z)) add("Thiên Ất");
    if (locMap[dayGan] === z) add("Lộc Thần");
    if (daoHoaMap[dayZhi] === z) add("Đào Hoa");
    if (trachMaMap[dayZhi] === z) add("Trạch Mã");
    return stars;
  };

  return {
    pillars: pillars.map((p) => evaluateZhi(p.gan, p.zhi)),
    evaluateDaYunStars,
  };
}

// ===== 6. Cảnh báo tự động dưới cùng Phần 1 =====

export function buildNatalWarnings(pillars: any[]): string[] {
  const warnings: string[] = [];
  const zhis = pillars.map((p) => normalizeBaziZhi(p.zhi));
  const gans = pillars.map((p) => p.gan);

  // 1. Địa chi lặp >= 3 lần (hoặc >= 2 lần thuộc Tự Hình: Thìn Ngọ Dậu Hợi)
  const zhiCounts: Record<string, number> = {};
  zhis.forEach((z) => {
    zhiCounts[z] = (zhiCounts[z] || 0) + 1;
  });
  const selfPunish = new Set(["Thìn", "Ngọ", "Dậu", "Hợi"]);
  const warnedZhiPairs = new Set<string>();

  Object.entries(zhiCounts).forEach(([z, count]) => {
    if (count >= 3 || (count === 2 && selfPunish.has(z))) {
      const opp = ZHI_XUNG[z];
      const zDisp = displayZhiTrad(z);
      const oppDisp = displayZhiTrad(opp);
      const key = [z, opp].sort().join("-");
      if (!warnedZhiPairs.has(key)) {
        warnedZhiPairs.add(key);
        warnings.push(
          `Tứ trụ có ${count} ${zDisp}, khi nào gặp đại vận, lưu niên (năm) ${oppDisp}, ${zDisp} thì lưu ý năm, tháng, ngày, giờ ${oppDisp} - ${zDisp}`
        );
      }
    }
  });

  // 2. Địa chi Lục Xung trong Tứ Trụ
  for (let i = 0; i < zhis.length; i++) {
    for (let j = i + 1; j < zhis.length; j++) {
      if (ZHI_XUNG[zhis[i]] === zhis[j]) {
        const key = [zhis[i], zhis[j]].sort().join("-");
        if (!warnedZhiPairs.has(key)) {
          warnedZhiPairs.add(key);
          const a = displayZhiTrad(zhis[i]);
          const b = displayZhiTrad(zhis[j]);
          warnings.push(
            `Tứ trụ có ${a} ${b} xung, khi nào gặp đại vận, lưu niên (năm) ${a}, ${b} thì lưu ý năm, tháng, ngày, giờ ${a} - ${b}`
          );
        }
      }
    }
  }

  // 3. Thiên Can đồng tính khắc/xung nhau trong Tứ Trụ
  const warnedGanPairs = new Set<string>();
  for (let i = 0; i < gans.length; i++) {
    for (let j = i + 1; j < gans.length; j++) {
      const i1 = GANS.indexOf(gans[i]);
      const i2 = GANS.indexOf(gans[j]);
      if (i1 < 0 || i2 < 0) continue;
      const diff = (i2 - i1 + 10) % 10;
      if (diff === 4 || diff === 6) {
        // Sắp xếp Can khắc đứng trước (ví dụ Ất Kỷ xung)
        const attacker = diff === 4 ? gans[i] : gans[j];
        const target = diff === 4 ? gans[j] : gans[i];
        const key = `${attacker}-${target}`;
        if (!warnedGanPairs.has(key)) {
          warnedGanPairs.add(key);
          warnings.push(
            `Tứ trụ có ${attacker} ${target} xung, khi nào gặp đại vận, lưu niên (năm) ${attacker}, ${target} thì lưu ý năm, tháng, ngày, giờ ${attacker} - ${target}`
          );
        }
      }
    }
  }

  return warnings;
}

// ===== 7. Công thức Hình · Xung · Phá · Tam Hợp · Tam Hội (Bảng 2) =====

const SELF_PUNISH_ZHIS = new Set(["Thìn", "Ngọ", "Dậu", "Hợi"]);

const TAM_HOP_GROUPS: Array<{ members: [string, string, string]; label: string }> = [
  { members: ["Thân", "Tý", "Thìn"], label: "*thân tý thìn" },
  { members: ["Hợi", "Mão", "Mùi"], label: "*hợi mão mùi" },
  { members: ["Dần", "Ngọ", "Tuất"], label: "*dần ngọ tuất" },
  { members: ["Tỵ", "Dậu", "Sửu"], label: "*tỵ dậu sửu" },
];

const TAM_HOI_GROUPS: Array<{ members: [string, string, string]; label: string }> = [
  { members: ["Dần", "Mão", "Thìn"], label: "#dần mão thìn" },
  { members: ["Tỵ", "Ngọ", "Mùi"], label: "#tỵ ngọ mùi" },
  { members: ["Thân", "Dậu", "Tuất"], label: "#thân dậu tuất" },
  { members: ["Hợi", "Tý", "Sửu"], label: "#hợi tý sửu" },
];

const PILLAR_SHORT_NAMES = ["năm", "tháng", "ngày", "giờ"];

function formatCountName(count: number, name: string): string {
  const lower = displayZhiTrad(name).toLowerCase();
  return count > 1 ? `${count}${lower}` : lower;
}

function formatCountGan(count: number, gan: string): string {
  const lower = gan.toLowerCase();
  return count > 1 ? `${count}${lower}` : lower;
}

// Tương tác giữa 1 Đại Vận và 4 trụ nguyên cục (ghi trong Cột 1 của Bảng 2)
export function computeDaYunNatalInteractions(
  dvGan: string,
  dvZhi: string,
  pillars: any[]
): string[] {
  const lines: string[] = [];
  const normDvZ = normalizeBaziZhi(dvZhi);

  const natalZhiCounts: Record<string, number> = {};
  const natalGanCounts: Record<string, number> = {};
  pillars.forEach((p) => {
    const nz = normalizeBaziZhi(p.zhi);
    natalZhiCounts[nz] = (natalZhiCounts[nz] || 0) + 1;
    natalGanCounts[p.gan] = (natalGanCounts[p.gan] || 0) + 1;
  });

  // 1. Tam Hình (3H) ưu tiên lên đầu khi Đại Vận bổ sung chi còn thiếu
  const dvPoolZhis = new Set([...Object.keys(natalZhiCounts), normDvZ]);
  if (
    ["Dần", "Tỵ", "Thân"].includes(normDvZ) &&
    ["Dần", "Tỵ", "Thân"].every((z) => dvPoolZhis.has(z))
  ) {
    lines.push("3H DẦN TỴ THÂN");
  }
  if (
    ["Sửu", "Tuất", "Mùi"].includes(normDvZ) &&
    ["Sửu", "Tuất", "Mùi"].every((z) => dvPoolZhis.has(z))
  ) {
    lines.push("3H SỬU TUẤT MÙI");
  }

  // 2. Chi Đại Vận Tự Hình hoặc Nhị Hình Chi nguyên cục (H) — đồng bộ với baziEngine.ts
  if (SELF_PUNISH_ZHIS.has(normDvZ) && natalZhiCounts[normDvZ]) {
    const cnt = natalZhiCounts[normDvZ];
    lines.push(
      `${cnt > 1 ? cnt + " " : ""}HÌNH ${displayZhiTrad(normDvZ).toUpperCase()}`
    );
  }
  const punishPairs: Array<[string, string]> = [
    ["Tý", "Mão"], ["Mão", "Tý"],
    ["Dần", "Tỵ"], ["Tỵ", "Dần"],
    ["Tỵ", "Thân"], ["Thân", "Tỵ"],
    ["Sửu", "Tuất"], ["Tuất", "Sửu"],
    ["Tuất", "Mùi"], ["Mùi", "Tuất"],
  ];
  const seenPunish = new Set<string>();
  punishPairs.forEach(([a, b]) => {
    if (a === normDvZ && natalZhiCounts[b] && !seenPunish.has(b)) {
      seenPunish.add(b);
      lines.push(
        `${displayZhiTrad(a).toUpperCase()} HÌNH ${natalZhiCounts[b] > 1 ? natalZhiCounts[b] + " " : ""}${displayZhiTrad(b).toUpperCase()}`
      );
    }
  });

  // 3. Chi Đại Vận xung Chi nguyên cục
  const oppZ = ZHI_XUNG[normDvZ];
  if (oppZ && natalZhiCounts[oppZ]) {
    const cnt = natalZhiCounts[oppZ];
    lines.push(
      `${displayZhiTrad(normDvZ).toUpperCase()} XUNG ${cnt > 1 ? cnt + " " : ""}${displayZhiTrad(oppZ).toUpperCase()}`
    );
  }

  // 3. Can Đại Vận xung / phá Can nguyên cục
  const dvGanIdx = GANS.indexOf(dvGan);
  if (dvGanIdx >= 0) {
    const dvTotalCount = (natalGanCounts[dvGan] || 0) + 1;
    const prefix = dvTotalCount > 1 ? `${dvTotalCount} ` : "";
    const targetPha = GANS[(dvGanIdx + 4) % 10];  // dvGan khắc targetPha -> PHÁ
    const targetXung = GANS[(dvGanIdx + 6) % 10]; // targetXung khắc dvGan -> XUNG

    if (natalGanCounts[targetXung]) {
      const tCnt = natalGanCounts[targetXung];
      lines.push(
        `${prefix}${dvGan.toUpperCase()} XUNG ${tCnt > 1 ? tCnt + " " : ""}${targetXung.toUpperCase()}`
      );
    }
    if (natalGanCounts[targetPha]) {
      const tCnt = natalGanCounts[targetPha];
      lines.push(
        `${prefix}${dvGan.toUpperCase()} PHÁ ${tCnt > 1 ? tCnt + " " : ""}${targetPha.toUpperCase()}`
      );
    }
  }

  return lines;
}

// Tạo nhãn tkđx / thđh của 1 cặp Can Chi với 4 trụ Tứ Trụ + Đại Vận
function getPairBadgesAgainstChart(
  gan: string,
  zhi: string,
  pillars: any[],
  dv?: { gan: string; zhi: string; isPreLuck: boolean },
  tv?: { gan: string; zhi: string }
) {
  const tkdxTargets: string[] = [];
  const thdhTargets: string[] = [];
  let tkdxPillarCount = 0;
  let tkdxWithDv = false;
  let tueVan = false;

  if (dv && !dv.isPreLuck) {
    if (gan === dv.gan && normalizeBaziZhi(zhi) === normalizeBaziZhi(dv.zhi)) {
      tueVan = true;
    }
  }

  pillars.forEach((p, idx) => {
    if (isPairTKDX(gan, zhi, p.gan, p.zhi)) {
      tkdxTargets.push(PILLAR_SHORT_NAMES[idx]);
      tkdxPillarCount++;
    }
    if (isPairTHDH(gan, zhi, p.gan, p.zhi)) {
      thdhTargets.push(PILLAR_SHORT_NAMES[idx]);
    }
  });

  if (dv) {
    if (isPairTKDX(gan, zhi, dv.gan, dv.zhi)) {
      tkdxTargets.push("đv");
      tkdxWithDv = true;
    }
    if (isPairTHDH(gan, zhi, dv.gan, dv.zhi)) {
      thdhTargets.push("đv");
    }
  }

  if (tv) {
    if (isPairTKDX(gan, zhi, tv.gan, tv.zhi)) {
      tkdxTargets.push("tv");
    }
    if (isPairTHDH(gan, zhi, tv.gan, tv.zhi)) {
      thdhTargets.push("tv");
    }
  }

  return {
    tueVan,
    tkdxLabel: tkdxTargets.length > 0 ? `tkđx ${tkdxTargets.join(",")}` : "",
    thdhLabel: thdhTargets.length > 0 ? `thđh ${thdhTargets.join(",")}` : "",
    tkdxPillarCount,
    tkdxWithDv,
  };
}

// Kiểm tra Tam Hợp & Tam Hội được kích hoạt bởi 1 Chi (LN hoặc TV)
function findTriggeredTriads(baseZhis: string[], addedZhi: string): string[] {
  const normAdded = normalizeBaziZhi(addedZhi);
  const baseSet = new Set(baseZhis.map(normalizeBaziZhi));
  const combinedSet = new Set([...baseSet, normAdded]);
  const results: string[] = [];

  for (const grp of TAM_HOP_GROUPS) {
    const alreadyComplete = grp.members.every((m) => baseSet.has(m));
    const nowComplete = grp.members.every((m) => combinedSet.has(m));
    if (!alreadyComplete && nowComplete) {
      results.push(grp.label);
    }
  }
  for (const grp of TAM_HOI_GROUPS) {
    const alreadyComplete = grp.members.every((m) => baseSet.has(m));
    const nowComplete = grp.members.every((m) => combinedSet.has(m));
    if (!alreadyComplete && nowComplete) {
      results.push(grp.label);
    }
  }
  return results;
}

// Tính chuỗi Hình · Xung · Phá trong Cột 5 cho 1 năm (kích hoạt bởi Lưu Niên & Tiểu Vận)
function computeYearDetailInteractions(
  pillars: any[],
  dv: { gan: string; zhi: string; isPreLuck: boolean },
  ln: { gan: string; zhi: string },
  tv: { gan: string; zhi: string },
  isBirthYear: boolean
): { text: string; hasHeavyInteraction: boolean } {
  const poolZhis: string[] = pillars.map((p) => normalizeBaziZhi(p.zhi));
  const poolGans: string[] = pillars.map((p) => p.gan);

  // Chỉ cộng Đại Vận chính vào pool khi đã vào Đại Vận (khối tiền vận trùng Trụ Tháng nguyên cục nên không cộng lặp)
  if (!dv.isPreLuck) {
    poolZhis.push(normalizeBaziZhi(dv.zhi));
    poolGans.push(dv.gan);
  }

  const lnZ = normalizeBaziZhi(ln.zhi);
  const tvZ = normalizeBaziZhi(tv.zhi);
  // Duy nhất Lưu Niên (Năm AL) tại năm sinh (age = 1) trùng với Trụ Năm nguyên cục nên không cộng trùng cả Can lẫn Chi.
  if (!isBirthYear) {
    poolZhis.push(lnZ);
    poolGans.push(ln.gan);
  }
  poolZhis.push(tvZ);
  poolGans.push(tv.gan);

  const zhiCount: Record<string, number> = {};
  poolZhis.forEach((z) => {
    zhiCount[z] = (zhiCount[z] || 0) + 1;
  });

  const ganCount: Record<string, number> = {};
  poolGans.forEach((g) => {
    ganCount[g] = (ganCount[g] || 0) + 1;
  });

  const activeZhis = new Set([lnZ, tvZ]);
  const parts: string[] = [];
  let hasHeavyInteraction = false;

  // 1. Tam Hình (3H: Dần-Tỵ-Thân, Sửu-Tuất-Mùi) ưu tiên lên đầu
  const tripleGroups: Array<{ members: [string, string, string]; label: string }> = [
    { members: ["Dần", "Tỵ", "Thân"], label: "3H dần tỵ thân" },
    { members: ["Sửu", "Tuất", "Mùi"], label: "3H sửu tuất mùi" },
  ];
  tripleGroups.forEach((grp) => {
    const allPresent = grp.members.every((m) => (zhiCount[m] || 0) > 0);
    const triggered = grp.members.some((m) => activeZhis.has(m));
    if (allPresent && triggered) {
      hasHeavyInteraction = true;
      parts.push(grp.label);
    }
  });

  // 2. Tự Hình (Thìn, Ngọ, Dậu, Hợi) được kích hoạt bởi LN hoặc TV
  const seenSelfPunish = new Set<string>();
  [lnZ, tvZ].forEach((z) => {
    if (SELF_PUNISH_ZHIS.has(z) && zhiCount[z] >= 2 && !seenSelfPunish.has(z)) {
      seenSelfPunish.add(z);
      const pairs = zhiCount[z] - 1;
      if (pairs >= 2) hasHeavyInteraction = true;
      parts.push(`${pairs > 1 ? pairs : ""}H ${displayZhiTrad(z).toLowerCase()}`);
    }
  });

  // 3. Nhị Hình (Tý-Mão, Dần-Tỵ, Tỵ-Thân, Sửu-Tuất, Tuất-Mùi) kích hoạt bởi LN hoặc TV — đồng bộ với baziEngine.ts
  const binaryPunishPairs: Array<[string, string]> = [
    ["Tý", "Mão"],
    ["Dần", "Tỵ"],
    ["Tỵ", "Thân"],
    ["Sửu", "Tuất"],
    ["Tuất", "Mùi"],
  ];
  binaryPunishPairs.forEach(([a, b]) => {
    if ((zhiCount[a] || 0) > 0 && (zhiCount[b] || 0) > 0) {
      if (activeZhis.has(a) || activeZhis.has(b)) {
        const first = activeZhis.has(a) ? a : b;
        const second = first === a ? b : a;
        parts.push(`${formatCountName(zhiCount[first], first)} H ${formatCountName(zhiCount[second], second)}`);
      }
    }
  });

  // 4. Lục Xung Địa Chi được kích hoạt bởi LN hoặc TV
  const seenClash = new Set<string>();
  const addClash = (primaryZ: string) => {
    const opp = ZHI_XUNG[primaryZ];
    if (!opp || !zhiCount[opp]) return;
    const key = [primaryZ, opp].sort().join("-");
    if (seenClash.has(key)) return;
    seenClash.add(key);
    if (zhiCount[primaryZ] >= 3 || zhiCount[opp] >= 3) {
      hasHeavyInteraction = true;
    }
    parts.push(`${formatCountName(zhiCount[primaryZ], primaryZ)} X ${formatCountName(zhiCount[opp], opp)}`);
  };
  addClash(lnZ);
  addClash(tvZ);

  // 5. Thiên Can Xung & Phá được kích hoạt bởi LN hoặc TV
  // Quy tắc trong bảng truyền thống:
  //   - A khắc B (cùng cực tính, (idxA+4)%10 === idxB) -> "A phá B"
  //   - A bị B khắc (cùng cực tính, (idxA+6)%10 === idxB) -> "A X B"
  const seenGanPair = new Set<string>();
  const evaluateGan = (g: string) => {
    const idx = GANS.indexOf(g);
    if (idx < 0) return;
    const targetPha = GANS[(idx + 4) % 10];  // g khắc targetPha
    const targetXung = GANS[(idx + 6) % 10]; // targetXung khắc g

    if ((ganCount[targetPha] || 0) > 0) {
      const key = [g, targetPha].sort().join("-");
      if (!seenGanPair.has(key)) {
        seenGanPair.add(key);
        if (!dv.isPreLuck && (ganCount[g] >= 3 || ganCount[targetPha] >= 3)) {
          hasHeavyInteraction = true;
        }
        parts.push(`${formatCountGan(ganCount[g], g)} phá ${formatCountGan(ganCount[targetPha], targetPha)}`);
      }
    }
    if ((ganCount[targetXung] || 0) > 0) {
      const key = [g, targetXung].sort().join("-");
      if (!seenGanPair.has(key)) {
        seenGanPair.add(key);
        if (!dv.isPreLuck && (ganCount[g] >= 3 || ganCount[targetXung] >= 3)) {
          hasHeavyInteraction = true;
        }
        parts.push(`${formatCountGan(ganCount[g], g)} X ${formatCountGan(ganCount[targetXung], targetXung)}`);
      }
    }
  };
  evaluateGan(ln.gan);
  if (tv.gan !== ln.gan) {
    evaluateGan(tv.gan);
  }

  return {
    text: parts.join(", "),
    hasHeavyInteraction,
  };
}

// ===== 8. Builder tổng hợp cho cả 2 bảng truyền thống =====

export interface TraditionalDaYunBlock {
  index: number; // 0 = trước đại vận 1 (Nguyệt lệnh), 1..9 = Đại Vận 1..9
  isPreLuck: boolean;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  gan: string;
  zhi: string;
  ganZhiDisplay: string;
  thapThan: string;
  stars: string[];
  tkdxLabel: string;
  thdhLabel: string;
  natalInteractions: string[];
  years: TraditionalYearRow[];
}

export interface TraditionalYearRow {
  year: number;
  age: number;
  isFirstInDaYun: boolean;
  lnGan: string;
  lnZhi: string;
  lnDisplay: string;
  tvGan: string;
  tvZhi: string;
  tvDisplay: string;
  lnTueVan: boolean;
  lnTkdxLabel: string;
  lnThdhLabel: string;
  lnTriads: string[];
  lnSeverity: "red" | "blue" | "light-blue" | "yellow" | "none";
  tvTueVan: boolean;
  tvTkdxLabel: string;
  tvThdhLabel: string;
  tvTriads: string[];
  detailText: string;
  detailHighlight: "blue" | "light" | "none";
}

export interface TraditionalTuTruData {
  personName: string;
  solarDateStr: string;
  lunarDateStr: string;
  genderLabel: string;
  monthTkNum: number;
  nhna: string;
  cungSanh: string;
  cungPhi: string;
  mangDisplay: string;
  thaiNguyenDisplay: string;
  luckStartSummary: string;
  luckStartDateStr: string;
  menhStrength: string;
  cachCuc: string;
  dungThan: string;
  kyThan: string;
  pillars: Array<{
    title: string;
    gan: string;
    zhi: string;
    ganZhiUpper: string;
    naYinCode: string;
    dayMasterAtZhi: string; // Hàng 1 cột 3: Nhật chủ tại Chi trụ
    chuTinh: string;        // Hàng 2 cột 1-2: Chủ tinh (Trụ ngày trống)
    ganAtDayZhi: string;    // Hàng 2 cột 3: Can trụ tại Chi ngày
    hiddenStems: Array<{
      gan: string;
      shortThapThan: string;
      stageAtDayZhi: string;
    }>;
    catThan: string[];
    khacThan: string[];
    tkdxPair: [string, string];
    thdh: string;
  }>;
  daYunBlocks: TraditionalDaYunBlock[];
  warnings: string[];
}

export function buildTraditionalTuTruData(
  lunar: any,
  pillars: any[],
  gender: "male" | "female",
  personName: string
): TraditionalTuTruData | null {
  if (!lunar || !pillars || pillars.length < 4) return null;

  const solar = lunar.getSolar();
  const sDay = String(solar.getDay()).padStart(2, "0");
  const sMonth = String(solar.getMonth()).padStart(2, "0");
  const sYear = solar.getYear();
  const sHour = solar.getHour();
  const sMin = solar.getMinute();

  const lDay = String(lunar.getDay()).padStart(2, "0");
  const rawLMonth = lunar.getMonth();
  const isLeapLMonth = rawLMonth < 0;
  const lMonth = String(Math.abs(rawLMonth)).padStart(2, "0");
  const lYear = lunar.getYear();

  const padMin = sMin > 0 ? `${String(sMin).padStart(2, "0")}` : "00";
  const timePrefix = `${sHour}h${padMin}`;
  const solarDateStr = `${timePrefix}, ngày ${sDay}/${sMonth}/${sYear} DL`;
  const lunarDateStr = `${timePrefix}, ngày ${lDay}/${lMonth}${isLeapLMonth ? " nhuận" : ""}/${lYear} ÂL`;

  const yearGan = pillars[0].gan;
  const yearZhi = normalizeBaziZhi(pillars[0].zhi);
  const monthGan = pillars[1].gan;
  const monthZhi = normalizeBaziZhi(pillars[1].zhi);
  const dayGan = pillars[2].gan;
  const dayZhi = normalizeBaziZhi(pillars[2].zhi);
  const hourGan = pillars[3].gan;
  const hourZhi = normalizeBaziZhi(pillars[3].zhi);

  const isYangYear = GAN_INFO[yearGan]?.polarity === "Yang";
  const genderLabel =
    gender === "male"
      ? isYangYear
        ? "Dương Nam"
        : "Âm Nam"
      : isYangYear
        ? "Dương Nữ"
        : "Âm Nữ";

  // Tháng tiết khí (Dần=1, Mão=2, ..., Hợi=10, Tý=11, Sửu=12)
  const monthTkNum = ((ZHIS.indexOf(monthZhi) - 2 + 12) % 12) + 1;

  const nhna = pillars[0].nayin || getNaYinFromGanZhi(yearGan, yearZhi);
  const baziBirthYear = getBaziBirthYear(lunar);
  const cungSanh = getCungSanh(yearGan, yearZhi);
  const cungPhi = getCungPhi(baziBirthYear, gender);

  // Mạng (Mệnh Cung) & Thai Nguyên kèm mã hành (K/M/T/H/O)
  const menhCung = getMenhCung(ZHIS.indexOf(monthZhi), ZHIS.indexOf(hourZhi), yearGan);
  const [mcG, mcZ] = menhCung.split(" ");
  const mcNaYin = getNaYinFromGanZhi(mcG, mcZ);
  const mangDisplay = `${displayGanZhiTrad(mcG, mcZ)} (${getNaYinElementCode(mcNaYin)})`;

  const thaiNguyen = getThaiNguyen(monthGan, monthZhi);
  const [tnG, tnZ] = thaiNguyen.split(" ");
  const tnNaYin = getNaYinFromGanZhi(tnG, tnZ);
  const thaiNguyenDisplay = `${displayGanZhiTrad(tnG, tnZ)} (${getNaYinElementCode(tnNaYin)})`;

  // Khởi vận & Đại Vận chuẩn theo 12 Tiết Lệnh, tỷ lệ 1:120 (cộng trực tiếp vào ngày sinh gốc)
  const giaoVan = calculateExactGiaoVan(lunar, yearGan, gender);
  const isForward = giaoVan.isForward;
  const luckStartSummary = `${giaoVan.offsetYears} tuổi ${giaoVan.offsetMonths} tháng ${giaoVan.offsetDays} ngày vận ${isForward ? "thuận" : "nghịch"}`;
  const firstDyStartYear = giaoVan.firstStartYear;
  const luckStartDateStr = giaoVan.giaoVanNote;

  // Cách cục, Mệnh Vượng/Nhược, Dụng/Kỵ thần
  const { menhStrength, cachCuc, dungThan, kyThan } = determineCachCucAndDungThan(pillars);

  // Thần Sát 4 trụ & Đại Vận
  const { pillars: shenShaList, evaluateDaYunStars } = getPillarTradShenSha(pillars);

  // Chi tiết 4 trụ cho Bảng 1
  const pillarTitles = ["NĂM", "THÁNG", "NGÀY", "GIỜ"];
  const formattedPillars = pillars.map((p, i) => {
    const normZ = normalizeBaziZhi(p.zhi);
    const naYin = p.nayin || getNaYinFromGanZhi(p.gan, normZ);
    const naYinCode = getNaYinElementCode(naYin);
    const hidden = (TANG_DON[normZ] || []).map((hg) => ({
      gan: hg,
      shortThapThan: formatShortThapThan(getThapThan(dayGan, hg)),
      stageAtDayZhi: formatShortTruongSinh(getTruongSinh(hg, dayZhi)),
    }));
    return {
      title: pillarTitles[i],
      gan: p.gan,
      zhi: normZ,
      ganZhiUpper: displayGanZhiTrad(p.gan, normZ).toUpperCase(),
      naYinCode,
      dayMasterAtZhi: formatShortTruongSinh(getTruongSinh(dayGan, normZ)),
      chuTinh: i === 2 ? "" : formatTraditionalThapThan(getThapThan(dayGan, p.gan)),
      ganAtDayZhi: formatShortTruongSinh(getTruongSinh(p.gan, dayZhi)),
      hiddenStems: hidden,
      catThan: shenShaList[i]?.catThan || [],
      khacThan: shenShaList[i]?.khacThan || [],
      tkdxPair: getTKDXPair(p.gan, normZ),
      thdh: getTHDH(p.gan, normZ),
    };
  });

  // Xây dựng 10 khối Đại Vận (Khối 0: giai đoạn trước ĐV 1 ứng Trụ Tháng; Khối 1..9: các Đại Vận chính)
  const blocks: TraditionalDaYunBlock[] = [];

  const hourGanIdx = GANS.indexOf(hourGan);
  const hourZhiIdx = ZHIS.indexOf(hourZhi);
  const xiaoYunDir = isForward ? 1 : -1;

  const getYearGanZhi = (y: number) => {
    const sy = Solar.fromYmdHms(y, 7, 1, 12, 0, 0);
    const gz = translateGanZhi(sy.getLunar().getEightChar().getYear());
    const [g, rawZ] = gz.split(" ");
    return { g, z: normalizeBaziZhi(rawZ || "") };
  };

  const getXiaoYunGanZhi = (age: number) => {
    const gIdx = ((hourGanIdx + xiaoYunDir * age) % 10 + 10) % 10;
    const zIdx = ((hourZhiIdx + xiaoYunDir * age) % 12 + 12) % 12;
    return { g: GANS[gIdx] || "", z: ZHIS[zIdx] || "" };
  };

  const buildYearRowsForBlock = (
    dvGan: string,
    dvZhi: string,
    isPreLuck: boolean,
    startY: number,
    endY: number
  ): TraditionalYearRow[] => {
    const rows: TraditionalYearRow[] = [];
    const baseZhisForTriad = [
      ...pillars.map((p) => normalizeBaziZhi(p.zhi)),
      ...(!isPreLuck ? [normalizeBaziZhi(dvZhi)] : []),
    ];

    for (let y = startY; y <= endY; y++) {
      const age = y - baziBirthYear + 1;
      const ln = getYearGanZhi(y);
      const tv = getXiaoYunGanZhi(age);

      const dvObj = { gan: dvGan, zhi: dvZhi, isPreLuck };
      const lnBadges = getPairBadgesAgainstChart(ln.g, ln.z, pillars, dvObj, {
        gan: tv.g,
        zhi: tv.z,
      });
      const tvBadges = getPairBadgesAgainstChart(tv.g, tv.z, pillars, dvObj);

      const lnTriads = findTriggeredTriads(baseZhisForTriad, ln.z);
      const tvTriads = findTriggeredTriads(baseZhisForTriad, tv.z);

      const detail = computeYearDetailInteractions(
        pillars,
        dvObj,
        { gan: ln.g, zhi: ln.z },
        { gan: tv.g, zhi: tv.z },
        y === baziBirthYear
      );

      // Xác định mức độ màu ô Ghi chú Lưu Niên giống PDF 2:
      // - Đỏ: Tuế Vận hoặc TKĐX >= 2 trụ nguyên cục
      // - Xanh dương đậm: TKĐX 1 trụ / ĐV hoặc năm có Hình/Xung/Phá nặng (3H, 2H+, 3+ Can/Chi)
      // - Xanh dương nhạt: TKĐX Tiểu Vận
      // - Vàng: THĐH
      let lnSeverity: TraditionalYearRow["lnSeverity"] = "none";
      if (lnBadges.tueVan || lnBadges.tkdxPillarCount >= 2) {
        lnSeverity = "red";
      } else if (
        lnBadges.tkdxPillarCount === 1 ||
        lnBadges.tkdxWithDv ||
        detail.hasHeavyInteraction
      ) {
        lnSeverity = "blue";
      } else if (lnBadges.tkdxLabel) {
        lnSeverity = "light-blue";
      } else if (lnBadges.thdhLabel) {
        lnSeverity = "yellow";
      }

      // Nền ô Chi tiết Tương Tác (Cột 5): chỉ tô xanh dương đậm khi có tương tác nặng (3H, 2H+, 3+ Can/Chi)
      let detailHighlight: TraditionalYearRow["detailHighlight"] = "none";
      if (detail.hasHeavyInteraction) {
        detailHighlight = "blue";
      } else if (detail.text.length > 0) {
        detailHighlight = "light";
      }

      rows.push({
        year: y,
        age,
        isFirstInDaYun: y === startY,
        lnGan: ln.g,
        lnZhi: ln.z,
        lnDisplay: displayGanZhiTrad(ln.g, ln.z),
        tvGan: tv.g,
        tvZhi: tv.z,
        tvDisplay: displayGanZhiTrad(tv.g, tv.z),
        lnTueVan: lnBadges.tueVan,
        lnTkdxLabel: lnBadges.tkdxLabel,
        lnThdhLabel: lnBadges.thdhLabel,
        lnTriads,
        lnSeverity,
        tvTueVan: tvBadges.tueVan,
        tvTkdxLabel: tvBadges.tkdxLabel,
        tvThdhLabel: tvBadges.thdhLabel,
        tvTriads,
        detailText: detail.text,
        detailHighlight,
      });
    }
    return rows;
  };

  // Khối 0: Trước Đại Vận 1 (nếu firstDyStartYear > baziBirthYear)
  if (firstDyStartYear > baziBirthYear) {
    const preEndYear = firstDyStartYear - 1;
    const preStartAge = 1;
    const preEndAge = preEndYear - baziBirthYear + 1;
    blocks.push({
      index: 0,
      isPreLuck: true,
      startYear: baziBirthYear,
      endYear: preEndYear,
      startAge: preStartAge,
      endAge: preEndAge,
      gan: monthGan,
      zhi: monthZhi,
      ganZhiDisplay: displayGanZhiTrad(monthGan, monthZhi),
      thapThan: formatTraditionalThapThan(getThapThan(dayGan, monthGan)),
      stars: [],
      tkdxLabel: "",
      thdhLabel: "",
      natalInteractions: [],
      years: buildYearRowsForBlock(monthGan, monthZhi, true, baziBirthYear, preEndYear),
    });
  }

  // Khối 1..9 (hoặc 10 khối nếu không có giai đoạn trước ĐV 1)
  const monthGanIdx = GANS.indexOf(monthGan);
  const monthZhiIdx = ZHIS.indexOf(monthZhi);
  const daYunDir = isForward ? 1 : -1;
  const maxDaYuns = blocks.length > 0 ? 9 : 10;

  for (let i = 0; i < maxDaYuns; i++) {
    const step = i + 1;
    const g = GANS[((monthGanIdx + daYunDir * step) % 10 + 10) % 10] || "";
    const z = ZHIS[((monthZhiIdx + daYunDir * step) % 12 + 12) % 12] || "";
    const startY = firstDyStartYear + i * 10;
    const endY = startY + 9;
    const startAge = startY - baziBirthYear + 1;
    const endAge = startAge + 9;

    const badges = getPairBadgesAgainstChart(g, z, pillars);
    const stars = evaluateDaYunStars(g, z);
    const natalInteractions = computeDaYunNatalInteractions(g, z, pillars);

    blocks.push({
      index: i + 1,
      isPreLuck: false,
      startYear: startY,
      endYear: endY,
      startAge,
      endAge,
      gan: g,
      zhi: z,
      ganZhiDisplay: displayGanZhiTrad(g, z),
      thapThan: formatTraditionalThapThan(getThapThan(dayGan, g)),
      stars,
      tkdxLabel: badges.tkdxLabel,
      thdhLabel: badges.thdhLabel,
      natalInteractions,
      years: buildYearRowsForBlock(g, z, false, startY, endY),
    });
  }

  const warnings = buildNatalWarnings(pillars);

  return {
    personName: (personName || "ĐƯƠNG SỐ").trim().toUpperCase(),
    solarDateStr,
    lunarDateStr,
    genderLabel,
    monthTkNum,
    nhna,
    cungSanh,
    cungPhi,
    mangDisplay,
    thaiNguyenDisplay,
    luckStartSummary,
    luckStartDateStr,
    menhStrength,
    cachCuc,
    dungThan,
    kyThan,
    pillars: formattedPillars,
    daYunBlocks: blocks,
    warnings,
  };
}
