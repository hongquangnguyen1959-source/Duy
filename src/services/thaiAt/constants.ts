export interface ThaiAtPalaceDef {
  id: string;
  name: string;
  direction: string;
  isChinh: boolean;
  bietSo?: number;
  polarity: 'Dương' | 'Âm'; // Chính cung vs Gián thần (Nhị Mục)
  thaiAtPolarity?: 'Dương' | 'Âm'; // Cung Thái Ất Dương {3,4,8,9} vs Âm {1,2,6,7}
  side: 'Nội (Trợ Chủ)' | 'Ngoại (Trợ Khách)';
  chi?: string;
}

export const THAI_AT_16_PALACES: ThaiAtPalaceDef[] = [
  // 16 Cung theo chuẩn Thái Ất Thần Kinh (Cuốn 6)
  { id: 't1', name: 'Tý', direction: 'Bắc', isChinh: true, bietSo: 8, polarity: 'Dương', thaiAtPolarity: 'Dương', side: 'Nội (Trợ Chủ)', chi: 'Tý' },
  { id: 't2', name: 'Sửu', direction: 'Đông Bắc', isChinh: false, polarity: 'Âm', side: 'Nội (Trợ Chủ)', chi: 'Sửu' },
  { id: 't3', name: 'Cấn', direction: 'Đông Bắc', isChinh: true, bietSo: 3, polarity: 'Dương', thaiAtPolarity: 'Dương', side: 'Nội (Trợ Chủ)' },
  { id: 't4', name: 'Dần', direction: 'Đông', isChinh: false, polarity: 'Âm', side: 'Nội (Trợ Chủ)', chi: 'Dần' },
  { id: 't5', name: 'Mão', direction: 'Đông', isChinh: true, bietSo: 4, polarity: 'Dương', thaiAtPolarity: 'Dương', side: 'Nội (Trợ Chủ)', chi: 'Mão' },
  { id: 't6', name: 'Thìn', direction: 'Đông Nam', isChinh: false, polarity: 'Âm', side: 'Nội (Trợ Chủ)', chi: 'Thìn' },
  { id: 't7', name: 'Tốn', direction: 'Đông Nam', isChinh: true, bietSo: 9, polarity: 'Dương', thaiAtPolarity: 'Dương', side: 'Ngoại (Trợ Khách)' },
  { id: 't8', name: 'Tỵ', direction: 'Nam', isChinh: false, polarity: 'Âm', side: 'Ngoại (Trợ Khách)', chi: 'Tỵ' },
  { id: 't9', name: 'Ngọ', direction: 'Nam', isChinh: true, bietSo: 2, polarity: 'Dương', thaiAtPolarity: 'Âm', side: 'Ngoại (Trợ Khách)', chi: 'Ngọ' },
  { id: 't10', name: 'Mùi', direction: 'Tây Nam', isChinh: false, polarity: 'Âm', side: 'Ngoại (Trợ Khách)', chi: 'Mùi' },
  { id: 't11', name: 'Khôn', direction: 'Tây Nam', isChinh: true, bietSo: 7, polarity: 'Dương', thaiAtPolarity: 'Âm', side: 'Ngoại (Trợ Khách)' },
  { id: 't12', name: 'Thân', direction: 'Tây', isChinh: false, polarity: 'Âm', side: 'Ngoại (Trợ Khách)', chi: 'Thân' },
  { id: 't13', name: 'Dậu', direction: 'Tây', isChinh: true, bietSo: 6, polarity: 'Dương', thaiAtPolarity: 'Âm', side: 'Ngoại (Trợ Khách)', chi: 'Dậu' },
  { id: 't14', name: 'Tuất', direction: 'Tây Bắc', isChinh: false, polarity: 'Âm', side: 'Ngoại (Trợ Khách)', chi: 'Tuất' },
  { id: 't15', name: 'Càn', direction: 'Tây Bắc', isChinh: true, bietSo: 1, polarity: 'Dương', thaiAtPolarity: 'Âm', side: 'Nội (Trợ Chủ)' },
  { id: 't16', name: 'Hợi', direction: 'Bắc', isChinh: false, polarity: 'Âm', side: 'Nội (Trợ Chủ)', chi: 'Hợi' },
];

export const PALACES_RING_CLOCKWISE = [
  't15', 't16', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10', 't11', 't12', 't13', 't14',
];

// Thứ tự Biệt số Cửu Cung chuẩn Thái Ất Thần Kinh (KHÔNG phải Lạc Thư Hậu Thiên)
// Càn 1, Ngọ 2, Cấn 3, Mão 4, Trung 5, Dậu 6, Khôn 7, Tý 8, Tốn 9
export const THAI_AT_TO_16_PALACES: Record<number, string> = {
  1: 't15', // Càn 1
  2: 't9',  // Ngọ (Ly) 2
  3: 't3',  // Cấn 3
  4: 't5',  // Mão (Chấn) 4
  5: 'trung', // Trung 5
  6: 't13', // Dậu (Đoài) 6
  7: 't11', // Khôn 7
  8: 't1',  // Tý (Khảm) 8
  9: 't7',  // Tốn 9
};

export const PALACE_TO_BIET_SO: Record<string, number> = {
  t15: 1,
  t9: 2,
  t3: 3,
  t5: 4,
  trung: 5,
  t13: 6,
  t11: 7,
  t1: 8,
  t7: 9,
};

// Lưới 3x3 Cửu Cung chuẩn Thái Ất (trên: Nam/Ngọ, dưới: Bắc/Tý, trái: Đông/Mão, phải: Tây/Dậu)
export const THAI_AT_9_PALACE_GRID = [
  { id: 't7', name: 'Tốn', num: 9, direction: 'Đông Nam' },
  { id: 't9', name: 'Ngọ', num: 2, direction: 'Nam' },
  { id: 't11', name: 'Khôn', num: 7, direction: 'Tây Nam' },
  { id: 't5', name: 'Mão', num: 4, direction: 'Đông' },
  { id: 'trung', name: 'Trung', num: 5, direction: 'Trung Ương' },
  { id: 't13', name: 'Dậu', num: 6, direction: 'Tây' },
  { id: 't3', name: 'Cấn', num: 3, direction: 'Đông Bắc' },
  { id: 't1', name: 'Tý', num: 8, direction: 'Bắc' },
  { id: 't15', name: 'Càn', num: 1, direction: 'Tây Bắc' },
];

export const DUONG_CUNG_NUMS = [3, 4, 8, 9]; // Cấn, Mão, Tý, Tốn
export const AM_CUNG_NUMS = [1, 2, 6, 7];   // Càn, Ngọ, Dậu, Khôn

// Nội cung (Trợ Chủ) từ Càn đến trước Tốn; Ngoại cung (Trợ Khách) từ Tốn đến trước Càn
export const NOI_CUNG_TRO_CHU = ['t15', 't16', 't1', 't2', 't3', 't4', 't5', 't6'];
export const NGOAI_CUNG_TRO_KHACH = ['t7', 't8', 't9', 't10', 't11', 't12', 't13', 't14'];

// 4 Góc Thông Thần (sao ở chính góc hoặc 2 gián thần kề bên thông khí trực tiếp)
export const FOUR_CORNER_GROUPS: string[][] = [
  ['t14', 't15', 't16'], // Tuất - Càn - Hợi
  ['t2', 't3', 't4'],    // Sửu - Cấn - Dần
  ['t6', 't7', 't8'],    // Thìn - Tốn - Tỵ
  ['t10', 't11', 't12'], // Mùi - Khôn - Thân
];

export const BRANCHES_12 = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const STEMS_10 = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];

export const CHI_TO_PALACE: Record<string, string> = {
  'Tý': 't1', 'Sửu': 't2', 'Dần': 't4', 'Mão': 't5',
  'Thìn': 't6', 'Tỵ': 't8', 'Ngọ': 't9', 'Mùi': 't10',
  'Thân': 't12', 'Dậu': 't13', 'Tuất': 't14', 'Hợi': 't16',
};

export const PALACE_TO_CHI: Record<string, string> = {
  t1: 'Tý', t2: 'Sửu', t4: 'Dần', t5: 'Mão',
  t6: 'Thìn', t8: 'Tỵ', t9: 'Ngọ', t10: 'Mùi',
  t12: 'Thân', t13: 'Dậu', t14: 'Tuất', t16: 'Hợi',
};

