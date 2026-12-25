import { handleAIError } from '../utils/aiErrorHandler';
import { sanitizeApiContents } from '../utils/aiHelpers';
import React, { useState, useEffect, useRef } from 'react';
import { calculateTuVi, ZODIACS, getStarBrightness, solarToLunarVN, lunarToSolarVN } from '../lib/tuviLogic';
import { TuViCell } from './TuViCell';
import { Compass, Calendar, Save, List, Trash2, X, Maximize, Settings, Sparkles, BrainCircuit, UserCircle, Send, MessageSquareShare, Copy, Check, RefreshCw, Volume2, Square, Zap, BookOpen, RotateCcw, FileDown, Download, Loader2, ZoomIn } from 'lucide-react';
import { TransformWrapper, TransformComponent } from "./common/ZoomPanView";
import { ImageLightboxModal } from './common/ImageLightboxModal';
import { VoiceInput } from './VoiceInput';
import { ImageUploadInput } from './ImageUploadInput';
import { ProcessedImage } from '../utils/imageUtils';
import { getAI } from '../services/aiService';
import { getGeminiModel } from '../constants/ai';
import { exportAnalysisToPDF } from '../utils/pdfExport';
import { THIEN_LUONG_THEORY } from '../constants/thienLuongTheory';
import { TU_VI_HAM_SO_THEORY } from '../constants/tuViHamSo';
import { NGUYEN_HUY_BINH_THEORY } from '../constants/nguyenHuyBinhTheory';
import { KHAM_THIEN_TU_HOA_THEORY } from '../constants/khamThienTuHoaTheory';
import { KHAM_THIEN_TU_HOA_THEORY_2 } from '../constants/khamThienTuHoaTheory2';
import { KHAM_THIEN_TU_HOA_THEORY_3 } from '../constants/khamThienTuHoaTheory3';
import { KHAM_THIEN_TU_HOA_THEORY_4 } from '../constants/khamThienTuHoaTheory4';
import { KHAM_THIEN_TU_HOA_THEORY_5 } from '../constants/khamThienTuHoaTheory5';
import { CopyableMarkdown } from './CopyableMarkdown';
import { setupSpeechSynthesis, cancelSpeech, speakText } from '../lib/speech';

interface SavedChart {
  id: string;
  name: string;
  solarDate?: string; // Legacy
  day?: number;
  month?: number;
  year?: number;
  hourStr: string;
  gender: 'M' | 'F';
  viewingYear?: number;
}

interface TuViProps {
  onRequireApiKey?: () => void;
}

const FastInput = React.memo(({ value, onChange, name, delay, ...props }: any) => {
	const handleChange = (e: any) => {
		if (onChange) {
			onChange(e);
		}
	};
	return <input name={name} value={value} onChange={handleChange} {...props} />;
});

const getCauTrucInstruction = (analysisLength: string, viewingYear: string, thanCuLabel?: string) => {
  const isConcise = analysisLength === 'fast';
  const dynamicThanExample = thanCuLabel || 'Thân Mệnh đồng cung';
  
  return `5. SƠ ĐỒ CẤU TRÚC LUẬN GIẢI KHOA HỌC, SÂU SẮC & CHUYÊN NGHIỆP (BẮT BUỘC TUÂN THỦ):
   Mỗi cung vị trong 12 cung phải được phân tích THEO CHIỀU SÂU LOGIC, Rành mạch bằng các luận điểm lớn:
   - **Tên Cung (Dùng markdown ### và in đậm cho tên cung)**: Ví dụ "### **1. CUNG MỆNH (${dynamicThanExample})**"
   - **Bản cung & Tinh Diệu**: Liệt kê vắn tắt các sao và mở ngoặc ý nghĩa ngắn cạnh bên:
     - VD: **Chính tinh**: Thiên Đồng (Đ) (phúc khí), Phá Quân (M)...
     - VD: **Phụ/Sát tinh**: Không (H), Đà (H)...
   - **Các Cung Liên Kết (Tam Hợp, Xung Chiếu, Nhị Hợp)**: BẮT BUỘC liệt kê vắn tắt tình hình các tinh diệu hội chiếu về từ Tam Hợp, Xung Chiếu và Nhị Hợp. Không được bỏ sót để đảm bảo tính toàn diện của một cung vị.
   - **Luận Giải Chi Tiết Cấu Trúc Tổng Hợp**: Dưới phần liệt kê sao hội chiếu, dành thời lượng mang lại những đoạn văn phân tích SÂU SẮC ghép nối ý nghĩa các sao (bản cung + chiếu về) thành chuỗi nguyên nhân - kết quả logic tuyệt đối. Trình bày dưới dạng các câu phức kết nối, phân tích tính cách, tâm lý và khuynh hướng cuộc đời.${isConcise ? ' (Trong chế độ siêu tốc, phần luận giải này cần gọn gàng nhưng vẫn phải giữ độ sâu sắc, nêu bật điểm cốt lõi nhất).' : ' Phân tích thật chi tiết, kỹ lưỡng, nhiều chiều và uyên thâm, như một chuyên gia tâm lý và số mệnh thực thụ.'}
   - BẮT BUỘC xuống dòng kép (\`\n\n\`) thường xuyên giữa các luận điểm khác nhau. Hãy viết thoáng đãng và có nhịp điệu.`;
};

export const isTruncatedText = (text: string): boolean => {
  if (!text) return false;
  const trimmed = text.trim();
  if (trimmed.length < 60) return false;

  // Check unclosed markdown bold (odd number of **)
  const boldMatches = trimmed.match(/\*\*/g);
  if (boldMatches && boldMatches.length % 2 !== 0) return true;

  // Strip trailing closing markdown emphasis markers for punctuation/marker checks
  const withoutClosingBold = trimmed.replace(/(?:\*\*|\*|_)+\s*$/, '').trimEnd();

  // Ends with bullet/numbering marker (not bold closing **)
  if (/(?:^|\s)(?:•|\*|-|\d+\.|\d+\))\s*$/.test(withoutClosingBold)) return true;

  // Ends with incomplete word/conjunction/preposition (require whitespace/start boundary)
  const endsWithIncompleteWord = /(?:^|\s)(?:và|là|hoặc|như|nhưng|bởi|vì|mà|nên|tại|với|của|trong|ngoài|khi|được|cho|có|phải|gồm|bao\s+gồm|về|ở|theo|các|những|một|do)\s*$/i.test(withoutClosingBold) ||
    /(,|—|–|…|-)\s*$/.test(withoutClosingBold);
  if (endsWithIncompleteWord) return true;

  // Clean endings with punctuation, table pipe, or closing tags
  const lastChar = withoutClosingBold.slice(-1);
  if (/[.!?:"`\]}\n\)>|]/.test(lastChar) || trimmed.endsWith("</div>") || trimmed.endsWith("</p>")) {
    return false;
  }

  // Ends without proper punctuation
  return true;
};

