export interface ThaiAtInput {
  solarYear: number;
  solarMonth: number;
  solarDay: number;
  solarHour: number; // 0-23
  lunarYear: number;
  lunarMonth?: number;
  lunarDay?: number;
  isLeapMonth?: boolean;
  gender: 'nam' | 'nu';
  timezone?: number; // default +7
  viewingYear?: number; // Năm muốn xem vận hạn chi tiết (mặc định năm hiện tại)
}

export interface ThaiAtStar {
  id: string;
  name: string;
  type: 'chinh' | 'phu' | 'du'; // Chính tinh / Phụ tinh / Du tinh
  palaceId: string; // ID của 1 trong 16 cung hoặc 'trung'
  state?: string; // Vượng, Tướng, Thai, Một, Tù, Tử, Hưu, Phế...
  description?: string;
}

export interface ThaiAtPalaceInfo {
  id: string;
  name: string;
  palaceNum?: number; // Biệt số Cửu Cung (1..9) nếu là Chính cung hoặc Trung cung
  stars: ThaiAtStar[];
  isMenh: boolean;
  isThan: boolean;
  batMon?: string; // Khai, Hưu, Sinh, Thương, Đỗ, Cảnh, Tử, Kinh
  cungPhu?: string; // Tên 12 cung vòng đời
  phiLocAges?: number[];
  phiMaAges?: number[];
  hanDuongCuu?: number[];
  hanBachLuc?: number[];
}

export interface ThaiAtPillarInfo {
  label: string; // Năm, Tháng, Ngày, Giờ
  can: string;
  chi: string;
  ganZhi: string;
  napAm: string;
  napAmElement: string;
  canScore: number;
  chiScore: number;
  napAmScore: number;
  totalScore: number;
}

export interface ThaiAtHexagramInfo {
  number: number; // 1-64
  name: string;
  upperTrigram: string;
  lowerTrigram: string;
  element: string;
  meaning: string;
  movingLine?: number; // Hào động (1-6) nếu có
  changedHexagramName?: string;
}

export interface ThaiAtMovingLineInfo {
  lineNumber: number; // 1..6 (Sơ .. Thượng)
  yinYang: 'Dương' | 'Âm';
  lineLabel: string; // Ví dụ: Hào 5 (Cửu Ngũ) hoặc Hào 2 (Lục Nhị)
  changedHexagramNumber: number;
  changedHexagramName: string;
  changedHexagramElement: string;
  changedHexagramMeaning: string;
  timingMeaning: string; // Đầu năm / Giữa năm / Cuối năm / Nội bộ / Đối ngoại
  isCorrectPosition: boolean; // Đắc vị / Đắc trung
}

export interface ThaiAtKyBienPeriod {
  kyIndex: number; // 1..6 (hoặc tới 12)
  startAge: number;
  endAge: number;
  lineNumber: number;
  lineLabel: string;
  yearsPerLine: number; // 9 (hào Dương) hoặc 6 (hào Âm)
  hexagramNumber: number;
  hexagramName: string;
  meaning: string;
  changedHexagramNumber: number;
  changedHexagramName: string;
  changedMeaning: string;
}

export type ThaiAtDomainKey =
  | 'Sự nghiệp & Công danh'
  | 'Tài lộc & Đầu tư'
  | 'Hôn nhân & Gia đạo'
  | 'Sức khỏe & Tai ách'
  | 'Điền trạch & Di chuyển'
  | 'Pháp lý & Thị phi';

export interface ThaiAtDomainAssessment {
  domain: ThaiAtDomainKey;
  direction: 'Thuận lợi' | 'Bất lợi' | 'Hai mặt';
  layersHit: number;
  totalLayers: number;
  probabilityPct: number; // Tỷ lệ hội tụ nội tại (15..92%, không phải xác suất thống kê y khoa)
  confidence: 'Rất cao' | 'Cao' | 'Trung bình' | 'Thấp';
  primaryScenario: string;
  evidence: string[];
  discriminant: string;
  netPolarity: number;
}

export interface ThaiAtMonthlyForecast {
  month: number; // 1..12 Âm lịch
  monthCanChi: string;
  cucThang: number;
  nguyenThang: number;
  thaiAtThangCung: string;
  thaiAtThangCungPhu?: string;
  hexagram: ThaiAtHexagramInfo;
  movingLine: ThaiAtMovingLineInfo;
  batMonThang: string;
  score?: number;
  birthRelation?: string;
  yearRelation?: string;
  focusDomain?: ThaiAtDomainKey;
  rankTag?: 'Top thuận' | 'Top rủi ro' | 'Bình thường';
  actionAdvice: string;
  luckTag: 'Đại Cát' | 'Thuận Lợi' | 'Bình Hòa' | 'Cẩn Trọng' | 'Bất Lợi';
  summary: string;
}