export const CHI_PALACES_12 = ['t1', 't2', 't4', 't5', 't6', 't8', 't9', 't10', 't12', 't13', 't14', 't16'];

export const STAR_NAMES = {
  THAI_AT: 'Thái Ất',
  THIEN_MUC: 'Văn Xương (Thiên Mục)',
  KHACH_MUC: 'Thủy Kích (Khách Mục)',
  THAN_KE: 'Thần Kể',
  KE_DINH: 'Kể Định',
  DAI_TUONG: 'Đại Chủ',
  TIEU_TUONG: 'Tham Chủ',
  KHACH_DAI_TUONG: 'Đại Khách',
  KHACH_TIEU_TUONG: 'Tham Khách',
  DINH_DAI: 'Định Đại',
  DINH_THAM: 'Định Tham',
  NGU_PHUC: 'Ngũ Phúc',
  QUAN_CO: 'Quân Cơ',
  THAN_CO: 'Thần Cơ',
  DAN_CO: 'Dân Cơ',
  TU_THAN: 'Tứ Thần',
  THIEN_AT: 'Thiên Ất',
  DIA_AT: 'Địa Ất',
  TRUC_PHU_TU_THAN: 'Trực Phù (Tứ Thần)',
  DAI_DU: 'Đại Du',
  TIEU_DU: 'Tiểu Du',
  THAI_TUE: 'Thái Tuế',
  THAN_HOP: 'Thần Hợp',
  THAI_AM: 'Thái Âm',
  PHI_PHU: 'Phi Phù',
  TRUC_PHU: 'Trực Phù',
  TRUC_SU: 'Trực Sử',
};

// 8 Môn (Bát Môn Trực Sử) theo chuẩn Thái Ất Thần Kinh trang 92-96
export const BAT_MON = ['Khai', 'Hưu', 'Sinh', 'Thương', 'Đỗ', 'Cảnh', 'Tử', 'Kinh'];

export const BAT_MON_INFO: Record<string, { desc: string; type: string; element: string }> = {
  'Khai': { desc: 'Chủ mở mang, khai sáng, lập nghiệp, quyền uy và hanh thông công danh.', type: 'Đại Cát', element: 'Kim' },
  'Hưu': { desc: 'Chủ nghỉ ngơi, tụ khí, dưỡng sức, gặp quý nhân trợ giúp âm thầm.', type: 'Đại Cát', element: 'Thủy' },
  'Sinh': { desc: 'Vạn vật sinh sôi, chủ tài lộc, hòa đức, hưng vượng gia đạo và sự nghiệp.', type: 'Đại Cát', element: 'Thổ' },
  'Thương': { desc: 'Chủ va chạm, tổn thương, kiện tụng, bệnh tật hoặc cạnh tranh quyết liệt.', type: 'Đại Hung', element: 'Mộc' },
  'Đỗ': { desc: 'Chủ bế tắc, che giấu, ẩn nhẫn chờ thời, bất lợi khi xuất hành hoặc mưu sự lớn.', type: 'Đại Hung', element: 'Mộc' },
  'Cảnh': { desc: 'Minh Đường chủ văn chương, danh tiếng, lễ nghi nhưng cũng dễ vướng thị phi, giấy tờ.', type: 'Cát Nhỏ', element: 'Hỏa' },
  'Tử': { desc: 'Chủ bế khí, suy vi, tang chế, hao tổn tinh thần hoặc ngưng trệ công việc.', type: 'Đại Hung', element: 'Thổ' },
  'Kinh': { desc: 'Chủ kinh sợ, biến động bất ngờ, bôn ba, dễ gặp khẩu thiệt hoặc hỏa hoạn.', type: 'Hung Nhỏ', element: 'Kim' },
};

// Chu kỳ Ngũ Nguyên (360 năm / ngày = 5 Nguyên x 72 Cục)
export const NGUYEN_NAMES: Record<number, string> = {
  1: 'Giáp Tý Nguyên (Nguyên 1)',
  2: 'Bính Tý Nguyên (Nguyên 2)',
  3: 'Mậu Tý Nguyên (Nguyên 3)',
  4: 'Canh Tý Nguyên (Nguyên 4)',
  5: 'Nhâm Tý Nguyên (Nguyên 5)',
};

// Phép Nạp Giáp Tính Tổng Số Kể (Thái Ất Thần Kinh trang 209-211)
export const CAN_NAP_GIAP_SCORES: Record<string, number> = {
  'Nhâm': 7, 'Quý': 7,
  'Bính': 9, 'Đinh': 9,
  'Giáp': 11, 'Ất': 11,
  'Canh': 13, 'Tân': 13,
  'Mậu': 15, 'Kỷ': 15,
};

export const CHI_NAP_GIAP_SCORES: Record<string, number> = {
  'Hợi': 7, 'Tý': 7,
  'Tỵ': 9, 'Ngọ': 9,
  'Dần': 11, 'Mão': 11,
  'Thân': 13, 'Dậu': 13,
  'Sửu': 15, 'Mùi': 15, 'Thìn': 15, 'Tuất': 15,
};

export const ELEMENT_SCORES: Record<string, number> = {
  'Thủy': 7,
  'Hỏa': 9,
  'Mộc': 11,
  'Kim': 13,
  'Thổ': 15,
};

// 60 Hoa Giáp chuẩn
export const SIXTY_JIAZI: string[] = Array.from({ length: 60 }, (_, i) => {
  return `${STEMS_10[i % 10]} ${BRANCHES_12[i % 12]}`;
});