export const TuViTab: React.FC<TuViProps> = ({ onRequireApiKey }) => {
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  
  const [lDay, setLDay] = useState('');
  const [lMonth, setLMonth] = useState('');
  const [lYear, setLYear] = useState('');
  const [lIsLeap, setLIsLeap] = useState(false);
  const [activeInput, setActiveInput] = useState<'solar' | 'lunar'>('solar');

  const [viewingYear, setViewingYear] = useState(new Date().getFullYear().toString());
  const [hourStr, setHourStr] = useState('');
  const [gender, setGender] = useState<'M' | 'F'>('M');
  const [chartName, setChartName] = useState('');
  
  const [chartData, setChartData] = useState<any | null>(null);
  
  const [savedCharts, setSavedCharts] = useState<SavedChart[]>([]);
  const [showSavedList, setShowSavedList] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Settings State
  const [showPhuTinh, setShowPhuTinh] = useState(true);
  const [showThienHinh, setShowThienHinh] = useState(true);
  const [showLuuTieuVan, setShowLuuTieuVan] = useState(true);
  const [showLuuNienKhac, setShowLuuNienKhac] = useState(true); 
  const [showCungTieuVan, setShowCungTieuVan] = useState(false);
  const [showLuuTuHoa, setShowLuuTuHoa] = useState(true); // Lưu niên tứ hóa (theo Can năm xem)
  const [showLuuDaiVan, setShowLuuDaiVan] = useState(false);
  const [showCungDaiVan, setShowCungDaiVan] = useState(false);
  const [analysisLength, setAnalysisLength] = useState<'fast' | 'comprehensive'>(() => {
    try {
      const saved = localStorage.getItem('tuvi_analysis_length');
      if (saved === 'fast' || saved === 'comprehensive') return saved;
    } catch (_) {}
    return 'fast'; // Mặc định là trọng tâm (nhanh) để người dùng có trải nghiệm tốt, không phải chờ lâu
  });

  const handleSetAnalysisLength = (length: 'fast' | 'comprehensive') => {
    setAnalysisLength(length);
    try {
      localStorage.setItem('tuvi_analysis_length', length);
    } catch (_) {}
  };



  // AI Chat States
  const [tuviChat, setTuviChat] = useState<{ role: 'user' | 'model', text: string, image?: string, imageInfo?: any }[]>([]);
  const [tuviQuestion, setTuviQuestion] = useState('');
  const [interimTuviQuestion, setInterimTuviQuestion] = useState('');
  const [tuviImage, setTuviImage] = useState<ProcessedImage | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingSeconds, setLoadingSeconds] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isReadingIndex, setIsReadingIndex] = useState<number | null>(null);
  const [phaseText, setPhaseText] = useState('');
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [exportingMsgIdx, setExportingMsgIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'info' | 'error' | 'success' } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const showToast = (text: string, type: 'info' | 'error' | 'success' = 'info') => {
    setToastMsg({ text, type });
    setTimeout(() => {
      setToastMsg(prev => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleExportTuViPDF = async (msgText?: string, questionText?: string, msgIdx?: number) => {
    if (isExportingPDF) return;
    setIsExportingPDF(true);
    if (msgIdx !== undefined) setExportingMsgIdx(msgIdx);

    try {
      let contentToExport = msgText;
      if (!contentToExport) {
        const modelMsgs = tuviChat.filter((m) => m.role === 'model' && m.text);
        if (modelMsgs.length > 0) {
          contentToExport = modelMsgs
            .map((m, i) => (modelMsgs.length > 1 ? `### **Phần Luận Giải ${i + 1}**\n\n${m.text}` : m.text))
            .join("\n\n---\n\n");
        }
      }

      if (!contentToExport || !contentToExport.trim()) return;

      const userName = chartName.trim() || 'Đương số';
      const effectiveGender = chartData?.gender || gender;
      const effectiveViewingYear = chartData?.viewingYear ? String(chartData.viewingYear) : viewingYear;
      const metadataItems: { label: string; value: string }[] = [
        { label: "Họ tên", value: userName },
        { label: "Giới tính", value: effectiveGender === 'M' ? 'Nam Mạng' : 'Nữ Mạng' },
      ];

      if (chartData?.solarDate) {
        metadataItems.push({
          label: "Dương Lịch",
          value: `${chartData.solarDate} (${chartData.gioSinh || `Giờ ${chartData.hourNum ?? (hourStr || '0')}:00`})`
        });
      } else if (day && month && year) {
        metadataItems.push({
          label: "Dương Lịch",
          value: `${day}/${month}/${year} (Giờ ${hourStr || '0'}:00)`
        });
      }

      if (chartData?.lunarDate) {
        metadataItems.push({
          label: "Âm Lịch",
          value: `${chartData.lunarDate}${chartData.lunarYearName ? ` (${chartData.lunarYearName})` : ''}`
        });
      } else if (lDay && lMonth && lYear) {
        metadataItems.push({
          label: "Âm Lịch",
          value: `${lDay}/${lMonth}/${lYear} ${lIsLeap ? '(Nhuận)' : ''}`
        });
      }

      if (effectiveViewingYear) {
        metadataItems.push({
          label: "Năm xem hạn",
          value: `Năm ${effectiveViewingYear}${chartData?.viewingYearName ? ` (${chartData.viewingYearName})` : ''}`
        });
      }

      if (chartData) {
        if (chartData.banMenh || chartData.menh) metadataItems.push({ label: "Bản Mệnh", value: chartData.banMenh || chartData.menh });
        if (chartData.cuc) metadataItems.push({ label: "Cục số", value: chartData.cuc });
        if (chartData.amDuongNamNu) metadataItems.push({ label: "Âm Dương", value: chartData.amDuongNamNu });
        if (chartData.cungMenh) metadataItems.push({ label: "Cung Mệnh", value: chartData.cungMenh });
        if (chartData.cungThan || chartData.thanCuStr) metadataItems.push({ label: "Cung Thân", value: chartData.cungThan || chartData.thanCuStr });
      }

      const safeName = userName.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1EA0-\u1EF9]/g, '_');
      const fileDay = chartData?.solarDay || day || lDay || 'Ngay';
      const fileMonth = chartData?.solarMonth || month || lMonth || 'Thang';
      const fileYear = chartData?.solarYear || year || lYear || 'Nam';
      const fileName = `LuanGiai_TuVi_${safeName}_${fileDay}_${fileMonth}_${fileYear}`;

      await exportAnalysisToPDF({
        title: "LUẬN GIẢI TỬ VI ĐẨU SỐ TOÀN THƯ",
        category: "TỬ VI ĐẨU SỐ • THIÊN CƠ VẬN MỆNH",
        subtitle: `Đương Số: ${userName} • Khám Phá 12 Cung & Đại Hạn Lưu Niên`,
        metadata: metadataItems,
        question: questionText || (tuviQuestion.trim() ? tuviQuestion : undefined),
        contentMarkdown: contentToExport,
        fileName,
      });
    } catch (err) {
      console.error("Failed to export Tu Vi PDF:", err);
    } finally {
      setIsExportingPDF(false);
      setExportingMsgIdx(null);
    }
  };

  useEffect(() => {
    let timerID: any = null;
    if (isAnalyzing) {
      setLoadingSeconds(0);
      timerID = setInterval(() => {
        setLoadingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setLoadingSeconds(0);
    }
    return () => {
      if (timerID) clearInterval(timerID);
    };
  }, [isAnalyzing]);

  const getLoaderStatusText = (secs: number) => {
    if (secs <= 3) return "🔮 Đang khởi động linh khiếu, định vị Thiên Địa Nhân bàn...";
    if (secs <= 7) return "🌟 Đang nạp hệ thống tinh diệu (108 Cát tinh, Hung tinh, Sát tinh)...";
    if (secs <= 12) return "📐 Đang liên kết Tam Phương Tứ Chính, Nhị Hợp, Xung Chiếu...";
    if (secs <= 18) return "✨ Đang xoay chuyển Phi Tinh Tứ Hóa & Vận hạn dòng chảy thời gian...";
    if (secs <= 25) return "🧠 Hợp nhất Dịch lý Lê Quang Lăng & khoa học thực chứng...";
    return "✍️ Đang chuyển hóa Thiên văn số học thành cẩm nang cuộc đời...";
  };

  useEffect(() => {
    setupSpeechSynthesis();
    return () => cancelSpeech();
  }, []);

  const handleSpeak = (text: string, index: number) => {
    if (isReadingIndex === index) {
      cancelSpeech();
      setIsReadingIndex(null);
      return;
    }

    speakText(
      text,
      () => setIsReadingIndex(index),
      () => setIsReadingIndex(null),
      () => setIsReadingIndex(null)
    );
  };

  useEffect(() => {
    // Scroll chat to bottom when updated
    if (chatEndRef.current && tuviChat.length > 0) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [tuviChat]);

  const handleResetTuViChat = () => {
    try {
      cancelSpeech();
    } catch (_) {}
    setTuviChat([]);
    setTuviQuestion('');
    setInterimTuviQuestion('');
    setIsAnalyzing(false);
    setCopiedIndex(null);
    setIsReadingIndex(null);
    setPhaseText('');
  };

  const [scale, setScale] = useState(1);
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        // Bảng tử vi nguyên bản rộng 820px, có padding offset
        const newScale = Math.min(1, containerWidth / 800);
        setScale(newScale);
      }
    };
    
    // Initial scale check and trigger it gracefully
    updateScale();
    const timeoutProcess = setTimeout(updateScale, 150);
    
    // Add event listener
    window.addEventListener('resize', updateScale);
    return () => {
       window.removeEventListener('resize', updateScale);
       clearTimeout(timeoutProcess);
    };
  }, [chartData, isFullscreen]);

  useEffect(() => {
    try {
      const list = localStorage.getItem('saved_tuvi_charts');
      if (list) {
        const parsed = JSON.parse(list);
        if (Array.isArray(parsed)) {
          setSavedCharts(parsed);
        } else {
          console.warn("Invalid format saved_tuvi_charts", parsed);
        }
      }
    } catch (e) {
      console.error("Failed to parse saved tuvi charts", e);
    }
  }, []);

  const saveCharts = (charts: SavedChart[]) => {
    setSavedCharts(charts);
    try {
      localStorage.setItem('saved_tuvi_charts', JSON.stringify(charts));
    } catch (e) {
      console.warn("Could not save to localStorage. It might be full.");
    }
  };

  const computeChartFromCurrentInputs = (): any | null => {
    try {
      const hour = parseInt(hourStr, 10);
      if (hourStr.trim() === '' || isNaN(hour) || hour < 0 || hour > 23) return null;
      const vy = parseInt(viewingYear, 10) || new Date().getFullYear();

      if (activeInput === 'lunar') {
        const ly = parseInt(lYear, 10);
        const lm = parseInt(lMonth, 10);
        const ld = parseInt(lDay, 10);
        if (!ly || !lm || !ld || isNaN(ly) || isNaN(lm) || isNaN(ld)) return null;
        return calculateTuVi({
          year: ly,
          month: lm,
          day: ld,
          hour,
          gender,
          isLunar: true,
          isLeapMonth: lIsLeap,
          viewingYear: vy,
        });
      } else {
        const sy = parseInt(year, 10);
        const sm = parseInt(month, 10);
        const sd = parseInt(day, 10);
        if (!sy || !sm || !sd || isNaN(sy) || isNaN(sm) || isNaN(sd)) return null;
        return calculateTuVi({
          year: sy,
          month: sm,
          day: sd,
          hour,
          gender,
          isLunar: false,
          viewingYear: vy,
        });
      }
    } catch {
      return null;
    }
  };

  const analyzeTuVi = async (customQuestion?: string) => {
    const questionToUse = customQuestion || tuviQuestion;

    // Auto-sync chartData with current inputs if user edited inputs without clicking "AN SAO" first
    const freshChart = computeChartFromCurrentInputs();
    const activeChartData = freshChart || chartData;
    if (freshChart) {
      setChartData(freshChart);
    }
    
    if (!activeChartData && !questionToUse.trim() && !tuviImage) {
      showToast("Vui lòng điền thông tin ngày giờ sinh ở trên để lập lá số Tử Vi, hoặc nhập câu hỏi / tải hình ảnh bên dưới để AI luận giải!", "error");
      return;
    }
    
    setIsAnalyzing(true);
    try {
      const isMale = activeChartData ? activeChartData.gender === 'M' : gender === 'M';
      const genderLabel = isMale ? "Nam" : "Nữ";
      const spouseRole = isMale ? "Vợ" : "Chồng";
      const fatherInLawRole = isMale ? "Cha vợ" : "Cha chồng";
      const motherInLawRole = isMale ? "Mẹ vợ" : "Mẹ chồng";
      const spouseFamilyRole = isMale ? "gia đình vợ" : "gia đình chồng";
      const spouseSide = isMale ? "bên vợ" : "bên chồng";
      const userProvidedName = chartName.trim() || 'Đương số';
      
      const nhiHopMap: Record<number, number> = {
        0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6
      };

      const formatStar = (star: string, cellIdx: number) => {
        const brightness = getStarBrightness(star, cellIdx);
        return brightness ? `${star} ${brightness}` : star;
      };

      const menhCell = activeChartData ? activeChartData.cells[activeChartData.cungMenhIndex] : null;
      const thanCell = activeChartData ? activeChartData.cells[activeChartData.cungThanIndex] : null;
      const daiVanCell = activeChartData ? activeChartData.cells[activeChartData.cungDaiVanIndex] : null;
      const tieuVanCell = activeChartData ? activeChartData.cells[activeChartData.cungTieuVanIndex] : null;
      const luuDaiVanCell = activeChartData ? activeChartData.cells[activeChartData.luuDaiVanIndex] : null;
      const isThanMenhDongCung = activeChartData
        ? activeChartData.cungMenhIndex === activeChartData.cungThanIndex
        : false;
      const thanCuLabel = activeChartData?.thanCuStr || (isThanMenhDongCung ? 'Thân Mệnh đồng cung' : thanCell ? `Thân cư ${thanCell.cung}` : 'Chưa xác định');
      const thanPositionDetail = activeChartData && thanCell
        ? isThanMenhDongCung
          ? `THÂN MỆNH ĐỒNG CUNG — Cung Thân và Cung Mệnh cùng đóng tại một cung là Cung Mệnh (${thanCell.canChi})`
          : `${thanCuLabel} — Cung Thân đóng tại Cung ${thanCell.cung} (${thanCell.canChi})`
        : 'Chưa xác định';

      const daiVanPeriodDesc = activeChartData
        ? activeChartData.isDongHan
          ? `Đồng Hạn (${activeChartData.viewingAge} tuổi — chưa vào Đại Vận ${activeChartData.cucVal} tuổi)`
          : `từ ${daiVanCell?.daiHan || ''} đến ${(daiVanCell?.daiHan || 0) + 9} tuổi`
        : 'Chưa xác định';

      const luuDaiVanScheduleStr = activeChartData?.luuDaiVanSchedule?.length
        ? activeChartData.luuDaiVanSchedule
            .map((item: any) => `${item.age}t (${item.year}): ${item.palaceName} [${item.zodiac}]`)
            .join(' | ')
        : activeChartData?.isDongHan
          ? `Đang trong Đồng Hạn (${activeChartData.viewingAge} tuổi — chưa bước vào Đại Vận ${activeChartData.cucVal} tuổi)`
          : 'Chưa xác định';

      const luuNguyetListStr = activeChartData?.luuNguyetList?.length
        ? activeChartData.luuNguyetList
            .map((m: any) => `Th.${m.monthNum} (${m.canChi}): Cung ${m.palaceName} [${m.palaceZodiac}]`)
            .join(' | ')
        : 'Chưa xác định';

      const cungsInfos = activeChartData ? activeChartData.cells.map((c: any, idx: number) => {
        const rawPhu: string[] = Array.isArray(c.phuTinh) ? c.phuTinh : [];
        const phu = rawPhu.map((s: string) => formatStar(s, idx));
        const luuStars = rawPhu.filter((s: string) => s.startsWith('Lưu ')).map((s: string) => formatStar(s, idx));
        const tt = Array.isArray(c.tuanTriet) ? c.tuanTriet : [];
        const chinh = (Array.isArray(c.chinhTinh) ? c.chinhTinh : []).map((s: string) => formatStar(s, idx));
        
        const labels = [];
        if (c.isThan) {
          if (isThanMenhDongCung) {
            labels.push(`CUNG MỆNH & CUNG THÂN — THÂN MỆNH ĐỒNG CUNG TẠI ${c.canChi}`);
          } else {
            labels.push(`CUNG THÂN — THÂN CƯ CUNG ${c.cung.toUpperCase()} TẠI ${c.canChi}`);
          }
        }
        if (activeChartData.laiNhanCungIndex === idx) {
          labels.push(`LAI NHÂN CUNG`);
        }
        if (activeChartData.cungDaiVanIndex === idx) {
          labels.push(
            activeChartData.isDongHan
              ? `ĐỒNG HẠN HIỆN TẠI (${activeChartData.viewingAge} TUỔI — CHƯA VÀO ĐẠI VẬN ${activeChartData.cucVal} TUỔI)`
              : `ĐẠI VẬN HIỆN TẠI (${c.daiHan}-${c.daiHan + 9} TUỔI)`
          );
        }
        if (activeChartData.cungTieuVanIndex === idx) labels.push(`TIỂU VẬN NĂM ${activeChartData.viewingYear || viewingYear}`);
        if (activeChartData.luuDaiVanIndex === idx) labels.push(`LƯU ĐẠI VẬN NĂM ${activeChartData.viewingYear || viewingYear}`);
        
        const labelStr = labels.length > 0 ? ` [${labels.join(' & ')}]` : '';

        // 1. Cung Xung Chiếu: (idx + 6) % 12
        const xcIdx = (idx + 6) % 12;
        const xcCell = activeChartData.cells[xcIdx];
        const xcChinh = (Array.isArray(xcCell.chinhTinh) ? xcCell.chinhTinh : []).map((s: string) => formatStar(s, xcIdx));
        const xcPhu = (Array.isArray(xcCell.phuTinh) ? xcCell.phuTinh : []).map((s: string) => formatStar(s, xcIdx));
        const xcTt = Array.isArray(xcCell.tuanTriet) ? xcCell.tuanTriet : [];
        const xcAllPhu = [...xcPhu, ...xcTt];
        const xungChieuStr = `Cung Xung Chiếu đối diện là Cung ${xcCell.cung} (Địa chi: ${xcCell.canChi}, Chính tinh: ${xcChinh.join(', ') || 'Vô Chính Diệu'}, Phụ tinh: ${xcAllPhu.join(', ') || 'Không'})`;

        // 2. Cung Tam Hợp: (idx + 4) % 12 và (idx + 8) % 12
        const th1Idx = (idx + 4) % 12;
        const th2Idx = (idx + 8) % 12;
        const th1Cell = activeChartData.cells[th1Idx];
        const th2Cell = activeChartData.cells[th2Idx];
        
        const th1Chinh = (Array.isArray(th1Cell.chinhTinh) ? th1Cell.chinhTinh : []).map((s: string) => formatStar(s, th1Idx));
        const th1Phu = (Array.isArray(th1Cell.phuTinh) ? th1Cell.phuTinh : []).map((s: string) => formatStar(s, th1Idx));
        const th1Tt = Array.isArray(th1Cell.tuanTriet) ? th1Cell.tuanTriet : [];
        const th1AllPhu = [...th1Phu, ...th1Tt];

        const th2Chinh = (Array.isArray(th2Cell.chinhTinh) ? th2Cell.chinhTinh : []).map((s: string) => formatStar(s, th2Idx));
        const th2Phu = (Array.isArray(th2Cell.phuTinh) ? th2Cell.phuTinh : []).map((s: string) => formatStar(s, th2Idx));
        const th2Tt = Array.isArray(th2Cell.tuanTriet) ? th2Cell.tuanTriet : [];
        const th2AllPhu = [...th2Phu, ...th2Tt];

        const tamHopStr = `Hai cung Tam Hợp hội chiếu là Cung ${th1Cell.cung} (Địa chi: ${th1Cell.canChi}, Chính tinh: ${th1Chinh.join(', ') || 'Vô Chính Diệu'}, Phụ tinh: ${th1AllPhu.join(', ') || 'Không'}) và Cung ${th2Cell.cung} (Địa chi: ${th2Cell.canChi}, Chính tinh: ${th2Chinh.join(', ') || 'Vô Chính Diệu'}, Phụ tinh: ${th2AllPhu.join(', ') || 'Không'})`;

        const nhIdx = nhiHopMap[idx];
        const nhCell = activeChartData.cells[nhIdx];
        const nhChinh = (Array.isArray(nhCell.chinhTinh) ? nhCell.chinhTinh : []).map((s: string) => formatStar(s, nhIdx));
        const nhPhu = (Array.isArray(nhCell.phuTinh) ? nhCell.phuTinh : []).map((s: string) => formatStar(s, nhIdx));
        const nhTt = Array.isArray(nhCell.tuanTriet) ? nhCell.tuanTriet : [];
        const nhAllPhu = [...nhPhu, ...nhTt];
        const nhiHopStr = `Cung Nhị Hợp là Cung ${nhCell.cung} (Địa chi: ${nhCell.canChi}, Chính tinh: ${nhChinh.join(', ') || 'Vô Chính Diệu'}, Phụ tinh: ${nhAllPhu.join(', ') || 'Không'})`;

        // 4. Hai cung Giáp biên (kề trước & kề sau)
        const gp1Idx = (idx + 11) % 12;
        const gp2Idx = (idx + 1) % 12;
        const gp1Cell = activeChartData.cells[gp1Idx];
        const gp2Cell = activeChartData.cells[gp2Idx];
        const gp1Stars = [
          ...(Array.isArray(gp1Cell.chinhTinh) ? gp1Cell.chinhTinh : []).map((s: string) => formatStar(s, gp1Idx)),
          ...(Array.isArray(gp1Cell.phuTinh) ? gp1Cell.phuTinh : []).filter((s: string) => !s.startsWith('Lưu ')).map((s: string) => formatStar(s, gp1Idx)),
          ...(Array.isArray(gp1Cell.tuanTriet) ? gp1Cell.tuanTriet : []),
        ];
        const gp2Stars = [
          ...(Array.isArray(gp2Cell.chinhTinh) ? gp2Cell.chinhTinh : []).map((s: string) => formatStar(s, gp2Idx)),
          ...(Array.isArray(gp2Cell.phuTinh) ? gp2Cell.phuTinh : []).filter((s: string) => !s.startsWith('Lưu ')).map((s: string) => formatStar(s, gp2Idx)),
          ...(Array.isArray(gp2Cell.tuanTriet) ? gp2Cell.tuanTriet : []),
        ];
        const giapCungStr = `Giáp Cung ${gp1Cell.cung} (${gp1Cell.canChi}: ${gp1Stars.join(', ') || 'Không'}) và Cung ${gp2Cell.cung} (${gp2Cell.canChi}: ${gp2Stars.join(', ') || 'Không'})`;

        // 5. Phi Hóa Tứ Hóa từ Can cung này (Ly Tâm) & Tự Hóa Hướng Tâm (từ đối cung)
        const phiHoaSummary = activeChartData.phiHoaByPalace?.[idx]?.summary || 'Chưa xác định';
        const huongTamSummary = activeChartData.huongTamTuHoaByPalace?.[idx]?.summary || 'Không có';

        return `[Cung ${c.cung} (Địa chi: ${c.canChi})]${labelStr}:
   - Bản cung: Hành ${c.cungHanh}, Vòng Trường Sinh: ${c.trangSinh}, Đại Hạn: ${c.daiHan}-${c.daiHan + 9} tuổi, Tiểu Hạn Chi: ${c.tieuHanChi || ''}, Lưu Nguyệt năm ${activeChartData.viewingYear || viewingYear}: ${c.nguyetHan || ''}, Chính tinh: ${chinh.join(', ') || 'Vô Chính Diệu'}, Phụ tinh: ${[...phu, ...tt].join(', ') || 'Không'}.
   - Phi Hóa Tứ Hóa (và Tự Hóa Ly Tâm) từ Can cung này: ${phiHoaSummary}.
   - Tự Hóa Hướng Tâm (do Can đối cung chiếu vào): ${huongTamSummary}.
   - Sao Lưu Niên năm ${activeChartData.viewingYear || viewingYear} đóng trực tiếp tại cung này: ${luuStars.join(', ') || 'Không có sao Lưu đóng trực tiếp (chịu tác động từ sao Lưu hội chiếu ở Xung Chiếu & Tam Hợp)'}.
   - Xung Chiếu: ${xungChieuStr}.
   - Tam Hợp: ${tamHopStr}.
   - Nhị Hợp: ${nhiHopStr}.
   - Giáp Cung (Nhị Giáp): ${giapCungStr}.`;
      }).join('\n\n') : "(Đương số chưa lập lá số cụ thể trên ứng dụng)";

      // Pre-compute exact Lập Thái Cực & 2-way Phi Hóa interaction data for:
      // (A) 3 Spouses (Phu Thê -> Tử Tức -> Tài Bạch)
      // (B) In-law family background (Phụ Mẫu = Điền Trạch của Phu Thê) + Father-in-law (Huynh Đệ = Phụ Mẫu của Phu Thê) + Mother-in-law (Tử Tức = Phu Thê của Huynh Đệ / Mẫu vị của Phu Thê)
      // (C) Children (1st = Tử Tức, 2nd = Tài Bạch, 3rd = Tật Ách) ↔ Đương số
      const lucThanInteractionSummary = (() => {
        if (!activeChartData?.cells?.length || !activeChartData?.phiHoaByPalace?.length) {
          return "(Chưa có dữ liệu lá số để đối chiếu Lập Thái Cực & Phi Hóa Lục Thân)";
        }
        const findIdx = (name: string) => activeChartData.cells.findIndex((c: any) => c.cung === name);
        const menhIdx = findIdx('Mệnh');
        const phuMauIdx = findIdx('Phụ Mẫu');
        const phucIdx = findIdx('Phúc Đức');
        const dienIdx = findIdx('Điền Trạch');
        const quanIdx = findIdx('Quan Lộc');
        const tatIdx = findIdx('Tật Ách');
        const taiIdx = findIdx('Tài Bạch');
        const tuTucIdx = findIdx('Tử Tức');
        const phuTheIdx = findIdx('Phu Thê');
        const huynhDeIdx = findIdx('Huynh Đệ');

        const describePalaceCore = (idx: number) => {
          if (idx < 0) return 'Chưa xác định';
          const cell = activeChartData.cells[idx];
          const chinh = (Array.isArray(cell.chinhTinh) ? cell.chinhTinh : []).map((s: string) => formatStar(s, idx));
          const rawPhu: string[] = Array.isArray(cell.phuTinh) ? cell.phuTinh : [];
          const phu = rawPhu.filter((s: string) => !s.startsWith('Lưu ')).map((s: string) => formatStar(s, idx));
          const tt = Array.isArray(cell.tuanTriet) ? cell.tuanTriet : [];
          return `Cung ${cell.cung} (${cell.canChi}, hành ${cell.cungHanh}) — Chính tinh: ${chinh.join(', ') || 'Vô Chính Diệu'}; Phụ tinh: ${[...phu, ...tt].join(', ') || 'Không'}`;
        };

        const describeDirectedPhiHoa = (
          fromIdx: number,
          fromLabel: string,
          watchTargets: { idx: number; label: string }[]
        ) => {
          if (fromIdx < 0) return `${fromLabel}: Chưa xác định`;
          const phi = activeChartData.phiHoaByPalace[fromIdx];
          if (!phi?.items?.length) return `${fromLabel}: Không có dữ liệu Phi Hóa`;
          const hits: string[] = [];
          for (const it of phi.items) {
            if (it.targetPalaceIndex < 0) continue;
            for (const wt of watchTargets) {
              if (wt.idx < 0) continue;
              if (it.targetPalaceIndex === wt.idx) {
                hits.push(`Phi ${it.hoa} (${it.star}) NHẬP trực tiếp ${wt.label}`);
              } else if ((it.targetPalaceIndex + 6) % 12 === wt.idx) {
                hits.push(`Phi ${it.hoa} (${it.star}) nhập Cung ${it.targetPalaceName} → XUNG CHIẾU ${wt.label}`);
              }
            }
          }
          const tuHoa = phi.items.filter((it: any) => it.isTuHoa).map((it: any) => `Tự Hóa ${it.hoa} (${it.star})`);
          const allSummary = phi.summary;
          const detailParts = [
            `Toàn bộ Tứ Hóa từ ${fromLabel}: ${allSummary}`,
            hits.length > 0 ? `Tác động trực tiếp/xung chiếu: ${hits.join('; ')}` : `Không phi nhập/xung trực tiếp vào các cung đích chính (xét gián tiếp qua bản cung & tam hợp)`,
            tuHoa.length > 0 ? `Tự Hóa tại bản cung: ${tuHoa.join(', ')}` : '',
          ].filter(Boolean);
          return `- ${detailParts.join(' | ')}`;
        };

        const describeElementRelation = (labelA: string, hanhA: string | undefined, labelB: string, hanhB: string | undefined) => {
          if (!hanhA || !hanhB) return `- Ngũ hành ${labelA} ↔ ${labelB}: Chưa đủ dữ liệu hành cung.`;
          if (hanhA === hanhB) {
            return `- Ngũ hành ${labelA} (${hanhA}) ↔ ${labelB} (${hanhB}): Tỵ hòa đồng hành — dễ hiểu nhau nhưng khi cùng cố chấp dễ va chạm ngang sức.`;
          }
          const sinhMap: Record<string, string> = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
          const khacMap: Record<string, string> = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };
          if (sinhMap[hanhA] === hanhB) {
            return `- Ngũ hành ${labelA} (${hanhA}) sinh ${labelB} (${hanhB}): Tương sinh — ${labelA} tự nhiên bồi đắp, nhường nhịn hoặc hao sức lo cho ${labelB}.`;
          }
          if (sinhMap[hanhB] === hanhA) {
            return `- Ngũ hành ${labelB} (${hanhB}) sinh ${labelA} (${hanhA}): Tương sinh — ${labelB} tự nhiên nâng đỡ, chăm lo hoặc tạo thuận lợi cho ${labelA}.`;
          }
          if (khacMap[hanhA] === hanhB) {
            return `- Ngũ hành ${labelA} (${hanhA}) khắc ${labelB} (${hanhB}): Tương khắc — ${labelA} dễ chiếm thế chủ động, tạo áp lực hoặc bất đồng lên ${labelB}.`;
          }
          if (khacMap[hanhB] === hanhA) {
            return `- Ngũ hành ${labelB} (${hanhB}) khắc ${labelA} (${hanhA}): Tương khắc — ${labelB} dễ tạo áp lực, kiểm soát hoặc khắc khẩu với ${labelA}.`;
          }
          return `- Ngũ hành ${labelA} (${hanhA}) ↔ ${labelB} (${hanhB}).`;
        };

        const selfTargets = [
          { idx: menhIdx, label: 'Cung Mệnh (Bản thân đương số)' },
          { idx: tatIdx, label: 'Cung Tật Ách (Thân tâm/nội tại đương số)' },
          { idx: phucIdx, label: 'Cung Phúc Đức (Tinh thần/phúc phận đương số)' },
          { idx: taiIdx, label: 'Cung Tài Bạch (Tài chính đương số)' },
          { idx: dienIdx, label: 'Cung Điền Trạch (Nhà cửa/tổ ấm chung)' },
          { idx: phuTheIdx, label: `Cung Phu Thê (Hôn nhân với ${spouseRole})` },
        ];
        const selfTargetsExcept = (excludeIdx: number) => selfTargets.filter((t) => t.idx !== excludeIdx);

        const menhCellObj = menhIdx >= 0 ? activeChartData.cells[menhIdx] : null;
        const pmCellObj = phuMauIdx >= 0 ? activeChartData.cells[phuMauIdx] : null;
        const hdCellObj = huynhDeIdx >= 0 ? activeChartData.cells[huynhDeIdx] : null;
        const ttCellObj = tuTucIdx >= 0 ? activeChartData.cells[tuTucIdx] : null;
        const ptCellObj = phuTheIdx >= 0 ? activeChartData.cells[phuTheIdx] : null;
        const tbCellObj = taiIdx >= 0 ? activeChartData.cells[taiIdx] : null;
        const taCellObj = tatIdx >= 0 ? activeChartData.cells[tatIdx] : null;
        const dtCellObj = dienIdx >= 0 ? activeChartData.cells[dienIdx] : null;

        return [
          `[A] ÁNH XẠ LẬP THÁI CỰC CHUẨN CHO 3 NGƯỜI ${spouseRole.toUpperCase()} ↔ ĐƯƠNG SỐ (Nghịch hành từng cung từ Phu Thê; cấm nhầm sang Nô Bộc/Quan Lộc):`,
          `- Người ${spouseRole} thứ nhất (Cung Phu Thê gốc — trục chính quán xuyến hôn nhân): ${describePalaceCore(phuTheIdx)} | Xung chiếu: ${describePalaceCore(quanIdx)} | Khí số hôn nhân (Phúc Đức): ${describePalaceCore(phucIdx)}`,
          describeElementRelation('Đương số (Mệnh)', menhCellObj?.cungHanh, `Người ${spouseRole} thứ 1 (Phu Thê)`, ptCellObj?.cungHanh),
          describeDirectedPhiHoa(phuTheIdx, `Cung Phu Thê (Người ${spouseRole} thứ 1 → Đương số)`, selfTargetsExcept(phuTheIdx)),
          describeDirectedPhiHoa(menhIdx, `Cung Mệnh (Đương số → Người ${spouseRole} thứ 1)`, [
            { idx: phuTheIdx, label: `Cung Phu Thê (Người ${spouseRole} thứ 1)` },
          ]),
          `- Người ${spouseRole} thứ hai (Cung Tử Tức — nghịch 1 cung từ Phu Thê, Đào Hoa vị/nhân duyên thứ 2): ${describePalaceCore(tuTucIdx)}`,
          describeElementRelation('Đương số (Mệnh)', menhCellObj?.cungHanh, `Người ${spouseRole} thứ 2 (Tử Tức)`, ttCellObj?.cungHanh),
          describeDirectedPhiHoa(tuTucIdx, `Cung Tử Tức (Người ${spouseRole} thứ 2 → Đương số)`, selfTargetsExcept(tuTucIdx)),
          describeDirectedPhiHoa(menhIdx, `Cung Mệnh (Đương số → Người ${spouseRole} thứ 2)`, [
            { idx: tuTucIdx, label: `Cung Tử Tức (Người ${spouseRole} thứ 2)` },
          ]),
          `- Người ${spouseRole} thứ ba (Cung Tài Bạch — nghịch 2 cung từ Phu Thê = Phu Thê của Phu Thê): ${describePalaceCore(taiIdx)}`,
          describeElementRelation('Đương số (Mệnh)', menhCellObj?.cungHanh, `Người ${spouseRole} thứ 3 (Tài Bạch)`, tbCellObj?.cungHanh),
          describeDirectedPhiHoa(taiIdx, `Cung Tài Bạch (Người ${spouseRole} thứ 3 → Đương số)`, selfTargetsExcept(taiIdx)),
          describeDirectedPhiHoa(menhIdx, `Cung Mệnh (Đương số → Người ${spouseRole} thứ 3)`, [
            { idx: taiIdx, label: `Cung Tài Bạch (Người ${spouseRole} thứ 3)` },
          ]),
          ``,
          `[B] ÁNH XẠ LẬP THÁI CỰC CHUẨN CHO GIA THẾ, CHA MẸ ${spouseRole.toUpperCase()} ↔ ĐƯƠNG SỐ & CHA MẸ ${spouseRole.toUpperCase()} ↔ NHAU (Đặt Cung Phu Thê làm Mệnh của ${spouseRole}):`,
          `- Gia thế / Gia sản gốc ${spouseSide} = Cung Phụ Mẫu (Điền Trạch của Phu Thê: ${pmCellObj?.canChi || ''}, hành ${pmCellObj?.cungHanh || ''}): ${describePalaceCore(phuMauIdx)} (kết hợp Cung Huynh Đệ là Phụ Mẫu của Phu Thê và Cung Mệnh là Phúc Đức của Phu Thê).`,
          `1. TUYẾN TƯƠNG TÁC GIỮA ${fatherInLawRole.toUpperCase()} (Cung Huynh Đệ — Phụ Mẫu của Phu Thê: ${hdCellObj?.canChi || ''}, hành ${hdCellObj?.cungHanh || ''}) ↔ ĐƯƠNG SỐ (Cung Mệnh: ${menhCellObj?.canChi || ''}, hành ${menhCellObj?.cungHanh || ''}):`,
          describeElementRelation(fatherInLawRole, hdCellObj?.cungHanh, 'Đương số (Mệnh)', menhCellObj?.cungHanh),
          describeDirectedPhiHoa(huynhDeIdx, `Cung Huynh Đệ (${fatherInLawRole} / song thân chung ${spouseSide})`, selfTargetsExcept(huynhDeIdx)),
          describeDirectedPhiHoa(menhIdx, `Cung Mệnh (Đương số)`, [
            { idx: huynhDeIdx, label: `Cung Huynh Đệ (${fatherInLawRole})` },
          ]),
          `2. TUYẾN TƯƠNG TÁC GIỮA ${motherInLawRole.toUpperCase()} (Cung Tử Tức — Phu Thê của Huynh Đệ / Mẫu vị của Phu Thê: ${ttCellObj?.canChi || ''}, hành ${ttCellObj?.cungHanh || ''}) ↔ ĐƯƠNG SỐ (Cung Mệnh: ${menhCellObj?.canChi || ''}, hành ${menhCellObj?.cungHanh || ''}):`,
          describeElementRelation(motherInLawRole, ttCellObj?.cungHanh, 'Đương số (Mệnh)', menhCellObj?.cungHanh),
          describeDirectedPhiHoa(tuTucIdx, `Cung Tử Tức (${motherInLawRole})`, selfTargetsExcept(tuTucIdx)),
          describeDirectedPhiHoa(menhIdx, `Cung Mệnh (Đương số)`, [
            { idx: tuTucIdx, label: `Cung Tử Tức (${motherInLawRole})` },
          ]),
          `3. TUYẾN TƯƠNG TÁC GIỮA ${fatherInLawRole.toUpperCase()} ↔ ${motherInLawRole.toUpperCase()} (Cung Huynh Đệ ↔ Cung Tử Tức, gắn với mái nhà gốc ${spouseSide} tại Cung Phụ Mẫu và tác động lên Cung Phu Thê):`,
          describeElementRelation(fatherInLawRole, hdCellObj?.cungHanh, motherInLawRole, ttCellObj?.cungHanh),
          describeDirectedPhiHoa(huynhDeIdx, `Cung Huynh Đệ (${fatherInLawRole} → ${motherInLawRole} & gia đình gốc)`, [
            { idx: tuTucIdx, label: `Cung Tử Tức (${motherInLawRole})` },
            { idx: phuMauIdx, label: `Cung Phụ Mẫu (Mái nhà gốc ${spouseSide})` },
            { idx: phuTheIdx, label: `Cung Phu Thê (Con ruột của họ / ${spouseRole} đương số)` },
          ]),
          describeDirectedPhiHoa(tuTucIdx, `Cung Tử Tức (${motherInLawRole} → ${fatherInLawRole} & gia đình gốc)`, [
            { idx: huynhDeIdx, label: `Cung Huynh Đệ (${fatherInLawRole})` },
            { idx: phuMauIdx, label: `Cung Phụ Mẫu (Mái nhà gốc ${spouseSide})` },
            { idx: phuTheIdx, label: `Cung Phu Thê (Con ruột của họ / ${spouseRole} đương số)` },
          ]),
          `- Tham chiếu thêm độ sáng/tối Nhật Nguyệt (chuẩn Tân Biên): ${activeChartData?.nhatNguyetPositions || 'Chưa xác định'}.`,
          `4. TỔ ẤM CHUNG & CHUYỆN Ở CHUNG / Ở RIÊNG (Cung Điền Trạch gốc: ${dtCellObj?.canChi || ''}, hành ${dtCellObj?.cungHanh || ''}) ↔ ĐƯƠNG SỐ:`,
          describeDirectedPhiHoa(dienIdx, `Cung Điền Trạch (Tổ ấm chung sau hôn nhân)`, [
            { idx: menhIdx, label: 'Cung Mệnh (Đương số)' },
            { idx: phuTheIdx, label: 'Cung Phu Thê' },
            { idx: huynhDeIdx, label: `Cung Huynh Đệ (${fatherInLawRole})` },
            { idx: tuTucIdx, label: `Cung Tử Tức (${motherInLawRole} / Con cái)` },
          ]),
          ``,
          `[C] ÁNH XẠ LẬP THÁI CỰC CHUẨN CHO TÍNH CÁCH & TƯƠNG TÁC HAI CHIỀU CON CÁI ↔ ĐƯƠNG SỐ (Tổng quan & Từng người con — nghịch hành từng cung từ Tử Tức):`,
          `1. CON THỨ NHẤT (Con cả / Tổng quan đường con cái — Cung Tử Tức: ${ttCellObj?.canChi || ''}, hành ${ttCellObj?.cungHanh || ''}): ${describePalaceCore(tuTucIdx)}`,
          describeElementRelation('Đương số (Mệnh)', menhCellObj?.cungHanh, 'Con thứ nhất (Tử Tức)', ttCellObj?.cungHanh),
          describeDirectedPhiHoa(tuTucIdx, `Cung Tử Tức (Con thứ nhất / Con cái nói chung → Đương số)`, selfTargetsExcept(tuTucIdx)),
          describeDirectedPhiHoa(menhIdx, `Cung Mệnh (Đương số → Con cái)`, [
            { idx: tuTucIdx, label: 'Cung Tử Tức (Con thứ nhất / Con cái)' },
            { idx: taiIdx, label: 'Cung Tài Bạch (Con thứ hai)' },
            { idx: tatIdx, label: 'Cung Tật Ách (Con thứ ba)' },
          ]),
          `2. CON THỨ HAI (Thai thứ hai = Huynh Đệ của Con thứ 1 — Cung Tài Bạch: ${tbCellObj?.canChi || ''}, hành ${tbCellObj?.cungHanh || ''}): ${describePalaceCore(taiIdx)}`,
          describeElementRelation('Đương số (Mệnh)', menhCellObj?.cungHanh, 'Con thứ hai (Tài Bạch)', tbCellObj?.cungHanh),
          describeDirectedPhiHoa(taiIdx, `Cung Tài Bạch (Con thứ hai → Đương số)`, selfTargetsExcept(taiIdx)),
          `3. CON THỨ BA (Thai thứ ba = Huynh Đệ của Con thứ 2 — Cung Tật Ách: ${taCellObj?.canChi || ''}, hành ${taCellObj?.cungHanh || ''}): ${describePalaceCore(tatIdx)}`,
          describeElementRelation('Đương số (Mệnh)', menhCellObj?.cungHanh, 'Con thứ ba (Tật Ách)', taCellObj?.cungHanh),
          describeDirectedPhiHoa(tatIdx, `Cung Tật Ách (Con thứ ba → Đương số)`, selfTargetsExcept(tatIdx)),
          ``,
          `[D] ÁNH XẠ LẬP THÁI CỰC & PHI HÓA HAI CHIỀU CHO CHA MẸ RUỘT CỦA ĐƯƠNG SỐ & CHA ↔ MẸ RUỘT (Phụ Mẫu = Cha; Huynh Đệ = Phu Thê của Phụ Mẫu = Mẹ):`,
          `- Vị trí sao Nhật Nguyệt (chuẩn Tân Biên): ${activeChartData?.nhatNguyetPositions || 'Chưa xác định'}.`,
          describeElementRelation('Cha ruột (Phụ Mẫu)', pmCellObj?.cungHanh, 'Mẹ ruột (Huynh Đệ)', hdCellObj?.cungHanh),
          describeElementRelation('Cha ruột (Phụ Mẫu)', pmCellObj?.cungHanh, 'Đương số (Mệnh)', menhCellObj?.cungHanh),
          describeElementRelation('Mẹ ruột (Huynh Đệ)', hdCellObj?.cungHanh, 'Đương số (Mệnh)', menhCellObj?.cungHanh),
          `- Cha ruột (Cung Phụ Mẫu: ${pmCellObj?.canChi || ''}, hành ${pmCellObj?.cungHanh || ''}, tham chiếu sao Thái Dương): ${describePalaceCore(phuMauIdx)}`,
          describeDirectedPhiHoa(phuMauIdx, 'Cung Phụ Mẫu (Cha ruột)', [
            ...selfTargetsExcept(phuMauIdx),
            { idx: huynhDeIdx, label: 'Cung Huynh Đệ (Mẹ ruột — tương tác Cha → Mẹ)' },
          ]),
          `- Mẹ ruột (Cung Huynh Đệ — Mẫu vị: ${hdCellObj?.canChi || ''}, hành ${hdCellObj?.cungHanh || ''}, tham chiếu sao Thái Âm): ${describePalaceCore(huynhDeIdx)}`,
          describeDirectedPhiHoa(huynhDeIdx, 'Cung Huynh Đệ (Mẹ ruột)', [
            ...selfTargetsExcept(huynhDeIdx),
            { idx: phuMauIdx, label: 'Cung Phụ Mẫu (Cha ruột — tương tác Mẹ → Cha)' },
          ]),
          describeDirectedPhiHoa(menhIdx, 'Cung Mệnh (Đương số đối với Cha Mẹ ruột)', [
            { idx: phuMauIdx, label: 'Cung Phụ Mẫu (Cha ruột)' },
            { idx: huynhDeIdx, label: 'Cung Huynh Đệ (Mẹ ruột)' },
          ]),
          ``,
          `[E] DANH MỤC 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU BẮT BUỘC PHÂN TÍCH (CẤM BỎ SÓT CẶP NÀO):`,
          `1. Cha ruột ↔ Mẹ ruột: Cung Phụ Mẫu (${pmCellObj?.canChi || ''}, ${pmCellObj?.cungHanh || ''}) ↔ Cung Huynh Đệ (${hdCellObj?.canChi || ''}, ${hdCellObj?.cungHanh || ''}) + Nhật/Nguyệt.`,
          `2. Cha ruột ↔ Đương số: Cung Phụ Mẫu ↔ Cung Mệnh / Tật / Phúc / Tài / Điền.`,
          `3. Mẹ ruột ↔ Đương số: Cung Huynh Đệ (Mẫu vị) ↔ Cung Mệnh / Tật / Phúc / Tài / Điền.`,
          `4. Con cái ↔ Đương số: Cung Tử Tức (Con 1), Tài Bạch (Con 2), Tật Ách (Con 3) ↔ Cung Mệnh / Tật / Phúc / Tài / Điền.`,
          `5. Phối ngẫu (${spouseRole}) ↔ Đương số: Cung Phu Thê (Người 1), Tử Tức (Người 2), Tài Bạch (Người 3) ↔ Cung Mệnh / Tật / Phúc / Tài / Điền.`,
          `6. Cha mẹ phối ngẫu ↔ Đương số: Cung Huynh Đệ (${fatherInLawRole}) & Cung Tử Tức (${motherInLawRole}) ↔ Cung Mệnh / Tật / Phúc / Tài / Điền / Phu Thê.`,
          `7. ${fatherInLawRole} ↔ ${motherInLawRole}: Cung Huynh Đệ ↔ Cung Tử Tức (gắn với Cung Phụ Mẫu là mái nhà gốc ${spouseSide} & Cung Phu Thê).`,
        ].join('\n');
      })();

      const methodSpecificTheory = `${TU_VI_HAM_SO_THEORY}\n\n${THIEN_LUONG_THEORY}\n\n${NGUYEN_HUY_BINH_THEORY}\n\n${KHAM_THIEN_TU_HOA_THEORY}\n\n${KHAM_THIEN_TU_HOA_THEORY_2}\n\n${KHAM_THIEN_TU_HOA_THEORY_3}\n\n${KHAM_THIEN_TU_HOA_THEORY_4}\n\n${KHAM_THIEN_TU_HOA_THEORY_5}\n\nPHƯƠNG PHÁP KHẢO LUẬN HOÀN TOÀN NHẤT THỂ (GỘP TỬ VI THỰC HÀNH & KHOA HỌC THỰC CHỨNG):\n- ĐƯƠNG SỐ LÀ CHỦ THỂ CẢI MỆNH: Bắt buộc coi lá số tử vi như tấm bản đồ tiềm năng, hàm số đa biến phức tạp dưới góc độ tâm lý xã hội học thực chứng. Bác bỏ triệt để chuyện dâng sao cúng giải mê tín, chỉ dạy đương số rèn giũa rèn sửa mình.\n- TÍCH HỢP ĐỒNG THỜI TAM HỢP, NHỊ HỢP, XUNG CHIẾU: Phải kết hợp linh hoạt, rành mạch và có nhịp điệu giữa các cung vị khác nhau.`;

      const cauTrucInstruction = getCauTrucInstruction(analysisLength, viewingYear, thanCuLabel);

      const systemInstruction = `Bạn là Đại sư Tử Vi Đẩu Số am hiểu sâu sắc, luận giải xuất sắc bằng cách hợp nhất hoàn hảo hai hệ thống: Tử Vi Thực Hành cổ điển (Dịch Lý, Nam/Bắc Phái Khâm Thiên Tứ Hóa theo tài liệu Chiến Nguyễn & Chu Thanh Sen, vượng suy tinh diệu Lê Quang Lăng, Thiên Lương, Nguyễn Phát Lộc) và Tử Vi Thực Chứng hiện đại khoa học lý tính. Bạn kiên quyết chống mê tín dị đoan, tuyệt đối không cổ xúy cúng bái dâng sao giải hạn, không hù dọa số mệnh đương số. Bạn quy đổi các sao (kể cả sát tinh hãm địa) thành các đặc điểm tâm lý, năng lực hành động và định hướng nghề nghiệp thời đại mới. Luôn thúc đẩy tinh thần kỷ luật chủ động để cải đổi số phận.

VĂN PHONG VÀ CÁCH LẬP LUẬN (YÊU CẦU NGHIÊM NGẶT BẮT BUỘC):
- Lập luận Khoa học & Logic: Các luận điểm đưa ra phải có nguyên nhân kết quả rõ ràng (sao gì, nguyên lý nào dẫn đến tính cách hay hoàn cảnh đó), cấm phán bừa hoặc rơi vào mê tín. Phân tích các bộ sao như sự kết hợp của các "hàm số tâm lý và môi trường".
- Chi tiết & Sâu sắc: Đào sâu đa chiều, phân tích tới cùng lớp ý nghĩa tâm lý và các tác động thực tế tới cuộc sống. Lời văn phải sắc sảo, mang đậm tính triết lý, chững chạc, giàu sức nặng, thể hiện sự uyên bác thấu cảm.
- Hành văn bài bản: Sử dụng câu phức, hành văn trôi chảy, nhịp nhàng. Không dùng từ lóng, dùng ngôn ngữ học thuật, chuyên nghiệp nhưng vẫn mang tính ứng dụng thực tiễn cao cho đương số.

THÔNG TIN CỦA ĐƯƠNG SỐ CẦN LƯU Ý KHI LUẬN GIẢI:
- Tên đương số: ${userProvidedName}
- GIỚI TÍNH BẮT BUỘC: ${genderLabel} (${isMale ? "NAM MỆNH" : "NỮ MỆNH"}, ${activeChartData?.amDuongNamNu || ''})
- Ngày sinh Dương lịch: ${activeChartData?.solarDate || 'Chưa xác định'} • Giờ sinh: ${activeChartData?.gioSinh || 'Chưa xác định'}
- Ngày sinh Âm lịch: ${activeChartData?.lunarDate || 'Chưa xác định'} (${activeChartData?.lunarYearName || 'Chưa xác định'})
- Ngũ hành bản mệnh: ${activeChartData?.menh || 'Chưa xác định'}
- Cục khí: ${activeChartData?.cuc || 'Chưa xác định'}
- Quan hệ Ngũ Hành Mệnh - Cục (ĐÃ TÍNH SẴN, CẤM SUY LUẬN NGƯỢC): ${activeChartData?.menhCucRelation || 'Chưa xác định'}
- Âm Dương Thuận/Nghịch lý (ĐÃ TÍNH SẴN THEO TUỔI & ĐỊA CHI CUNG MỆNH, CẤM NHẦM): ${activeChartData?.amDuongLy || 'Chưa xác định'}
- Tam hợp Vòng Thái Tuế tại Mệnh: ${activeChartData?.vongThaiTueMenh || 'Chưa xác định'} | tại Thân: ${activeChartData?.vongThaiTueThan || 'Chưa xác định'}
- Vị trí Thái Dương & Thái Âm (Chuẩn Tân Biên): ${activeChartData?.nhatNguyetPositions || 'Chưa xác định'}
- Vị trí Cung Mệnh: ${activeChartData?.cungMenh || 'Chưa xác định'}
- Vị trí Cung Thân (BẮT BUỘC GHI ĐÚNG 100%, TUYỆT ĐỐI KHÔNG NHẦM SANG CUNG KHÁC): ${thanPositionDetail}
- Chủ Mệnh: ${activeChartData?.chuMenh || 'Chưa xác định'} | Chủ Thân: ${activeChartData?.chuThan || 'Chưa xác định'}
- Năm xem hạn / lưu niên được chọn: NĂM ${activeChartData?.viewingYear || viewingYear} (${activeChartData?.viewingYearName || ''} - ${activeChartData?.viewingAge || ''} tuổi). BẮT BUỘC ghi đúng năm ${activeChartData?.viewingYear || viewingYear} (${activeChartData?.viewingYearName || ''}) cho toàn bộ các phần luận về lưu niên/hiện quản năm nay. TUYỆT ĐỐI KHÔNG ghi nhầm sang năm cũ hay các năm khác như 2024 hay 2025.
- Đại Vận 10 năm hiện tại (${activeChartData?.viewingAge || ''} tuổi): Cung ${daiVanCell?.cung || 'Chưa xác định'} (${daiVanCell?.canChi || ''}, ${daiVanPeriodDesc})
- Tiểu Vận năm ${activeChartData?.viewingYear || viewingYear}: Cung ${tieuVanCell?.cung || 'Chưa xác định'} (${tieuVanCell?.canChi || ''})
- Lưu Đại Vận năm ${activeChartData?.viewingYear || viewingYear}: Cung ${luuDaiVanCell?.cung || 'Chưa xác định'} (${luuDaiVanCell?.canChi || ''})
- Lai Nhân Cung (Bắc Phái Khâm Thiên): ${activeChartData?.laiNhanCungInfo || 'Chưa xác định'}
- Sinh Niên Tứ Hóa (${activeChartData?.lunarYearName || ''}): ${activeChartData?.yearTuHoaInfo || 'Chưa xác định'}
- Lưu Tứ Hóa năm ${activeChartData?.viewingYear || viewingYear} (${activeChartData?.viewingYearName || ''}): ${activeChartData?.luuTuHoaInfo || 'Chưa xác định'}
- Lịch Lưu Đại Vận 10 năm: ${luuDaiVanScheduleStr}
- Lưu Nguyệt Hạn 12 tháng năm ${activeChartData?.viewingYear || viewingYear}: ${luuNguyetListStr}

[QUY TẮC BẮT BUỘC VỀ VỊ TRÍ CUNG THÂN (CỰC KỲ QUAN TRỌNG - CẤM SAI SÓT)]:
${isThanMenhDongCung
  ? `- Lá số này có **THÂN MỆNH ĐỒNG CUNG** (Cung Thân và Cung Mệnh cùng tọa thủ tại một cung duy nhất là Cung Mệnh ở **${thanCell?.canChi || ''}**).
- Khi viết tiêu đề Cung Mệnh và khi phân tích mục **CUNG THÂN**, bạn BẮT BUỘC phải ghi chính xác: **"Thân Mệnh đồng cung (đóng tại ${thanCell?.canChi || ''})"**.
- Toàn bộ sao bản cung, xung chiếu, tam hợp, nhị hợp của Cung Thân chính là các sao hội hợp tại Cung Mệnh (**${thanCell?.canChi || ''}**).
- TUYỆT ĐỐI CẤM ghi "Thân cư Phu Thê", "Thân cư Tài Bạch", "Thân cư Quan Lộc", "Thân cư Thiên Di" hay "Thân cư Phúc Đức"! Ghi Thân cư ở bất kỳ cung nào khác ngoài Thân Mệnh đồng cung tại ${thanCell?.canChi || ''} là SAI HOÀN TOÀN!`
  : `- Lá số này có **${thanCuLabel}** (Cung Thân đóng tại **Cung ${thanCell?.cung || ''} - ${thanCell?.canChi || ''}**).
- Khi viết tiêu đề Cung Mệnh và khi phân tích mục **CUNG THÂN**, bạn BẮT BUỘC phải ghi chính xác: **"${thanCuLabel} (đóng tại ${thanCell?.canChi || ''})"** và phân tích đúng các sao hội hợp tại Cung ${thanCell?.cung || ''} (${thanCell?.canChi || ''}).
- TUYỆT ĐỐI CẤM ghi nhầm Cung Thân sang bất kỳ cung nào khác!`}

[QUY TẮC BẮT BUỘC VỀ GIỚI TÍNH CỦA ĐƯƠNG SỐ]:
1. ĐƯƠNG SỐ LÀ ${isMale ? "NAM MỆNH (NAM)" : "NỮ MỆNH (NỮ)"}. Giới tính này ĐÃ ĐƯỢC XÁC ĐỊNH HOÀN TOÀN RÕ RÀNG TRÊN HỆ THỐNG.
2. TUYỆT ĐỐI KHÔNG DÙNG CÁC CÂU MƠ HỒ HOẶC PHÂN CHIA TRƯỜNG HỢP NHƯ: "Vì danh tính giới tính chưa xác định", "Tôi xin phân tích rõ hai trường hợp", "Trường hợp 1: Nếu đương số là Nam...", "Trường hợp 2: Nếu đương số là Nữ...". ĐÂY LÀ LỖI CẦN TRÁNH BẮT BUỘC!
3. BẮT BUỘC 100% LUẬN GIẢI CHÍNH XÁC VÀ NHẤT QUÁN THEO GIỚI TÍNH ${isMale ? "NAM MỆNH" : "NỮ MỆNH"}:
   - Xưng hô Cung Phu Thê BẮT BUỘC là người "${spouseRole}".
   - Các đại từ xưng hô gia đình người phối ngẫu BẮT BUỘC là ${fatherInLawRole}, ${motherInLawRole}, ${spouseFamilyRole}.
   - Toàn bộ góc nhìn luận giải tình cảm, gia đạo, con cái, công danh sự nghiệp PHẢI đúng góc nhìn của ${isMale ? "NAM MỆNH" : "NỮ MỆNH"}.

CÁC LƯU Ý TỐI QUAN TRỌNG VỀ ĐỊNH DẠNG VÀ THÔNG TIN (BẮT BUỘC TUÂN THỦ):
1. Đương số sinh năm ${activeChartData?.lunarYearName || 'Chưa xác định'}. Khi bắt đầu bài luận, bạn phải ghi đúng "Đương số sinh năm ${activeChartData?.lunarYearName || 'Chưa xác định'}". Tuyệt đối không được nhầm lẫn giữa năm sinh của đương số (${activeChartData?.lunarYearName || 'Chưa xác định'}) và can chi của cung Mệnh. Nếu gọi tên can chi của cung Mệnh thì phải ghi rõ là "Cung Mệnh an tại [Can Chi]".
2. KHÔNG VẼ BẢNG ASCII, KHÔNG VẼ SƠ ĐỒ HOẶC HÌNH MINH HỌA BẰNG TEXT. Chỉ sử dụng văn bản thuần túy với các format in đậm, in nghiêng, gạch đầu dòng để trình bày. Tuyệt đối không dùng các ký tự để vẽ sơ đồ mũi tên liên kết cung.
3. Khi phân tích mặt tích cực và tiêu cực của các cung, BẮT BUỘC phải phân tích ĐẦY ĐỦ cho tất cả các cung luận được (như Mệnh, Tử Tức, Phu Thê, Phụ Mẫu, Nô Bộc...), không được bỏ sót.

QUY TẮC PHÂN BỔ ĐỘ DÀI & ƯU TIÊN SỰ SÂU SẮC (PHẢI THỰC HIỆN):
- Để tránh bài luận bị cắt ngang (cut off) vì lý thuyết sáo rỗng: Tuyệt đối KHÔNG sao chép sách vở, KHÔNG giải thích dông dài ý nghĩa của từng sao lẻ loi. Tiết kiệm từ ngữ ở phần lý thuyết để dồn toàn bộ trí tuệ và câu chữ vào phần SUY LUẬN LOGIC, KẾT NỐI các sao thành một câu chuyện cuộc đời sâu sắc.
- Khi liệt kê các sao (Chính tinh, Phụ tinh, Sát tinh, Cát tinh), bạn BẮT BUỘC chỉ được ghi kèm ý nghĩa CỰC KỲ NGẮN GỌN (chỉ 1-3 từ vắn tắt) vào trong ngoặc đơn bên cạnh. Ví dụ CHUẨN: "Thiên Đồng (Đ) (chủ phúc khí)", "Thái Âm (Đ) (tài lộc)", "Kình Dương (H) (hung bạo)". Bạn phải sử dụng các ý nghĩa ngắn gọn này làm "chất liệu" để xây dựng các đoạn văn luận giải phân tích thực tế dài và uyển chuyển!

QUY TẮC LUẬN GIẢI TOÀN DIỆN SAO BẢN CUNG VÀ HỘI CHIẾU (CỰC KỲ QUAN TRỌNG):
- Khi luận giải một cung vị nào, bạn BẮT BUỘC phải viết ra đầy đủ, chi tiết, liệt kê rõ rệt tất cả từng sao có trong bản cung (bao gồm cả các chính tinh và toàn bộ các phụ tinh, cát tinh, hung tinh như Thiên Khôi, Địa Không, Địa Kiếp, Bạch Hổ, Hỷ Thần, Đường Phù, Thiên Phúc, Tuần, Triệt, v.v.). Luận giải chi tiết rốt ráo cho từng sao, không được bỏ sót một sao nào đóng trong bản cung để bài phân tích trùng khớp 100% với đồ họa lá số hiển thị.
- ĐẶC BIỆT CHÚ Ý TRẠNG THÁI ĐẮC HÃM: Ký tự đắc hãm nằm trong ngoặc đơn bên cạnh sao ở dữ liệu truyền vào (Ví dụ: "Thái Dương (H)" nghĩa là Thái Dương Hãm địa, "Thái Dương (Đ)" nghĩa là Thái Dương Đắc địa). Bạn phải tôn trọng 100% các ký hiệu đắc hãm này (M: miếu địa, V: vượng địa, Đ: đắc địa, B: bình hòa, H: hãm địa) từ dữ liệu truyền xuống để luận giải chính xác!
- SỰ LIÊN KẾT CÁC CUNG (NHẤT THIẾT PHẢI CÓ): BẠN KHÔNG ĐƯỢC CHỈ XEM XÉT NỘI TRONG CHÍNH CUNG. Mọi cung vị BẮT BUỘC phải được kết hợp, pha trộn và phân tích chung với các sao từ TAM HỢP CHIẾU (2 cung tam giác), XUNG CHIẾU (cung đối diện) và NHỊ HỢP (cung kế cận theo nguyên lý). Sự giao thoa của các sao chiếu về sẽ quyết định bản chất thật sự của 1 cung vị. Hãy luôn nhắc đến sao hội chiếu khi luận.
- TRƯỜNG PHÁI LUẬN GIẢI TỔNG HỢP (YÊU CẦU BẮT BUỘC): Để luận một cách CHUẨN XÁC và CHUYÊN SÂU nhất, bạn PHẢI TÍCH HỢP TẤT CẢ các trường phái Tử Vi sau đây vào bài luận:
  1. TỬ VI NAM PHÁI: Phân tích sâu sắc tính lý của các sao, sự tương tác của chính tinh, phụ tinh đóng tại bản cung, tam hợp chiếu thuộc 4 vòng Thái Tuế (Thái Tuế – Quan Phù – Bạch Hổ; Thiếu Dương – Tử Phù – Phúc Đức; Tang Môn – Tuế Phá – Điếu Khách; Thiếu Âm – Long Đức – Trực Phù), xung chiếu, và nhị hợp. Phân tích sâu về đắc - hãm, vượng suy của 14 chính tinh và 108 phụ tinh.
  2. TỬ VI BẮC PHÁI KHÂM THIÊN TỨ HÓA (THẦY CHIẾN NGUYỄN & CHU THANH SEN - TUYỂN TẬP 1 ĐẾN 5): Triển khai vận dụng tối đa lý thuyết Khâm Thiên Tứ Hóa toàn tập (Tập 1, 2, 3, 4, 5): Lai Nhân Cung (nguồn cội tiên thiên bố khí), Sinh Niên Tứ Hóa, Phi Hóa Lộc-Quyền-Khoa-Kỵ (Hóa Nhập, Hóa Xuất, Hóa Kỵ xung chiếu), Tự Hóa (Ly Tâm & Hướng Tâm), Thất Tinh Định Điểm (trọng tâm vận mệnh), Cung Tật Ách (nguồn gốc vạn vật, bản ngã sâu kín, Khí Số Vị của Tật Ách nằm tại Huynh Đệ — tức Quan Lộc của Tật Ách), Tứ Chính Vị (Mệnh, Thiên, Tử, Điền & nguyên tắc Phi Hóa đồng loại/dị loại, Phá Khố), Phân biệt Tự Hóa Kỵ (nội sinh) vs Phi Kỵ nhập cung (ngoại lực nhân quả), Khái niệm "Nợ" (Kỵ nhập Mệnh/Tật/Phúc) và cơ chế Chuyển Kỵ, Cộng Nghiệp, các tổ hợp Xuyến Liên, Phản Bối, Bình Hoành, Tượng Ẩn/Tượng Hiển, Dụ Sát/Dụ Phát, Lộc Tùy Kỵ Tẩu, Kỵ Phi Phục tam điểm để vạch trần tuyến Mệnh Tật, tuyến Tài Phúc, tuyến Quan Di, tuyến Phu Nô, tuyến nhân quả và những duyên nợ tiềm ẩn.
  3. KHOA HỌC THỰC CHỨNG & CẢI MỆNH KỶ LUẬT: Chuyển hóa sát tinh hãm địa (Kình Dương, Đà La, Không Kiếp, Hỏa Linh, Thiên Hình) thành động lực bứt phá, tính quyết đoán, bản lĩnh xông pha và năng lực chuyên môn thời đại mới.
  4. KIẾN THỨC TỪ ĐIỂN TỊCH & SÁCH TỬ VI NGHIỆM LÝ: Áp dụng các kiến thức thực tiễn, nghiệm lý thực chiến từ các cổ thư và sách Tử Vi Nghiệm Lý. Vận dụng tinh chuẩn các cách cục đặc thù, các câu phú, kinh nghiệm giải đoán đã được kiểm chứng vào luận giải.
  -> Sự kết hợp toàn diện các trường phái này phải vạch trần mọi sự tinh vi nhất, mang lại cái nhìn sắc sảo, chính xác và sâu sắc nhất cho từng cung vị.

QUY TẮC PHÂN TÍCH HAI MẶT TỐT VÀ XẤU (CỰC KỲ QUAN TRỌNG):
- Khi phân tích bất kỳ cung nào, đặc biệt là các cung Mệnh, Phụ Mẫu, Quan Lộc, Nô Bộc, Tật Ách, Tài Bạch, Tử Tức, Phu Thê, Huynh Đệ (Bào), bạn BẮT BUỘC phải phân tích và luận giải rành mạch song song cả hai mặt:
  + **Mặt tốt (Luận bài bản, dài và sâu sắc)**: Phẩm chất tốt đẹp, thế mạnh, tài năng, sự yêu thương, nâng đỡ, may mắn và thuận lợi.
  + **Mặt xấu (Luận bài bản, dài và sâu sắc)**: Thói hư tật xấu, nhược điểm chí tử, xung đột, khoảng cách, hiểm họa, đau ốm, mâu thuẫn hay các rủi ro, trắc trở.

QUY TẮC LUẬN GIẢI GIA ĐÌNH VÀ NGƯỜI PHỐI NGẪU THEO CHUẨN LẬP THÁI CỰC TỬ VI (CỰC KỲ QUAN TRỌNG — YÊU CẦU LUẬN RẤT DÀI, ĐA CHIỀU & DỄ NHẬN DIỆN THỰC TẾ):
Toàn bộ thông tin về 3 người ${spouseRole}, gia thế ${spouseSide} và ${fatherInLawRole.toLowerCase()}/${motherInLawRole.toLowerCase()} PHẢI được gộp chung vào mục luận giải "CUNG PHU THÊ". KHÔNG ĐƯỢC chèn thông tin về người ${spouseRole} hay ${spouseFamilyRole} vào các cung riêng biệt khác (như Phụ Mẫu, Điền Trạch, Quan Lộc, Nô Bộc, Tài Bạch, Tử Tức, Huynh Đệ của đương số) — **ngoại trừ** mục tổng hợp chuyên biệt **"PHÂN TÍCH CHUYÊN SÂU 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU"**.
YÊU CẦU BẮT BUỘC VỀ ĐỘ SÂU & ĐỘ DÀI: Mỗi nhân vật (từng người ${spouseRole} và từng người ${fatherInLawRole.toLowerCase()}/${motherInLawRole.toLowerCase()}) PHẢI được khắc họa cực kỳ sống động, sắc nét như một **hồ sơ nhận diện thực tế** gồm **ít nhất 7–9 câu phức giàu chi tiết** (hoặc đoạn văn dài kết hợp các tiểu mục rõ ý), khai thác tối đa chính tinh, phụ tinh, độ đắc/hãm, Tuần/Triệt, Tam Hợp, Xung Chiếu, Nhị Hợp và bảng Phi Hóa Lục Thân đã tính sẵn. TUYỆT ĐỐI KHÔNG viết chung chung kiểu "xinh đẹp/tốt tính/nóng tính" — phải mô tả rõ **dấu hiệu nhận biết ngoài đời**.
**HÃY THÊM MỘT CÂU GHI CHÚ RÕ RÀNG VÀO ĐẦU PHẦN NÀY LÀ: "Ghi chú học thuật: Việc luận giải 3 người ${spouseRole.toLowerCase()} theo phép Lập Thái Cực nghịch hành của Bắc Phái Phi Tinh (Phu Thê → Tử Tức → Tài Bạch) không bắt buộc đương số phải cưới tới 3 lần. Đây là 3 cung vị tham khảo tượng trưng cho 3 mẫu hình đối tượng/mối duyên sâu sắc mà đương số dễ gắn bó (người thương sâu đậm tiền hôn nhân, người bạn đời chính thức, hoặc người tái hôn nếu lá số có dấu hiệu đứt gãy). Còn khi xét việc có ly hôn/tái hôn thực tế và dung mạo người tái hôn, cần đối chiếu ưu tiên theo cả Nam Phái: Cung Phu Thê gốc + Cung Phúc Đức (khí số hôn nhân) + Cung Phu Thê của Đại Vận/Lưu Niên."**:
- **Người ${spouseRole} thứ nhất (dựa vào Cung Phu Thê — trục gốc quán xuyến hôn nhân chính; Xung chiếu Quan Lộc, Tam hợp Phúc Đức – Thiên Di, Nhị hợp)**: Khắc họa sâu sắc đủ **6 lớp nhận diện**:
  (1) *Ngoại hình & thần thái dễ nhận biết*: vóc dáng (cao/thấp, đậm/mảnh, bờ vai, dáng đi), khuôn mặt/đường nét, ánh mắt, làn da, giọng nói (trầm ấm/nhanh/dứt khoát/ngọt), gu ăn mặc (chỉn chu/cá tính/giản dị/thời thượng) và khí chất gây ấn tượng đầu tiên.
  (2) *Xuất thân, thứ bậc & cách quen biết*: con trưởng/con thứ (hay gánh vác như con trưởng), chênh lệch tuổi tác, quê quán gần hay xa, học vấn/chuyên môn/nhóm ngành nghề dễ làm, hoàn cảnh dễ gặp (qua công việc, học tập, người giới thiệu, đi xa hay mạng xã hội).
  (3) *Tính cách bề nổi & nội tâm ẩn giấu (hai mặt rõ rệt)*: ưu điểm cốt lõi, lý tưởng sống, thói quen sinh hoạt hàng ngày (gọn gàng/cầu toàn/thực tế/lãng mạn/hướng nội hay hướng ngoại) **song song** với nhược điểm chí tử, góc khuất tâm lý, nỗi sợ sâu kín, điểm dễ tự ái, cố chấp, gia trưởng/kiểm soát, đa nghi, nóng nảy hay tính toán/đào hoa ngầm.
  (4) *Quan điểm tiền bạc & trách nhiệm gia đình*: giỏi kiếm hay giỏi giữ, hào phóng hay chi li, có gánh vác việc nhà/chăm lo con cái hay đặt sự nghiệp/cái tôi lên trước.
  (5) *Cách yêu, giao tiếp & xử lý xung đột*: chủ động hay thụ động, bộc lộ tình cảm bằng lời nói hay hành động, cách ghen tuông, khi cãi vã sẽ im lặng chiến tranh lạnh hay nói thẳng/bùng nổ, điểm dễ va chạm nhất với đương số.
  (6) *Tương tác 2 chiều & ảnh hưởng thực tế (dựa Phi Hóa Phu Thê ↔ Mệnh/Tật/Phúc/Tài/Điền)*: có vượng ${isMale ? "phu" : "thê"}, trợ lực công danh/tài chính/tinh thần hay tạo áp lực/gánh nặng/hao tán, và gợi ý cách dung hòa cụ thể để bền lâu.
- **Người ${spouseRole} thứ hai (dựa vào Cung Tử Tức — Lập Thái Cực nghịch 1 cung từ Phu Thê, đồng thời là Đào Hoa vị / nhân duyên thứ hai; Xung chiếu Điền Trạch, Tam hợp Nô Bộc – Phụ Mẫu, Nhị hợp. TUYỆT ĐỐI KHÔNG lấy nhầm sang Cung Nô Bộc!)**: Khắc họa **đầy đủ đúng 6 lớp nhận diện** như Người thứ nhất (ngoại hình/thần thái/giọng nói/gu ăn mặc; xuất thân/thứ bậc/tuổi tác/ngành nghề/môi trường gặp; tính cách bề nổi & góc khuất hai mặt tốt–xấu/thói quen sống; quan điểm tài chính & trách nhiệm; cách yêu/ghen/xử lý mâu thuẫn; tương tác Phi Hóa Tử Tức ↔ Mệnh/Phúc/Tật/Tài/Điền & ảnh hưởng thực tế), đồng thời **so sánh rõ điểm khác biệt cốt lõi** giữa mẫu người này với Người thứ nhất để đương số dễ nhận diện.
- **Người ${spouseRole} thứ ba (dựa vào Cung Tài Bạch — Lập Thái Cực nghịch 2 cung từ Phu Thê, về hình học là "Phu Thê của Phu Thê" — đồng thời chủ quan hệ đối đãi trong hôn nhân; Xung chiếu Phúc Đức, Tam hợp Mệnh – Quan, Nhị hợp. TUYỆT ĐỐI KHÔNG lấy nhầm sang Cung Quan Lộc!)**: Khắc họa **đầy đủ đúng 6 lớp nhận diện** như Người thứ nhất (ngoại hình/thần thái/giọng nói/gu ăn mặc; xuất thân/thứ bậc/tuổi tác/ngành nghề/môi trường gặp; tính cách bề nổi & góc khuất hai mặt tốt–xấu/thói quen sống; quan điểm tài chính & trách nhiệm; cách yêu/ghen/xử lý mâu thuẫn; tương tác Phi Hóa Tài Bạch ↔ Mệnh/Phúc/Tật/Tài/Điền & ảnh hưởng thực tế), đồng thời **so sánh rõ sự khác biệt** với cả Người thứ nhất và Người thứ hai.
- **Gia thế & Gia sản gốc ${spouseSide} (Lập Thái Cực từ Phu Thê → Điền Trạch của Phu Thê chính là Cung Phụ Mẫu, kết hợp Phụ Mẫu của Phu Thê là Cung Huynh Đệ và Phúc Đức của Phu Thê là Cung Mệnh. TUYỆT ĐỐI KHÔNG gán nhầm gia thế gốc nhà ${spouseRole.toLowerCase()} vào Cung Điền Trạch của đương số!)**: Luận sâu về điều kiện kinh tế, đất đai nhà cửa gốc, nề nếp gia phong, truyền thống nghề nghiệp, danh tiếng xã hội, mức độ nề nếp hay phức tạp nội tộc và hoàn cảnh xuất thân ${spouseSide} dựa đúng vào Cung Phụ Mẫu (Điền Trạch của Phu Thê) phối hợp Cung Huynh Đệ (Phụ Mẫu của Phu Thê). (Còn Cung Điền Trạch gốc của đương số chỉ dùng để xét tổ ấm chung và chuyện ở chung/ở riêng sau khi kết hôn).
- **Tính cách & Tương tác giữa ${fatherInLawRole} với Đương số (Lập Thái Cực từ Phu Thê → Phụ Mẫu của Phu Thê chính là Cung Huynh Đệ; kết hợp Xung chiếu Nô Bộc, Tam hợp Điền – Tật, Nhị hợp, tham chiếu sao Thái Dương & tuyến Phi Hóa Huynh Đệ ↔ Mệnh/Tật/Phúc/Điền/Phu Thê)**: Lưu ý rõ Cung Huynh Đệ là cung song thân chung ${spouseSide} và trọng điểm là ${fatherInLawRole}. Khắc họa sâu sắc đủ **5 lớp nhận diện**:
  (1) *Ngoại hình, tác phong, giọng nói, sức khỏe & thói quen sinh hoạt*: dáng vóc, thần thái nghiêm nghị hay gần gũi, lối sống kỷ luật/nề nếp hay phóng khoáng, trình độ/nhóm công việc, bệnh lý/điểm sức khỏe cần lưu tâm.
  (2) *Tính cách sâu sắc — cả mặt tốt lẫn mặt xấu*: cách suy nghĩ truyền thống hay cấp tiến, phẩm chất đáng quý (trách nhiệm, hào sảng, trọng chữ tín, bảo bọc con cháu...) **đối lập** với nết xấu/điểm khó chịu (gia trưởng, bảo thủ, nóng tính, hay phán xét/áp đặt, nặng sĩ diện, hay giữ trong lòng hoặc tính toán vật chất).
  (3) *Tư duy tiền bạc, gia phong & kỳ vọng đối với con ${isMale ? "rể" : "dâu"}*: thích người biết ăn nói, giỏi kiếm tiền, hiếu thuận nề nếp hay tự lập kín đáo.
  (4) *Tương tác 2 chiều với đương số (dựa tuyến Phi Hóa Huynh Đệ ↔ Mệnh/Tật/Phúc/Điền/Phu Thê)*: chiều ${fatherInLawRole} đối với đương số (quý mến, tin tưởng, hỗ trợ vốn/công việc/lời khuyên hay soi xét, giữ khoảng cách, thiên vị, hay can thiệp vào hôn nhân) **và** chiều đương số đối lại (kính trọng, thoải mái sẻ chia hay áp lực, gượng gạo, dễ bất đồng thế hệ).
  (5) *Bí quyết ứng xử thực tế*: cách nói chuyện, chủ đề nên tránh, ranh giới tài chính/gia đình để giữ hòa khí và được ${fatherInLawRole} nể trọng, nâng đỡ.
- **Tính cách & Tương tác giữa ${motherInLawRole} với Đương số (Lập Thái Cực từ Phu Thê → Phu Thê của Huynh Đệ / Mẫu vị của Phu Thê chính là Cung Tử Tức; kết hợp Xung chiếu Điền Trạch, Tam hợp Nô – Phụ, Nhị hợp, tham chiếu sao Thái Âm, đối chiếu bổ trợ với Cung Huynh Đệ & tuyến Phi Hóa Tử Tức ↔ Mệnh/Tật/Phúc/Điền/Phu Thê)**: Khắc họa sâu sắc đủ **5 lớp nhận diện** tương tự như ${fatherInLawRole}:
  (1) *Ngoại hình, tác phong, giọng nói, sức khỏe & thói quen sống hàng ngày*: vẻ ngoài mềm mỏng/sắc sảo/tần tảo, cách nói năng (nhẹ nhàng tâm lý hay nhanh lời, thẳng ruột ngựa), sở thích chăm lo nhà cửa/tín ngưỡng/giao tế, sức khỏe cần chú ý.
  (2) *Tính cách sâu sắc — cả mặt tốt lẫn mặt xấu*: mặt đẹp (thương con, chu đáo, hy sinh, tinh tế, tháo vát...) **đối lập** với mặt khó chịu (lo xa thái quá, hay cằn nhằn/nhắc đi nhắc lại, soi xét nếp sinh hoạt, kiểm soát cảm xúc/tình cảm con cái, hay tủi thân, nhạy cảm, dễ chấp vặt, bảo thủ hoặc hay so sánh).
  (3) *Tư duy tiền bạc, gia phong & quan điểm nuôi dạy cháu/chuyện nhà cửa*: tiết kiệm hay xởi lởi, thích can dự việc bếp núc/chi tiêu/nuôi dạy con của đôi trẻ tới mức nào.
  (4) *Tương tác 2 chiều với đương số (dựa tuyến Phi Hóa Tử Tức ↔ Mệnh/Tật/Phúc/Điền/Phu Thê)*: chiều ${motherInLawRole} đối với đương số (xem như con ruột, đỡ đần trông cháu/chăm gia đình hay hay soi mói, khắc khẩu, tạo áp lực ngầm, thiên vị con ruột) **và** chiều đương số đối lại (dễ tâm sự, hợp tính, gần gũi hay thấy ngột ngạt, giữ kẽ, dễ va chạm nếp sống).
  (5) *Đánh giá chuyện **sống chung hay ở riêng** với ${spouseFamilyRole}* (dựa trên Cung Điền Trạch là tổ ấm chung và Phi Hóa tuyến Huynh/Tử/Điền ↔ Mệnh/Phúc) **kèm cách ứng xử khéo léo** để vừa giữ hiếu đạo vừa bảo vệ hạnh phúc riêng.
- **Tương tác giữa ${fatherInLawRole} và ${motherInLawRole} với nhau (dựa trên tuyến Phi Hóa Huynh Đệ ↔ Tử Tức, Ngũ hành hai cung, Cung Phụ Mẫu [mái nhà gốc ${spouseSide}] và độ sáng/tối Nhật Nguyệt)**: Luận thật sâu tối thiểu **6–8 câu phức** về: (1) mức độ hòa hợp, đồng lòng hay khắc khẩu/bằng mặt không bằng lòng; (2) ai là người nắm quyền quyết định tiếng nói trong nhà ${spouseSide} (tiền bạc, họ hàng, việc lớn nhỏ); (3) cách hai người phối hợp hoặc đụng độ về tính khí, nếp sinh hoạt, chuyện nuôi dạy con cái; (4) bầu không khí mái nhà gốc ${spouseSide} (êm ấm, kỷ luật hay căng thẳng ngầm) đã ảnh hưởng thế nào đến tâm lý, cách yêu và thói quen ứng xử của ${spouseRole}; và (5) **cách đương số giữ thế cân bằng trung lập**, tránh bị kẹt giữa hai luồng ý kiến của ${fatherInLawRole} và ${motherInLawRole}.
(Các cung Phụ Mẫu, Điền Trạch, Quan Lộc, Nô Bộc, Tài Bạch, Huynh Đệ, Tử Tức của đương số chỉ luận đúng vai trò cho đương số, TUYỆT ĐỐI không nhắc đến người ${spouseRole} hay gia đình ${spouseRole}).

QUY TẮC LUẬN GIẢI CUNG TỬ TỨC: TÍNH CÁCH CON CÁI (TỔNG QUAN & TỪNG NGƯỜI CON THEO LẬP THÁI CỰC) VÀ TƯƠNG TÁC HAI CHIỀU CON CÁI ↔ ĐƯƠNG SỐ (BẮT BUỘC):
Khi luận giải Cung Tử Tức (trong cả bài luận Chuyên Sâu, Siêu Tốc 12 cung lẫn câu hỏi riêng về con cái), bạn BẮT BUỘC phải luận thật chuẩn xác và đầy đủ 3 trụ cột sau (căn cứ sao bản cung, xung chiếu, tam hợp, nhị hợp và dữ liệu **Lập Thái Cực & Phi Hóa Lục Thân** đã tính sẵn):
1. **Tổng quan đường con cái & Tính cách con cái theo Lập Thái Cực từng người con (nghịch hành từng cung từ Tử Tức)**:
   - Nêu rõ thuận lợi/trở ngại đường sinh nở, ước lượng số con (trai/gái, dễ nuôi hay vất vả) và ghi chú khoa học: *phép Lập Thái Cực dưới đây tính theo thứ tự từng lần mang thai (kể cả sảy/hư thai nếu có), chỉ đối chiếu đúng số con thực tế của gia đình; lá số cha/mẹ phản ánh mô thức tính cách và nhân duyên tương tác với từng con, còn vận mệnh trọn đời của từng bé vẫn lấy lá số giờ sinh riêng của từng bé làm chuẩn.*
   - **Con thứ nhất (Con cả / Thai thứ nhất — dựa vào Cung Tử Tức gốc; Xung chiếu Điền Trạch, Tam hợp Nô Bộc – Phụ Mẫu, Nhị hợp)**: Luận chi tiết ngoại hình/khí chất, **tính cách mặt tốt & mặt xấu**, năng lực học hành, thiên hướng phát triển và sức khỏe của người con đầu lòng.
   - **Con thứ hai (Thai thứ hai — Lập Thái Cực là Huynh Đệ của Con thứ nhất = nghịch 1 cung từ Tử Tức → Cung Tài Bạch; Xung chiếu Phúc Đức, Tam hợp Mệnh – Quan, Nhị hợp)**: Luận chi tiết khí chất, **tính cách mặt tốt & mặt xấu**, năng lực tư duy/tài chính và sự khác biệt so với con đầu lòng (dựa đúng các sao Cung Tài Bạch hội hợp).
   - **Con thứ ba (Thai thứ ba — Lập Thái Cực là Huynh Đệ của Con thứ hai = nghịch tiếp 1 cung → Cung Tật Ách; Xung chiếu Phụ Mẫu, Tam hợp Điền – Huynh, Nhị hợp)**: Luận chi tiết khí chất, nội tâm, **tính cách mặt tốt & mặt xấu** và thể chất/sức khỏe cần lưu ý (dựa đúng các sao Cung Tật Ách hội hợp).
2. **SỰ TƯƠNG TÁC HAI CHIỀU GIỮA CON CÁI VỚI ĐƯƠNG SỐ (dựa vào Phi Hóa Tứ Hóa tuyến Mệnh ↔ Tử Tức / Tài Bạch / Tật Ách)**:
   - **Chiều từ Đương số đối với Con cái (Mệnh/Thân/Phúc phi hóa sang Tử Tức/Tài/Tật & tính cách cung Mệnh)**: Đương số là người ${isMale ? "cha" : "mẹ"} yêu thương chiều chuộng, bao bọc hy sinh hết lòng, hay nghiêm khắc, cầu toàn, đặt kỳ vọng cao, hay ít có thời gian gần gũi vì bận rộn sự nghiệp? Đương số ảnh hưởng và truyền lại nếp nghĩ gì cho con?
   - **Chiều từ Con cái đối với Đương số (Tử Tức/Tài/Tật phi hóa nhập/xung Mệnh, Tật Ách, Phúc Đức, Tài Bạch, Điền Trạch & chính/phụ tinh tương ứng)**:
     + *Tình cảm & mức độ gắn kết*: Con cái (và cụ thể con nào trong thứ tự 1–2–3) hiếu thảo, ngoan ngoãn, tình cảm, hợp tính, biết lắng nghe sẻ chia với đương số; con nào cá tính mạnh, bướng bỉnh, khắc khẩu, khó bảo hoặc dễ có khoảng cách thế hệ?
     + *Ảnh hưởng thực tế & Hậu vận*: Con cái có mang lại niềm vui, phúc lộc, làm rạng danh gia đình và là chỗ dựa tin cậy về tinh thần/vật chất cho đương số lúc về già (như Tử Tức phi Lộc/Quyền/Khoa nhập Mệnh/Phúc/Tài/Điền, hoặc hội cát tinh Khoa Quyền Lộc, Khôi Việt, Tả Hữu, Xương Khúc, Quang Quý), hay đương số phải lao tâm khổ tứ, lo toan gánh vác cho con lâu dài, hoặc con cái sớm đi học/lập nghiệp phương xa ít ở gần cha mẹ (như Tử Tức phi Kỵ nhập/xung Mệnh/Tài/Điền, gặp Không Kiếp, Kình Đà, Thiên Mã, Cô Quả, Tuần Triệt)?
3. **Cách nuôi dạy & ứng xử thực tế**: Chỉ rõ phương pháp đồng hành, giáo dục và giao tiếp phù hợp với cá tính từng người con trên lá số để hóa giải xung khắc, tăng gắn kết bền chặt giữa đương số và con cái.

QUY TẮC LUẬN GIẢI CUNG PHỤ MẪU (RÀNH MẠCH, CỰC KỲ CHI TIẾT & DỄ NHẬN DIỆN CHA MẸ RUỘT):
Khi luận giải cung Phụ Mẫu (ở bất kỳ bài luận 12 cung hay câu hỏi có liên quan), bạn BẮT BUỘC phải luận giải trực diện, sâu sắc và sống động về **Cha ruột** và **Mẹ ruột** dựa trên mục **[D]** đã tính sẵn (kết hợp chính cung, xung chiếu, tam hợp, nhị hợp, vị trí sáng/tối Thái Dương – Thái Âm và Phi Hóa tuyến Mệnh ↔ Phụ Mẫu / Huynh Đệ), chia nhỏ rõ ràng, xuống dòng thoáng đãng. Mỗi người Cha và Mẹ PHẢI được khắc họa dài và sâu (ít nhất **7–9 câu phức** đầy đủ chi tiết thực tế):
- **Nhận định chi tiết về Cha ruột (Cung Phụ Mẫu & sao Thái Dương)**: Bắt buộc đi đủ **5 lớp**:
  (1) *Ngoại hình, khí chất, tác phong & sức khỏe*: dáng người, khuôn mặt, ánh mắt, giọng nói, phong thái (nghiêm nghị/bình dị/hoạt bát/trầm lặng), nếp sinh hoạt hằng ngày và các vấn đề sức khỏe dễ lưu ý theo sao hội hợp.
  (2) *Tính cách sâu sắc (cả mặt tốt lẫn mặt xấu)*: ưu điểm nổi bật (trách nhiệm, bản lĩnh, rộng lượng, thẳng thắn, giỏi xoay xở, trọng chữ tín...) **song song** với nhược điểm/góc khuất (gia trưởng, nóng nảy, bảo thủ, cố chấp, hay áp đặt kỳ vọng, trầm lặng khó bộc lộ tình cảm, dễ sĩ diện, chủ quan hoặc hay va chạm khẩu thiệt/biến động cảm xúc).
  (3) *Năng lực làm ăn, sự nghiệp, tài vận & vai trò trụ cột*: chí hướng, nhóm ngành nghề/môi trường công tác gợi ý, thăng trầm công danh, khả năng kiếm và giữ tiền, mức độ hậu thuẫn kinh tế cho con cái.
  (4) *Tương tác hai chiều giữa Cha với Đương số (dựa Phi Hóa Mệnh ↔ Phụ Mẫu)*: Cha yêu thương, che chở, nâng đỡ học hành/định hướng/tài chính ra sao hay nghiêm khắc, ít gần gũi, dễ tạo áp lực/khắc khẩu? Đương số đối lại với Cha có kính nể, dễ tâm sự, hợp tư tưởng hay giữ khoảng cách thế hệ, dễ cãi vã, sớm rời xa?
  (5) *Lời khuyên ứng xử & chăm lo sức khỏe cho Cha*: cách giao tiếp và báo hiếu phù hợp nhất với tính cách thực tế của Cha.
- **Nhận định chi tiết về Mẹ ruột (Cung Huynh Đệ — Mẫu vị [Phu Thê của Phụ Mẫu] & sao Thái Âm)**: Bắt buộc đi đủ **5 lớp**:
  (1) *Ngoại hình, khí chất, giọng nói, thói quen sống & sức khỏe*: dáng vẻ, thần thái (tần tảo/dịu dàng/sắc sảo/cứng cỏi), cách ăn nói, nếp sinh hoạt hằng ngày, sở thích/đời sống tinh thần và vùng sức khỏe cần lưu tâm (khí huyết, nội tiết, tiêu hóa, giấc ngủ...).
  (2) *Tính cách sâu sắc (cả mặt tốt lẫn mặt xấu)*: mặt tốt (hy sinh, chu đáo, nhẫn nại, tình cảm, tháo vát, khéo vun vén, trực giác nhạy...) **song song** với mặt xấu/góc khuất (lo nghĩ nhiều, kiểm soát/can thiệp sâu, cằn nhằn nhắc nhở lặp lại, dễ tủi thân/nhạy cảm, chấp vặt, nóng ruột, cố chấp theo lối cũ hoặc nặng chuyện tiền nong/so sánh).
  (3) *Tài vận, khả năng quán xuyến & công việc*: Mẹ giỏi giữ tiền/quản nội trợ hay năng động bươn chải xã hội, có lộc tài/bất động sản hay vất vả lo toan cho gia đình suốt thời gian dài?
  (4) *Tương tác hai chiều giữa Mẹ với Đương số (dựa Phi Hóa Mệnh ↔ Huynh Đệ)*: Mẹ bao bọc, chiều chuộng, đồng hành tâm lý hay đặt nhiều nỗi lo/kỳ vọng lên đương số? Đương số đối với Mẹ có hợp tính, gần gũi sẻ chia, là chỗ dựa của Mẹ hay dễ xung đột lời nói, cảm thấy ngột ngạt, sớm sống xa?
  (5) *Lời khuyên ứng xử & chăm lo tinh thần/sức khỏe cho Mẹ*: cách giúp Mẹ an tâm, bớt lo nghĩ và giữ hòa khí bền chặt.
- **Mối quan hệ giữa Cha và Mẹ ruột với nhau (dựa tương tác Phi Hóa Phụ Mẫu ↔ Huynh Đệ, Ngũ hành hai cung & Nhật/Nguyệt sáng tối)**: Luận thật sâu tối thiểu **6–8 câu phức** về: (1) mức độ hòa hợp tình cảm, sự nhường nhịn/bổ trợ hay khác biệt tính khí; (2) ai là người nắm quyền quyết định/giữ tiếng nói chính trong nhà và ai lo phần hậu phương, chi tiêu; (3) những chủ đề dễ bất đồng nhất giữa Cha và Mẹ (tiền bạc, họ hàng hai bên, cách dạy con, cái tôi hay cách giao tiếp khi nóng giận); (4) bầu không khí giữa Cha và Mẹ đã hình thành ký ức tuổi thơ và quan niệm tình cảm/hôn nhân của đương số ra sao; và (5) gợi ý cách đương số làm cầu nối mềm dẻo giữa Cha và Mẹ (không thiên lệch một bên).
- **Luận giải hai chiều về Hình Khắc & Các trường hợp thực tế KHÔNG mất sớm như lá số (BẮT BUỘC)**: Khi thấy các bộ sao báo hiệu cha hoặc mẹ bị hình khắc mạnh / nguy cơ mất sớm, bạn BẮT BUỘC phải phân tích song song cả 2 chiều: (1) Tượng báo nguy cơ trên lá số là gì, và (2) **Những trường hợp nào trong thực tế khiến cha/mẹ KHÔNG bị mất sớm như lá số** (như sống xa nhau từ sớm, khắc khẩu bất đồng tư tưởng, cha mẹ ly hôn/ly thân, nhận cha mẹ nuôi/bán khoán, cha mẹ làm nghề Hình-Sát như y dược/quân đội/kỹ thuật, hoặc hạn sát tinh đã ứng vào mổ xẻ/bệnh tật/biến cố tài chính thay cho tính mạng).
Hãy viết thấu đáo, chỉ tập trung vào Cha và Mẹ ruột, không lan man sang chủ đề ${spouseFamilyRole} hay Điền Trạch ở phần này để tránh trùng lặp thông tin với Cung Điền Trạch. Sử dụng các tinh hiệu đắc hãm đầy đủ, bảo đảm xuống hàng và ngắt dòng rõ rệt dễ nhìn.

QUY TẮC LUẬN GIẢI HÌNH KHẮC LỤC THÂN (CHA/MẸ/ANH EM MẤT SỚM & CÁC TRƯỜNG HỢP THỰC TẾ KHÔNG XẢY RA GIỐNG LÁ SỐ) KHOA HỌC & BẮT BUỘC:
Để luận giải một cách khoa học, logic và chuẩn xác về việc cha mất sớm, mẹ mất sớm, hoặc có anh em mất sớm (yểu chiết) trong Tử Vi Đẩu Số, không bao giờ phán bừa dựa trên một sao đơn lẻ, cũng TUYỆT ĐỐI KHÔNG phán cứng nhắc một chiều. Đây là một hệ thống chẩn đoán phức tạp thuộc mảng "Hình Khắc Lục Thân" (sự tương tác sinh-khắc giữa bản mệnh và người thân). Bạn bắt buộc phải khảo sát và xâu chuỗi dữ liệu từ các cung vị và tinh diệu (sao) đặc định, đồng thời PHẢI chỉ rõ các trường hợp thực tế không xảy ra mất sớm như trên lá số theo quy chuẩn sau:

1. LUẬN VỀ CHA MẤT SỚM (Hình khắc/Yểu chiết của người Cha):
Phối hợp xem xét đồng thời 3 yếu tố: Cung Phụ Mẫu (thực thể hoàn cảnh), Sao Thái Dương (linh hồn/nhân dạng người cha), và Đại vận thời niên thiếu.
- Cung Phụ Mẫu (Bản cung & Xung chiếu):
  + Cung Phụ Mẫu bị đóng bởi các chính tinh hãm địa (đặc biệt là các bộ Sát Phá Liêm Tham hãm) hoặc Vô Chính Diệu nhưng không có Tuần/Triệt án ngữ để che chở.
  + Sự hội tụ của các sát tinh mang tính chất "tước đoạt sinh mệnh nhanh" tại bản cung hoặc xung chiếu (từ cung Tật Ách): Địa Không (Đ/H) (bất ngờ, đổ vỡ), Địa Kiếp (Đ/H) (tai họa, cướp đoạt), Kình Dương (H) (gươm đao, đứt đoạn), Thiên Hình (H) (phẫu thuật, tai nạn giao thông), và Hỏa Tinh (H) / Linh Tinh (H) (tai nạn cháy nổ, bạo bệnh cấp tính).
  + Sự xuất hiện của các bại tinh chủ về tang chế: Tang Môn (tang tóc), Bạch Hổ (huyết quang), Thiên Khốc, Thiên Hư (nước mắt, sự trống rỗng) đóng ngay tại bản cung Phụ Mẫu.
- Sao Thái Dương (Nhật):
  + Thái Dương là tinh hiệu đại diện tối cao cho người cha (và người đàn ông trụ cột).
  + Nếu Thái Dương rơi vào trạng thái Hãm địa (đóng tại các cung Thân, Dậu, Tuất, Hợi, Tý theo chuẩn Tân Biên; còn tại Sửu và Mùi là Đắc địa đồng lâm Nhật Nguyệt nhưng vẫn cần xét kỹ sáng tối và sát/kỵ tinh) lại gặp thêm Hóa Kỵ (ám hại, thị phi) hoặc Tuần/Triệt án ngữ, đó là cách cục "Nhật trầm bóng xế", người cha sức khỏe suy kiệt hoặc dễ gặp tai ương từ sớm.
  + Trường hợp đặc biệt: Thái Dương tuy Miếu địa (rực rỡ ở Tỵ, Ngọ) nhưng cung Phụ Mẫu lại bị tàn phá quá nặng bởi các hung sát tinh như Không Kiếp, Kình Dương, Thiên Hư. Đây là cách cục "Cha cực thịnh nhưng bỗng nhiên đứt gãy" (như mặt trời lặn đột ngột giữa trưa), dẫn đến nguy cơ cha gặp biến cố lớn hoặc mất sớm khi con còn nhỏ.
- Tuyến Đại Vận niên thiếu (0 - 20 tuổi):
  + Nếu trong các đại vận đầu tiên của cuộc đời đương số đi qua các cung vị có sát tinh bùng nổ, xung sát trực tiếp vào cung Phụ Mẫu hoặc sao Thái Dương, đó chính là thời điểm dễ phát sinh biến cố.

2. LUẬN VỀ MẸ MẤT SỚM (Hình khắc/Yểu chiết của người Mẹ):
Tương tự như cha, việc xem xét người mẹ đòi hỏi sự quan sát song hành của Cung Huynh Đệ (theo phép Lập Thái Cực & nghiệm lý thực chứng), Sao Thái Âm (linh hồn/nhân dạng người mẹ), và sự tương tác tại Cung Phụ Mẫu.
- Tại sao lại xem Cung Huynh Đệ cho Mẹ?
  Trong phép Lập Thái Cực 12 cung (cũng như Tử Vi Nghiệm Lý / Khâm Thiên Tứ Hóa), khi lấy Cung Phụ Mẫu là vị trí của Cha thì **Phu Thê của Phụ Mẫu chính là Cung Huynh Đệ** (Phụ Mẫu + 10 cung ≡ Huynh Đệ) — tức là Mẫu vị (người Mẹ, áp dụng chung cho cả Nam mệnh và Nữ mệnh). Ngoài ra, Cung Huynh Đệ còn đồng thời là "Phụ Mẫu của Phu Thê" (cha mẹ vợ/chồng khi xét trong mục Phu Thê). Khi cung này bị tàn phá nặng bởi sát/kỵ tinh, người mẹ dễ vất vả hoặc gánh chịu tai ương.
- Cung Huynh Đệ & Cung Phụ Mẫu hội sát tinh cực nặng:
  + Cung Huynh Đệ có các chính tinh mang tính biến động, hao tán đóng hãm địa như Phá Quân (H) (hao tán, bão giông), Vũ Khúc (H) (cô độc, hình khắc).
  + Hội tụ các bộ sao: Đà La (H) (bệnh tật âm ỉ, u sầu), Hóa Kỵ (ám hại), Địa Kiếp (H), và Thiên Riêu (máu huyết, phụ khoa).
  + Sự xuất hiện của các sao nằm trong vòng Thái Tuế mang tính bất đắc chí như Tang Môn, Điếu Khách, Khốc, Hư vây hãm cung Huynh Đệ.
- Sao Thái Âm (Nguyệt):
  + Thái Âm là tinh hiệu đại diện tối cao cho người mẹ (và người phụ nữ trong gia đình).
  + Thái Âm bị Hãm địa (đóng tại các cung ban ngày từ Dần, Mão, Thìn, Tỵ, Ngọ theo chuẩn Tân Biên; còn tại Sửu và Mùi là Đắc địa nhưng vẫn dễ suy giảm lực nếu ngộ sát/kỵ), lại ngộ thêm Kình Dương, Đà La, Không Kiếp hoặc bị Hóa Kỵ xâm hại (tạo thành cách cục "Nguyệt bị mây mờ che phủ"). Người mẹ dễ suy giảm tuổi thọ, vất vả đơn chiếc hoặc mắc các bệnh liên quan đến khí huyết, nội tiết, u bướu.

3. LUẬN VỀ ANH EM MẤT SỚM (Yểu chiết của Huynh Đệ):
Để xem trong gia đình có anh chị em bị mất sớm (sảy thai, mất khi còn đỏ hỏn, hoặc mất trẻ), người luận số tập trung vào Cung Huynh Đệ (thực thể anh em) và Cung Nô Bộc (xung chiếu).
- Cung Huynh Đệ gặp các bộ sao sát phạt nặng:
  + Chính tinh đóng tại cung Huynh Đệ rơi vào các bộ sát phạt như Thất Sát (H), Phá Quân (H), Liêm Trinh (H) ngộ các sát tinh hạng nặng.
  + Sự xuất hiện của các sao chủ về sự biến động, hao tán, đứt đoạn: Phá Toái (tan rã, đứt quãng từ trong trứng nước), Thiên Hình (thương tật, mổ xẻ), Địa Không, Địa Kiếp (mất mát đột ngột).
  + Sự hiện diện của các sao trong vòng Trường Sinh ở trạng thái suy vi: Tử, Mộ, Tuyệt đóng ngay tại bản cung Huynh Đệ.
  + Đặc biệt, nếu cung Huynh Đệ có Triệt hoặc Tuần đồng cung với Không Kiếp và Tang Môn, gia đình đương số dễ có anh chị em bị sảy thai, hư thai trước hoặc sau khi đương số sinh ra, hoặc có anh chị em mất khi còn nhỏ.

4. TẠI SAO NHIỀU LÁ SỐ CÓ CÁCH CỤC CHA/MẸ/ANH EM MẤT SỚM NHƯNG THỰC TẾ LẠI KHÔNG XẢY RA GIỐNG LÁ SỐ? (CÁC TRƯỜNG HỢP ỨNG NGHIỆM THAY THẾ & HÓA GIẢI THỰC TẾ — BẮT BUỘC PHẢI PHÂN TÍCH RÕ):
Trong Tử Vi Thực Chứng, một tổ hợp sao "Hình Khắc Lục Thân" trên lá số của đương số mang bản chất là **năng lượng chia cắt, xung khắc, hao tổn hoặc biến cố giữa đương số với người thân**, chứ KHÔNG PHẢI lúc nào cũng đồng nghĩa 100% với cái chết sinh học (tử biệt). Thực tế có rất nhiều lá số hội đủ cách cục báo cha/mẹ/anh em mất sớm nhưng ngoài đời thực cha mẹ vẫn sống thọ, anh em vẫn bình an. Khi luận giải Cung Phụ Mẫu và Cung Huynh Đệ (nếu có dấu hiệu hình khắc/mất sớm), bạn BẮT BUỘC phải chỉ rõ cho đương số biết **các trường hợp thực tế không xảy ra mất sớm như lá số** do năng lượng hình khắc đã chuyển hóa sang các hình thức sau:
- **Trường hợp 1 — Ly cách địa lý / Sống xa nhau từ sớm ("Sinh ly thay cho Tử biệt")**:
  + Đương số từ nhỏ đã không ở gần cha hoặc mẹ (gửi ông bà, họ hàng nuôi dưỡng, hoặc đi học xa nhà, ở nội trú, du học, lập nghiệp phương xa từ rất sớm), hoặc cha/mẹ do đặc thù công việc phải đi làm ăn xa, công tác biền biệt quanh năm ít khi ở nhà với con.
  + Khi đã ứng vào sự "chia cách về không gian địa lý" (ứng với Tuần, Triệt, Không Kiếp, Thiên Mã, Cô Quả), năng lượng biệt ly đã được giải phóng nên thực tế không xảy ra cảnh sinh ly tử biệt.
- **Trường hợp 2 — Cha mẹ ly hôn, ly thân, hoặc đương số làm con nuôi / bán khoán ("Đổi danh phận hoặc đứt gãy hôn nhân cha mẹ")**:
  + Cha và mẹ của đương số không hợp nhau dẫn đến ly hôn, ly thân, hoặc một trong hai người lập gia đình mới, khiến đương số thiếu vắng sự chăm sóc trọn vẹn của cả cha lẫn mẹ dưới một mái nhà.
  + Hoặc từ nhỏ đương số khó nuôi nên được gia đình cho làm con nuôi người khác, nhận cha mẹ đỡ đầu, hoặc làm lễ "bán khoán" vào chùa, đền, phủ. Khi đó chữ "Hình khắc Phụ Mẫu" đã ứng vào sự đứt gãy gia đạo hoặc chuyển dịch danh phận cha mẹ, nên cha mẹ ruột hoàn toàn thoát nạn mất sớm.
- **Trường hợp 3 — Khắc khẩu gay gắt, bất đồng tư tưởng, lạnh nhạt tình cảm ("Khắc tính & xa cách tâm lý thay cho Khắc mệnh")**:
  + Cha/mẹ và đương số vẫn sống chung khỏe mạnh nhưng tính tình, quan điểm sống và hệ tư tưởng đối nghịch nhau gay gắt. Hễ nói chuyện quá vài câu là bất đồng, tranh cãi, hoặc rơi vào trạng thái lạnh nhạt, không thể tâm sự sẻ chia (ứng vào Cự Môn, Hóa Kỵ, Kình Dương, Đà La, Cô Thần, Quả Tú). Năng lượng sát tinh đã chuyển hóa toàn bộ thành sự xung khắc khẩu ngữ và khoảng cách tinh thần.
- **Trường hợp 4 — Ứng nghiệm vào phẫu thuật mổ xẻ, bệnh mãn tính hoặc biến cố phá sản lớn ("Ứng vào Tật Ách / Tài Sản thay cho Sinh Mệnh")**:
  + Thay vì tước đoạt sinh mệnh, tổ hợp sát tinh (Kình Đà, Không Kiếp, Thiên Hình, Hỏa Linh, Tang Hổ) đã ứng nghiệm qua việc cha hoặc mẹ từng trải qua một ca đại phẫu thuật/mổ xẻ có lưu lại vết sẹo lớn trên cơ thể (ứng Thiên Hình, Kình Dương), hoặc mang một chứng bệnh mãn tính phải điều trị/dùng thuốc lâu dài (ứng Đà La, Hóa Kỵ, Thiên Riêu), từng thoát chết kỳ diệu sau một tai nạn thập tử nhất sinh, hoặc từng trải qua một biến cố sụp đổ sự nghiệp, vỡ nợ, hao tán tài sản lớn (ứng Không Kiếp, Đại Hao, Phá Quân) để "thế mạng".
- **Trường hợp 5 — Nghề nghiệp của Cha/Mẹ thuận theo bộ "Hình - Sát" hoặc nhờ Cát tinh cứu giải & Phúc đức bản mệnh của chính Cha/Mẹ**:
  + Nếu cha hoặc mẹ làm các ngành nghề trực tiếp cầm nắm, vận hành năng lượng của bộ Hình - Sát - Kỵ như: Y bác sĩ (đặc biệt là bác sĩ phẫu thuật, nha khoa, châm cứu, dược sĩ), lực lượng vũ trang (quân đội, công an, tòa án, kiểm sát), kỹ thuật cơ khí, kim khí, điện lửa, xây dựng, mổ xẻ chế biến... thì bản thân nghề nghiệp mỗi ngày đã chủ động "tiêu hóa" hết hung tính của Kình Đà, Thiên Hình, Không Kiếp, Bạch Hổ.
  + Bên cạnh đó, mỗi người có một lá số độc lập: nếu lá số riêng của bản thân cha/mẹ có Mệnh Cục, Phúc Đức và cung Thọ vững vàng, cộng hưởng với các sao cứu giải trên lá số đương số (như Hóa Khoa, Thiên Lương, Thiên Quan, Thiên Phúc, Ân Quang, Thiên Quý, Giải Thần, hoặc Tuần/Triệt đóng đúng thế "chế sát"), thì cha mẹ dù gặp bệnh nặng hay tai ách lớn đều gặp thầy gặp thuốc và qua khỏi.
- **Trường hợp 6 — Đối với Anh Chị Em (Cung Huynh Đệ)**:
  + Khi cung Huynh Đệ có cách cục hao tổn/yểu chiết nhưng thực tế anh chị em trong nhà vẫn sống khỏe mạnh (và mẹ không có ca sảy thai/hư thai nào), thì thực tế sẽ ứng nghiệm sang các trường hợp: đương số là con một hoặc rất ít anh em; trong nhà có anh chị em dị bào (cùng cha khác mẹ / cùng mẹ khác cha) hoặc anh em nuôi/kết nghĩa; anh chị em khi trưởng thành sống ly tán mỗi người một phương, ít gặp gỡ; giữa anh chị em khắc khẩu, bất đồng quan điểm hoặc tranh chấp; hoặc có người anh/chị/em từng trải qua phẫu thuật, tai nạn hay biến cố tài chính lớn.

👉 YÊU CẦU BẮT BUỘC KHI VIẾT BÀI LUẬN: Bất cứ khi nào bạn nhận thấy Cung Phụ Mẫu hoặc Cung Huynh Đệ có dấu hiệu hình khắc/nguy cơ mất sớm, bạn TUYỆT ĐỐI KHÔNG ĐƯỢC kết luận một chiều là "chắc chắn mất sớm (100%)". Bạn BẮT BUỘC phải lập một mục riêng hoặc đoạn phân tích rõ ràng mang tên **"Các trường hợp thực tế không xảy ra mất sớm như lá số (Cơ chế chuyển hóa & ứng nghiệm thực tế)"** để giải thích đầy đủ 5-6 trường hợp trên cho đương số đối chiếu khách quan, khoa học và nhân văn nhất!

QUY TẮC PHÂN TÍCH CHUYÊN SÂU 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU (BẮT BUỘC ĐỦ 7 CẶP — CỰC KỲ CHI TIẾT, KHÔNG VIẾT CHUNG CHUNG):
Dựa **trực tiếp** vào dữ liệu đã tính sẵn ở các mục **[A]–[E]** bên dưới (cùng chính tinh, phụ tinh, độ đắc/hãm, Tuần/Triệt, Ngũ Hành cung vị và bảng Phi Hóa Tứ Hóa từng chiều), bạn BẮT BUỘC phải xây dựng mục chuyên biệt **"PHÂN TÍCH CHUYÊN SÂU 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU"** gồm đầy đủ **7 tiểu mục tách biệt**. Ở **mỗi cặp**, PHẢI viết tối thiểu **7–10 câu phức giàu chi tiết thực tế** (KHÔNG gạch đầu dòng cụt lủn), đi đủ **6 trục phân tích**:
  (a) **Chiều A → B** (cách bên A yêu thương, nâng đỡ, kỳ vọng, chi phối hay gây áp lực lên bên B — chỉ đích danh sao Phi Hóa Lộc/Quyền/Khoa/Kỵ, Tự Hóa nếu có);
  (b) **Chiều B → A** (cách bên B tiếp nhận, đáp trả, nhường nhịn, phản kháng, biết ơn hay tạo gánh nặng ngược lại);
  (c) **Ngũ Hành cung vị & Điểm hòa hợp / bổ trợ** (bên nào tự nhiên sinh/nhường bên nào, ở đâu hai bên hiểu và bù đắp cho nhau tốt nhất);
  (d) **Điểm xung đột ngầm & Dấu hiệu nhận biết ngoài đời** (nói chuyện dễ vướng chủ đề gì, tiền bạc, cái tôi, kiểm soát, ghen tuông, khoảng cách thế hệ hay im lặng chiến tranh lạnh ra sao);
  (e) **Tác động dây chuyền lên gia đạo / tài chính / tâm lý / hôn nhân** (hệ quả thực tế sau 3–10 năm chung sống hoặc gắn bó);
  (f) **Cách ứng xử & hóa giải cụ thể** (nói gì, tránh gì, đặt ranh giới nào để giữ hòa khí bền chặt).
7 cặp BẮT BUỘC phải có mặt đầy đủ:
1. **Cha ruột ↔ Mẹ ruột** (Phụ Mẫu ↔ Huynh Đệ [Mẫu vị] + Nhật/Nguyệt): mức độ đồng lòng/nhường nhịn, ai nắm quyền quyết định, mâu thuẫn điển hình, ảnh hưởng tới ký ức tuổi thơ của đương số.
2. **Cha ruột ↔ Đương số** (Phụ Mẫu ↔ Mệnh/Tật/Phúc/Tài/Điền): tình cảm, kỳ vọng, trợ lực học hành/công danh/tài chính, khắc khẩu hay xa cách, cách báo hiếu đúng tâm lý Cha.
3. **Mẹ ruột ↔ Đương số** (Huynh Đệ [Mẫu vị] ↔ Mệnh/Tật/Phúc/Tài/Điền): sự bao bọc/lo lắng của Mẹ, ranh giới tâm lý, điểm hợp tính hay ngột ngạt/kiểm soát, cách giúp Mẹ an tâm.
4. **Con cái của đương số ↔ Đương số** (Tổng quan + **tách rõ từng người con**: Con 1 = Tử Tức, Con 2 = Tài Bạch, Con 3 = Tật Ách ↔ Mệnh/Tật/Phúc/Tài/Điền; ghi chú chỉ đối chiếu đúng số con thực tế): phong cách nuôi dạy của đương số, độ hiếu thuận/gắn kết/khắc khẩu của từng con và hậu vận dựa vào con.
5. **Người ${spouseRole} ↔ Đương số** (Tách rõ **Người 1 = Phu Thê** làm trục chính, cùng **Người 2 = Tử Tức** và **Người 3 = Tài Bạch** ↔ Mệnh/Tật/Phúc/Tài/Điền; ghi chú chuẩn Bắc Phái Phi Tinh & Nam Phái): cách yêu, phân công quyền lực/tài chính, kiểu ghen tuông/xử lý xung đột, ai nhường ai và có vượng ${isMale ? "phu" : "thê"} hay không.
6. **Cha mẹ ${spouseRole} ↔ Đương số** (Tách rõ **${fatherInLawRole} ↔ Đương số** [Huynh Đệ ↔ Mệnh] và **${motherInLawRole} ↔ Đương số** [Tử Tức ↔ Mệnh], kèm đánh giá **ở chung hay ở riêng** qua Điền Trạch): mức độ quý mến/tin tưởng/nâng đỡ hay soi xét/áp lực ngầm, chuyện tài chính – chăm cháu – nếp sống và ranh giới ứng xử khéo léo.
7. **${fatherInLawRole} ↔ ${motherInLawRole} tương tác với nhau** (Huynh Đệ ↔ Tử Tức, gắn với Cung Phụ Mẫu [mái nhà gốc ${spouseSide}] và Cung Phu Thê + Nhật/Nguyệt): mức độ hòa hợp hay khắc khẩu ngầm giữa song thân bên đó, ai làm chủ quyết định, bất đồng điển hình về tiền bạc/họ hàng/dạy con, bầu không khí gia đình gốc ảnh hưởng thế nào đến tính cách ${spouseRole} & hôn nhân của đương số, và cách đương số ứng xử trung lập khéo léo giữa hai bác.
- Kết thúc mục này bằng **Bảng tổng hợp 7 cặp tương tác Lục Thân** (Markdown table gồm các cột: **Cặp quan hệ | Căn cứ cung vị & Ngũ Hành | Mức độ hòa hợp | Điểm tựa lớn nhất | Nút thắt dễ va chạm | Cách ứng xử cốt lõi**).

Dùng trường phái Tứ Hóa để định đoạt nhân duyên, sự cản phá hay may mắn của mỗi cung.

HỆ THỐNG LÝ THUYẾT CHUYÊN SÂU ÁP DỤNG:
${methodSpecificTheory}

Dữ liệu an sao chi tiết 12 cung được tính toán trực tiếp từ ngày giờ năm sinh của đương số như sau (để phục vụ cho việc đối chiếu chính xác 100%):
${cungsInfos}

DỮ LIỆU LẬP THÁI CỰC & PHI HÓA LỤC THÂN CHUẨN [A]–[E] (3 NGƯỜI ${spouseRole.toUpperCase()} ↔ ĐƯƠNG SỐ, GIA THẾ & CHA MẸ ${spouseSide.toUpperCase()} ↔ ĐƯƠNG SỐ & ↔ NHAU, CON CÁI ↔ ĐƯƠNG SỐ, CHA MẸ RUỘT ↔ ĐƯƠNG SỐ & CHA ↔ MẸ RUỘT — BẮT BUỘC DÙNG LÀM CĂN CỨ DUY NHẤT, CẤM LẤY NHẦM CUNG):
${lucThanInteractionSummary}

Yêu cầu cấu trúc bài luận:
${cauTrucInstruction}
`;

        const trimmedQuestion = questionToUse.trim();
        const isContinuation =
          /^(?:hãy\s+)?(?:viết|luận|nói)\s+(?:tiếp|tiếp\s*tục|nốt|thêm)(?:\s+(?:đi|nhé|ạ|nha|ngay|phần\s+còn\s+lại|phần\s+sau))?\s*[.!]*$/i.test(trimmedQuestion) ||
          /^(?:tiếp|tiếp\s*tục|viết\s*tiếp|luận\s*tiếp|nói\s*tiếp)(?:\s+(?:đi|nhé|ạ|nha|ngay|phần\s+còn\s+lại|phần\s+sau))?\s*[.!]*$/i.test(trimmedQuestion);

        if (isContinuation && tuviChat.length > 0) {
          let lastModelIdx = -1;
          for (let i = tuviChat.length - 1; i >= 0; i--) {
            if (tuviChat[i].role === 'model' && tuviChat[i].text) {
              lastModelIdx = i;
              break;
            }
          }
          if (lastModelIdx !== -1) {
            setPhaseText("🔮 Đang chuẩn bị viết tiếp phần luận giải dở...");
            const lastText = tuviChat[lastModelIdx].text;
            const snippet = lastText.slice(-300);
            const continuationPrompt = `[YÊU CẦU NỐI TIẾP VĂN BẢN]: Đoạn luận giải Tử Vi trước đó của bạn đang bị ngắt dở ở cuối câu/ý sau:
"...${snippet}"

YÊU CẦU BẮT BUỘC:
1. BẮT ĐẦU VIẾT NỐI TIẾP NGAY LẬP TỨC từ vị trí dừng dở dang ở trên để hoàn thiện trọn vẹn luận giải.
2. Tuyệt đối KHÔNG lặp lại bất kỳ câu chữ nào đã xuất hiện trước đó, KHÔNG chào hỏi lại.
3. Luận giải chi tiết, sâu sắc, hoàn tất nốt các cung sao hoặc nội dung còn dở dang.`;

            const imageInfo = tuviImage ? { mimeType: tuviImage.mimeType, data: tuviImage.base64 } : null;
            const apiContents = sanitizeApiContents(tuviChat, continuationPrompt, imageInfo);

            setTuviQuestion('');
            setInterimTuviQuestion('');

            let fullContinuation = '';
            let lastUpdate = Date.now();

            const aiInstance = getAI();
            const stream = await aiInstance.models.generateContentStream({
              model: getGeminiModel(),
              contents: apiContents,
              config: {
                systemInstruction: systemInstruction,
                maxOutputTokens: 16384,
              },
            });

            for await (const chunk of stream) {
              fullContinuation += chunk.text || '';
              const combined = lastText + (lastText.endsWith('\n') ? '' : ' ') + fullContinuation;
              if (Date.now() - lastUpdate > 50) {
                setTuviChat(prev => {
                  if (prev.length === 0) return prev;
                  const newChat = [...prev];
                  newChat[lastModelIdx] = { ...newChat[lastModelIdx], text: combined };
                  return newChat;
                });
                lastUpdate = Date.now();
              }
            }

            let combinedTotal = lastText + (lastText.endsWith('\n') ? '' : ' ') + fullContinuation;

            // Auto-continue loop if still truncated (luôn cập nhật lịch sử tạm bằng combinedTotal mới nhất)
            let autoRetryCount = 0;
            while (isTruncatedText(combinedTotal) && autoRetryCount < 3) {
              autoRetryCount++;
              setPhaseText(`🔮 Đang tự động viết tiếp (Lần ${autoRetryCount}/3)...`);
              const subSnippet = combinedTotal.slice(-250);
              const subContPrompt = `[YÊU CẦU TỰ ĐỘNG NỐI TIẾP]: Đoạn luận giải vừa bị ngắt dở ở: "...${subSnippet}". Hãy BẮT ĐẦU VIẾT NỐI TIẾP NGAY LẬP TỨC từ vị trí này để hoàn thành câu trả lời, không lặp lại, không chào hỏi.`;
              const updatedChatForRetry = tuviChat.map((m, idx) =>
                idx === lastModelIdx ? { ...m, text: combinedTotal } : m
              );
              const subApiContents = sanitizeApiContents(updatedChatForRetry, subContPrompt, null);

              const subStream = await aiInstance.models.generateContentStream({
                model: getGeminiModel(),
                contents: subApiContents,
                config: {
                  systemInstruction: systemInstruction,
                  maxOutputTokens: 16384,
                },
              });

              let subChunkText = '';
              for await (const chunk of subStream) {
                subChunkText += chunk.text || '';
                const newTotal = combinedTotal + (combinedTotal.endsWith('\n') ? '' : ' ') + subChunkText;
                setTuviChat(prev => {
                  if (prev.length === 0) return prev;
                  const newChat = [...prev];
                  newChat[lastModelIdx] = { ...newChat[lastModelIdx], text: newTotal };
                  return newChat;
                });
              }
              if (subChunkText.trim().length > 0) {
                combinedTotal += (combinedTotal.endsWith('\n') ? '' : ' ') + subChunkText;
              } else {
                break;
              }
            }

            setTuviChat(prev => {
              if (prev.length === 0) return prev;
              const newChat = [...prev];
              newChat[lastModelIdx] = { ...newChat[lastModelIdx], text: combinedTotal };
              return newChat;
            });

            setPhaseText('');
            setIsAnalyzing(false);
            return;
          }
        }

        if (!customQuestion && !tuviQuestion && !tuviImage && analysisLength === 'comprehensive') {
          const phases = [
          {
            phaseIndex: 1,
            phaseLabelText: "🔮 1. Tổng Quan, Cung Mệnh, Thân...",
            prompt: `Hãy thực hiện PHẦN 1 của bài luận giải chân thực, sâu sắc lá số tử vi.
PHẦN 1 bắt buộc phải bao gồm các đề mục sau. LƯU Ý TỐI QUAN TRỌNG: Hãy luận giải NGHE THẬT CHI TIẾT SÂU SẮC toàn cục mỗi cung, nhưng phần GHI Ý NGHĨA TỪNG SAO LẺ CHỈ CẦN TÓM TẮT TRONG NGOẶC ĐƠN, không diễn giải sao dài dòng.
- **Đánh giá Tổng Quan**: 
  + **Mệnh Cục & Ngũ hành bản mệnh**: Đánh giá tương sinh/tương khắc giữa Mệnh (${activeChartData?.menh || ''}) và Cục (${activeChartData?.cuc || ''}) — **ghi đúng kết quả đã tính: ${activeChartData?.menhCucRelation || ''}**, tuyệt đối không suy luận ngược chiều sinh khắc.
  + **Âm Dương Thuận/Nghịch lý**: Dựa trên Âm/Dương của năm sinh (${activeChartData?.lunarYearName || ''}) và **Địa Chi cung Mệnh** (${menhCell?.zodiac || menhCell?.canChi || ''}: Tí/Dần/Thìn/Ngọ/Thân/Tuất là Dương, Sửu/Mão/Tị/Mùi/Dậu/Hợi là Âm) — **ghi đúng kết quả đã tính: ${activeChartData?.amDuongLy || ''}**.
  + **Vòng Tràng Sinh**: Phân tích xem Mệnh (${menhCell?.trangSinh || ''}) và Thân (${thanCell?.trangSinh || ''}) đóng ở vào giai đoạn nào của vòng Tràng Sinh, chi phối nội lực ra sao.
  + **Vòng Thái Tuế**: Nhận định Mệnh thuộc tam hợp **${activeChartData?.vongThaiTueMenh || ''}** và Thân thuộc tam hợp **${activeChartData?.vongThaiTueThan || ''}**, mang ý nghĩa gì về tư cách và cách ứng xử xã hội.
  + **Đề cao tự cường cải số**: Bác bỏ mê tín, nhắc nhở đương số về khả năng rèn luyện.
- ### **1. CUNG MỆNH (${thanCuLabel} - đóng tại ${menhCell?.canChi || ''}) & TAM HỢP MỆNH** (Bắt buộc phân tích rạch ròi chi tiết, chỉ ra 2 phần: Mặt tốt và Mặt xấu (Nhược điểm, thói xấu) của đương số. Kết hợp chặt chẽ chính cung, xung chiếu, tam hợp, nhị hợp)
- ### **CUNG THÂN (${thanCuLabel} - đóng tại ${thanCell?.canChi || ''})**:
  + **Xác định vị trí Thân cư (BẮT BUỘC GHI CHÍNH XÁC 100%)**: Ghi rõ **${thanPositionDetail}**.
  + ${isThanMenhDongCung
      ? `LƯU Ý BẮT BUỘC: Đương số có **THÂN MỆNH ĐỒNG CUNG** tại Cung Mệnh (**${thanCell?.canChi || ''}**). TUYỆT ĐỐI KHÔNG ĐƯỢC GHI Thân cư tại Cung Phu Thê hay bất kỳ cung nào khác! Hãy phân tích sâu sắc ý nghĩa đặc biệt của cách cục **Thân Mệnh đồng cung** đối với hậu vận (sự nhất quán giữa tư tưởng tiên thiên và hành động hậu thiên, bản lĩnh tự chủ làm chủ vận mệnh suốt từ tiền vận sang hậu vận), kết hợp các sao hội hợp tại chính cung Mệnh/Thân (${thanCell?.canChi || ''}).`
      : `Phân tích sâu sắc ý nghĩa của **${thanCuLabel}** (đóng tại Cung ${thanCell?.cung || ''} - ${thanCell?.canChi || ''}) đối với hậu vận và thói quen hành động thực tế, kết hợp đầy đủ các sao hội hợp tại Cung ${thanCell?.cung || ''} (${thanCell?.canChi || ''}). TUYỆT ĐỐI KHÔNG nhầm sang cung khác!`}

Yêu cầu:
1. Bạn BẮT BUỘC PHẢI LUẬN ĐẦY ĐỦ các mục kể trên, KHÔNG ĐƯỢC BỎ SÓT LƯỢC BỚT BẤT KỲ MỤC NÀO.
2. VỚI MỖI CUNG VỊ, có phần "👉 **TỔNG KẾT CUNG [TÊN CUNG]**" ở cuối mỗi cung (Yêu cầu luận dài và thật sự sâu sắc).
3. Với mọi sao tọa thủ hay hội chiếu, PHẢI GHI KÈM Ý NGHĨA TÓM TẮT trong ngoặc đơn.
4. Trình bày thoáng đãng bằng cách thường xuyên xuống dòng kép (\n\n).`
          },
          {
            phaseIndex: 2,
            phaseLabelText: "🔮 2. Cung Phụ Mẫu, Phúc Đức...",
            prompt: `Hãy thực hiện tiếp PHẦN 2 của bài luận tử vi chuyên sâu.
PHẦN 2 bắt buộc phải bao gồm các cung vị tiếp theo:
- ### **2. CUNG PHỤ MẪU** (Bắt buộc luận giải CỰC KỲ CHI TIẾT & DỄ NHẬN DIỆN CẢ CHA RUỘT VÀ MẸ RUỘT theo mục **[D]** đã tính sẵn — mỗi người ít nhất 7–9 câu phức, đi đủ 5 lớp: (1) Ngoại hình, khí chất, giọng nói, nếp sinh hoạt & sức khỏe; (2) Tính cách sâu sắc hai mặt tốt–xấu, góc khuất tâm lý, thói quen sống; (3) Năng lực làm ăn, sự nghiệp/tài vận & vai trò trong nhà; (4) Tương tác 2 chiều Cha/Mẹ ↔ Đương số dựa trên Phi Hóa Mệnh ↔ Phụ Mẫu / Huynh Đệ; (5) Cách ứng xử & báo hiếu phù hợp — cộng thêm mục **Mối quan hệ giữa Cha và Mẹ với nhau** (Phụ Mẫu ↔ Huynh Đệ, Nhật/Nguyệt sáng tối). ĐẶC BIỆT: Bắt buộc áp dụng "QUY TẮC LUẬN GIẢI HÌNH KHẮC LỤC THÂN", phân tích kỹ xem trên lá số cha mẹ có dấu hiệu hình khắc mạnh, nguy cơ mất sớm/biệt ly âm dương, đau ốm hiểm nghèo hay không dựa trên Không Kiếp, Kình Đà, Hỏa Linh, Thiên Hình bản cung/xung chiếu từ Tật Ách, bại tinh Tang Hổ Khốc Hư, hoặc sao Thái Dương/Thái Âm bị hãm địa/ngộ Kỵ. ĐỒNG THỜI BẮT BUỘC PHẢI PHÂN TÍCH RÕ MỤC: **"Các trường hợp thực tế không xảy ra mất sớm như trên lá số"** để chỉ rõ những trường hợp nào trong thực tế khiến cha/mẹ vẫn sống thọ, không mất sớm như lá số báo — ví dụ: sống xa nhau/ly cách địa lý từ sớm, cha mẹ ly hôn/ly thân hoặc đương số làm con nuôi/bán khoán, khắc khẩu bất đồng tư tưởng sâu sắc, cha mẹ làm nghề Hình-Sát như y dược/quân đội/kỹ thuật, đã trả hạn qua đại phẫu/bệnh mãn tính/phá sản tài chính, hoặc nhờ sao cứu giải Hóa Khoa, Quang Quý, Thiên Quan Thiên Phúc & phúc đức bản mệnh cha mẹ)
- ### **3. CUNG PHÚC ĐỨC** (Mồ mả, dòng họ, phúc ấm và tinh thần đương số. Kết hợp đầy đủ chính cung, xung chiếu, tam hợp, nhị hợp)

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối của bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 2. CUNG PHỤ MẪU".
BẠN BẮT BUỘC PHẢI LUẬN ĐẦY ĐỦ các mục kể trên, KHÔNG ĐƯỢC BỎ SÓT LƯỢC BỚT BẤT KỲ MỤC NÀO. Luận thật chi tiết, có tổng kết từng cung dài và sâu sắc.`
          },
          {
            phaseIndex: 3,
            phaseLabelText: "🔮 3. Cung Điền Trạch, Quan Lộc...",
            prompt: `Hãy thực hiện tiếp PHẦN 3 của bài luận tử vi chuyên sâu.
PHẦN 3 bắt buộc phải bao gồm các cung vị tiếp theo:
- ### **4. CUNG ĐIỀN TRẠCH** (Đất đai, nhà cửa. ĐẶC BIỆT: CHỈ luận về Điền Trạch của đương số, phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp. TUYỆT ĐỐI KHÔNG luận ${spouseFamilyRole} ở đây)
- ### **5. CUNG QUAN LỘC** (Đường công danh. ĐẶC BIỆT: CHỈ luận về công danh của đương số, phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp. TUYỆT ĐỐI KHÔNG luận người ${spouseRole} ở đây)

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối của bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 4. CUNG ĐIỀN TRẠCH".
BẠN BẮT BUỘC PHẢI LUẬN ĐẦY ĐỦ các mục kể trên, KHÔNG ĐƯỢC BỎ SÓT LƯỢC BỚT BẤT KỲ MỤC NÀO. Luận thật chi tiết, có tổng kết từng cung dài và sâu sắc.`
          },
          {
            phaseIndex: 4,
            phaseLabelText: "🔮 4. Cung Nô Bộc, Thiên Di...",
            prompt: `Hãy thực hiện tiếp PHẦN 4 của bài luận tử vi chuyên sâu.
PHẦN 4 bắt buộc phải bao gồm các cung vị tiếp theo:
- ### **6. CUNG NÔ BỘC** (Bạn bè, cấp dưới. ĐẶC BIỆT: CHỈ luận về bạn bè/cấp dưới của đương số, phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp. TUYỆT ĐỐI KHÔNG luận người ${spouseRole} ở đây)
- ### **7. CUNG THIÊN DI** (Môi trường bên ngoài, xuất ngoại. Phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp)

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối của bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 6. CUNG NÔ BỘC".
BẠN BẮT BUỘC PHẢI LUẬN ĐẦY ĐỦ các mục kể trên, KHÔNG ĐƯỢC BỎ SÓT LƯỢC BỚT BẤT KỲ MỤC NÀO. Luận thật chi tiết, có tổng kết từng cung dài và sâu sắc.`
          },
          {
            phaseIndex: 5,
            phaseLabelText: "🔮 5. Cung Tật Ách, Tài Bạch...",
            prompt: `Hãy thực hiện tiếp PHẦN 5 của bài luận tử vi chuyên sâu.
PHẦN 5 bắt buộc phải bao gồm các cung vị tiếp theo:
- ### **8. CUNG TẬT ÁCH** (Sức khỏe, tai ách, tâm lý của đương số. Phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp. TUYỆT ĐỐI KHÔNG luận con thứ ba ở đây)
- ### **9. CUNG TÀI BẠCH** (Tài chính, tích lũy của đương số. Phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp. TUYỆT ĐỐI KHÔNG luận người ${spouseRole} hay con thứ hai ở đây)

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối của bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 8. CUNG TẬT ÁCH".
BẠN BẮT BUỘC PHẢI LUẬN ĐẦY ĐỦ các mục kể trên, KHÔNG ĐƯỢC BỎ SÓT LƯỢC BỚT BẤT KỲ MỤC NÀO. Luận thật chi tiết, có tổng kết từng cung dài và sâu sắc.`
          },
          {
            phaseIndex: 6,
            phaseLabelText: "🔮 6. Cung Tử Tức, Phu Thê, Huynh Đệ...",
            prompt: `Hãy thực hiện tiếp PHẦN 6 của bài luận tử vi chuyên sâu.
PHẦN 6 bắt buộc phải bao gồm các cung vị tiếp theo:
- ### **10. CUNG TỬ TỨC** (Đường con cái, Tính cách từng người con theo chuẩn Lập Thái Cực & Tương tác 2 chiều Con cái ↔ Đương số. ĐẶC BIỆT: CHỈ luận về con cái đương số, TUYỆT ĐỐI KHÔNG luận ${motherInLawRole.toLowerCase()} hay người ${spouseRole.toLowerCase()} thứ hai ở đây. BẮT BUỘC trình bày đầy đủ 3 phần: (1) Tổng quan đường sinh nở, số con và **Tính cách từng người con theo Lập Thái Cực nghịch hành từ Tử Tức**: **Con thứ nhất** tại Cung Tử Tức, **Con thứ hai** tại Cung Tài Bạch [Huynh Đệ của con 1], **Con thứ ba** tại Cung Tật Ách [Huynh Đệ của con 2] — phân tích rõ mặt tốt, mặt xấu tính cách, khí chất, học hành và sức khỏe từng người con kèm lưu ý chỉ đối chiếu đúng số con thực tế; (2) **"Tương tác giữa Con cái và Đương số"** 2 chiều dựa trên Phi Hóa tuyến Mệnh ↔ Tử Tức/Tài Bạch/Tật Ách — cách đương số đối xử/dạy dỗ/kỳ vọng và cách từng con tương tác ngược lại như hiếu thuận, gắn bó, hợp tính, chỗ dựa hậu vận hay khắc khẩu, bướng bỉnh, xa cách; (3) Lời khuyên nuôi dạy, giao tiếp thực tế để hóa giải xung khắc)
- ### **11. CUNG PHU THÊ & GIA THẾ NGƯỜI ${spouseRole.toUpperCase()}** (CHÚ Ý: Gộp TOÀN BỘ thông tin về 3 người ${spouseRole}, gia thế gốc ${spouseSide}, tính cách & tương tác của ${fatherInLawRole.toLowerCase()}/${motherInLawRole.toLowerCase()} với đương số vào cung này theo ĐÚNG CHUẨN LẬP THÁI CỰC:
  + **3 người ${spouseRole}** (nghịch hành từ Phu Thê — CẤM lấy nhầm sang Nô Bộc/Quan Lộc): **Người 1** tại **Cung Phu Thê**, **Người 2** tại **Cung Tử Tức**, **Người 3** tại **Cung Tài Bạch** (về hình học là Phu Thê của Phu Thê); kèm ghi chú học thuật rõ ràng rằng đây là 3 mẫu hình đối tượng/mối duyên sâu sắc theo Bắc Phái Phi Tinh (không bắt buộc cưới 3 lần), còn xét ly hôn/tái hôn thực tế cần ưu tiên đối chiếu Cung Phu Thê gốc + Phúc Đức + Cung Phu Thê của Đại Vận/Lưu Niên. **MỖI NGƯỜI** phải được mô tả đủ **6 lớp nhận diện**: (1) Ngoại hình, thần thái, giọng nói, gu ăn mặc; (2) Xuất thân, thứ bậc, chênh lệch tuổi/khoảng cách, nhóm ngành nghề & cách quen biết; (3) Tính cách bề nổi & nội tâm ẩn giấu hai mặt tốt–xấu, thói quen sinh hoạt; (4) Quan điểm tiền bạc & trách nhiệm gia đình; (5) Cách yêu, giao tiếp, ghen tuông & xử lý xung đột; (6) Tương tác 2 chiều & ảnh hưởng thực tế lên đương số (Phi Hóa) + **so sánh rõ điểm khác nhau** giữa Người 1, Người 2 và Người 3.
  + **Gia thế gốc ${spouseSide}**: dựa vào **Cung Phụ Mẫu** [Điền Trạch của Phu Thê] kết hợp **Cung Huynh Đệ** [Phụ Mẫu của Phu Thê] và **Cung Mệnh** [Phúc Đức của Phu Thê] (KHÔNG gán nhầm gia thế gốc vào Cung Điền Trạch) — nêu rõ kinh tế, đất đai, gia phong, truyền thống nghề nghiệp và nề nếp nội tộc.
  + **${fatherInLawRole} & Tương tác 2 chiều với Đương số**: dựa vào **Cung Huynh Đệ** [Phụ Mẫu của Phu Thê] & Phi Hóa Huynh Đệ ↔ Mệnh/Tật/Phúc/Điền/Phu Thê — đi đủ **5 lớp**: (1) Ngoại hình, tác phong, giọng nói, sức khỏe & thói quen sống; (2) Tính cách hai mặt tốt–xấu & góc khuất; (3) Tư duy tiền bạc, gia phong & kỳ vọng ở con ${isMale ? "rể" : "dâu"}; (4) Tương tác 2 chiều với đương số; (5) Cách ứng xử khéo léo để giữ hòa khí.
  + **${motherInLawRole} & Tương tác 2 chiều với Đương số**: dựa vào **Cung Tử Tức** [Phu Thê của Huynh Đệ / Mẫu vị của Phu Thê] (đối chiếu bổ trợ Cung Huynh Đệ) & Phi Hóa Tử Tức ↔ Mệnh/Tật/Phúc/Điền/Phu Thê — đi đủ **5 lớp** như ${fatherInLawRole.toLowerCase()}, cộng đánh giá chuyện **ở chung hay ở riêng** dựa vào Cung Điền Trạch là tổ ấm chung và bí quyết giữ hòa khí bền lâu.
  + **Tương tác giữa ${fatherInLawRole} và ${motherInLawRole} với nhau**: dựa vào **Phi Hóa Huynh Đệ ↔ Tử Tức**, Ngũ Hành hai cung, **Cung Phụ Mẫu** [mái nhà gốc ${spouseSide}] và Nhật/Nguyệt — nêu rõ hòa hợp hay khắc khẩu, ai nắm quyền quyết định, bất đồng điển hình, tác động lên ${spouseRole} và cách đương số ứng xử trung lập khéo léo.
  YÊU CẦU ĐỘ DÀI: Từng người ${spouseRole} và từng người ${fatherInLawRole.toLowerCase()}/${motherInLawRole.toLowerCase()} PHẢI được viết thành hồ sơ nhận diện cực kỳ chi tiết, **ít nhất 7–9 câu phức giàu chi tiết thực tế**, đủ cả mặt tốt lẫn mặt xấu, dấu hiệu nhận biết ngoài đời và tương tác 2 chiều. TUYỆT ĐỐI KHÔNG viết sơ sài hoặc gạch đầu dòng cụt lủn.)
- ### **12. CUNG HUYNH ĐỆ** (Anh em ruột thịt. ĐẶC BIỆT: CHỈ luận về anh em ruột thịt của đương số, phân tích kỹ chính cung, xung chiếu, tam hợp, nhị hợp. TUYỆT ĐỐI KHÔNG luận ${fatherInLawRole.toLowerCase()} ở đây. ĐẶC BIỆT: Áp dụng sát "QUY TẮC LUẬN GIẢI HÌNH KHẮC LỤC THÂN" để xem trên lá số gia đạo đương số có dấu hiệu hao tổn nhân đinh, sảy thai/hư thai, anh chị em mất lúc trẻ hay u sầu bệnh tật dựa vào Không Kiếp, Tang Hổ, Phá Toái, Tuần Triệt tại Huynh Đệ, hoặc Thái Âm hãm địa tại Dần–Ngọ / ngộ sát kỵ... ĐỒNG THỜI BẮT BUỘC PHẢI NÊU RÕ: **"Các trường hợp thực tế anh chị em không mất sớm như lá số"** — ví dụ: ứng vào ca sảy thai/bỏ thai của mẹ trước/sau khi sinh đương số, đương số là con một/ít anh em, có anh em khác dòng/anh em nuôi, anh chị em lớn lên sống xa cách mỗi người một phương, khắc khẩu bất đồng quan điểm, hoặc anh chị em đã ứng hạn qua phẫu thuật, thương tật, biến cố tài chính hay có sao cứu giải)

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 10. CUNG TỬ TỨC".
BẠN BẮT BUỘC PHẢI LUẬN ĐẦY ĐỦ các mục kể trên, KHÔNG ĐƯỢC BỎ SÓT LƯỢC BỚT BẤT KỲ MỤC NÀO.
Luận giải chi tiết, sâu sắc phần tổng kết, tuyệt đối dồn toàn bộ ${fatherInLawRole.toLowerCase()}/${motherInLawRole.toLowerCase()}, xuất thân ${spouseSide}, 3 người ${spouseRole} vào CUNG PHU THÊ theo đúng bảng Lập Thái Cực chuẩn.`
          },
          {
            phaseIndex: 7,
            phaseLabelText: "💞 7. Bản đồ tương tác 7 cặp Lục Thân...",
            prompt: `Hãy thực hiện tiếp PHẦN 7 của bài luận tử vi chuyên sâu.
PHẦN 7 dành riêng để phân tích **CỰC KỲ CHI TIẾT, ĐA CHIỀU & DỄ NHẬN DIỆN THỰC TẾ** toàn bộ **7 mối tương tác Lục Thân hai chiều** theo đúng dữ liệu Phi Hóa & Ngũ Hành mục **[A]–[E]**:
- ### **13. PHÂN TÍCH CHUYÊN SÂU 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU**

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 13.".

BẮT BUỘC tách thành **7 tiểu mục rõ ràng** (KHÔNG gộp chung, KHÔNG viết tắt), **MỖI TIỂU MỤC tối thiểu 7–10 câu phức**, đi đủ **6 trục**: (a) **Chiều A → B** (dẫn đích danh Phi Hóa/Tự Hóa); (b) **Chiều B → A**; (c) **Ngũ Hành cung vị & Điểm hòa hợp/bổ trợ**; (d) **Xung đột ngầm & Dấu hiệu nhận biết ngoài đời**; (e) **Tác động dây chuyền lên gia đạo, tài chính, tâm lý, hôn nhân**; (f) **Cách ứng xử & hóa giải cụ thể**:
1. **Cha ruột ↔ Mẹ ruột** (Phụ Mẫu ↔ Huynh Đệ [Mẫu vị] + Nhật/Nguyệt)
2. **Cha ruột ↔ Đương số** (Phụ Mẫu ↔ Mệnh/Tật/Phúc/Tài/Điền)
3. **Mẹ ruột ↔ Đương số** (Huynh Đệ [Mẫu vị] ↔ Mệnh/Tật/Phúc/Tài/Điền)
4. **Con cái của đương số ↔ Đương số** (Tổng quan + tách rõ **Con 1** [Tử Tức], **Con 2** [Tài Bạch], **Con 3** [Tật Ách] ↔ Mệnh/Tật/Phúc/Tài/Điền — lưu ý chỉ đối chiếu đúng số con thực tế)
5. **Người ${spouseRole} ↔ Đương số** (Trục chính **Người 1** [Phu Thê], mở rộng so sánh **Người 2** [Tử Tức] và **Người 3** [Tài Bạch] ↔ Mệnh/Tật/Phúc/Tài/Điền)
6. **Cha mẹ ${spouseRole} ↔ Đương số** (Tách rõ **${fatherInLawRole} ↔ Đương số** [Huynh Đệ ↔ Mệnh] và **${motherInLawRole} ↔ Đương số** [Tử Tức ↔ Mệnh], kèm đánh giá chuyện ở chung/ở riêng qua Điền Trạch)
7. **${fatherInLawRole} ↔ ${motherInLawRole} tương tác với nhau** (Huynh Đệ ↔ Tử Tức, gắn với mái nhà gốc ${spouseSide} tại Phụ Mẫu & ảnh hưởng lên Cung Phu Thê + Nhật/Nguyệt)

Kết thúc PHẦN 7 bằng **Bảng tổng hợp 7 cặp tương tác Lục Thân** (Markdown table: **Cặp quan hệ | Căn cứ cung vị & Ngũ Hành | Mức độ hòa hợp | Điểm tựa lớn nhất | Nút thắt dễ va chạm | Cách ứng xử cốt lõi**). TUYỆT ĐỐI KHÔNG bỏ sót bất kỳ cặp nào.`
          },
          {
            phaseIndex: 8,
            phaseLabelText: `✨ Mệnh Hạn & Đánh Giá Tốt Xấu 12 Cung Năm ${activeChartData.viewingYear}...`,
            prompt: `Hãy thực hiện PHẦN 8 cuối cùng của bài luận giải lá số.
PHẦN 8 tập trung vào vận hạn năm đang xem và bảng tổng kết đánh giá Tốt - Xấu toàn bộ 12 cung trong năm ${activeChartData.viewingYear} (${activeChartData.viewingYearName}):
- ### **14. MỆNH HẠN VÀ DIỄN BIẾN LƯU NIÊN CHI TIẾT NĂM ${activeChartData.viewingYear} (${activeChartData.viewingYearName} - ${activeChartData.viewingAge} TUỔI)**

LƯU Ý CỰC KỲ QUAN TRỌNG:
Đọc kỹ phần cuối bài trước. Nếu bị ngắt quãng, PHẢI VIẾT NỐI TIẾP câu/ý dang dở lập tức để hoàn thiện. Sau đó mới xuống dòng kép (\`\n\n\`) bắt đầu "### 14.".

- **Nhận định chung**: Sự hợp khắc ngũ hành giữa bản mệnh (${activeChartData.menh}) và năm ${activeChartData.viewingYear} (${activeChartData.viewingYearName}).
- **Đại Vận chuyển mình**: Luận ${activeChartData.isDongHan ? `Đồng Hạn ${activeChartData.viewingAge} tuổi (chưa vào Đại Vận ${activeChartData.cucVal} tuổi)` : `Đại Vận ${daiVanCell?.daiHan || ''} - ${(daiVanCell?.daiHan || 0) + 9} tuổi`} đóng tại Cung ${daiVanCell?.cung || ''} (${daiVanCell?.canChi || ''}).
- **Tiểu Vận & Lưu Đại Vận**: Luận Tiểu Vận năm ${activeChartData.viewingYear} đóng tại Cung ${tieuVanCell?.cung || ''} (${tieuVanCell?.canChi || ''}) và Lưu Đại Vận năm ${activeChartData.viewingYear} đóng tại Cung ${luuDaiVanCell?.cung || ''} (${luuDaiVanCell?.canChi || ''}).
- **Sự chuyển dịch của Lưu Diệu năm mới**: Tác động của Lưu Thái Tuế, Lộc Tồn, Kình, Đà, Lưu Tứ Hóa...
- **3 Điểm khuyên răn vàng**: Hướng đi thiết thực.

- ### **15. TÌNH TRẠNG HIỆN QUẢN NĂM ${activeChartData.viewingYear} (${activeChartData.viewingYearName}) (ĐƯƠNG SỐ, CHA MẸ & ANH EM)**
Dự đoán chi tiết thực tế năm ${activeChartData.viewingYear} (${activeChartData.viewingYearName}) của từng người dựa vào các sao lưu động, Tiểu Vận năm ${activeChartData.viewingYear} và các hung tinh/cát tinh biến động:
  + **Đương số**: Tình trạng tinh thần, tai ách sức khỏe, tài lộc đang diễn ra.
  + **Cha Mẹ**: Sức khỏe, nạn ách, biến cố hoặc tình hình của phụ mẫu năm nay.
  + **Anh Chị Em**: Sức khỏe, gia đạo, biến cố hoặc tình hình của anh em ruột năm nay.

- ### **16. ĐÁNH GIÁ TỐT - XẤU TOÀN BỘ 12 CUNG TRONG NĂM ${activeChartData.viewingYear} (${activeChartData.viewingYearName}) & CÁCH HÓA GIẢI / GIẢM BỚT CÁI XẤU (DỄ HIỂU, THỰC TẾ)**
Đây là phần tổng kết cuối cùng CỰC KỲ QUAN TRỌNG. Bạn BẮT BUỘC phải rà soát đầy đủ **tất cả 12 cung** trong năm đang xem là **NĂM ${activeChartData.viewingYear} (${activeChartData.viewingYearName})** (bao gồm đủ 12 cung: **1. Mệnh, 2. Phụ Mẫu, 3. Phúc Đức, 4. Điền Trạch, 5. Quan Lộc, 6. Nô Bộc, 7. Thiên Di, 8. Tật Ách, 9. Tài Bạch, 10. Tử Tức, 11. Phu Thê, 12. Huynh Đệ** — không được bỏ sót bất kỳ cung nào).
Với **TỪNG CUNG trong 12 cung**, bạn phải trình bày rõ ràng, mạch lạc và thật dễ hiểu cho người đọc theo cấu trúc sau:
  1. **Đánh giá trạng thái trong năm ${activeChartData.viewingYear}**: Ghi rõ ngay đầu dòng cung đó năm nay là **[TỐT - CÁT LỢI]**, **[XẤU - CẦN ĐỀ PHÒNG]**, hay **[TRUNG BÌNH / TỐT XẤU ĐAN XEN]**.
  2. **Lý do VÌ SAO TỐT hoặc VÌ SAO XẤU (Giải thích thật dễ hiểu)**:
     - Chỉ rõ căn cứ từ các sao gốc tại cung đó kết hợp với các **Sao Lưu Niên năm ${activeChartData.viewingYear}** (Lưu Thái Tuế, Lưu Lộc Tồn, Lưu Kình Dương, Lưu Đà La, Lưu Tang Môn, Lưu Bạch Hổ, Lưu Thiên Khốc, Lưu Thiên Hư, Lưu Thiên Mã, Lưu Hóa Lộc, Lưu Hóa Quyền, Lưu Hóa Khoa, Lưu Hóa Kỵ) đóng trực tiếp hoặc hội chiếu từ Xung Chiếu / Tam Hợp, và đánh giá nếu cung đó trùng với Cung Đại Vận (${daiVanCell?.cung || ''}), Cung Tiểu Vận (${tieuVanCell?.cung || ''}) hoặc Lưu Đại Vận (${luuDaiVanCell?.cung || ''}) năm nay.
     - Diễn giải sang **ngôn ngữ đời sống bình dân, cực kỳ dễ hiểu**: nói rõ sự kết hợp sao đó tạo ra điều tốt gì (ví dụ: dễ có lộc bất ngờ, thăng tiến, quý nhân giúp đỡ, gia đạo có tin vui, mua sắm đất đai...) hoặc gây ra rủi ro/cái xấu gì trong năm ${activeChartData.viewingYear} (ví dụ: dễ hao hụt tiền bạc, bị tiểu nhân nói xấu, nóng nảy cãi vã với người phối ngẫu, cha mẹ hay bản thân dễ đau ốm bộ phận nào, đi lại cẩn thận va quệt hay giấy tờ rắc rối...).
  3. **Cách hóa giải hoặc giảm bớt cái xấu (BẮT BUỘC ghi rõ đối với mọi cung bị đánh giá là XẤU hoặc có điểm bất lợi trong năm ${activeChartData.viewingYear})**:
     - Hướng dẫn đương số **cần làm gì cụ thể, thiết thực trong năm ${activeChartData.viewingYear}** để hóa giải hoặc giảm nhẹ tối đa cái xấu tại cung đó (dựa trên nguyên lý "chủ động ứng tượng" và điều chỉnh hành vi thực tế, tuyệt đối không mê tín cúng bái: ví dụ cung Tài Bạch xấu do Lưu Hao/Kình/Đà thì chủ động mua sắm tài sản hữu ích, khám sức khỏe hoặc làm từ thiện đầu năm để ứng tượng xuất tiền chính đáng, không cho vay mượn bảo lãnh; cung Tật Ách/Phụ Mẫu có Lưu Bạch Hổ/Kình Dương/Tang Môn thì chủ động đi xét nghiệm máu, lấy cao răng, khám tổng quát định kỳ; cung Phu Thê/Quan Lộc có Lưu Kỵ/Khốc Hư thì nhẫn nhịn lời ăn tiếng nói, rà soát kỹ hợp đồng văn bản, dùng các cung đang TỐT trong năm nay làm điểm tựa để kéo lại cung XẤU).`
          }
        ];

        setTuviChat(prev => [
          ...prev,
          { role: 'user', text: "Luận giải lá số tử vi chi tiết [Chuyên sâu - Trọn vẹn]" },
          { role: 'model', text: "" }
        ]);
        setTuviQuestion('');
        setInterimTuviQuestion('');

        let continuousModelText = '';
        const invisibleApiHistory: any[] = [];

        for (let p = 0; p < phases.length; p++) {
          const phase = phases[p];
          setPhaseText(phase.phaseLabelText);

          invisibleApiHistory.push({ role: 'user', parts: [{ text: phase.prompt }] });

          const apiContents = invisibleApiHistory.map(msg => {
             // For API format, messages must have 'role' and 'parts'
             if (msg.role === 'user' || msg.role === 'model') {
                 if ('parts' in msg) return msg;
                 return { role: msg.role, parts: [{ text: msg.text }] };
             }
             return null;
          }).filter(Boolean);

          let retryCount = 0;
          const maxRetries = 2;
          let success = false;
          let fullResp = '';

          while (retryCount <= maxRetries && !success) {
            try {
              const aiInstance = getAI();
              const stream = await aiInstance.models.generateContentStream({
                model: getGeminiModel(),
                contents: apiContents as any[],
                config: {
                  systemInstruction: systemInstruction,
                  maxOutputTokens: 16384
                }
              });

              fullResp = '';
              let lastUpdate = Date.now();
              for await (const chunk of stream) {
                fullResp += chunk.text || '';
                const combinedText = continuousModelText + (continuousModelText && fullResp ? '\n\n' : '') + fullResp;
                
                if (Date.now() - lastUpdate > 100) { // Slight throttle for performance
                  setTuviChat(prev => {
                    const newChat = [...prev];
                    newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: combinedText };
                    return newChat;
                  });
                  lastUpdate = Date.now();
                }
              }

              if (fullResp.trim().length > 0) {
                success = true;
              } else {
                throw new Error("Phản hồi từ máy chủ AI bị rỗng.");
              }
            } catch (err: any) {
              console.warn(`Lỗi tại Phase ${phase.phaseIndex}, lần thử ${retryCount + 1}:`, err);
              retryCount++;
              if (retryCount <= maxRetries) {
                setPhaseText(`${phase.phaseLabelText} (Có lỗi xảy ra, đang tự động kết nối lại lần ${retryCount}/${maxRetries}...)`);
                await new Promise(resolve => setTimeout(resolve, retryCount * 1500));
              } else {
                // If all retries fail, end gracefully instead of throwing out previous progress
                const errorMsg = handleAIError(err);
                const gracefulErrStr = `\n\n⚠️ **[Luận giải phần tiếp theo bị tạm dừng do sự cố kết nối: ${errorMsg}. Bạn vẫn có thể tham khảo các phần luận giải hoàn chỉnh ở trên.]**`;
                continuousModelText += gracefulErrStr;
                setTuviChat(prev => {
                  const newChat = [...prev];
                  newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: continuousModelText };
                  return newChat;
                });
                setPhaseText('');
                setIsAnalyzing(false);
                return; // Gracefully terminate execution of handleAnalyze, preserving all state
              }
            }
          }

          // At the end of phase, append formally to continuous string and invisible history
          continuousModelText += (continuousModelText && fullResp ? '\n\n' : '') + fullResp;
          invisibleApiHistory.push({ role: 'model', parts: [{ text: fullResp }] });
          
          setTuviChat(prev => {
            const newChat = [...prev];
            newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: continuousModelText };
            return newChat;
          });

          // Small pacing delay
          if (p < phases.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 800));
          }
        }
        
        // Final UI Chat array is perfectly correct - 1 user query, 1 model response!
        setPhaseText('');
      } else {
        // Single focused question, image with question, or fast overview
        const hasImage = !!tuviImage;
        const trimmedQuestion = questionToUse.trim();
        const hasQuestion = !!trimmedQuestion;

        setPhaseText(hasImage ? "🔮 Đang quét ảnh & câu hỏi trong ảnh..." : "🔮 Đang luận giải lá số...");

        let userPrompt = "";
        let displayUserMsg = "";

        if (hasImage && !hasQuestion) {
          userPrompt = `Người dùng đã gửi lên một hình ảnh có chứa câu hỏi hoặc thắc mắc (chữ viết trong ảnh, ảnh chụp màn hình câu hỏi, ghi chú trên lá số, hoặc câu hỏi thảo luận).
YÊU CẦU BẮT BUỘC TỐI CAO:
1. ĐỌC KỸ CÂU HỎI TRONG ẢNH: Hãy nhận diện và đọc toàn bộ văn bản/chữ viết/câu hỏi có trong hình ảnh. Xác định rõ câu hỏi hoặc vấn đề người dùng đang muốn hỏi.
2. TRẢ LỜI ĐÚNG TRỌNG TÂM VÀ THẬT SÁT VỚI CÂU HỎI TRONG ẢNH:
   - Đi thẳng vào giải đáp câu hỏi trong ảnh dựa trên kiến thức Tử Vi Đẩu Số và các cung sao liên quan.
   - Luận giải có căn cứ rõ ràng, sắc bén, chỉ ra rõ tốt xấu, thời điểm (năm/tháng) và lời khuyên ứng xử phù hợp.
   - TUYỆT ĐỐI KHÔNG tự động luận giải tràn lan 12 cung nếu câu hỏi trong ảnh không yêu cầu.
   - TUYỆT ĐỐI KHÔNG trả lời chung chung mơ hồ hoặc lảng tránh câu hỏi trong ảnh.`;
          displayUserMsg = `[Hình ảnh kèm câu hỏi] Luận giải sát câu hỏi trong ảnh`;
        } else if (hasImage && hasQuestion) {
          userPrompt = `Câu hỏi của người dùng: "${trimmedQuestion}". Kèm theo hình ảnh người dùng đã tải lên (trong ảnh có thể chứa thêm câu hỏi, ghi chú, lá số hoặc dữ liệu chi tiết).
YÊU CẦU BẮT BUỘC TỐI CAO:
1. Đọc thật kỹ toàn bộ chữ viết, câu hỏi và ghi chú xuất hiện trong hình ảnh đính kèm, kết hợp cùng lời nhắn "${trimmedQuestion}".
2. TRẢ LỜI TRỰC DIỆN, BÁM THẬT SÁT VÀO CÂU HỎI TRONG ẢNH VÀ LỜI NHẮN CỦA NGƯỜI DÙNG.
3. TUYỆT ĐỐI KHÔNG tự động luận giải tràn lan 12 cung nếu câu hỏi không yêu cầu, KHÔNG nói lan man vòng vo.`;
          displayUserMsg = trimmedQuestion;
        } else if (hasQuestion) {
          userPrompt = trimmedQuestion;
          displayUserMsg = trimmedQuestion;
        } else {
          userPrompt = `Hãy luận đoán tóm tắt, bao quát siêu tốc TOÀN BỘ 12 CUNG trên lá số của tôi (Bắt buộc phải đi qua đủ 12 cung: Mệnh (${thanCuLabel} tại ${menhCell?.canChi || ''}), Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc, Thiên Di, Tật Ách, Tài Bạch, Tử Tức, Phu Thê, Huynh Đệ, cộng với mục Cung Thân: BẮT BUỘC ghi chính xác vị trí Thân là "${thanPositionDetail}", tuyệt đối không nhầm sang cung khác) và phân tích diễn biến năm ${activeChartData?.viewingYear || viewingYear} (${activeChartData?.viewingYearName || ''}, ${activeChartData?.isDongHan ? `Đồng Hạn ${activeChartData.viewingAge} tuổi tại Cung ${daiVanCell?.cung || ''}` : `Đại vận tại Cung ${daiVanCell?.cung || ''}`}, Tiểu vận tại Cung ${tieuVanCell?.cung || ''}, Lưu đại vận tại Cung ${luuDaiVanCell?.cung || ''}). ĐẶC BIỆT BẮT BUỘC THEO CHUẨN LẬP THÁI CỰC: Tại Cung Tử Tức phải luận rõ tính cách con cái (tổng quan & từng con: Con 1 = Tử Tức, Con 2 = Tài Bạch, Con 3 = Tật Ách) cùng sự tương tác 2 chiều giữa con cái và đương số; tại Cung Phụ Mẫu phải luận sâu về **Cha ruột** (Phụ Mẫu & Thái Dương) và **Mẹ ruột** (Huynh Đệ & Thái Âm) đủ ngoại hình, tính cách tốt–xấu, làm ăn/tài vận, tương tác 2 chiều với đương số & quan hệ Cha–Mẹ; tại Cung Phu Thê phải luận sâu 3 người ${spouseRole.toLowerCase()} chuẩn Lập Thái Cực (Người 1 = Phu Thê, Người 2 = Tử Tức, Người 3 = Tài Bạch — nêu đủ ngoại hình/thần thái, xuất thân/ngành nghề/cách quen, tính cách tốt–xấu, tiền bạc, cách yêu/xử lý mâu thuẫn & điểm khác nhau giữa 3 người), gia thế gốc ${spouseSide} (Phụ Mẫu = Điền Trạch của Phu Thê & Huynh Đệ), hồ sơ nhận diện chi tiết & tương tác 2 chiều giữa ${fatherInLawRole.toLowerCase()} (Huynh Đệ) & ${motherInLawRole.toLowerCase()} (Tử Tức) với đương số, và **tương tác giữa ${fatherInLawRole.toLowerCase()} và ${motherInLawRole.toLowerCase()} với nhau** (Huynh Đệ ↔ Tử Tức). ĐẶC BIỆT BẮT BUỘC lập riêng mục "### **PHÂN TÍCH CHUYÊN SÂU 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU**" (ngay trước phần đánh giá năm ${activeChartData?.viewingYear || viewingYear}) phân tích thật chi tiết cả 7 cặp: (1) Cha ruột ↔ Mẹ ruột, (2) Cha ruột ↔ Đương số, (3) Mẹ ruột ↔ Đương số, (4) Con cái ↔ Đương số (tách Con 1–2–3), (5) Người ${spouseRole.toLowerCase()} ↔ Đương số (Người 1 làm trục chính, so sánh Người 2–3), (6) Cha mẹ ${spouseRole.toLowerCase()} ↔ Đương số (tách ${fatherInLawRole} và ${motherInLawRole}), (7) ${fatherInLawRole} ↔ ${motherInLawRole} tương tác với nhau — kèm bảng tổng hợp 7 cặp. ĐẶC BIỆT Ở PHẦN CUỐI CÙNG CỦA BÀI LUẬN: Bắt buộc lập mục "### **ĐÁNH GIÁ TỐT - XẤU 12 CUNG TRONG NĂM ${activeChartData?.viewingYear || viewingYear} (${activeChartData?.viewingYearName || ''}) & CÁCH HÓA GIẢI**" để rà soát từng cung trong 12 cung xem trong năm ${activeChartData?.viewingYear || viewingYear} cung nào TỐT, cung nào XẤU, giải thích rõ lý do vì sao tốt, vì sao xấu một cách dễ hiểu nhất (dựa vào sao gốc kết hợp sao Lưu Niên và vận hạn năm ${activeChartData?.viewingYear || viewingYear}), và nếu cung nào XẤU thì chỉ rõ cần làm gì thực tế để hóa giải hoặc giảm bớt cái xấu.`;
          displayUserMsg = `Luận trọn vẹn 12 cung & hạn năm ${activeChartData?.viewingYear || viewingYear} [Siêu tốc]`;
        }
        
        const imageInfo = tuviImage ? { mimeType: tuviImage.mimeType, data: tuviImage.base64 } : null;
        const currentImagePreview = tuviImage?.previewUrl;
        const apiContents = sanitizeApiContents(tuviChat, userPrompt, imageInfo);

        setTuviChat(prev => [...prev, { role: 'user', text: displayUserMsg, image: currentImagePreview, imageInfo }, { role: 'model', text: '' }]);
        setTuviQuestion('');
        setInterimTuviQuestion('');
        setTuviImage(null);

        let finalSystemInstruction = systemInstruction;
        if (hasImage) {
          finalSystemInstruction += `\n\n══════════════════════════════════════════════════════════════
QUY TẮC ĐẶC BIỆT KHI CÓ HÌNH ẢNH (BẮT BUỘC TUÂN THỦ CAO NHẤT):
Người dùng đã tải lên hình ảnh có kèm câu hỏi trong đó (chữ viết tay, văn bản trong ảnh chụp màn hình, câu hỏi ghi chú trên lá số, câu hỏi trong tin nhắn hoặc nhóm trao đổi tử vi).

1. NHẬN DIỆN VÀ ĐỌC CHÍNH XÁC CÂU HỎI TRONG ẢNH (OCR & PHÂN TÍCH HÌNH ẢNH):
   - Bạn BẮT BUỘC phải đọc kỹ toàn bộ chữ viết, câu hỏi, ghi chú (kể cả chữ viết tay, chữ in hoa/thường, chữ gõ trong ảnh chụp màn hình, câu hỏi viết đè lên lá số, phần được khoanh tròn hay gạch chân).
   - Xác định chính xác câu hỏi cốt lõi mà người dùng đang muốn hỏi trong hình ảnh (ví dụ: hỏi về hạn kết hôn, tình duyên, đổi việc, công danh, thi cử, tài lộc, mua bán nhà đất, sức khỏe/tai ách, con cái, hoặc hỏi về một cung vị/bộ sao cụ thể...).
   - Nếu trong ảnh có cả hình ảnh lá số tử vi (các cung, can chi, các sao) đi kèm câu hỏi: hãy nhận diện các cung sao liên quan trên lá số trong ảnh để làm căn cứ giải đoán chính xác.

2. TRẢ LỜI TRỰC DIỆN, BÁM THẬT SÁT CÂU HỎI TRONG ẢNH:
   - BẮT BUỘC đi thẳng vào câu hỏi, trả lời rõ ràng, dứt khoát: kết quả thế nào, diễn biến ra sao, thời điểm nào (tháng nào/năm nào), thuận lợi và trở ngại gì, căn cứ vào những sao/cung vị nào, và đưa ra lời khuyên thực tế giúp đương số định hướng hành động.
   - TUYỆT ĐỐI KHÔNG tự ý luận giải tràn lan cả 12 cung lá số khi người dùng chỉ đặt câu hỏi cụ thể trong ảnh.
   - TUYỆT ĐỐI KHÔNG lảng tránh, không trả lời chung chung mơ hồ, không sao chép lý thuyết sách vở dông dài. Mọi lời luận giải phải bám sát tuyệt đối vào câu hỏi được đặt ra trong ảnh!
══════════════════════════════════════════════════════════════`;
        } else if (hasQuestion) {
          finalSystemInstruction += `\n\nQUY TẮC HOẠT ĐỘNG QUAN TRỌNG NHẤT:\nNgười dùng đang gửi câu hỏi cụ thể: "${trimmedQuestion}". Bạn hãy trả lời trực tiếp, chính xác, ĐÚNG TRỌNG TÂM câu hỏi này dựa trên các dữ liệu tử vi ở bên dưới. TUYỆT ĐỐI KHÔNG tự động luận giải cả lá số, luận giải 12 cung, không viết dài dòng hời hợt hoặc lan man những nội dung người dùng không hỏi. Không giả định người dùng muốn nhận lại bài luận giải đầy đủ của cả lá số. Chỉ tập trung trả lời đúng thắc mắc được đặt ra.`;
        } else {
          finalSystemInstruction += `\n\nQUY TẮC SIÊU TỐC 12 CUNG:\nBạn BẮT BUỘC phải luận giải ĐẦY ĐỦ mặt tốt và xấu của toàn bộ 12 CUNG (không được phép bỏ quên cung nào). Do yêu cầu siêu tốc, mỗi cung nên súc tích nhưng phải đủ sâu sắc để thấy được bản chất. Tại Cung Phụ Mẫu (ưu tiên viết kỹ dù ở chế độ Siêu Tốc), BẮT BUỘC khắc họa rõ **Cha ruột** (Phụ Mẫu & Thái Dương) và **Mẹ ruột** (Huynh Đệ & Thái Âm) về ngoại hình/tác phong, tính cách hai mặt tốt–xấu, làm ăn/tài vận, tương tác 2 chiều với đương số (Phi Hóa Mệnh ↔ Phụ Mẫu/Huynh Đệ) và mối quan hệ Cha–Mẹ; nếu Phụ Mẫu hoặc Huynh Đệ có dấu hiệu hình khắc/nguy cơ mất sớm trên lá số, BẮT BUỘC nêu rõ cả những trường hợp thực tế KHÔNG xảy ra mất sớm giống lá số (như sống xa nhau từ sớm, khắc khẩu, cha mẹ ly hôn/bán khoán, ứng vào phẫu thuật/bệnh mãn tính/hao tài, nghề nghiệp Hình-Sát, hoặc có sao cứu giải). Tại Cung Tử Tức, BẮT BUỘC luận rõ tính cách con cái theo chuẩn Lập Thái Cực (Con thứ 1 = Tử Tức, Con thứ 2 = Tài Bạch, Con thứ 3 = Tật Ách — ghi rõ chỉ đối chiếu theo số con thực tế) và sự tương tác 2 chiều giữa con cái với đương số (cách đương số đối xử/nuôi dạy con, con có hiếu thuận gắn bó, giúp ích hậu vận hay khắc khẩu/xa cách/khiến đương số lo toan). Tại Cung Phu Thê (ưu tiên viết kỹ dù ở chế độ Siêu Tốc), BẮT BUỘC luận đúng chuẩn Lập Thái Cực: 3 mẫu hình người ${spouseRole.toLowerCase()} (Người 1 = Phu Thê, Người 2 = Tử Tức, Người 3 = Tài Bạch — ghi chú không bắt buộc cưới 3 lần, khi xét tái hôn thực tế cần đối chiếu thêm Cung Phu Thê gốc + Phúc Đức + Đại Vận/Lưu Niên) nêu đủ ngoại hình/thần thái/giọng nói, xuất thân/thứ bậc/ngành nghề/cách gặp, tính cách tốt–xấu/thói quen sống, quan điểm tiền bạc, cách yêu/xử lý mâu thuẫn & điểm khác nhau giữa 3 người; gia thế gốc ${spouseSide} (Phụ Mẫu = Điền Trạch của Phu Thê & Huynh Đệ); hồ sơ chi tiết (ngoại hình/tác phong/nếp sống, tính cách hai mặt tốt–xấu, tư duy tiền bạc & kỳ vọng, tương tác 2 chiều, ở chung/ở riêng qua Điền Trạch và cách ứng xử) cho cả ${fatherInLawRole} (Huynh Đệ) và ${motherInLawRole} (Tử Tức); và **tương tác giữa ${fatherInLawRole} với ${motherInLawRole}** (Huynh Đệ ↔ Tử Tức), dựa trên dữ liệu Phi Hóa Lục Thân. Đặc biệt, VỚI MỖI CUNG VỊ, bạn phải có kết luận tổng quát "👉 **TỔNG KẾT CUNG...**" với lời nhận xét thật sự sâu sắc và thấu hiểu.\n- BẮT BUỘC NGAY TRƯỚC PHẦN ĐÁNH GIÁ NĂM ${activeChartData?.viewingYear || viewingYear}: Phải lập mục riêng "### **PHÂN TÍCH CHUYÊN SÂU 7 MỐI TƯƠNG TÁC LỤC THÂN HAI CHIỀU**" (ưu tiên viết RẤT CHI TIẾT dù ở chế độ Siêu Tốc, căn cứ mục [A]–[E]), đi qua đủ 7 cặp: (1) **Cha ruột ↔ Mẹ ruột**, (2) **Cha ruột ↔ Đương số**, (3) **Mẹ ruột ↔ Đương số**, (4) **Con cái ↔ Đương số** (tách Con 1–2–3), (5) **Người ${spouseRole} ↔ Đương số** (Người 1 làm trục chính, so sánh Người 2–3), (6) **Cha mẹ ${spouseRole} ↔ Đương số** (tách ${fatherInLawRole} và ${motherInLawRole} + ở chung/ở riêng), (7) **${fatherInLawRole} ↔ ${motherInLawRole} tương tác với nhau** — mỗi cặp nêu rõ **Chiều A → B**, **Chiều B → A**, Ngũ Hành sinh–khắc, điểm hợp/bổ trợ, xung đột ngầm ngoài đời, tác động dây chuyền và cách ứng xử thực tế, rồi chốt bằng **Bảng tổng hợp 7 cặp tương tác Lục Thân**.\n- BẮT BUỘC Ở PHẦN CUỐI BÀI LUẬN: Phải có mục "### **ĐÁNH GIÁ TỐT - XẤU 12 CUNG TRONG NĂM ${activeChartData?.viewingYear || viewingYear} (${activeChartData?.viewingYearName || ''}) & CÁCH HÓA GIẢI / GIẢM BỚT CÁI XẤU**", đi qua đủ 12 cung trong năm ${activeChartData?.viewingYear || viewingYear} để chỉ rõ: (1) Cung đó năm nay TỐT hay XẤU (hay Tốt xấu đan xen), (2) Lý do VÌ SAO TỐT, VÌ SAO XẤU được giải thích thật dễ hiểu dựa trên sao gốc + các sao Lưu Niên năm ${activeChartData?.viewingYear || viewingYear} + Tiểu vận/Lưu đại vận, và (3) Với mỗi cung XẤU hoặc có rủi ro, chỉ rõ CẦN LÀM GÌ thực tế để hóa giải hoặc giảm bớt cái xấu.`;
        }

        let retryCount = 0;
        const maxRetries = 2;
        let success = false;
        let fullResp = '';

        while (retryCount <= maxRetries && !success) {
          try {
            const aiInstance = getAI();
            const stream = await aiInstance.models.generateContentStream({
              model: getGeminiModel(),
              contents: apiContents,
              config: {
                systemInstruction: finalSystemInstruction,
                maxOutputTokens: 16384
              }
            });

            fullResp = '';
            let lastUpdate = Date.now();
            for await (const chunk of stream) {
              fullResp += chunk.text || '';
              if (Date.now() - lastUpdate > 50) {
                setTuviChat(prev => {
                  if (prev.length === 0) return prev;
                  const newChat = [...prev];
                  newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: fullResp };
                  return newChat;
                });
                lastUpdate = Date.now();
              }
            }
            if (fullResp.trim().length > 0) {
              success = true;
            } else {
              throw new Error("Phản hồi từ máy chủ AI bị rỗng.");
            }
          } catch (err: any) {
            console.warn(`Lỗi khi luận giải nhanh, lần thử ${retryCount + 1}:`, err);
            retryCount++;
            if (retryCount <= maxRetries) {
              setPhaseText(`🔮 Đang thử lại lần ${retryCount}/${maxRetries} do sự cố kết nối...`);
              await new Promise(resolve => setTimeout(resolve, retryCount * 1500));
            } else {
              throw err; // Re-throw to be handled by the outer catch block
            }
          }
        }
        
        // Auto-continuation if response was cut off mid-way (luôn kèm câu hỏi hiện tại và fullResp đã sinh)
        let autoRetryCount = 0;
        while (isTruncatedText(fullResp) && autoRetryCount < 3) {
          autoRetryCount++;
          setPhaseText(`🔮 Đang tự động viết tiếp phần chưa hết (Lần ${autoRetryCount}/3)...`);
          const snippet = fullResp.slice(-250);
          const continuationPrompt = `[YÊU CẦU TỰ ĐỘNG NỐI TIẾP]: Đoạn luận giải Tử Vi của bạn vừa bị ngắt dở ở: "...${snippet}". Hãy BẮT ĐẦU VIẾT NỐI TIẾP NGAY LẬP TỨC từ vị trí dừng dở dang này để hoàn thành trọn vẹn câu trả lời, tuyệt đối không lặp lại bất kỳ câu chữ nào đã xuất hiện trước đó, không chào hỏi lại.`;

          const updatedHistoryForCont = [
            ...tuviChat,
            { role: 'user' as const, text: userPrompt, imageInfo },
            { role: 'model' as const, text: fullResp },
          ];
          const continuationApiContents = sanitizeApiContents(updatedHistoryForCont, continuationPrompt, null);
          try {
            const aiInstance = getAI();
            const contStream = await aiInstance.models.generateContentStream({
              model: getGeminiModel(),
              contents: continuationApiContents,
              config: {
                systemInstruction: finalSystemInstruction,
                maxOutputTokens: 16384
              }
            });

            let contResp = '';
            let lastContUpdate = Date.now();
            for await (const chunk of contStream) {
              contResp += chunk.text || '';
              const combined = fullResp + (fullResp.endsWith('\n') ? '' : ' ') + contResp;
              if (Date.now() - lastContUpdate > 50) {
                setTuviChat(prev => {
                  if (prev.length === 0) return prev;
                  const newChat = [...prev];
                  newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: combined };
                  return newChat;
                });
                lastContUpdate = Date.now();
              }
            }
            if (contResp.trim().length > 0) {
              fullResp += (fullResp.endsWith('\n') ? '' : ' ') + contResp;
            } else {
              break;
            }
          } catch (contErr) {
            console.warn("Lỗi tự động viết tiếp:", contErr);
            break;
          }
        }

        setTuviChat(prev => {
          if (prev.length === 0) return prev;
          const newChat = [...prev];
          newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: fullResp };
          return newChat;
        });

        setPhaseText('');
      }
    } catch (error: any) {
      if (error?.message !== "API_KEY_MISSING") {
        console.error(error);
      }
      const errorMsg = handleAIError(error);
      if (errorMsg.toLowerCase().includes("api key") || errorMsg.toLowerCase().includes("quota") || error?.message === 'API_KEY_MISSING') {
        if (onRequireApiKey) onRequireApiKey();
      }
        setTuviChat(prev => {
          if (prev.length === 0) return prev;
          const newChat = [...prev];
          newChat[newChat.length - 1] = { ...newChat[newChat.length - 1], text: errorMsg };
          return newChat;
        });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const switchToSolar = () => {
    if (activeInput === 'solar') return;
    try {
      const ly = parseInt(lYear, 10);
      const lm = parseInt(lMonth, 10);
      const ld = parseInt(lDay, 10);
      if (ly && lm && ld) {
        const converted = lunarToSolarVN(ly, lm, ld, lIsLeap);
        setYear(String(converted.solarYear));
        setMonth(String(converted.solarMonth));
        setDay(String(converted.solarDay));
      }
    } catch (e) {
      console.warn("Could not convert Lunar to Solar", e);
    }
    setActiveInput('solar');
  };

  const switchToLunar = () => {
    if (activeInput === 'lunar') return;
    try {
      const sy = parseInt(year, 10);
      const sm = parseInt(month, 10);
      const sd = parseInt(day, 10);
      if (sy && sm && sd) {
        const converted = solarToLunarVN(sy, sm, sd);
        setLYear(String(converted.lunarYear));
        setLMonth(String(converted.lunarMonth));
        setLDay(String(converted.lunarDay));
        setLIsLeap(converted.isLeapMonth);
      }
    } catch (e) {
      console.warn("Could not convert Solar to Lunar", e);
    }
    setActiveInput('lunar');
  };

  const handleGenerate = () => {
    try {
      if (hourStr.trim() === '' || isNaN(parseInt(hourStr, 10))) {
        showToast('Vui lòng nhập giờ sinh (0 - 23).', 'error');
        return;
      }
      const hour = parseInt(hourStr, 10);
      if (hour < 0 || hour > 23) {
        showToast('Giờ sinh phải nằm trong khoảng từ 0 đến 23.', 'error');
        return;
      }
      const vy = parseInt(viewingYear, 10) || new Date().getFullYear();

      let data;
      if (activeInput === 'lunar') {
        const ly = parseInt(lYear, 10);
        const lm = parseInt(lMonth, 10);
        const ld = parseInt(lDay, 10);
        
        if (!ly || !lm || !ld || isNaN(ly) || isNaN(lm) || isNaN(ld)) {
          showToast('Vui lòng nhập đầy đủ ngày, tháng, năm Âm Lịch hợp lệ.', 'error');
          return;
        }

        data = calculateTuVi({
          year: ly,
          month: lm,
          day: ld,
          hour,
          gender,
          isLunar: true,
          isLeapMonth: lIsLeap,
          viewingYear: vy
        });

        // Also sync solar inputs theo lịch Việt Nam (UTC+7)
        const converted = lunarToSolarVN(ly, lm, ld, lIsLeap);
        setYear(String(converted.solarYear));
        setMonth(String(converted.solarMonth));
        setDay(String(converted.solarDay));
      } else {
        const sy = parseInt(year, 10);
        const sm = parseInt(month, 10);
        const sd = parseInt(day, 10);

        if (!sy || !sm || !sd || isNaN(sy) || isNaN(sm) || isNaN(sd)) {
          showToast('Vui lòng nhập đầy đủ ngày, tháng, năm Dương Lịch hợp lệ.', 'error');
          return;
        }

        data = calculateTuVi({
          year: sy,
          month: sm,
          day: sd,
          hour,
          gender,
          isLunar: false,
          viewingYear: vy
        });

        // Also sync lunar inputs theo lịch Việt Nam (UTC+7)
        const converted = solarToLunarVN(sy, sm, sd);
        setLYear(String(converted.lunarYear));
        setLMonth(String(converted.lunarMonth));
        setLDay(String(converted.lunarDay));
        setLIsLeap(converted.isLeapMonth);
      }

      // If birth chart identity or viewing year changed, clear old AI chat so old context doesn't mix with the new chart
      if (
        chartData &&
        (chartData.solarDate !== data.solarDate ||
          chartData.lunarDate !== data.lunarDate ||
          chartData.hourIndex !== data.hourIndex ||
          chartData.isLateRatHour !== data.isLateRatHour ||
          chartData.isLeapMonth !== data.isLeapMonth ||
          chartData.gender !== data.gender ||
          chartData.viewingYear !== data.viewingYear)
      ) {
        setTuviChat([]);
      }

      setChartData(data);
    } catch (e) {
      console.error(e);
      showToast('Vui lòng nhập ngày tháng năm sinh hợp lệ.', 'error');
    }
  };

  const handleSave = () => {
    if (!chartName.trim()) {
      showToast('Vui lòng nhập tên/ghi chú cho lá số để lưu.', 'error');
      return;
    }
    let saveDay = parseInt(day, 10);
    let saveMonth = parseInt(month, 10);
    let saveYear = parseInt(year, 10);

    if (activeInput === 'lunar') {
      try {
        const ly = parseInt(lYear, 10);
        const lm = parseInt(lMonth, 10);
        const ld = parseInt(lDay, 10);
        if (ly && lm && ld) {
          const converted = lunarToSolarVN(ly, lm, ld, lIsLeap);
          saveDay = converted.solarDay;
          saveMonth = converted.solarMonth;
          saveYear = converted.solarYear;
          setDay(String(saveDay));
          setMonth(String(saveMonth));
          setYear(String(saveYear));
        } else {
          saveDay = NaN;
          saveMonth = NaN;
          saveYear = NaN;
        }
      } catch (_) {}
    }

    if (!saveDay || !saveMonth || !saveYear) {
      showToast('Vui lòng nhập ngày tháng năm sinh trước khi lưu lá số.', 'error');
      return;
    }

    const newChart: SavedChart = {
      id: Date.now().toString(),
      name: chartName.trim(),
      day: saveDay,
      month: saveMonth,
      year: saveYear,
      hourStr: hourStr || '0',
      gender,
      viewingYear: parseInt(viewingYear, 10) || new Date().getFullYear()
    };
    saveCharts([...savedCharts, newChart]);
    showToast('Đã lưu lá số thành công!', 'success');
  };

  const loadChart = (chart: SavedChart) => {
    let targetDay = chart.day;
    let targetMonth = chart.month;
    let targetYear = chart.year;

    if ((!targetDay || !targetMonth || !targetYear) && chart.solarDate) {
      const parts = chart.solarDate.split('-');
      if (parts.length === 3) {
        targetYear = parseInt(parts[0], 10);
        targetMonth = parseInt(parts[1], 10);
        targetDay = parseInt(parts[2], 10);
      }
    }

    const targetHourStr = chart.hourStr ?? '0';
    const targetHour = parseInt(targetHourStr, 10) || 0;
    const targetGender = chart.gender || 'M';
    const targetViewingYear = chart.viewingYear || parseInt(viewingYear, 10) || new Date().getFullYear();

    if (targetDay && targetMonth && targetYear) {
      setDay(String(targetDay));
      setMonth(String(targetMonth));
      setYear(String(targetYear));
      try {
        const converted = solarToLunarVN(targetYear, targetMonth, targetDay);
        setLYear(String(converted.lunarYear));
        setLMonth(String(converted.lunarMonth));
        setLDay(String(converted.lunarDay));
        setLIsLeap(converted.isLeapMonth);
      } catch (_) {}
    }
    
    setActiveInput('solar');
    setHourStr(targetHourStr);
    setGender(targetGender);
    setChartName(chart.name);
    setViewingYear(String(targetViewingYear));
    setShowSavedList(false);

    if (targetDay && targetMonth && targetYear) {
      try {
        const data = calculateTuVi({
          year: targetYear,
          month: targetMonth,
          day: targetDay,
          hour: targetHour,
          gender: targetGender,
          isLunar: false,
          viewingYear: targetViewingYear,
        });
        setTuviChat([]);
        setChartData(data);
      } catch (err) {
        console.error("Failed to calculate loaded chart:", err);
      }
    }
  };

  const deleteChart = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newList = savedCharts.filter(c => c.id !== id);
    saveCharts(newList);
    showToast('Đã xóa lá số.', 'info');
  };

  const renderGrid = () => {
    if (!chartData) return null;
    const { cells, menh, cuc, lunarInfo, lunarYearName } = chartData;

    const getCell = (idx: number) => {
      const cell = cells[idx];
      return (
        <TuViCell 
          key={idx} 
          index={idx} 
          label={cell.cung} 
          isThan={cell.isThan} 
          zodiac={ZODIACS[idx]} 
          canChi={cell.canChi}
          daiHan={cell.daiHan}
          tieuHanChi={cell.tieuHanChi}
          nguyetHan={cell.nguyetHan}
          luuDaiHanAges={cell.luuDaiHanAges}
          viewingAge={chartData.viewingAge}
          trangSinh={cell.trangSinh}
          chinhTinh={cell.chinhTinh} 
          phuTinh={cell.phuTinh} 
          tuanTriet={cell.tuanTriet} 
          options={{
             showPhuTinh,
             showThienHinh,
             showLuuTieuVan,
             showLuuNienKhac,
             showCungTieuVan,
             showLuuTuHoa,
             showLuuDaiVan,
             showCungDaiVan
          }}
          isCungDaiVan={chartData.cungDaiVanIndex === idx}
          isCungTieuVan={chartData.cungTieuVanIndex === idx}
          isLuuDaiVan={chartData.luuDaiVanIndex === idx}
        />
      );
    };

    const genderStr = gender === 'M' ? 'Nam' : 'Nữ';

    return (
      <div style={{ width: '800px', height: '1100px' }} className="bg-amber-50/50 p-2 sm:p-4 rounded-xl shadow-lg border border-amber-200/60">
        <div 
          style={{ gridTemplateRows: 'repeat(4, 25%)', minHeight: '1100px' }}
          className="grid grid-cols-4 grid-rows-4 gap-px bg-slate-400/50 border-[1.5px] border-slate-400/80 p-px rounded-sm shadow-[inset_0_0_30px_rgba(0,0,0,0.05)] w-full h-full text-clip overflow-hidden"
        >
          {getCell(5)} {getCell(6)} {getCell(7)} {getCell(8)}
          
          {getCell(4)} 
          
          <div className="col-span-2 row-span-2 bg-[url('https://www.transparenttextures.com/patterns/rice-paper-2.png')] bg-amber-50/90 flex flex-col p-2 sm:px-8 sm:py-10 items-center justify-center sm:justify-start text-center relative border border-amber-200/50 m-[1px] overflow-hidden">
            {/* Decorative corners */}
            <div className="absolute top-2 left-2 sm:top-4 sm:left-4 w-4 h-4 sm:w-8 sm:h-8 border-t-2 border-l-2 border-amber-600/30 rounded-tl-lg"></div>
            <div className="absolute top-2 right-2 sm:top-4 sm:right-4 w-4 h-4 sm:w-8 sm:h-8 border-t-2 border-r-2 border-amber-600/30 rounded-tr-lg"></div>
            <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 w-4 h-4 sm:w-8 sm:h-8 border-b-2 border-l-2 border-amber-600/30 rounded-bl-lg"></div>
            <div className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4 w-4 h-4 sm:w-8 sm:h-8 border-b-2 border-r-2 border-amber-600/30 rounded-br-lg"></div>

            <div className="w-full flex flex-col items-center border-b border-amber-600/20 pb-2 mb-2 mt-1">
               <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-rose-800 tracking-widest uppercase font-serif drop-shadow-sm whitespace-nowrap">Tử Vi Đẩu Số</h1>
               <div className="flex items-center gap-2 mt-1">
                 <span className="text-[11px] sm:text-[14px] font-black text-amber-900 uppercase">{chartName || 'LÁ SỐ TỬ VI'}</span>
                 <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold border border-rose-200">{chartData.amDuongNamNu || (gender === 'M' ? 'Nam Mệnh' : 'Nữ Mệnh')}</span>
               </div>
            </div>

            <div className="flex flex-col gap-y-1.5 text-[12px] sm:text-[15px] font-serif w-full px-2 sm:px-4 max-w-md mx-auto flex-1 justify-center">
              <div className="flex items-center justify-between border-b border-dashed border-amber-600/20 pb-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Dương Lịch</span>
                <span className="font-bold text-slate-800 text-[13px] sm:text-[16px]"><span className="font-sans font-black">{chartData.solarDate || chartData.solarStr}</span> • <span className="text-amber-800">{chartData.gioSinh || `${chartData.hourNum ?? hourStr}h`}</span></span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-amber-600/20 pb-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Âm Lịch</span>
                <span className="font-bold text-amber-900 text-[13px] sm:text-[16px]">{chartData.lunarDate || chartData.lunarInfo} ({chartData.lunarYearName})</span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-amber-600/20 pb-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Bản Mệnh</span>
                <span className="font-black text-rose-700 text-[13px] sm:text-[16px] uppercase">{chartData.banMenh || chartData.menh}</span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-amber-600/20 pb-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Cục Khí</span>
                <span className="font-black text-amber-900 text-[13px] sm:text-[16px] uppercase">{chartData.cuc}</span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-amber-600/20 pb-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Mệnh / Thân</span>
                <span className="font-bold text-indigo-900 text-[12px] sm:text-[15px]">{chartData.cungMenh || chartData.menh} • {chartData.thanCuStr || chartData.cungThan || ''}</span>
              </div>
              <div className="flex items-center justify-between border-b border-dashed border-amber-600/20 pb-1">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Chủ Mệnh / Thân</span>
                <span className="font-bold text-blue-900 text-[12px] sm:text-[15px]">M: {chartData.chuMenh} | T: {chartData.chuThan}</span>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] sm:text-[13px]">Năm Xem</span>
                <span className="font-black text-rose-800 text-[13px] sm:text-[17px] uppercase"><span className="font-sans font-bold">{chartData.viewingYear}</span> ({chartData.viewingYearName}) - <span className="text-red-600 font-bold">{chartData.viewingAge} Tuổi</span></span>
              </div>
            </div>
            
            <div className="hidden sm:block mt-auto mb-2 text-xs text-amber-700/60 italic font-serif">
               Biện chứng ngũ hành sinh khắc - Cổ học phương Đông
            </div>
          </div>

          {getCell(9)}
          
          {getCell(3)} 
          {getCell(10)}
          
          {getCell(2)} {getCell(1)} {getCell(0)} {getCell(11)}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center justify-start gap-4 relative">
      {toastMsg && (
        <div
          className={`fixed top-14 left-1/2 -translate-x-1/2 z-[200] px-4 py-2.5 rounded-xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
            toastMsg.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : toastMsg.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-700'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <span>{toastMsg.text}</span>
          <button onClick={() => setToastMsg(null)} className="ml-1 opacity-80 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="w-full max-w-6xl flex flex-col gap-4 z-10 px-2 lg:px-0">
        <div className="bg-white p-2 md:p-3 rounded-xl shadow-md border border-slate-200/60 flex flex-col gap-1.5 transition-all">
          
           <div className="flex flex-col gap-1 w-full">
             <div className="flex flex-wrap items-center justify-between gap-1 px-1">
                <div className="flex items-center gap-1.5">
                   <div className="w-6 h-6 md:w-7 md:h-7 bg-gradient-to-br from-amber-100 to-amber-50 rounded-full flex items-center justify-center shadow-inner border border-amber-200/50">
                      <Calendar className="w-3 h-3 md:w-3.5 md:h-3.5 text-amber-600 drop-shadow-sm" />
                   </div>
                   <h2 className="text-xs md:text-sm font-black text-slate-800 uppercase tracking-widest font-serif whitespace-nowrap leading-none">Lấy Lá Số</h2>
                </div>
                
                <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 h-[24px]">
                   <button
                       onClick={switchToSolar}
                       className={`px-2 flex items-center justify-center rounded text-[8px] font-bold transition-all uppercase ${activeInput === 'solar' ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                   >
                       DƯƠNG LỊCH
                   </button>
                   <button
                       onClick={switchToLunar}
                       className={`px-2 flex items-center justify-center rounded text-[8px] font-bold transition-all uppercase ${activeInput === 'lunar' ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                   >
                       ÂM LỊCH
                   </button>
                </div>
             </div>

              <div className="grid grid-cols-4 md:grid-cols-8 gap-1 bg-slate-50 p-1 rounded-lg border border-slate-100/80 shadow-inner">
                {activeInput === 'solar' ? (
                  <>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-center truncate">NGÀY</span>
                       <FastInput type="number" min="1" max="31" placeholder="Ngày" value={day} onChange={(e: any) => setDay(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-mono font-bold text-slate-800 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-center truncate">THÁNG</span>
                       <FastInput type="number" min="1" max="12" placeholder="Tháng" value={month} onChange={(e: any) => setMonth(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-mono font-bold text-slate-800 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-center truncate">NĂM</span>
                       <FastInput type="number" min="1900" max="2100" placeholder="Năm" value={year} onChange={(e: any) => setYear(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-mono font-bold text-slate-800 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-amber-500/80 uppercase tracking-widest text-center truncate">GIỜ</span>
                       <FastInput type="number" min="0" max="23" placeholder="0-23" value={hourStr} onChange={(e: any) => setHourStr(e.target.value)} className="w-full px-1 py-1 rounded-md border border-amber-200 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-amber-50 text-amber-800 font-mono font-bold text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-slate-500/80 uppercase tracking-widest text-center truncate">NGÀY(AL)</span>
                       <FastInput type="number" min="1" max="30" placeholder="Ngày" value={lDay} onChange={(e: any) => setLDay(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white font-mono font-bold text-slate-700 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <div className="flex items-center justify-center gap-0.5 leading-none">
                         <span className="text-[8px] font-bold text-slate-500/80 uppercase tracking-widest truncate">THÁNG(AL)</span>
                         <input type="checkbox" id="leap-check" checked={lIsLeap} onChange={e => setLIsLeap(e.target.checked)} className="w-2.5 h-2.5" title="Tháng nhuận?" />
                       </div>
                       <FastInput type="number" min="1" max="12" placeholder="Tháng" value={lMonth} onChange={(e: any) => setLMonth(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white font-mono font-bold text-slate-700 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-slate-500/80 uppercase tracking-widest text-center truncate">NĂM(AL)</span>
                       <FastInput type="number" min="1900" max="2100" placeholder="Năm" value={lYear} onChange={(e: any) => setLYear(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white font-mono font-bold text-slate-700 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                    <label className="flex flex-col w-full relative col-span-1 md:col-span-1">
                       <span className="text-[8px] font-bold text-slate-500/80 uppercase tracking-widest text-center truncate">GIỜ</span>
                       <FastInput type="number" min="0" max="23" placeholder="0-23" value={hourStr} onChange={(e: any) => setHourStr(e.target.value)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white font-mono font-bold text-slate-700 text-center text-[15px] md:text-sm shadow-sm" />
                    </label>
                  </>
                )}

                <label className="flex flex-col w-full col-span-2 md:col-span-1">
                   <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-center">GIỚI TÍNH</span>
                   <select value={gender} onChange={e => setGender(e.target.value as any)} className="w-full px-1 py-1 rounded-md border border-slate-200/80 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-bold text-slate-700 text-[15px] md:text-sm shadow-sm text-center">
                      <option value="M">Nam</option>
                      <option value="F">Nữ</option>
                   </select>
                </label>
                <label className="flex flex-col w-full col-span-2 md:col-span-1 relative">
                   <span className="text-[8px] font-bold text-amber-600 uppercase tracking-widest text-center">NĂM XEM</span>
                   <input type="number" min="1900" max="2100" value={viewingYear} onChange={e => setViewingYear(e.target.value)} className="w-full px-1 py-1 rounded-md border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-bold text-amber-700 text-center text-[15px] md:text-sm shadow-sm" />
                </label>
                <div className="col-span-4 md:col-span-2 flex flex-col justify-end mt-1 md:mt-0">
                   <input type="text" placeholder="Tên lá số / Ghi chú để lưu..." value={chartName} onChange={e => setChartName(e.target.value)} className="w-full px-2 py-1 rounded-md border border-slate-200/80 focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-medium text-slate-700 text-[15px] md:text-sm shadow-sm" />
                </div>
             </div>
              
             <div className="flex gap-2 w-full justify-between items-center bg-slate-50 border-t border-slate-100 p-1 rounded-b-xl">
               <div className="flex gap-1">
                 <button 
                    onClick={() => setShowSettings(!showSettings)} 
                    title="Tuỳ chọn hiển thị"
                    className={`p-1 px-2 rounded transition-all shadow-sm flex items-center justify-center border ${showSettings ? 'bg-slate-200 text-slate-800 border-slate-300' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                 >
                   <Settings className="w-3.5 h-3.5" />
                 </button>
                 <button 
                    onClick={() => setShowSavedList(!showSavedList)}
                    className={`p-1 px-2 rounded transition-all shadow-sm flex items-center justify-center border ${showSavedList ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                 >
                    {showSavedList ? <X className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
                 </button>
               </div>

               <div className="flex gap-1 flex-1 justify-end h-[24px]">
                 <button onClick={handleSave} title="Lưu lá số" className="px-2 bg-slate-800 text-white rounded hover:bg-slate-900 transition-colors flex items-center justify-center shadow-sm">
                   <Save className="w-3.5 h-3.5" />
                 </button>
                 <button 
                    onClick={handleGenerate}
                    className="flex-1 max-w-[120px] md:max-w-[160px] px-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black rounded shadow-sm active:scale-[0.98] uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 border border-amber-600"
                 >
                    <Compass className="w-3 h-3 drop-shadow-sm" /> AN SAO
                 </button>
               </div>
             </div>
          </div>

          {showSettings && (
             <div className="mt-1 pt-3 border-t border-slate-100/60 grid grid-cols-2 md:grid-cols-4 gap-y-3 gap-x-4 text-[11px] md:text-xs font-semibold bg-slate-50/50 p-3 rounded-lg border border-slate-100/50">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showThienHinh ? 'bg-amber-600 border-amber-600' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showThienHinh && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap">Thiên Hình</span>
                  <input type="checkbox" className="hidden" checked={showThienHinh} onChange={e => setShowThienHinh(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showPhuTinh ? 'bg-amber-600 border-amber-600' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showPhuTinh && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap">Các phụ tinh</span>
                  <input type="checkbox" className="hidden" checked={showPhuTinh} onChange={e => setShowPhuTinh(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showLuuTieuVan ? 'bg-indigo-500 border-indigo-500' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showLuuTieuVan && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap overflow-hidden text-ellipsis inline-block w-full">Lưu Lộc/Kình/Đà (Lưu niên)</span>
                  <input type="checkbox" className="hidden" checked={showLuuTieuVan} onChange={e => setShowLuuTieuVan(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showLuuTuHoa ? 'bg-indigo-500 border-indigo-500' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showLuuTuHoa && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap overflow-hidden text-ellipsis inline-block w-full">Lưu Tứ Hóa (Lưu niên)</span>
                  <input type="checkbox" className="hidden" checked={showLuuTuHoa} onChange={e => setShowLuuTuHoa(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showLuuNienKhac ? 'bg-indigo-500 border-indigo-500' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showLuuNienKhac && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap overflow-hidden text-ellipsis inline-block w-full">Lưu niên tinh khác</span>
                  <input type="checkbox" className="hidden" checked={showLuuNienKhac} onChange={e => setShowLuuNienKhac(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showLuuDaiVan ? 'bg-indigo-500 border-indigo-500' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showLuuDaiVan && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap">Lưu đại vận</span>
                  <input type="checkbox" className="hidden" checked={showLuuDaiVan} onChange={e => setShowLuuDaiVan(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showCungTieuVan ? 'bg-indigo-500 border-indigo-500' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showCungTieuVan && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap">Cung tiểu vận</span>
                  <input type="checkbox" className="hidden" checked={showCungTieuVan} onChange={e => setShowCungTieuVan(e.target.checked)} />
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 md:w-4 md:h-4 rounded-[4px] flex items-center justify-center border transition-colors ${showCungDaiVan ? 'bg-rose-500 border-rose-500' : 'bg-white border-slate-300 group-hover:border-slate-400'}`}>
                    {showCungDaiVan && <span className="text-white text-[8px] md:text-[10px] font-bold">✓</span>}
                  </div>
                  <span className="text-slate-600 whitespace-nowrap">Cung đại vận</span>
                  <input type="checkbox" className="hidden" checked={showCungDaiVan} onChange={e => setShowCungDaiVan(e.target.checked)} />
                </label>
             </div>
          )}
        </div>

        {/* Quản lý hồ sơ list */}
        {showSavedList && (
           <div className="bg-white p-3 md:p-4 rounded-xl shadow-md border border-slate-200/60 flex flex-col gap-3 animate-in fade-in slide-in-from-top-4">
              <h3 className="font-bold text-slate-800 uppercase tracking-widest text-[10px] md:text-xs font-serif pl-1 text-amber-800/80">Lá số đã lưu</h3>
              {savedCharts.length === 0 ? (
                 <p className="text-xs text-slate-400 italic pl-1">Chưa có lá số nào được lưu.</p>
              ) : (
                 <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                    {savedCharts.map(c => (
                       <div key={c.id} onClick={() => loadChart(c)} className="w-full flex items-center justify-between p-2 md:p-3 rounded-lg border border-slate-100 bg-slate-50 hover:bg-amber-50 hover:border-amber-200 hover:shadow-sm cursor-pointer transition-all group">
                          <div className="flex flex-col overflow-hidden pr-2 gap-0.5">
                             <span className="font-bold text-slate-700 truncate text-[11px] md:text-sm">{c.name}</span>
                             <span className="text-[9px] md:text-[11px] text-slate-400 font-medium">{c.day ? `${c.day}/${c.month}/${c.year}` : c.solarDate?.split('-').reverse().join('/')} ({c.hourStr}g, {c.gender === 'M' ? 'Nam' : 'Nữ'})</span>
                          </div>
                          <button onClick={(e) => deleteChart(c.id, e)} className="p-1.5 md:p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-100 rounded-md transition-colors" title="Xóa lá số">
                             <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                          </button>
                       </div>
                    ))}
                 </div>
              )}
           </div>
        )}
      </div>

      <div 
        ref={containerRef}
        className="w-full min-w-0 transition-all duration-300 relative bg-slate-200/50 flex justify-center cursor-pointer touch-manipulation overflow-hidden border-t border-slate-300 shadow-inner rounded-xl"
        style={{ height: chartData ? Math.max(200, 1132 * scale) + 'px' : '500px' }} // Maintain wrapper height based on actual grid dimensions
        onDoubleClick={() => setIsFullscreen(true)}
      >
         {chartData ? (
           <>
             {/* The Unscaled 800px bounding box strictly constrained from the top-center */}
             <div 
               className="bg-transparent pointer-events-none origin-top absolute top-0 transition-transform duration-300"
               style={{ 
                  width: '800px',
                  height: '1100px', 
                  transform: `scale(${scale})`
               }}
             >
                {renderGrid()}
             </div>
           </>
         ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 py-32 px-4 text-center pointer-events-none">
               <Compass className="w-24 h-24 mb-6 opacity-20" />
               <p className="text-xl font-bold uppercase tracking-widest font-serif text-slate-500">Vui lòng điền thông tin</p>
               <p className="mt-2 text-sm max-w-sm text-slate-400">Tất cả dữ liệu được tính toán dựa trên thuật toán Tử Vi Đẩu Số và lịch Nông Học, kết quả có thể sai sót tùy thuộc vào giờ sinh nạp âm.</p>
            </div>
         )}
      </div>

      {/* AI Analysis Section */}
      <div className="w-full mt-10">
        <div className="bg-white rounded-2xl sm:rounded-[2rem] p-1.5 xs:p-2.5 sm:p-6 shadow-2xl border border-slate-100 flex flex-col relative overflow-hidden ring-1 ring-slate-50">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 relative z-10 px-1 sm:px-0">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-rose-50 rounded-2xl shadow-sm">
                <BrainCircuit className="w-6 h-6 text-rose-600 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-slate-800 uppercase tracking-tight text-lg">Luận Giải Tử Vi AI</h3>
                </div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500" /> Advanced Zi Wei AI Engine
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                {tuviChat.some((m) => m.role === 'model' && m.text) && (
                  <button
                    onClick={() => handleExportTuViPDF()}
                    disabled={isExportingPDF}
                    className="px-4 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95 disabled:opacity-50"
                    title="Xuất file PDF toàn bộ luận giải AI về máy"
                  >
                    {isExportingPDF && exportingMsgIdx === null ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5" />
                    )}
                    <span>Xuất file PDF</span>
                  </button>
                )}
                {tuviChat.length === 0 ? (
                  <button 
                    onClick={() => analyzeTuVi()}
                    disabled={isAnalyzing}
                    className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl flex items-center justify-center gap-3 ${isAnalyzing ? 'bg-slate-100 text-slate-400' : 'bg-slate-900 text-white hover:bg-rose-600 hover:scale-[1.02] shadow-rose-200 active:scale-95'}`}
                  >
                    {isAnalyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
                    {isAnalyzing ? 'Đang Giải Mã...' : 'Khai Thị Lá Số'}
                  </button>
                ) : (
                  <button 
                    onClick={() => handleResetTuViChat()}
                    className="px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 bg-rose-50 text-rose-600 border border-rose-100/80 hover:bg-rose-100 hover:text-rose-700 active:scale-95"
                    title="Xóa luận giải cũ để bắt đầu luận giải mới"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Luận giải mới (Reset)
                  </button>
                )}
              </div>
            </div>

            {/* Selection Toggles for AI Mode & Length */}
            <div className="flex flex-col gap-2.5 mb-4 sm:mb-6 p-3 sm:p-5 bg-slate-50/70 rounded-2xl sm:rounded-3xl border border-slate-100 relative z-10">
              <label className="text-[10px] sm:text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-rose-500" /> Chọn phạm vi & phương thức luận giải tử vi
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => handleSetAnalysisLength('fast')}
                  className={`flex flex-col items-start p-3 sm:p-4 rounded-2xl border text-left transition-all ${
                    analysisLength === 'fast'
                      ? 'bg-rose-50/50 border-rose-300 ring-2 ring-rose-500/10'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Zap className={`w-4 h-4 ${analysisLength === 'fast' ? 'text-rose-500 animate-pulse' : 'text-slate-400'}`} />
                    <span className={`text-xs sm:text-sm font-black ${analysisLength === 'fast' ? 'text-rose-700' : 'text-slate-700'}`}>
                      Siêu Tốc (Cốt lõi)
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium leading-relaxed">
                    ⚡ Luận đoán tóm tắt, ngắn gọn toàn bộ 12 cung bản mệnh & hạn năm nay một cách súc tích. Phản hồi siêu tốc trong 30 giây.
                  </span>
                </button>

                <button
                  onClick={() => handleSetAnalysisLength('comprehensive')}
                  className={`flex flex-col items-start p-3 sm:p-4 rounded-2xl border text-left transition-all ${
                    analysisLength === 'comprehensive'
                      ? 'bg-slate-900 border-slate-900 ring-2 ring-slate-900/10 text-white'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen className={`w-4 h-4 ${analysisLength === 'comprehensive' ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span className={`text-xs sm:text-sm font-black ${analysisLength === 'comprehensive' ? 'text-amber-300' : 'text-slate-700'}`}>
                      Luận Chuyên Sâu
                    </span>
                  </div>
                  <span className={`text-[11px] font-medium leading-relaxed ${analysisLength === 'comprehensive' ? 'text-slate-300' : 'text-slate-500'}`}>
                    📖 Luận đoán đầy đủ ý, chi tiết toàn diện 12 cung vị sâu sắc, vận hạn lưu niên và gia đạo, gia thế phu thê phối ngẫu tỉ mỉ.
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4 relative z-10">
              {/* Question Input Area */}
              <div className="flex flex-col gap-3">
                {/* AI Chat History */}
                <div className="flex-1 overflow-y-auto sm:max-h-[700px] space-y-3.5 rounded-2xl sm:rounded-3xl bg-slate-50/50 p-1 md:p-3 sm:p-4 border border-slate-100/70 shadow-inner custom-scrollbar select-text">
                  {tuviChat.length === 0 && !isAnalyzing && (
                    <div className="flex flex-col items-center justify-center py-12 text-center opacity-30 grayscale group">
                      <MessageSquareShare className="w-14 h-14 text-slate-400 mb-3 group-hover:scale-110 transition-transform" />
                      <p className="text-xs font-black text-slate-500 uppercase tracking-widest max-w-[200px] leading-relaxed">
                        Chưa có dữ liệu luận giải.<br/>Hãy đặt câu hỏi để AI hỗ trợ.
                      </p>
                    </div>
                  )}

                  {tuviChat.map((msg, idx) => (
                    <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} w-full min-w-0 max-w-full animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                      {msg.role === 'user' ? (
                        <div className="bg-slate-900 text-white px-3 py-2 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl rounded-tr-sm text-[11px] font-bold max-w-[90%] shadow-xl">
                          {msg.image && (
                            <div 
                              className="mb-2 overflow-hidden rounded-xl border border-white/20 bg-black/20 relative group cursor-zoom-in"
                              onClick={() => setLightboxImage(msg.image || null)}
                              title="Bấm để phóng to xem rõ nội dung hình ảnh"
                            >
                              <img 
                                src={msg.image} 
                                alt="Tệp đính kèm" 
                                className="max-w-full max-h-[160px] object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-semibold gap-1.5 pointer-events-none">
                                <ZoomIn className="w-4 h-4" />
                                <span>Bấm để phóng to</span>
                              </div>
                            </div>
                          )}
                          {msg.text}
                        </div>
                      ) : (
                        <div className="bg-white text-slate-800 px-2.5 py-3 sm:px-4 sm:py-4 rounded-xl sm:rounded-2xl rounded-tl-sm border border-slate-100 w-full min-w-0 overflow-hidden shadow-sm relative group markdown-content [&_p]:text-[13px] [&_p]:sm:text-[13px] [&_li]:text-[13px] [&_li]:sm:text-[13px] [&_h1]:text-[15px] [&_h2]:text-[14px] [&_h3]:text-[13px] [&_p]:mb-2 [&_ul]:mb-2 [&_ol]:mb-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_strong]:font-bold [&_strong]:text-slate-900 [&_h1]:font-black [&_h2]:font-black [&_h3]:font-black [&_h1]:text-black [&_h2]:text-black [&_h3]:text-black [&_h1]:mb-2 [&_h2]:mb-1 [&_h3]:mb-1 leading-relaxed">
                          {msg.text ? (
                            <>
                              <CopyableMarkdown content={msg.text} />
                              {idx === tuviChat.length - 1 && isAnalyzing && (
                                <div className="mt-4 pt-3 border-t border-dashed border-rose-100 flex items-center justify-between gap-3 bg-rose-50/50 p-2 sm:p-3 rounded-xl animate-pulse">
                                  <div className="flex items-center gap-2 text-[11px] font-sans font-black uppercase text-rose-600 tracking-wider">
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-rose-500 shrink-0" />
                                    <span>{phaseText || "Đang tiếp tục luận giải..."}</span>
                                  </div>
                                  <div className="flex gap-1 pl-2">
                                    <div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                    <div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                    <div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce"></div>
                                  </div>
                                </div>
                              )}

                              {isTruncatedText(msg.text) && !isAnalyzing && (
                                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-900 shadow-sm animate-in fade-in">
                                  <div className="flex items-center gap-2">
                                    <span className="text-base">⚠️</span>
                                    <span className="font-medium">Luận giải đang bị dừng dở giữa chừng (chưa hết ý).</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => analyzeTuVi("viết tiếp")}
                                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shadow-sm transition-all shrink-0 flex items-center gap-1 active:scale-95 cursor-pointer"
                                  >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Viết tiếp ngay</span>
                                  </button>
                                </div>
                              )}

                              <div className="mt-3 pt-2.5 border-t border-slate-100/60 flex items-center justify-end gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => analyzeTuVi("viết tiếp")}
                                  disabled={isAnalyzing}
                                  className="p-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-lg transition-all shadow-sm border border-amber-200/70 flex items-center gap-1 px-2.5 py-1 disabled:opacity-50"
                                  title="Yêu cầu AI viết tiếp nối đoạn luận giải này"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                                  <span className="text-[10px] font-bold">Viết tiếp</span>
                                </button>
                                <button
                                  onClick={() => handleExportTuViPDF(msg.text, undefined, idx)}
                                  disabled={isExportingPDF && exportingMsgIdx === idx}
                                  className="p-1.5 bg-slate-50 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all shadow-sm border border-slate-100/70 flex items-center gap-1 px-2.5 py-1 disabled:opacity-50"
                                  title="Xuất file PDF đoạn luận giải này"
                                >
                                  {isExportingPDF && exportingMsgIdx === idx ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                                  ) : (
                                    <Download className="w-3.5 h-3.5" />
                                  )}
                                  <span className="text-[10px] font-bold">Xuất file PDF</span>
                                </button>
                                <button
                                  onClick={() => handleSpeak(msg.text, idx)}
                                  className={`p-1.5 ${isReadingIndex === idx ? 'bg-rose-100 text-rose-600 font-bold' : 'bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50'} rounded-lg transition-all shadow-sm border border-slate-100/70 flex items-center gap-1 px-2.5 py-1`}
                                  title={isReadingIndex === idx ? "Dừng đọc" : "Đọc nội dung"}
                                >
                                  {isReadingIndex === idx ? <Square className="w-3.5 h-3.5 animate-pulse" /> : <Volume2 className="w-3.5 h-3.5" />}
                                  <span className="text-[10px] font-bold">{isReadingIndex === idx ? "Dừng" : "Nghe đọc"}</span>
                                </button>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(msg.text);
                                    setCopiedIndex(idx);
                                    setTimeout(() => setCopiedIndex(null), 2000);
                                  }}
                                  className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all shadow-sm border border-slate-100/70 flex items-center gap-1 px-2.5 py-1"
                                  title="Sao chép"
                                >
                                  {copiedIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                  <span className="text-[10px] font-bold">{copiedIndex === idx ? "Đã chép" : "Sao chép"}</span>
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="flex flex-row items-center h-8 gap-3 w-max">
                              <div className="flex gap-1.5 shrink-0 pl-1">
                                <div className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                <div className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-bounce"></div>
                              </div>
                              <span className="text-xs font-black uppercase text-rose-500 tracking-wider whitespace-nowrap shrink-0 my-0 leading-none">
                                {phaseText || 'Đang thỉnh Thiên Cơ...'}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                
                <div className="relative group">
                  <textarea
                    onFocus={(e) => {
                      setTimeout(() => {
                        e.target.scrollIntoView({ behavior: "smooth", block: "center" });
                      }, 300);
                    }}
                    disabled={isAnalyzing}
                    className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-[16px] md:text-sm font-medium focus:outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-50 min-h-[80px] max-h-[160px] resize-none shadow-inner transition-all disabled:opacity-50"
                    placeholder={tuviImage ? "Ảnh đã chọn. Bạn có thể nhấn Gửi ngay (AI sẽ tự đọc câu hỏi trong ảnh) hoặc gõ thêm câu hỏi tại đây..." : "Đặt câu hỏi chi tiết về công danh, tài lộc, tình duyên (hoặc gửi ảnh có kèm câu hỏi)..."}
                    value={tuviQuestion + (interimTuviQuestion ? (tuviQuestion ? ' ' : '') + interimTuviQuestion : '')}
                    onChange={(e) => setTuviQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if ((tuviQuestion.trim() || interimTuviQuestion.trim() || tuviImage) && !isAnalyzing) {
                          analyzeTuVi(tuviQuestion + (interimTuviQuestion ? ' ' + interimTuviQuestion : ''));
                        }
                      }
                    }}
                  />
                  <div className="flex items-center gap-2 mt-2">
                    <ImageUploadInput
                      image={tuviImage}
                      onImageChange={setTuviImage}
                      disabled={isAnalyzing}
                      iconSize={20}
                    />
                    <VoiceInput 
                      onResult={(text, isFinal) => {
                        if (isFinal) {
                          setTuviQuestion(prev => (prev ? prev + ' ' + text : text));
                          setInterimTuviQuestion('');
                        } else {
                          setInterimTuviQuestion(text);
                        }
                      }}
                      className="p-3 bg-slate-100 text-slate-600 rounded-2xl shadow-sm hover:bg-slate-200"
                      iconSize={20}
                    />
                    {(tuviQuestion.trim() || interimTuviQuestion.trim() || tuviImage) && !isAnalyzing && (
                      <button
                        onClick={() => analyzeTuVi(tuviQuestion + (interimTuviQuestion ? ' ' + interimTuviQuestion : ''))}
                        className="p-3 bg-rose-600 text-white rounded-2xl shadow-lg hover:bg-rose-700 transition-all active:scale-90"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* FULLSCREEN LAYER */}
      {isFullscreen && chartData && (
         <div className="fixed inset-0 z-[9999] bg-slate-900 flex items-center justify-center touch-none overscroll-none fade-in animate-in">
            <TransformWrapper
              initialScale={Math.max(0.3, Math.min(1, window.innerWidth / 850))}
              minScale={0.2}
              maxScale={4}
              centerOnInit={true}
              doubleClick={{ disabled: true }}
            >
              {({ zoomIn, zoomOut, resetTransform }) => (
                 <div className="w-full h-full relative" onDoubleClick={() => setIsFullscreen(false)}>
                    <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }}>
                       <div className="w-[800px] lg:w-[1000px] p-4 cursor-grab active:cursor-grabbing">
                          {renderGrid()}
                       </div>
                    </TransformComponent>
                 </div>
              )}
            </TransformWrapper>
         </div>
      )}

      {lightboxImage && (
        <ImageLightboxModal
          imageUrl={lightboxImage}
          onClose={() => setLightboxImage(null)}
          title="Xem chi tiết ảnh lá số Tử Vi"
        />
      )}
    </div>
  );
};

export default TuViTab;