export interface ThaiAtAnnualEventSignal {
  category: ThaiAtDomainKey;
  severity: 'Đại Cát' | 'Cát' | 'Trung Bình' | 'Cảnh Báo' | 'Đại Hung';
  title: string;
  cause: string;
  concretePrediction: string;
}

export interface ThaiAtAnnualPrediction {
  year: number; // Dương lịch
  age: number; // Tuổi âm
  yearGanZhi: string;
  cucNam: number;
  nguyenNam: number;
  thaiAtNamCung: string;
  vanXuongNamCung: string;
  thuyKichNamCung: string;
  keDinhNamCung: string;
  phiPhuNamCung: string;
  thaiTueNamCung: string;
  thaiAmNamCung: string;
  daiDuNamCung: string;
  tieuDuNamCung: string;
  chuToanNam: number;
  khachToanNam: number;
  dinhToanNam: number;
  chuNature?: string;
  khachNature?: string;
  toanWinnerSummary?: string;
  tamTaiWarnings?: string[];
  nguAmToanChu: string;
  nguAmMeaning: string;
  theThucNam: string[];
  tuQuachCoDoNam: boolean;
  batMonTrucSuNam: string;
  batMonAtThaiAtCung: string;
  natalThaiAtRelation?: string;
  pillarRelations?: string[];
  daiHanPalaceId: string;
  daiHanCungPhu: string;
  tieuVanPalaceId: string;
  tieuVanCungPhu: string;
  hanDuongCuuLonPalaceId: string;
  hanDuongCuuLonCungPhu: string;
  hanDuongCuuNhoPalaceId: string;
  hanDuongCuuNhoCungPhu: string;
  hanBachLucLonPalaceId: string;
  hanBachLucLonCungPhu: string;
  hanBachLucNhoPalaceId: string;
  hanBachLucNhoCungPhu: string;
  isDuongCuuMilestone: boolean;
  isBachLucMilestone: boolean;
  isPhiLocMilestone: boolean;
  isPhiMaMilestone: boolean;
  isLocMaGiaoTriYear: boolean;
  phiLocPalaceId?: string;
  phiMaPalaceId?: string;
  activeKyBien?: ThaiAtKyBienPeriod;
  queLuuNien: ThaiAtHexagramInfo;
  luuNienMovingLine: ThaiAtMovingLineInfo;
  nguVanLucKhiNam: ThaiAtNguVanLucKhi;
  healthOrganRisk: string;
  thuyKichYearOmen: string;
  convergedSignals: ThaiAtAnnualEventSignal[];
  domainRankings?: ThaiAtDomainAssessment[];
  topScenarioSummary?: string;
  convergenceScore?: number;
  yearRating: 'Đại Vượng' | 'Hanh Thông' | 'Bình Hòa' | 'Biến Động' | 'Hung Hiểm';
  keySummary: string;
  peakMonths: number[];
  cautionMonths: number[];
}

export interface ThaiAtLifetimeMilestone {
  year: number;
  age: number;
  yearGanZhi: string;
  type:
    | 'Đỉnh Cao Tài Lộc & Công Danh'
    | 'Bước Ngoặt Hôn Nhân & Gia Đạo'
    | 'Đại Hạn Sức Khỏe & Tai Ách'
    | 'Biến Động Tài Chính & Pháp Lý'
    | 'Dịch Chuyển & Điền Sản';
  subtype?: string;
  headline: string;
  triggers: string[];
  concreteOutcome: string;
  score: number;
  layersHit?: number;
  totalLayers?: number;
  probabilityPct?: number;
  confidence?: 'Rất cao' | 'Cao' | 'Trung bình' | 'Thấp';
  keyMonths?: number[];
}

export interface ThaiAtToanAnalysis {
  chuToan: number;
  khachToan: number;
  dinhToan: number;
  chuNature: string; // Thuần Dương / Thuần Âm / Trùng Dương / Trùng Âm / Tạp Dương / Tạp Âm / Hòa / Vô Thiên / Vô Địa / Vô Nhân
  khachNature: string;
  dinhNature: string;
  chuHoa: boolean;
  khachHoa: boolean;
  tamTaiWarnings: string[];
  nguAmChu: string;
  nguAmKhach: string;
  winnerSummary: string;
}

export interface ThaiAtPhiLocMa {
  canTuoi: string;
  element: string;
  startNum: number;
  startChi: string;
  startPalaceId: string;
  locChu: string;
  locSchedule: { age: number; chi: string; palaceId: string }[];
  maSchedule: { age: number; chi: string; palaceId: string }[];
  locMaGiaoTriPalaceId?: string;
}

export interface ThaiAtHanPeriod {
  age: number;
  chi: string;
  palaceId: string;
}