// Ngũ Hành Nạp Âm chuẩn cho 30 cặp (60 Hoa Giáp)
export const NAP_AM_30_PAIRS: { name: string; element: 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ' }[] = [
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

// Cửu Tinh Trực Phù (Phép Tôn - Thái Ất Thần Kinh trang 81-85)
export const CUU_TINH_TRUC_PHU: { num: number; star: string; lucNghi: string; palaceId: string }[] = [
  { num: 1, star: 'Thiên Bồng', lucNghi: 'Mậu', palaceId: 't15' },
  { num: 2, star: 'Thiên Quế (Nhuế)', lucNghi: 'Kỷ', palaceId: 't9' },
  { num: 3, star: 'Thiên Xung', lucNghi: 'Canh', palaceId: 't3' },
  { num: 4, star: 'Thiên Phụ', lucNghi: 'Tân', palaceId: 't5' },
  { num: 5, star: 'Thiên Cầm', lucNghi: 'Nhâm', palaceId: 'trung' },
  { num: 6, star: 'Thiên Tâm', lucNghi: 'Quý', palaceId: 't13' },
  { num: 7, star: 'Thiên Trụ', lucNghi: 'Đinh', palaceId: 't11' },
  { num: 8, star: 'Thiên Nhậm', lucNghi: 'Bính', palaceId: 't1' },
  { num: 9, star: 'Thiên Ương (Anh)', lucNghi: 'Ất', palaceId: 't7' },
];

// Bảng Phi Lộc - Phi Mã & Sao Lộc Chủ theo Can Năm (trang 238-239)
export const CAN_LOC_MA_START: Record<string, { element: string; startNum: number; startChi: string; startPalaceId: string; locChu: string }> = {
  'Giáp': { element: 'Mộc', startNum: 3, startChi: 'Hợi', startPalaceId: 't16', locChu: 'Quân Cơ (Giáp Kỷ hóa Thổ)' },
  'Ất': { element: 'Mộc', startNum: 3, startChi: 'Hợi', startPalaceId: 't16', locChu: 'Chủ Đại Tướng (Ất Canh hóa Kim)' },
  'Bính': { element: 'Hỏa', startNum: 2, startChi: 'Dần', startPalaceId: 't4', locChu: 'Khách Đại Tướng (Bính Tân hóa Thủy)' },
  'Đinh': { element: 'Hỏa', startNum: 2, startChi: 'Dần', startPalaceId: 't4', locChu: 'Tiểu Du Thái Ất (Đinh Nhâm hóa Mộc)' },
  'Mậu': { element: 'Thổ', startNum: 5, startChi: 'Ngọ', startPalaceId: 't9', locChu: 'Thủy Kích (Mậu Quý hóa Hỏa)' },
  'Kỷ': { element: 'Thổ', startNum: 5, startChi: 'Ngọ', startPalaceId: 't9', locChu: 'Quân Cơ (Giáp Kỷ hóa Thổ)' },
  'Canh': { element: 'Kim', startNum: 4, startChi: 'Tỵ', startPalaceId: 't8', locChu: 'Chủ Đại Tướng (Ất Canh hóa Kim)' },
  'Tân': { element: 'Kim', startNum: 4, startChi: 'Tỵ', startPalaceId: 't8', locChu: 'Khách Đại Tướng (Bính Tân hóa Thủy)' },
  'Nhâm': { element: 'Thủy', startNum: 1, startChi: 'Thân', startPalaceId: 't12', locChu: 'Tiểu Du Thái Ất (Đinh Nhâm hóa Mộc)' },
  'Quý': { element: 'Thủy', startNum: 1, startChi: 'Thân', startPalaceId: 't12', locChu: 'Thủy Kích (Mậu Quý hóa Hỏa)' },
};

// Ngũ Hóa Hạn Dương Cửu (Can Ngày) & Hạn Bách Lục (Can Ngày Chịu Khí) (trang 217-219)
export const NGU_HOA_HAN_START: Record<string, { element: string; startAge: number; startChi: string }> = {
  'Giáp': { element: 'Thổ', startAge: 5, startChi: 'Ngọ' },
  'Kỷ': { element: 'Thổ', startAge: 5, startChi: 'Ngọ' },
  'Ất': { element: 'Kim', startAge: 4, startChi: 'Tỵ' },
  'Canh': { element: 'Kim', startAge: 4, startChi: 'Tỵ' },
  'Bính': { element: 'Thủy', startAge: 1, startChi: 'Thân' },
  'Tân': { element: 'Thủy', startAge: 1, startChi: 'Thân' },
  'Đinh': { element: 'Mộc', startAge: 3, startChi: 'Hợi' },
  'Nhâm': { element: 'Mộc', startAge: 3, startChi: 'Hợi' },
  'Mậu': { element: 'Hỏa', startAge: 2, startChi: 'Dần' },
  'Quý': { element: 'Hỏa', startAge: 2, startChi: 'Dần' },
};

// Lục Hợp 12 Chi (dùng tìm Thần Hợp)
export const LUC_HOP_CHI: Record<string, string> = {
  'Tý': 'Sửu', 'Sửu': 'Tý',
  'Dần': 'Hợi', 'Hợi': 'Dần',
  'Mão': 'Tuất', 'Tuất': 'Mão',
  'Thìn': 'Dậu', 'Dậu': 'Thìn',
  'Tỵ': 'Thân', 'Thân': 'Tỵ',
  'Ngọ': 'Mùi', 'Mùi': 'Ngọ',
};

// Phi Phù theo chu kỳ 36 Cục Ngày (trang 241-242)
// 1-6: Tốn, 7-9: Khôn, 10-15: Càn, 16: Tốn, 17-18: Ngọ, 19-21: Cấn, 22-24: Mão, 25-27: Trung, 28-30: Dậu, 31-33: Khôn, 34-36: Tý
export const getPhiPhuPalace = (cucNgay: number): string => {
  const r = ((cucNgay - 1) % 36) + 1;
  if (r <= 6) return 't7';      // Tốn
  if (r <= 9) return 't11';     // Khôn
  if (r <= 15) return 't15';    // Càn
  if (r === 16) return 't7';    // Tốn
  if (r <= 18) return 't9';     // Ngọ
  if (r <= 21) return 't3';     // Cấn
  if (r <= 24) return 't5';     // Mão
  if (r <= 27) return 'trung';  // Trung
  if (r <= 30) return 't13';    // Dậu
  if (r <= 33) return 't11';    // Khôn
  return 't1';                  // Tý (34-36)
};

// 64 Quẻ Dịch theo thứ tự Thái Ất Thần Kinh (trang 225-232)
export interface HexagramDef {
  number: number;
  name: string;
  upperTrigram: string;
  lowerTrigram: string;
  element: string;
  meaning: string;
}

export const HEXAGRAMS_64: HexagramDef[] = [
  { number: 1, name: 'Thuần Càn', upperTrigram: 'Càn', lowerTrigram: 'Càn', element: 'Kim', meaning: 'Nguyên Hanh Lợi Trinh. Khí trời thuần dương, tự cường bất tức, chủ dựng nghiệp lớn và quyền uy.' },
  { number: 2, name: 'Thuần Khôn', upperTrigram: 'Khôn', lowerTrigram: 'Khôn', element: 'Thổ', meaning: 'Nhu thuận nâng đỡ, hậu đức tải vật. Lợi về kiên trì, hợp tác và giữ nền móng bền vững.' },
  { number: 3, name: 'Thủy Lôi Truân', upperTrigram: 'Khảm', lowerTrigram: 'Chấn', element: 'Thủy', meaning: 'Khởi đầu gian nan, vạn vật mới nảy mầm. Cần tích tụ lực lượng, thận trọng lập nền trước khi tiến.' },
  { number: 4, name: 'Sơn Thủy Mông', upperTrigram: 'Cấn', lowerTrigram: 'Khảm', element: 'Thổ', meaning: 'Khai mở trí tuệ, học hỏi minh sư. Tránh nóng vội khi thời cơ chưa sáng tỏ.' },
  { number: 5, name: 'Thủy Thiên Nhu', upperTrigram: 'Khảm', lowerTrigram: 'Càn', element: 'Thủy', meaning: 'Chờ đợi thời cơ chín muồi, nuôi dưỡng thực lực. Hữu phu quang hanh, cát lành về sau.' },
  { number: 6, name: 'Thiên Thủy Tụng', upperTrigram: 'Càn', lowerTrigram: 'Khảm', element: 'Kim', meaning: 'Tranh chấp, bất đồng quan điểm. Cần giữ lòng trung chính, biết dừng đúng lúc tránh kiện tụng.' },
  { number: 7, name: 'Địa Thủy Sư', upperTrigram: 'Khôn', lowerTrigram: 'Khảm', element: 'Thổ', meaning: 'Tập hợp nhân tâm, kỷ luật nghiêm minh. Lợi cho quản trị, điều binh khiển tướng và thống nhất ý chí.' },
  { number: 8, name: 'Thủy Địa Tỷ', upperTrigram: 'Khảm', lowerTrigram: 'Khôn', element: 'Thủy', meaning: 'Gắn kết thân ái, tụ hội hiền tài. Chủ hòa hợp, được bạn bè và cấp trên nâng đỡ.' },
  { number: 9, name: 'Phong Thiên Tiểu Súc', upperTrigram: 'Tốn', lowerTrigram: 'Càn', element: 'Mộc', meaning: 'Tích lũy từng bước nhỏ, dùng nhu thắng cương. Chưa thể làm việc quá lớn ngay, cần kiên nhẫn.' },
  { number: 10, name: 'Thiên Trạch Lý', upperTrigram: 'Càn', lowerTrigram: 'Đoài', element: 'Kim', meaning: 'Đi trên đường hiểm mà giữ lễ nghĩa vẫn an toàn. Cẩn trọng lời nói và phép tắc ứng xử.' },
  { number: 11, name: 'Địa Thiên Thái', upperTrigram: 'Khôn', lowerTrigram: 'Càn', element: 'Thổ', meaning: 'Trời đất giao hòa, âm dương tương thông. Đại cát lợi, hanh thông mọi bề từ nhỏ đến lớn.' },
  { number: 12, name: 'Thiên Địa Bĩ', upperTrigram: 'Càn', lowerTrigram: 'Khôn', element: 'Kim', meaning: 'Khí vận bế tắc, trên dưới bất thông. Nên thu mình tu đức, bảo toàn lực lượng chờ vận mới.' },
  { number: 13, name: 'Thiên Hỏa Đồng Nhân', upperTrigram: 'Càn', lowerTrigram: 'Ly', element: 'Kim', meaning: 'Đồng tâm hiệp lực, chí hướng quang minh. Rất tốt cho hợp tác, kết giao tri kỷ và sự nghiệp chung.' },
  { number: 14, name: 'Hỏa Thiên Đại Hữu', upperTrigram: 'Ly', lowerTrigram: 'Càn', element: 'Hỏa', meaning: 'Phúc lộc sung mãn, tài trí sáng suốt. Chủ hưng thịnh, đạt thành tựu lớn nhưng cần khiêm nhường.' },
  { number: 15, name: 'Địa Sơn Khiêm', upperTrigram: 'Khôn', lowerTrigram: 'Cấn', element: 'Thổ', meaning: 'Khiêm tốn thu liễm, đức cao vọng trọng. Hanh thông bền lâu, hóa giải được hiểm nguy.' },
  { number: 16, name: 'Lôi Địa Dự', upperTrigram: 'Chấn', lowerTrigram: 'Khôn', element: 'Mộc', meaning: 'Thuận theo lòng người, vui vẻ phấn chấn. Tốt cho khởi sự, lập kế hoạch nhưng tránh ham vui quá độ.' },
  { number: 17, name: 'Trạch Lôi Tùy', upperTrigram: 'Đoài', lowerTrigram: 'Chấn', element: 'Kim', meaning: 'Thuận thời tùy thế mà hành động, linh hoạt thích nghi. Tránh cố chấp bảo thủ.' },
  { number: 18, name: 'Sơn Phong Cổ', upperTrigram: 'Cấn', lowerTrigram: 'Tốn', element: 'Thổ', meaning: 'Chỉnh đốn lại việc cũ đã hư hỏng, cải cách tận gốc. Trải qua vất vả rồi mới hanh thông.' },
  { number: 19, name: 'Địa Trạch Lâm', upperTrigram: 'Khôn', lowerTrigram: 'Đoài', element: 'Thổ', meaning: 'Dương khí tăng trưởng, uy đức lan tỏa. Tốt cho tiến bước, giáo hóa nhưng phòng ngừa suy thoái về sau.' },
  { number: 20, name: 'Phong Địa Quan', upperTrigram: 'Tốn', lowerTrigram: 'Khôn', element: 'Mộc', meaning: 'Quan sát thấu đáo thời thế, lấy đức làm gương. Thích hợp suy xét sâu xa hơn là vội vã hành động.' },
  { number: 21, name: 'Hỏa Lôi Phệ Hạp', upperTrigram: 'Ly', lowerTrigram: 'Chấn', element: 'Hỏa', meaning: 'Quyết đoán dẹp bỏ trở ngại, minh bạch pháp kỷ. Có tiểu nhân hoặc chướng ngại cần xử lý dứt khoát.' },
  { number: 22, name: 'Sơn Hỏa Bí', upperTrigram: 'Cấn', lowerTrigram: 'Ly', element: 'Thổ', meaning: 'Văn hoa, lễ nghĩa, trang sức thanh nhã. Tốt cho văn hóa, nghệ thuật nhưng cần giữ cốt lõi thực chất.' },
  { number: 23, name: 'Sơn Địa Bác', upperTrigram: 'Cấn', lowerTrigram: 'Khôn', element: 'Thổ', meaning: 'Dương suy âm thịnh, dễ hao tán hoặc gặp tiểu nhân. Nên thủ thế, tránh đầu tư mạo hiểm.' },
  { number: 24, name: 'Địa Lôi Phục', upperTrigram: 'Khôn', lowerTrigram: 'Chấn', element: 'Thổ', meaning: 'Nhất dương lai phục, vận khí hồi sinh. Khởi sắc trở lại sau giai đoạn trầm lắng.' },
  { number: 25, name: 'Thiên Lôi Vô Vọng', upperTrigram: 'Càn', lowerTrigram: 'Chấn', element: 'Kim', meaning: 'Chân thành thuận theo đạo tự nhiên, không làm điều càn rỡ. Giữ chính tâm thì gặp may mắn.' },
  { number: 26, name: 'Sơn Thiên Đại Súc', upperTrigram: 'Cấn', lowerTrigram: 'Càn', element: 'Thổ', meaning: 'Tích tụ tài đức lớn lao, bồi dưỡng nguyên khí. Cát lợi cho học vấn cao và đại nghiệp.' },
  { number: 27, name: 'Sơn Lôi Di', upperTrigram: 'Cấn', lowerTrigram: 'Chấn', element: 'Thổ', meaning: 'Nuôi dưỡng thân tâm, cẩn trọng lời ăn tiếng nói và nguồn thu chính đáng.' },
  { number: 28, name: 'Trạch Phong Đại Quá', upperTrigram: 'Đoài', lowerTrigram: 'Tốn', element: 'Kim', meaning: 'Gánh vác việc quá sức, cần linh hoạt gia cố nền tảng và tìm người đồng hành vững vàng.' },
  { number: 29, name: 'Thuần Khảm', upperTrigram: 'Khảm', lowerTrigram: 'Khảm', element: 'Thủy', meaning: 'Trùng hiểm liên tiếp, nhưng giữ lòng thành tín như dòng nước chảy thì vượt qua được gian nan.' },
  { number: 30, name: 'Thuần Ly', upperTrigram: 'Ly', lowerTrigram: 'Ly', element: 'Hỏa', meaning: 'Sáng suốt rực rỡ, biết nương tựa vào chính đạo. Chủ trí tuệ, văn minh nhưng tránh nóng nảy.' },
  { number: 31, name: 'Trạch Sơn Hàm', upperTrigram: 'Đoài', lowerTrigram: 'Cấn', element: 'Kim', meaning: 'Cảm ứng tương thông, tình duyên và nhân duyên hài hòa. Cát lợi cho hợp tác và hôn nhân.' },
  { number: 32, name: 'Lôi Phong Hằng', upperTrigram: 'Chấn', lowerTrigram: 'Tốn', element: 'Mộc', meaning: 'Bền bỉ kiên định giữ vững chính đạo, không thay lòng đổi dạ ắt thành đại sự.' },
  { number: 33, name: 'Thiên Sơn Độn', upperTrigram: 'Càn', lowerTrigram: 'Cấn', element: 'Kim', meaning: 'Lui bước đúng lúc để bảo toàn thực lực. Biết tiến biết thoái mới là bậc trí giả.' },
  { number: 34, name: 'Lôi Thiên Đại Tráng', upperTrigram: 'Chấn', lowerTrigram: 'Càn', element: 'Mộc', meaning: 'Khí thế mạnh mẽ, chính khí hưng thịnh. Cần giữ lễ tiết, tránh cậy sức làm liều.' },
  { number: 35, name: 'Hỏa Địa Tấn', upperTrigram: 'Ly', lowerTrigram: 'Khôn', element: 'Hỏa', meaning: 'Mặt trời mọc trên đất, công danh thăng tiến rực rỡ, được quý nhân trọng dụng ban thưởng.' },
  { number: 36, name: 'Địa Hỏa Minh Di', upperTrigram: 'Khôn', lowerTrigram: 'Ly', element: 'Thổ', meaning: 'Ánh sáng ẩn dưới đất, thời thế chưa thuận. Nên ẩn nhẫn giữ trí sáng, tránh lộ tài trước tiểu nhân.' },
  { number: 37, name: 'Phong Hỏa Gia Nhân', upperTrigram: 'Tốn', lowerTrigram: 'Ly', element: 'Mộc', meaning: 'Gia đạo hòa thuận, trên dưới đúng vị. Nền tảng gia đình vững chắc giúp sự nghiệp hanh thông.' },
  { number: 38, name: 'Hỏa Trạch Khuê', upperTrigram: 'Ly', lowerTrigram: 'Đoài', element: 'Hỏa', meaning: 'Ý kiến bất đồng, dễ hiểu lầm. Việc nhỏ cầu đồng tồn dị vẫn thành, việc lớn chưa nên vội.' },
  { number: 39, name: 'Thủy Sơn Kiển', upperTrigram: 'Khảm', lowerTrigram: 'Cấn', element: 'Thủy', meaning: 'Phía trước có hiểm trở, nên dừng lại phản tỉnh tu thân và tìm bậc hiền đức hỗ trợ.' },
  { number: 40, name: 'Lôi Thủy Giải', upperTrigram: 'Chấn', lowerTrigram: 'Khảm', element: 'Mộc', meaning: 'Khó khăn được giải tỏa như mưa xuân tan giá. Nên nhanh chóng hành động, giải quyết dứt điểm.' },
  { number: 41, name: 'Sơn Trạch Tổn', upperTrigram: 'Cấn', lowerTrigram: 'Đoài', element: 'Thổ', meaning: 'Giảm bớt cái thừa để bồi đắp cái thiếu, hy sinh trước mắt để đổi lấy lợi ích bền lâu.' },
  { number: 42, name: 'Phong Lôi Ích', upperTrigram: 'Tốn', lowerTrigram: 'Chấn', element: 'Mộc', meaning: 'Tăng ích phúc lộc, thời cơ rộng mở. Lợi cho mở mang sự nghiệp, giúp người cũng là lợi mình.' },
  { number: 43, name: 'Trạch Thiên Quải', upperTrigram: 'Đoài', lowerTrigram: 'Càn', element: 'Kim', meaning: 'Quyết đoán dứt khoát loại bỏ cái xấu, thẳng thắn nhưng cần dùng đức cảm hóa để tránh phản ứng mạnh.' },
  { number: 44, name: 'Thiên Phong Cấu', upperTrigram: 'Càn', lowerTrigram: 'Tốn', element: 'Kim', meaning: 'Gặp gỡ bất ngờ, âm khí mới sinh. Cần đề phòng sự cám dỗ hoặc biến cố bất ngờ từ bên ngoài.' },
  { number: 45, name: 'Trạch Địa Tụy', upperTrigram: 'Đoài', lowerTrigram: 'Khôn', element: 'Kim', meaning: 'Tụ hội nhân tâm và tài lực. Tốt cho tụ họp, lập tổ chức nhưng cần đề phòng tranh chấp.' },
  { number: 46, name: 'Địa Phong Thăng', upperTrigram: 'Khôn', lowerTrigram: 'Tốn', element: 'Thổ', meaning: 'Cây mọc từ đất vươn lên, từng bước thăng tiến vững chắc. Gặp quý nhân phương Nam nâng đỡ.' },
  { number: 47, name: 'Trạch Thủy Khốn', upperTrigram: 'Đoài', lowerTrigram: 'Khảm', element: 'Kim', meaning: 'Hoàn cảnh thử thách bản lĩnh. Giữ vững chí khí, ít nói nhiều làm ắt thoát khỏi khốn cùng.' },
  { number: 48, name: 'Thủy Phong Tỉnh', upperTrigram: 'Khảm', lowerTrigram: 'Tốn', element: 'Thủy', meaning: 'Giếng nước nuôi sống muôn dân. Chủ bền vững, tri thức sâu rộng, biết đổi mới phương pháp khai thác.' },
  { number: 49, name: 'Trạch Hỏa Cách', upperTrigram: 'Đoài', lowerTrigram: 'Ly', element: 'Kim', meaning: 'Cải cách đổi mới triệt để đúng thời điểm. Bỏ cũ lập mới sẽ đại hanh thông.' },
  { number: 50, name: 'Hỏa Phong Đỉnh', upperTrigram: 'Ly', lowerTrigram: 'Tốn', element: 'Hỏa', meaning: 'Đỉnh đồng vững chãi ba chân, chủ trọng trách lớn, nuôi dưỡng hiền tài và danh vị cao quý.' },
  { number: 51, name: 'Thuần Chấn', upperTrigram: 'Chấn', lowerTrigram: 'Chấn', element: 'Mộc', meaning: 'Sấm vang chấn động, thoạt đầu lo sợ nhưng giữ bình tĩnh thì sau lại bình an hoan hỉ.' },
  { number: 52, name: 'Thuần Cấn', upperTrigram: 'Cấn', lowerTrigram: 'Cấn', element: 'Thổ', meaning: 'Núi vững bất động, biết dừng đúng chỗ, giữ tâm tĩnh tại tránh vọng động sinh tai ương.' },
  { number: 53, name: 'Phong Sơn Tiệm', upperTrigram: 'Tốn', lowerTrigram: 'Cấn', element: 'Mộc', meaning: 'Tiến từng bước theo thứ tự tuần tự, chậm mà chắc. Rất tốt cho hôn nhân và xây dựng sự nghiệp lâu dài.' },
  { number: 54, name: 'Lôi Trạch Quy Muội', upperTrigram: 'Chấn', lowerTrigram: 'Đoài', element: 'Mộc', meaning: 'Hành sự chưa đúng thứ tự hoặc theo tình cảm nhất thời. Cần xét kỹ hậu quả lâu dài.' },
  { number: 55, name: 'Lôi Hỏa Phong', upperTrigram: 'Chấn', lowerTrigram: 'Ly', element: 'Mộc', meaning: 'Thịnh đạt rực rỡ như mặt trời giữa trưa. Cần biết phòng bị lúc cực thịnh kẻo suy giảm.' },
  { number: 56, name: 'Hỏa Sơn Lữ', upperTrigram: 'Ly', lowerTrigram: 'Cấn', element: 'Hỏa', meaning: 'Lữ hành, tha hương lập nghiệp hoặc thay đổi môi trường sống. Cần khiêm nhường và giữ chính đạo.' },
  { number: 57, name: 'Thuần Tốn', upperTrigram: 'Tốn', lowerTrigram: 'Tốn', element: 'Mộc', meaning: 'Gió thổi thấm sâu, mềm mỏng mà kiên trì truyền đạt ý chí. Lợi gặp quý nhân và thương lượng.' },
  { number: 58, name: 'Thuần Đoài', upperTrigram: 'Đoài', lowerTrigram: 'Đoài', element: 'Kim', meaning: 'Hòa duyệt vui tươi, giao lưu học hỏi cùng bạn hữu. Tránh lời nói thiếu kiềm chế gây thị phi.' },
  { number: 59, name: 'Phong Thủy Hoán', upperTrigram: 'Tốn', lowerTrigram: 'Khảm', element: 'Mộc', meaning: 'Tan băng rã tuyết, giải tỏa bế tắc hoặc tụ hội tinh thần vượt qua chia rẽ. Lợi xuất hành vượt sông.' },
  { number: 60, name: 'Thủy Trạch Tiết', upperTrigram: 'Khảm', lowerTrigram: 'Đoài', element: 'Thủy', meaning: 'Điều tiết chừng mực, lập quy củ rõ ràng. Biết tiết chế thì bền vững, quá khắc nghiệt sẽ khó theo.' },
  { number: 61, name: 'Phong Trạch Trung Phu', upperTrigram: 'Tốn', lowerTrigram: 'Đoài', element: 'Mộc', meaning: 'Chân thành từ nội tâm, cảm hóa được cả muôn loài. Chủ uy tín cao, giao dịch thành công.' },
  { number: 62, name: 'Lôi Sơn Tiểu Quá', upperTrigram: 'Chấn', lowerTrigram: 'Cấn', element: 'Mộc', meaning: 'Làm việc nhỏ thì được, việc lớn chưa hợp thời. Nên khiêm tốn hạ mình và cẩn trọng chi tiết.' },
  { number: 63, name: 'Thủy Hỏa Ký Tế', upperTrigram: 'Khảm', lowerTrigram: 'Ly', element: 'Thủy', meaning: 'Mọi việc đã thành tựu viên mãn, âm dương điều hòa. Cần đề phòng chủ quan lúc cuối để giữ thành quả.' },
  { number: 64, name: 'Hỏa Thủy Vị Tế', upperTrigram: 'Ly', lowerTrigram: 'Khảm', element: 'Hỏa', meaning: 'Chưa hoàn thành trọn vẹn, mở ra chu kỳ mới. Cần cẩn trọng phân biệt vị trí và kiên trì hoàn thiện.' },
];

// Bát Quái 3 hào từ dưới lên trên (1 = Dương, 0 = Âm) để biến hào Quẻ Dịch (trang 233-236)
export const TRIGRAM_BITS: Record<string, [number, number, number]> = {
  'Càn': [1, 1, 1],
  'Đoài': [1, 1, 0],
  'Ly': [1, 0, 1],
  'Chấn': [1, 0, 0],
  'Tốn': [0, 1, 1],
  'Khảm': [0, 1, 0],
  'Cấn': [0, 0, 1],
  'Khôn': [0, 0, 0],
};

export const LINE_POS_NAMES = ['Sơ', 'Nhị', 'Tam', 'Tứ', 'Ngũ', 'Thượng'];

// Bảng Khí Vượng Tướng 9 Cung theo 8 Tiết Khí chuẩn Thái Ất Thần Kinh (trang 109)
export const SOLAR_TERM_8_LIST = [
  'Lập Xuân', 'Xuân Phân', 'Lập Hạ', 'Hạ Chí',
  'Lập Thu', 'Thu Phân', 'Lập Đông', 'Đông Chí',
] as const;

export const SOLAR_TERM_QI_RING = [8, 3, 4, 9, 2, 7, 6, 1];

export const QI_STATE_ORDER: ('Vượng' | 'Tướng' | 'Thai' | 'Một' | 'Tù' | 'Tử' | 'Hưu' | 'Phế')[] = [
  'Vượng', 'Tướng', 'Thai', 'Một', 'Tù', 'Tử', 'Hưu', 'Phế',
];

export const NINE_PALACE_QI_MEANINGS: Record<'Vượng' | 'Tướng' | 'Thai' | 'Một' | 'Tù' | 'Tử' | 'Hưu' | 'Phế', string> = {
  'Vượng': 'Chủ việc cũ trở lại mới, khí lực sung mãn, mở mang và thành công rõ rệt.',
  'Tướng': 'Chủ có cạnh tranh, tranh chấp quyền lợi hoặc thi thố quyết liệt để vươn lên.',
  'Thai': 'Chủ thai nghén, ấp ủ mưu tính kế hoạch mới, âm thầm chuẩn bị lực lượng.',
  'Một': 'Chủ lo âu, suy yếu khí lực, dễ chùn bước hoặc hao tâm tổn trí.',
  'Tù': 'Chủ bị kiềm tỏa, hình cấm, vướng thủ tục hoặc thế bị giam hãm khó xoay xở.',
  'Tử': 'Chủ bế khí, suy bại, dễ ứng tang chế, chấm dứt việc cũ hoặc tổn hại nặng.',
  'Hưu': 'Chủ đình trệ, tật bệnh kéo dài khó dứt, nên nghỉ ngơi điều dưỡng.',
  'Phế': 'Chủ phế bỏ việc cũ, thay đổi đột ngột, dễ lo sợ bất an hoặc mất vị trí.',
};

// Luận Ngũ Âm của Toán Chủ (trang 204-207)
export const NGU_AM_TOAN_MEANINGS: Record<string, { domain: string; concreteRisk: string }> = {
  'Cung (Thổ)': {
    domain: 'Cha mẹ, cấp trên, lãnh đạo, danh vị và uy tín chính thống',
    concreteRisk: 'Dễ phát sinh biến động về chức vụ, mâu thuẫn với cấp trên/cha mẹ hoặc thay đổi người đứng đầu; khi đắc cát tinh chủ thăng chức, nắm ấn tín.',
  },
  'Chủy (Hỏa)': {
    domain: 'Gia trạch, tông tộc, văn tự, giấy tờ pháp lý và bất động sản',
    concreteRisk: 'Dễ phát sinh việc tu sửa nhà cửa, chuyển chỗ ở, tranh chấp hợp đồng/giấy tờ đất đai hoặc việc hiếu hỉ trong họ hàng.',
  },
  'Vũ (Thủy)': {
    domain: 'Hôn nhân, tình cảm, thê tài, tiền bạc lưu thông và nội tâm',
    concreteRisk: 'Dễ có sự kiện cưới hỏi, biến động tình cảm vợ chồng, hợp tác làm ăn hoặc thu chi khoản tiền lớn.',
  },
  'Thương (Kim)': {
    domain: 'Tật ách, tai nạn kim khí, phẫu thuật, kiện tụng và tang chế',
    concreteRisk: 'Cần phòng chấn thương, mổ xẻ, va chạm pháp lý, tranh cãi gay gắt hoặc tin buồn trong thân tộc.',
  },
  'Giốc (Mộc)': {
    domain: 'Dịch bệnh, tai ương sức khỏe tập thể, tang chế và biến động lớn từ môi trường bên ngoài',
    concreteRisk: 'Theo nguyên tác tr.207 (chữ "dịch" chỉ dịch tễ, không chỉ riêng di chuyển), cần đặc biệt đề phòng dịch bệnh, ốm đau kéo dài, tang chế hoặc xáo trộn môi trường sống/nhân sự bên ngoài.',
  },
};

// Ngũ Hành chuẩn cho 16 cung Thái Ất (dùng cho Thủy Kích theo Ngũ Hành cung, tr.208 & 245)
export const PALACE_ELEMENT_16: Record<string, 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ'> = {
  t1: 'Thủy',  // Tý
  t2: 'Thổ',   // Sửu
  t3: 'Thổ',   // Cấn
  t4: 'Mộc',   // Dần
  t5: 'Mộc',   // Mão
  t6: 'Thổ',   // Thìn
  t7: 'Mộc',   // Tốn
  t8: 'Hỏa',   // Tỵ
  t9: 'Hỏa',   // Ngọ
  t10: 'Thổ',  // Mùi
  t11: 'Thổ',  // Khôn
  t12: 'Kim',  // Thân (tr.245: "Thân lại ngả về Kim")
  t13: 'Kim',  // Dậu
  t14: 'Thổ',  // Tuất
  t15: 'Kim',  // Càn
  t16: 'Thủy', // Hợi
  trung: 'Thổ',
};

// Luận Thủy Kích theo cặp (Can Năm) × (Ngũ Hành cung Thủy Kích đóng) — nguyên tác tr.250-252
export const THUY_KICH_BY_CAN_AND_ELEMENT: Record<
  'Giáp Ất' | 'Bính Đinh' | 'Mậu Kỷ' | 'Canh Tân' | 'Nhâm Quý',
  Record<'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ', string>
> = {
  'Giáp Ất': {
    Kim: 'Can Giáp/Ất gặp Thủy Kích cung Kim: tượng xung sát mạnh (tr.250: máu chảy, biến động phía Đông); cá nhân dễ va chạm quy chế, quyết định cắt bỏ hoặc phẫu thuật.',
    Mộc: 'Can Giáp/Ất gặp Thủy Kích cung Mộc: tượng động ở phía Đông nhưng dễ sinh lộc/hưng thịnh; cá nhân có cạnh tranh nhưng vẫn thu được kết quả.',
    Thủy: 'Can Giáp/Ất gặp Thủy Kích cung Thủy: tượng nước lớn, biến động phía Bắc (toán hòa có xu hướng thương lượng); cá nhân dễ hao chi hoặc di chuyển.',
    Hỏa: 'Can Giáp/Ất gặp Thủy Kích cung Hỏa: tượng nóng nảy, bệnh tật, biến động phía Nam; cá nhân dễ bùng phát mâu thuẫn lời nói hoặc quá sức.',
    Thổ: 'Can Giáp/Ất gặp Thủy Kích cung Thổ: tượng trung ương biến động, hưng việc thổ công (nếu Yểm/Cách/Bách dễ bất hòa cấp trên); cá nhân lưu ý nhà đất và quan hệ công sở.',
  },
  'Bính Đinh': {
    Kim: 'Can Bính/Đinh gặp Thủy Kích cung Kim: tượng xung đột, tổn thất vật quý/nhân sự chủ chốt; cá nhân phòng tranh chấp lợi ích và va chạm kim khí.',
    Mộc: 'Can Bính/Đinh gặp Thủy Kích cung Mộc: tượng Đông phương hòa thịnh về mùa xuân; cá nhân dễ xoay chuyển khó khăn thành cơ hội hợp tác.',
    Thủy: 'Can Bính/Đinh gặp Thủy Kích cung Thủy: tượng nước lụt, dịch chuyển phía Bắc; cá nhân cần phòng hao tán tài chính hoặc xáo trộn tâm lý.',
    Hỏa: 'Can Bính/Đinh gặp Thủy Kích cung Hỏa: tượng hỏa vượng, hạn hán, bệnh tật phía Nam; cá nhân cẩn trọng huyết áp, tim mạch và nóng vội.',
    Thổ: 'Can Bính/Đinh gặp Thủy Kích cung Thổ: tượng biến động nền móng (tr.251 nhấn mạnh cung Khôn/Thân); cá nhân cẩn trọng giấy tờ nhà đất và nội bộ.',
  },
  'Mậu Kỷ': {
    Kim: 'Can Mậu/Kỷ gặp Thủy Kích cung Kim: tượng tranh chấp, đối đầu phía Bắc; cá nhân phòng va chạm công việc, hợp đồng hoặc thủ tục cứng rắn.',
    Mộc: 'Can Mậu/Kỷ gặp Thủy Kích cung Mộc: tượng biến động phía Đông; cá nhân dễ thay đổi kế hoạch đột ngột, phòng mâu thuẫn cộng sự.',
    Thủy: 'Can Mậu/Kỷ gặp Thủy Kích cung Thủy: tượng mưa rét, áp lực lên người đứng đầu; cá nhân lưu ý hao tài, di chuyển hoặc sức khỏe mùa lạnh.',
    Hỏa: 'Can Mậu/Kỷ gặp Thủy Kích cung Hỏa: tượng hạn hán, hao hụt ngũ cốc phía Nam; cá nhân phòng áp lực chi tiêu và căng thẳng tinh thần.',
    Thổ: 'Can Mậu/Kỷ gặp Thủy Kích cung Thổ: tượng chấn động đất đai, công việc thổ công; cá nhân lưu tâm tài sản cố định, nhà cửa hoặc tu sửa.',
  },
  'Canh Tân': {
    Kim: 'Can Canh/Tân gặp Thủy Kích cung Kim: tượng binh động phía Tây; cá nhân phòng thương tích kim khí, mổ xẻ hoặc cắt đứt quan hệ.',
    Mộc: 'Can Canh/Tân gặp Thủy Kích cung Mộc: tượng biến động Đông–Tây, xê dịch nhiều; cá nhân dễ đổi môi trường làm việc hoặc phân tán nguồn lực.',
    Thủy: 'Can Canh/Tân gặp Thủy Kích cung Thủy: tượng động phía Bắc; cá nhân phòng thất thoát sổ sách, thị phi ngầm và bệnh đường lạnh/tiết niệu.',
    Hỏa: 'Can Canh/Tân gặp Thủy Kích cung Hỏa (Hỏa Kích): tượng hỏa tai, hạn hán phía Nam; cá nhân phòng nóng giận, viêm nhiễm/hô hấp hoặc rủi ro cháy nổ.',
    Thổ: 'Can Canh/Tân gặp Thủy Kích cung Thổ: tượng dân an vui nhưng mùa hạ nhiều nước; cá nhân có thể ổn định dần sau biến động ban đầu.',
  },
  'Nhâm Quý': {
    Kim: 'Can Nhâm/Quý gặp Thủy Kích cung Kim: tượng phía Tây có động nhưng chung cục an vui, phong phú; cá nhân dễ gặp thử thách rồi gặt thành quả.',
    Mộc: 'Can Nhâm/Quý gặp Thủy Kích cung Mộc: tượng tật bệnh, biến động phía Đông; cá nhân cần giữ sức khỏe gan mật, gân cơ và tránh tranh cãi.',
    Thủy: 'Can Nhâm/Quý gặp Thủy Kích cung Thủy: tượng mùa đông hàn lạnh, hao tổn; cá nhân cẩn trọng thận/tiết niệu, tâm lý u uất và chi tiêu.',
    Hỏa: 'Can Nhâm/Quý gặp Thủy Kích cung Hỏa: tượng cực đoan thời tiết (nóng hạn/lụt lớn); cá nhân phòng biến cố bất ngờ và dao động cảm xúc.',
    Thổ: 'Can Nhâm/Quý gặp Thủy Kích cung Thổ: tượng biến động tại trung tâm; cá nhân cần rà soát kỹ giấy tờ pháp lý, tài chính và quan hệ gia đình.',
  },
};