export interface ThaiAtNguVanLucKhi {
  yearCanChi: string;
  trungVan: string; // Giáp Kỷ hóa Thổ...
  thaiThieu: string; // Thái Cung / Thiếu Thương...
  vanStatus: 'Thái Quá' | 'Bất Cập';
  tuThien: string;
  taiTuyen: string;
  vanKhiRelation: string; // Thuận Hóa / Tiểu Nghịch / Thiên Hình / Bất Hòa / Tương Đồng / Bình
  thienPhuType?: string; // Thiên Phù / Tuế Hội / Đồng Thiên Phù / Đồng Tuế Hội / Thái Ất Thiên Phù
  healthProfile?: string; // Bệnh lý tạng phủ & khí hậu theo sách trang 172-177
}

export interface ThaiAtSolarTermQiState {
  solarTermName: string;
  palaceNum: number;
  qiState: 'Vượng' | 'Tướng' | 'Thai' | 'Một' | 'Tù' | 'Tử' | 'Hưu' | 'Phế';
  qiMeaning: string;
}

export interface ThaiAtChart {
  // Thông số định danh & Tứ Trụ
  canchi: string;
  kyName: string;
  isClockwise: boolean; // Dương Nam, Âm Nữ đi thuận
  fourPillars: ThaiAtPillarInfo[];
  tichTrungCo: number;

  // Năm xem hạn
  viewingYear: number;
  viewingAge: number;

  // Tuế Kể (Năm)
  tichTue: number;
  kyDu: number;
  nguyen: number; // 1..5
  cuc: number; // 1..72

  // Nguyệt Kể (Tháng)
  tichThang: number;
  nguyetKyDu: number;
  nguyenThang: number;
  cucThang: number;

  // Nhật Kể Nhân Mệnh (Ngày - Khối Dương)
  nhatKeKyDu: number;
  nguyenNgay: number;
  cucNgay: number;
  ngaySoGiapTySauDongChi: string;

  // Thời Kế (Giờ - Khối Dương/Âm theo Đông Chí/Hạ Chí)
  isYangTime: boolean;
  tichGio: number;
  cucGio: number;
  thoiKeThaiAtCung: string;

  // Tổng số & Toán
  ngayGioScore: number;
  tongSoKe: number;
  chuToan: number;
  khachToan: number;
  dinhToan: number;
  toanAnalysis: ThaiAtToanAnalysis;

  // Các sao chủ chốt (cung ID)
  thaiAtCung: string;
  thanKeCung: string;
  vanXuongCung: string;
  khachMucCung: string;
  keDinhCung: string;
  thaiTueCung: string;
  thanHopCung: string;
  thaiAmCung: string;
  phiPhuCung: string;

  // Cửa & Tướng Phát & 13 Thể thức & Khí Vượng Tướng 9 Cung
  batMonTrucSu: string;
  cuaDuTuongPhat: string[];
  cuuTinhTrucPhu: { star: string; palaceId: string; lucNghi: string }[];
  natalSolarTermState: ThaiAtSolarTermQiState;
  tuQuachCoDo: boolean;
  starInteractions: string[];

  // Quẻ Dịch & Ngày Chịu Khí & Hào Động & 6 Kỳ Biến Quẻ
  queDungNghiep: ThaiAtHexagramInfo;
  sixKyBienQue: ThaiAtKyBienPeriod[];
  queLuuNien: ThaiAtHexagramInfo;
  queLuuNienMovingLine: ThaiAtMovingLineInfo;
  ngayChiuKhi: string;
  soChiuKhi: number;

  // Phi Lộc - Phi Mã & Vận Hạn
  phiLoc: { age: number; chi: string; palaceId: string }[];
  phiMa: { age: number; chi: string; palaceId: string }[];
  locChu: string;
  phiLocMaInfo: ThaiAtPhiLocMa;
  hanDuongCuu: ThaiAtHanPeriod[];
  hanBachLuc: ThaiAtHanPeriod[];

  // Ngũ Vận Lục Khí
  nguVanLucKhi: ThaiAtNguVanLucKhi;

  // Các sao và cung
  stars: ThaiAtStar[];
  palaces: Record<string, ThaiAtPalaceInfo>;

  menhCung: string;
  thanCung: string;

  // Vận hạn
  daiVan: { startAge: number; endAge: number; palaceId: string; chi?: string }[];
  tieuVan: { year: number; age?: number; palaceId: string; chi?: string }[];

  // Dự báo định thời cụ thể theo từng năm, từng tháng & các mốc trọng đại cả đời
  monthlyForecasts: ThaiAtMonthlyForecast[];
  annualTimeline: ThaiAtAnnualPrediction[];
  lifetimeMilestones: ThaiAtLifetimeMilestone[];

  // Thể thức và Luận Giải
  theThuc: string[];
  binhPhap: string;
}