export const getThuyKichOmen = (yearCan: string, palaceId: string): string => {
  const pair: keyof typeof THUY_KICH_BY_CAN_AND_ELEMENT =
    yearCan === 'Giáp' || yearCan === 'Ất' ? 'Giáp Ất'
      : yearCan === 'Bính' || yearCan === 'Đinh' ? 'Bính Đinh'
        : yearCan === 'Mậu' || yearCan === 'Kỷ' ? 'Mậu Kỷ'
          : yearCan === 'Canh' || yearCan === 'Tân' ? 'Canh Tân'
            : 'Nhâm Quý';
  const el = PALACE_ELEMENT_16[palaceId] || 'Thổ';
  return THUY_KICH_BY_CAN_AND_ELEMENT[pair][el];
};

// Bản tóm lược hiện đại theo Can Năm đơn lẻ (giữ tương thích ngược)
export const THUY_KICH_CAN_NAM_MEANINGS: Record<string, string> = {
  'Giáp': 'Thủy Kích năm Giáp dễ ứng biến động từ quy chế, tranh chấp với cấp trên hoặc áp lực cải tổ.',
  'Ất': 'Thủy Kích năm Ất dễ có tranh chấp văn bản, cạnh tranh ngầm từ đồng nghiệp hoặc hao tài vì hợp đồng.',
  'Bính': 'Thủy Kích năm Bính chủ hỏa khí xung thủy, dễ bùng phát mâu thuẫn nóng nảy, kiện tụng hoặc hỏa hoạn.',
  'Đinh': 'Thủy Kích năm Đinh chủ biến động tình cảm, thị phi lời ăn tiếng nói hoặc bệnh tim mạch/huyết áp.',
  'Mậu': 'Thủy Kích năm Mậu chủ áp lực đất đai, tài sản cố định, thuế phí hoặc cản trở từ hệ thống cũ.',
  'Kỷ': 'Thủy Kích năm Kỷ chủ lo âu nội bộ, mâu thuẫn gia đình hoặc bất ổn trong hợp tác đầu tư.',
  'Canh': 'Thủy Kích năm Canh chủ va chạm kim khí, phẫu thuật, thay đổi đột ngột công việc hoặc cắt đứt quan hệ.',
  'Tân': 'Thủy Kích năm Tân chủ thị phi pháp lý, sai sót sổ sách tài chính hoặc bệnh đường hô hấp.',
  'Nhâm': 'Thủy Kích năm Nhâm chủ thủy thế mạnh, dễ hao tán tiền bạc, di chuyển liên tục hoặc thủy tai.',
  'Quý': 'Thủy Kích năm Quý chủ lo nghĩ ngầm, hao tổn tinh thần, bệnh thận/tiết niệu hoặc tiểu nhân gièm pha.',
};

// Luận Tạng Phủ & Khí Hậu Ngũ Vận theo Can Năm (trang 172-177)
export const NGU_VAN_HEALTH_BY_CAN: Record<string, { climate: string; organRisk: string; advice: string }> = {
  'Giáp': {
    climate: 'Thái Cung (Thổ vận Thái Quá) — mưa ẩm, thấp khí nặng.',
    organRisk: 'Tạng Tỳ Vị dễ bị thấp tà lấn, cẩn trọng đầy bụng, tiêu hóa kém, đau nhức khớp và thận thủy suy.',
    advice: 'Kiêng đồ sống lạnh béo ngọt, giữ ấm vùng bụng và kiện tỳ trừ thấp.',
  },
  'Kỷ': {
    climate: 'Thiếu Cung (Thổ vận Bất Cập) — phong khí lấn át, đất khô.',
    organRisk: 'Mộc vượng khắc Tỳ, dễ đau dạ dày, sụt cân, rối loạn tiêu hóa và đau tức mạng sườn.',
    advice: 'Điều hòa tinh thần tránh giận dữ hại can khắc tỳ, ăn uống thanh đạm đúng giờ.',
  },
  'Canh': {
    climate: 'Thái Thương (Kim vận Thái Quá) — khí táo hanh lạnh sắc.',
    organRisk: 'Phế Kim quá thịnh khắc Can Mộc, dễ đau đầu, đau vai gáy, khô họng, ho khan và tổn thương gân cơ.',
    advice: 'Dưỡng âm nhuận phế, bổ sung nước ấm, tránh làm việc quá sức gây căng cơ.',
  },
  'Ất': {
    climate: 'Thiếu Thương (Kim vận Bất Cập) — hỏa khí bốc lên lấn kim.',
    organRisk: 'Dễ viêm đường hô hấp, ho nhiệt, lở miệng, bệnh da liễu và rối loạn đại tràng.',
    advice: 'Thanh nhiệt giải độc, hạn chế đồ cay nóng, chú ý chất lượng không khí.',
  },
  'Bính': {
    climate: 'Thái Vũ (Thủy vận Thái Quá) — hàn khí thịnh, lạnh ẩm.',
    organRisk: 'Thủy khắc Tâm Hỏa, dễ lạnh tay chân, đau lưng mỏi gối, rối loạn nhịp tim và huyết áp.',
    advice: 'Giữ ấm thận và bàn chân, tăng cường vận động nhẹ giúp khí huyết lưu thông.',
  },
  'Tân': {
    climate: 'Thiếu Vũ (Thủy vận Bất Cập) — thấp thổ lấn thủy, âm khí suy.',
    organRisk: 'Dễ suy nhược thận âm, đau thắt lưng, phù nề nhẹ, tiểu đêm hoặc sỏi tiết niệu.',
    advice: 'Ngủ nghỉ điều độ tránh thức khuya, bồi bổ thận tinh, uống đủ nước.',
  },
  'Nhâm': {
    climate: 'Thái Giác (Mộc vận Thái Quá) — phong khí mạnh, biến đổi nhanh.',
    organRisk: 'Can Mộc quá vượng khắc Tỳ Vị, dễ hoa mắt chóng mặt, tăng huyết áp, nóng gan và đau dạ dày.',
    advice: 'Giữ tâm bình khí hòa, hạn chế rượu bia và thức khuya làm vượng can hỏa.',
  },
  'Đinh': {
    climate: 'Thiếu Giác (Mộc vận Bất Cập) — táo kim lấn mộc, gió thu sớm.',
    organRisk: 'Can huyết bất túc, dễ mỏi mắt, chuột rút, tê bì chân tay, mất ngủ và sườn ngực đầy tức.',
    advice: 'Dưỡng can bổ huyết, tránh làm việc mắt quá lâu về đêm.',
  },
  'Mậu': {
    climate: 'Thái Chủy (Hỏa vận Thái Quá) — nắng nóng cực độ, hỏa khí thịnh.',
    organRisk: 'Hỏa vượng khắc Phế Kim, dễ sốt cao, tăng huyết áp, tim đập nhanh, mất ngủ và viêm phế quản.',
    advice: 'Tránh phơi nắng gắt, giữ tinh thần thư thái, ăn thực phẩm thanh mát.',
  },
  'Quý': {
    climate: 'Thiếu Chủy (Hỏa vận Bất Cập) — hàn thủy lấn tâm hỏa.',
    organRisk: 'Tâm dương suy yếu, dễ lạnh bụng, hồi hộp, thiếu máu não, tuần hoàn kém và đau ngực âm ỉ.',
    advice: 'Ôn dương bổ khí, tập thở sâu buổi sáng và giữ ấm vùng ngực bụng.',
  },
};

// Diễn giải sự kiện cụ thể khi hung/cát tinh hội chiếu 12 Cung Phụ
export const CUNG_PHU_EVENT_TEMPLATES: Record<string, { cat: string; hung: string; category: 'Sự nghiệp & Công danh' | 'Tài lộc & Đầu tư' | 'Hôn nhân & Gia đạo' | 'Sức khỏe & Tai ách' | 'Điền trạch & Di chuyển' | 'Pháp lý & Thị phi' }> = {
  'Quan Lộc': {
    category: 'Sự nghiệp & Công danh',
    cat: 'Đắc thời thăng chức, mở rộng quyền hạn, ký kết dự án trọng điểm hoặc có quý nhân cấp trên đề bạt.',
    hung: 'Biến động vị trí công tác, áp lực KPI hoặc mâu thuẫn với lãnh đạo/cơ quan quản lý, dễ đổi việc.',
  },
  'Tài Bạch': {
    category: 'Tài lộc & Đầu tư',
    cat: 'Thu nhập tăng vọt, trúng hợp đồng lớn, thu hồi công nợ hoặc có khoản thưởng/đầu tư sinh lời rõ rệt.',
    hung: 'Hao tài đột xuất, kẹt vốn, mất tiền vì đầu tư sai hoặc phải chi khoản lớn ngoài dự kiến.',
  },
  'Điền Trạch': {
    category: 'Điền trạch & Di chuyển',
    cat: 'Mua bán nhà đất, nhận bàn giao tài sản cố định, sửa sang cơ ngơi hoặc ổn định nơi cư trú.',
    hung: 'Chuyển chỗ ở/văn phòng bất đắc dĩ, sửa chữa tốn kém hoặc vướng tranh chấp giấy tờ nhà đất.',
  },
  'Thê Thiếp': {
    category: 'Hôn nhân & Gia đạo',
    cat: 'Gặp nhân duyên tốt, đính hôn/cưới hỏi, hòa giải khúc mắc hoặc vợ giúp đỡ đắc lực về tài chính.',
    hung: 'Xung đột quan điểm vợ chồng, xa cách do công việc hoặc phát sinh người thứ ba gây bất hòa.',
  },
  'Phu Quân': {
    category: 'Hôn nhân & Gia đạo',
    cat: 'Gặp lương duyên, tiến tới hôn nhân, gia đạo ấm êm hoặc người phối ngẫu thăng tiến.',
    hung: 'Căng thẳng tình cảm lứa đôi, bất đồng định hướng sống hoặc lo âu cho sức khỏe người bạn đời.',
  },
  'Tử Tức': {
    category: 'Hôn nhân & Gia đạo',
    cat: 'Tin vui con cái (sinh nở, thi cử đỗ đạt) hoặc thành tựu từ thế hệ kế cận, học trò.',
    hung: 'Lo lắng về sức khỏe, học hành hoặc sự bướng bỉnh của con cái; dự án ấp ủ gặp trắc trở.',
  },
  'Tật Ách': {
    category: 'Sức khỏe & Tai ách',
    cat: 'Tìm đúng thầy đúng thuốc, vượt qua bệnh cũ, phục hồi thể trạng nhanh chóng.',
    hung: 'Dễ phát sinh ốm đau phải nhập viện, phẫu thuật, chấn thương khi đi lại hoặc suy nhược thần kinh.',
  },
  'Phụ Mẫu': {
    category: 'Hôn nhân & Gia đạo',
    cat: 'Cha mẹ khỏe mạnh, nhận hỗ trợ tài sản/kinh nghiệm từ bậc trưởng bối hoặc cấp trên.',
    hung: 'Cha mẹ suy yếu sức khỏe cần chăm sóc, có tin buồn thân tộc hoặc bất đồng với bậc bề trên.',
  },
  'Phúc Đức': {
    category: 'Hôn nhân & Gia đạo',
    cat: 'Tinh thần an lạc, được âm phúc tổ tiên che chở hóa giải nguy nan, làm việc thiện sinh lộc.',
    hung: 'Tâm lý bất an, mất ngủ suy nghĩ nhiều hoặc phát sinh việc tu bổ mồ mả, gia tộc.',
  },
  'Huynh Đệ': {
    category: 'Pháp lý & Thị phi',
    cat: 'Anh em, bạn bè thân thiết hợp tác làm ăn thuận lợi, cùng chia sẻ cơ hội.',
    hung: 'Tranh chấp lợi ích với bạn bè, đồng nghiệp, anh em hoặc vướng bảo lãnh vay mượn.',
  },
  'Nô Bộc': {
    category: 'Pháp lý & Thị phi',
    cat: 'Tuyển được cộng sự giỏi, đối tác uy tín, khách hàng mở rộng.',
    hung: 'Bị cấp dưới hoặc đối tác phản bội, kiện tụng hợp đồng lao động, tiểu nhân gièm pha.',
  },
  'Mệnh': {
    category: 'Sự nghiệp & Công danh',
    cat: 'Bước ngoặt lớn làm thay đổi vị thế bản thân theo hướng tích cực, tự chủ lập nghiệp thành công.',
    hung: 'Áp lực đa chiều đổ dồn lên bản thân, dễ kiệt sức hoặc phải thay đổi hướng đi cuộc đời.',
  },
  'Tướng Mạo': {
    category: 'Sự nghiệp & Công danh',
    cat: 'Khí sắc tươi tắn, phong thái đĩnh đạc, dễ tạo ấn tượng mạnh khi đàm phán, diễn thuyết.',
    hung: 'Diện mạo tiều tụy do lao lực, dễ va quẹt vùng đầu mặt hoặc mất tự tin khi giao tiếp.',
  },
};

