import React, { useState, useEffect, useMemo, useRef, Fragment } from "react";
import { setupSpeechSynthesis, cancelSpeech, speakText as speakTextHelper } from '../lib/speech';
import { sanitizeApiContents } from "../utils/aiHelpers";
import {
  Compass,
  Sparkles,
  Search,
  Shield,
  AlertTriangle,
  Crosshair,
  Star,
  Download,
  ImageIcon,
  Book,
  MessageSquare,
  Cpu,
  Loader2,
  Send,
  BrainCircuit,
  Mic,
  Check,
  Copy,
  Volume2,
  Square,
  RotateCcw,
  X,
  FileDown,
  ZoomIn,
  Calendar,
  TrendingUp,
  Clock,
  Activity,
} from "lucide-react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { exportAnalysisToPDF } from "../utils/pdfExport";
import { CopyableMarkdown } from './CopyableMarkdown';
import { cleanLatexMath } from "../utils/textFormatters";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { ThaiAtEngine } from "../services/thaiAt/engine";
import { ThaiAtInput } from "../services/thaiAt/types";
import { THAI_AT_16_PALACES, THAI_AT_9_PALACE_GRID, BAT_MON_INFO, FOUR_CORNER_GROUPS } from "../services/thaiAt/constants";
import { THAI_AT_CLASSICS_DOCTRINES } from "../constants/thaiAtClassicsTheory";
import { Solar, Lunar } from "lunar-javascript";
import { ImageViewerModal } from "./ImageViewerModal";
import { getAI } from "../services/aiService";
import { getGeminiModel, ensureAiDisclaimer, stripAiDisclaimer, AI_DISCLAIMER_HEADER } from "../constants/ai";
import { handleAIError } from "../utils/aiErrorHandler";
import { VoiceInput } from "./VoiceInput";
import { ImageUploadInput } from "./ImageUploadInput";
import { ProcessedImage } from "../utils/imageUtils";

interface ThaiAtTabProps {
  date: { day: string; month: string; year: string } | null;
  lunarInfo: any;
  onRequireApiKey?: () => void;
}

export const ThaiAtTab: React.FC<ThaiAtTabProps> = ({ date, lunarInfo, onRequireApiKey }) => {
  const [fullName, setFullName] = useState("");

  // Leave year, month, day, and hour blank by default as requested
  const [inputDay, setInputDay] = useState("");
  const [inputMonth, setInputMonth] = useState("");
  const [inputYear, setInputYear] = useState("");
  const [isLunarInput, setIsLunarInput] = useState(false);
  const [isLeapMonth, setIsLeapMonth] = useState(false);
  const [birthTime, setBirthTime] = useState(""); 
  const [gender, setGender] = useState<"nam" | "nu">("nam"); 
  const [selectedCung, setSelectedCung] = useState<string | null>(null);
  const [thaiAtChat, setThaiAtChat] = useState<
    { role: "user" | "model"; text: string; imageInfo?: { mimeType: string; data: string } }[]
  >([]);
  const [thaiAtImage, setThaiAtImage] = useState<ProcessedImage | null>(null);
  const [viewingThaiAtImage, setViewingThaiAtImage] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [phaseText, setPhaseText] = useState("");
  const [userQuestion, setUserQuestion] = useState("");
  const [interimQuestion, setInterimQuestion] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [validationWarning, setValidationWarning] = useState<string | null>(null);
  const [viewingYear, setViewingYear] = useState<number>(() => new Date().getFullYear());
  const [viewingYearInput, setViewingYearInput] = useState<string>(() => String(new Date().getFullYear()));
  const [activeForecastTab, setActiveForecastTab] = useState<"year" | "months" | "milestones" | "kybien">("year");
  const reportRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const updateViewingYear = (yr: number) => {
    setViewingYear(yr);
    setViewingYearInput(String(yr));
  };

  useEffect(() => {
    if (chatEndRef.current && thaiAtChat.length > 0) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [thaiAtChat.length]);

  useEffect(() => {
    setupSpeechSynthesis();
    return () => cancelSpeech();
  }, []);

  const speakText = (text: string, index: number) => {
    if (speakingIndex === index) {
      cancelSpeech();
      setSpeakingIndex(null);
      return;
    }

    const cleaned = cleanLatexMath(text);
    speakTextHelper(
      cleaned,
      () => setSpeakingIndex(index),
      () => setSpeakingIndex(null),
      () => setSpeakingIndex(null)
    );
  };

  const handleResetThaiAtChat = () => {
    try {
      cancelSpeech();
    } catch (_) {}
    setThaiAtChat([]);
    setThaiAtImage(null);
    setUserQuestion("");
    setInterimQuestion("");
    setIsAiLoading(false);
    setCopiedIndex(null);
    setSpeakingIndex(null);
    setPhaseText("");
  };

  const isTruncatedText = (text: string): boolean => {
    if (!text) return false;
    const trimmed = text.trim();
    if (trimmed.length < 60) return false;

    // Check unclosed markdown bold (odd number of **)
    const boldMatches = trimmed.match(/\*\*/g);
    if (boldMatches && boldMatches.length % 2 !== 0) return true;

    const withoutClosingBold = trimmed.replace(/(?:\*\*|\*|_)+\s*$/, '').trimEnd();

    // Ends with dangling bullet/numbering marker
    if (/(?:^|\s)(?:•|\*|-|\d+\.|\d+\))\s*$/.test(withoutClosingBold)) return true;

    // Ends with incomplete conjunction, preposition, comma, dash, or colon
    const endsWithIncompleteWord =
      /(?:^|\s)(?:và|là|hoặc|như|nhưng|bởi|vì|mà|nên|tại|với|của|trong|ngoài|khi|được|cho|có|phải|gồm|bao\s+gồm|về|ở|theo|các|những|một|do)\s*$/i.test(withoutClosingBold) ||
      /(,|—|–|…|-|:)\s*$/.test(withoutClosingBold);
    if (endsWithIncompleteWord) return true;

    // Clean terminal punctuation or closing markdown/tags
    const lastChar = withoutClosingBold.slice(-1);
    if (/[.!?:"`\]}\n\)>|]/.test(lastChar) || trimmed.endsWith("</div>") || trimmed.endsWith("</p>")) {
      return false;
    }

    return true;
  };

  const generateAIInterpretation = async (customQuestion?: string, imageToAnalyze?: ProcessedImage | null) => {
    if (isAiLoading) return;
    const targetImage = imageToAnalyze !== undefined ? imageToAnalyze : thaiAtImage;
    if (!thaiAtChart && !customQuestion && !userQuestion.trim() && !targetImage) {
      setValidationWarning("Vui lòng nhập đầy đủ ngày giờ sinh ở trên để lập quẻ, hoặc nhập câu hỏi / đính kèm hình ảnh bên dưới để Đại Tông Sư luận giải!");
      return;
    }
    setValidationWarning(null);

    setIsAiLoading(true);

    try {
      const imageInfo = targetImage
        ? { mimeType: targetImage.mimeType, data: targetImage.base64 || (targetImage as any).base64Data }
        : null;

      const isInitialAnalysis = thaiAtChat.length === 0 && !customQuestion && !userQuestion.trim() && !targetImage;
      const isNoDate = !inputYear || !inputMonth || !inputDay;
      const currentYear = new Date().getFullYear();
      const baguaContext = typeof localStorage !== 'undefined' ? localStorage.getItem("bagua_calendar_context") || "" : "";
      
      const instructionParts = [];
      instructionParts.push("Bạn là **Đại Tông Sư Thuật Số Thái Ất Thần Kinh**, bậc thầy tinh thông cổ thư \"Thái Ất Thần Kinh\" (Nguyễn Hồng Quang, Trạng Trình Nguyễn Bỉnh Khiêm), thấu triệt đạo lý Tam Thức (Thái Ất tối cao bàn Thiên đạo & Thế vận, Kỳ Môn bàn Địa lợi, Lục Nhâm bàn Nhân sự).");
      
      if (targetImage) {
        instructionParts.push(`**QUY TẮC TỐI THƯỢNG KHI PHÂN TÍCH HÌNH ẢNH THÁI ẤT THẦN KINH (BẮT BUỘC TUÂN THỦ NGHIÊM NGẶT):**
1. **TẬP TRUNG XEM CÂU HỎI LÀ GÌ (Ở LỜI NHẮN HOẶC GHI KÈM TRÊN ẢNH):**
   - Đọc kỹ xem người dùng có đặt câu hỏi ở ô nhập chat HOẶC trên hình ảnh có kèm câu hỏi, chữ viết tay, chữ in, ghi chú hoặc khoanh tròn thắc mắc hay không.
   - BẮT BUỘC PHẢI ƯU TIÊN TRẢ LỜI TRỰC DIỆN, THẤU ĐÁO VÀ SẮC BÉN CÂU HỎI ĐÓ TRƯỚC TIÊN theo nguyên lý toán số Thái Ất Thần Kinh (Thời - Thế - Lực - Cơ, Chủ - Khách, Đắc Toán - Vô Toán, Biến Dịch & Định Vị Điểm Rơi).
2. **LUẬN TẬP TRUNG SÁT HÌNH ẢNH ĐƯỢC GỬI LÊN:**
   - Đọc chính xác các dữ liệu hiển thị trên bức ảnh (Cục số, Tích Kể, Cửu Cung, Cung vị, Tinh tú, Thần sát, Thế trận Chủ - Khách...).
   - Bám sát 100% hình ảnh gửi lên, KHÔNG luận lan man sang các nội dung không có trong ảnh.
   - Tuyệt đối KHÔNG tự động rập khuôn luận đủ 12 cung hay vẽ lại bảng Cửu Cung bài bản nếu ảnh chỉ thể hiện một phần hoặc người dùng đang hỏi một khía cạnh cụ thể.
3. **TUYỆT ĐỐI KHÔNG LẤY NGÀY GIỜ HIỆN TẠI LÀM NGÀY SINH LÁ SỐ:**
   - Nghiêm cấm lấy ngày tháng hiện tại làm ngày sinh. Mọi dữ liệu phân tích phải lấy từ hình ảnh được cung cấp.`);
      }

      instructionParts.push(THAI_AT_CLASSICS_DOCTRINES);

      if (!isInitialAnalysis) {
        instructionParts.push(`**CHUẨN MỰC TRẢ LỜI XÁC SUẤT HỘI TỤ CAO (BẮT BUỘC TUYỆT ĐỐI):**
1. **MỞ ĐẦU NGAY BẰNG KẾT LUẬN XÁC SUẤT CAO NHẤT — KHÔNG VÒNG VO, KHÔNG NƯỚC ĐÔI:**
   - Khi người dùng hỏi về thời điểm hoặc sự việc ("năm nào", "khi nào", "tháng nào", "sắp tới thế nào", "có biến cố gì", "tài lộc / tình duyên / sức khỏe / công việc / đất đai ra sao"):
     + Nếu năm được hỏi **nằm trong** dữ liệu tính sẵn (**[BẢNG XẾP HẠNG XÁC SUẤT HỘI TỤ]**, **annualTimeline**, **lifetimeMilestones**, **monthlyForecasts**): BẮT BUỘC trình bày đúng 4 dòng mở đầu sau (chọn thẳng phương án đứng **#1** trong bảng xếp hạng, sau đó mới giải thích sâu):
       1. **Kết luận xác suất cao nhất ([Bậc tin cậy] — k/5 tầng hội tụ, ~XX%):** Chốt thẳng **Kịch bản #1** (thuận lợi hay bất lợi, xảy ra việc gì cụ thể, năm nào + Can Chi + Tuổi âm, và Top 2–3 tháng Âm lịch rơi điểm sắc nét nhất).
       2. **Kịch bản phụ #2 (tầng hội tụ thấp hơn — ~YY%):** Nêu ngắn gọn khả năng thứ hai và **điều kiện làm đảo chiều**.
       3. **Tại sao hướng #1 thắng thế (đối chiếu phân hóa):** Nêu trực tiếp **Chủ Toán vs Khách Toán**, **Hào Đắc vị / Thất vị**, **Cửa**, **Xung/Hợp Tứ Trụ**, **Thủy Kích (Can Năm × Ngũ Hành cung)** và chỉ rõ **vì sao năm/tháng #1 mạnh hơn năm/tháng kế cận**.
       4. **Hành động cụ thể theo tháng:** Nên chốt việc gì vào Top tháng thuận nào và khóa rủi ro gì vào Top tháng rủi ro nào.
     + Nếu năm được hỏi **nằm ngoài phạm vi tính sẵn**: **TUYỆT ĐỐI KHÔNG BỊA ĐẶT** cục số, sao, quẻ hay tháng — nói rõ giới hạn dữ liệu và đề nghị người dùng chỉnh mục **"Năm xem"** sang năm cần tra cứu.
   - **Quy ước minh bạch cho số %:** Luôn hiểu và ghi ngắn gọn một lần là **tỷ lệ hội tụ tín hiệu nội tại của lá số (16%–92%)**, không phải thống kê y khoa hay định mệnh tuyệt đối 100%. Phân biệt rõ nguyên tác cổ thư và quy ước tham khảo hiện đại (Phi Phù, chia Hào 1–6 theo tháng).

2. **DANH SÁCH CỤM TỪ MƠ HỒ BỊ CẤM KHI ĐÃ CÓ TỪ 3/5 TẦNG HỘI TỤ TRỞ LÊN:**
   - CẤM viết kiểu: "có thể gặp một số biến động", "tài lộc ở mức bình ổn", "nhìn chung khá tốt", "tùy vào nỗ lực bản thân", "nên cẩn trọng mọi mặt", "nếu biết nắm bắt cơ hội sẽ thành công".
   - **VÍ DỤ SAI:** "Năm 2027 tình duyên có thể có bước tiến hoặc gặp chút xung đột, tùy cách ứng xử."
   - **VÍ DỤ ĐÚNG:** "**Kết luận xác suất cao nhất (Rất cao — 4/5 tầng, ~80%):** Năm 2027 Đinh Mùi (34t) nghiêng mạnh về **hỷ tín tình cảm / cưới hỏi / gắn kết gia đạo** (rõ nhất **Tháng 1–2 ÂL**), KHÔNG phải kịch bản rạn nứt — vì Quẻ Gia Nhân hóa Tiệm + Tiểu Vận Thê Thiếp + Ngũ Âm Vũ (Hôn nhân/Thê tài) đều cát, không bị Hung Môn hay TKĐX trụ Ngày đánh phá."

3. **KHÔNG LAN MAN & GIỮ MẠCH HỘI THOẠI:**
   - TUYỆT ĐỐI KHÔNG tự chêm nội dung ngoài lề (phong thủy đồ đạc, chuông xoay, bùa chú, thủ ấn) hay tự vẽ lại bảng 12 cung nếu không được hỏi.
   - Đi thẳng vào vấn đề, không chào hỏi rườm rà. Nếu nối tiếp câu trước, đào sâu vào tháng rơi điểm/hành động thay vì lặp lại tổng quan.`);
      } else {
        instructionParts.push("Hãy đưa ra bài luận giải lá số Thái Ất toàn diện, sắc bén, **ƯU TIÊN XẾP HẠNG XÁC SUẤT HỘI TỤ** bám sát **[BẢNG XẾP HẠNG XÁC SUẤT HỘI TỤ ĐÃ TÍNH SẴN]** và 278 trang nguyên tác Thái Ất Thần Kinh. **QUY TẮC BẮT BUỘC:** (1) Mọi kết luận chính về vận năm/tháng/lĩnh vực đều phải mở đầu bằng **Bậc tin cậy — k/5 tầng hội tụ, ~XX%** (ghi rõ đây là tỷ lệ hội tụ tín hiệu nội tại của lá số 16%–92%, không phải định mệnh 100%), nêu **Kịch bản #1 thắng thế** + **Kịch bản phụ #2** + **lý do phân hóa** (Chủ vs Khách, Đắc/Thất vị, Cửa, Xung/Hợp Tứ Trụ, Thủy Kích Can×Hành). (2) CẤM các câu nước đôi khi đã có >= 3/5 tầng hội tụ (không viết kiểu 'có thể gặp biến động', 'bình ổn', 'tùy nỗ lực'). (3) Không bịa năm ngoài phạm vi dữ liệu. (4) Phân biệt rõ nguyên tác cổ thư với quy ước tham khảo hiện đại (Phi Phù, chia Hào 1–6 theo tháng, cảnh báo Tứ Quách tham khảo).");
        
        if (baguaContext) {
          instructionParts.push("[BỐI CẢNH THỜI GIAN HIỆN TẠI (LỊCH BÁT QUÁI)]:\n" + baguaContext + "\nBạn hãy kết hợp bối cảnh ngày giờ hiện tại này của Lịch Bát Quái khi bàn về cục diện toán số Thái Ất Thần Kinh.");
        }

        instructionParts.push("**CẤU TRÚC BÀI LUẬN GIẢI TOÀN DIỆN LÁ SỐ THÁI ẤT THẦN KINH:**");
        instructionParts.push("  0. **Tóm Tắt Điều Hành — Top Kịch Bản Xác Suất Hội Tụ Cao Nhất:** 1 bảng/danh sách cực gọn chốt ngay: (a) Top 2 lĩnh vực nổi bật nhất năm " + viewingYear + " kèm `Bậc tin cậy — k/5 tầng — ~XX%` và kịch bản #1; (b) Top 2–3 tháng thuận nhất & Top 2–3 tháng rủi ro nhất năm " + viewingYear + "; (c) Top 3–5 mốc năm xác suất cao nhất cả đời (tài lộc/công danh, hỷ tín vs rạn nứt gia đạo, sức khỏe, điền sản, pháp lý).");
        instructionParts.push("  1. **Tổng Quan Tứ Kể, Khí Tiết Khí Cửu Cung, Nạp Giáp & Cốt Cách Bản Mệnh:** Phân tích Tuế/Nguyệt/Nhật (Khối Dương)/Thời (Khối Dương/Âm), Trạng thái Khí Vượng-Tướng-Thai-Một-Tù-Tử-Hưu-Phế tại cung Thái Ất lúc sinh, Mệnh/Thân và Tổng Số Kể 4 trụ.");
        instructionParts.push("  2. **Cục Diện Toán Chủ - Khách - Định, Ngũ Âm, Tam Tài & 13 Thể Thức Biến:** Đánh giá thắng/bại giữa Chủ/Khách/Định Toán, tính Hòa/Thái Quá/Bất Cập (theo cung Dương–Âm của Thái Ất & Nhị Mục), Vô Thiên/Vô Địa/Vô Nhân, Ngũ Âm Toán Chủ (lưu ý Giốc là dịch tễ/bệnh dịch, tang chế & biến động bên ngoài — tr.207), Đại/Tham Tướng, Cửa Đủ/Tướng Phát và đủ các thể thức: Xung, Đối/Cách, Yểm, Tù, Nội Bách/Ngoại Bách, Chặn (Quan/Bế/Tính), Cắp (Hiệp), Đề Hiệp, Chấp Đề, Đề Cách, Nhị Mục Đồng Cung (1,8,3,7 Chủ thắng vs 4,9,2,6 Khách thắng), Tứ Quách Cố Đổ (phân biệt đúng nguyên tác tr.125 và cảnh báo tổng hợp tham khảo).");
        instructionParts.push("  3. **Luận Giải Chuyên Sâu 12 Cung Phụ:** Phân tích sắc sảo đủ 12 cung (Mệnh, Huynh Đệ, Thê Thiếp/Phu Quân, Tử Tức, Tài Bạch, Điền Trạch, Quan Lộc, Nô Bộc, Tật Ách, Phúc Đức, Tướng Mạo, Phụ Mẫu) dựa trên sao đóng cung, Dương/Âm & Nội/Ngoại, Bát Môn, 4 góc thông thần, cung đối xung và các quãng tuổi Phi Lộc/Phi Mã/Dương Cửu/Bách Lục — chỉ rõ mảng nào mạnh nhất, mảng nào dễ gãy nhất.");
        instructionParts.push("  4. **Thế Trận Thần Sát, Bát Môn Trực Sử (Năm Sinh) & Cửu Tinh Trực Phù:** Phân tích sâu cơ chế tương tác giữa Thái Ất, Văn Xương, Thần Kể, Thủy Kích (xét theo Can Năm × Ngũ Hành cung), Kể Định, Bộ Tứ Thần, Quân Cơ/Thần Cơ/Dân Cơ, Ngũ Phúc, Đại/Tiểu Du, Phi Phù (ghi rõ chỉ mang tính tham khảo hiện đại — tr.240), Bát Môn Trực Sử năm sinh và sao dẫn đầu Cửu Tinh Trực Phù.");
        instructionParts.push(`  5. **Quẻ Dựng Nghiệp (6 Kỳ Biến Quẻ), Quẻ Lưu Niên Năm ${viewingYear} (Hào Đắc/Thất vị -> Quẻ Biến) & Xếp Hạng 12 Tháng Năm ${viewingYear}:** Giải mã chi tiết 6 Kỳ biến đổi theo từng chặng 6–9 năm, phân tích Hào vào việc (Đắc/Thất vị) & Quẻ Biến năm ${viewingYear} (lưu ý rõ cách chia Hào 1–6 theo tháng là quy ước tham khảo hiện đại), nhấn mạnh **Top 2–3 tháng thuận nhất** và **Top 2–3 tháng rủi ro nhất** kèm cung Phụ của Thái Ất tháng, tương tác Can Chi với Tứ Trụ và khuyến nghị dứt khoát.`);
        instructionParts.push(`  6. **Xếp Hạng Các Năm Trọng Đại & Từng Năm Giai Đoạn ${thaiAtChart?.annualTimeline?.[0]?.year || viewingYear}–${thaiAtChart?.annualTimeline?.[thaiAtChart.annualTimeline.length - 1]?.year || viewingYear + 10}:** Dựa chặt chẽ vào bảng xếp hạng 5 tầng, chốt thẳng từng nhóm câu hỏi (**năm #1 & #2** kèm **k/5 tầng — ~XX%**, phân rõ hỷ tín vs rạn nứt, mua đất vs chuyển chỗ/tranh chấp, lý do thắng thế năm kế cận), rồi điểm qua từng năm với **Kịch bản #1 + Top tháng thuận/rủi ro**.`);
        instructionParts.push("  7. **Chiến Lược Dụng Thời & Đạo Cải Mệnh:** Lộ trình hành động cụ thể theo đúng mốc năm/tháng xác suất cao nhất đã chốt (tăng tốc khi hội tụ thuận, khóa rủi ro khi hội tụ hung).");
        
        instructionParts.push("- Vẽ **Đồ bản Cửu Cung Thái Ất 3x3** chuẩn Biệt số (Tốn 9, Ngọ 2, Khôn 7 / Mão 4, Trung 5, Dậu 6 / Cấn 3, Tý 8, Càn 1) bằng mã HTML. **BẮT BUỘC GIỮ ĐỦ CẢ 8 CUNG GIÁN THẦN** ngay trong 4 ô góc có nhãn rõ từng cung (Tốn(9) gồm Thìn / Tốn(9) / Tỵ; Khôn(7) gồm Mùi / Khôn(7) / Thân; Cấn(3) gồm Sửu / Cấn(3) / Dần; Càn(1) gồm Tuất / Càn(1) / Hợi), tuyệt đối không bỏ sót hoặc gộp lẫn sao giữa chính cung và gián thần:");
        instructionParts.push('<table class="w-full border-collapse text-center border-2 border-amber-700 bg-amber-50 mb-4">\n  <tbody>\n    <tr>\n      <td class="w-1/3 border border-amber-600 p-2 align-top text-[11px]"><b>Tốn(9) [Góc ĐN]</b><br>Thìn: [...]<br>Tốn(9): [...]<br>Tỵ: [...]</td>\n      <td class="w-1/3 border border-amber-600 p-2 align-top text-[11px]"><b>Ngọ(2)</b><br>[Sao: ...]</td>\n      <td class="w-1/3 border border-amber-600 p-2 align-top text-[11px]"><b>Khôn(7) [Góc TN]</b><br>Mùi: [...]<br>Khôn(7): [...]<br>Thân: [...]</td>\n    </tr>\n    <tr>\n      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Mão(4)</b><br>[Sao: ...]</td>\n      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Trung(5)</b><br>[Sao: ...]</td>\n      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Dậu(6)</b><br>[Sao: ...]</td>\n    </tr>\n    <tr>\n      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Cấn(3) [Góc ĐB]</b><br>Sửu: [...]<br>Cấn(3): [...]<br>Dần: [...]</td>\n      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Tý(8)</b><br>[Sao: ...]</td>\n      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Càn(1) [Góc TB]</b><br>Tuất: [...]<br>Càn(1): [...]<br>Hợi: [...]</td>\n    </tr>\n  </tbody>\n</table>');

        instructionParts.push("- Mọi bài luận BẮT BUỘC có tiêu đề: **<span style=\"color: #d97706; font-size: 20px; font-weight: bold; margin-bottom: 12px; display: block; border-bottom: 2px solid #d97706; padding-bottom: 4px;\">Thái Ất Thần Kinh - Diễn Toán Cơ Trời</span>**");
      }

      instructionParts.push(`**QUY TẮC NGÔN NGỮ & TRÌNH BÀY VĂN BẢN (BẮT BUỘC TUYỆT ĐỐI):**
- VIẾT BẰNG TIẾNG VIỆT THUẦN TÚY 100%. TUYỆT ĐỐI KHÔNG DÙNG BẤT KỲ CHỮ HÁN / HÁN TỰ NÀO (không chèn chữ Trung Quốc trong ngoặc đơn hay bất cứ đâu).
- TUYỆT ĐỐI KHÔNG DÙNG KÝ HIỆU LATEX (KHÔNG dùng dấu $, $$, \\text{}, \\frac{}{}, \\times, \\cdot, v.v.).
- Mọi phép toán, chu kỳ thời gian (Nguyên, Hội, Vận, Thế, Tích Kể, Kỷ Dư, Cục số, Toán số) PHẢI TRÌNH BÀY BẰNG CHỮ VÀ SỐ THUẦN TIẾNG VIỆT RÕ RÀNG, DỄ HIỂU.`);

      instructionParts.push("**YÊU CẦU CHUNG VỀ GIAO DIỆN:**");
      instructionParts.push("- BẮT BUỘC bọc TOÀN BỘ câu trả lời trong thẻ: <div class=\"text-[14px] leading-[1.7] text-slate-800\"> ... </div>");
      instructionParts.push("- TUYỆT ĐỐI KHÔNG xuất bất kỳ câu cảnh báo, lưu ý kỹ thuật hoặc tuyên bố miễn trừ trách nhiệm nào. Hãy bắt đầu trực tiếp vào nội dung theo cấu trúc yêu cầu.");

      let birthDateDisplay = "Không có";
      if (!isNoDate) {
        const yNum = parseInt(inputYear, 10);
        const mNum = parseInt(inputMonth, 10);
        const dNum = parseInt(inputDay, 10);
        try {
          if (isLunarInput) {
            const lunarObj = Lunar.fromYmd(yNum, isLeapMonth ? -mNum : mNum, dNum);
            const solarObj = lunarObj.getSolar();
            birthDateDisplay = `${dNum}/${mNum}${isLeapMonth ? " (nhuận)" : ""}/${yNum} (Âm lịch) <=> ${solarObj.getDay()}/${solarObj.getMonth()}/${solarObj.getYear()} (Dương lịch), Giờ ${birthTime}:00`;
          } else {
            const solarObj = Solar.fromYmd(yNum, mNum, dNum);
            const lunarObj = solarObj.getLunar();
            const lMonthRaw = lunarObj.getMonth();
            const lLeap = lMonthRaw < 0;
            birthDateDisplay = `${dNum}/${mNum}/${yNum} (Dương lịch) <=> ${lunarObj.getDay()}/${Math.abs(lMonthRaw)}${lLeap ? " (nhuận)" : ""}/${lunarObj.getYear()} (Âm lịch), Giờ ${birthTime}:00`;
          }
        } catch {
          birthDateDisplay = `${inputDay}/${inputMonth}/${inputYear} (${isLunarInput ? `Âm lịch${isLeapMonth ? " (nhuận)" : ""}` : "Dương lịch"}), Giờ ${birthTime}:00`;
        }
      }
      
      instructionParts.push("**THÔNG TIN NỀN TẢNG:**");
      instructionParts.push(
        "- Năm hiện tại thực tế: " +
          currentYear +
          " | Năm đang chọn xem vận hạn chi tiết: " +
          viewingYear +
          (!isNoDate && thaiAtChart ? " (Tuổi âm: " + thaiAtChart.viewingAge + ")" : ""),
      );
      instructionParts.push("- NGƯỜI LẬP: " + (fullName || "Ẩn danh") + " (" + (gender === "nam" ? "Nam" : "Nữ") + (!isNoDate && thaiAtChart ? ", Chiều hành vận 12 cung: " + (thaiAtChart.isClockwise ? "Thuận (Dương Nam / Âm Nữ)" : "Nghịch (Âm Nam / Dương Nữ)") : "") + ")");
      instructionParts.push("- NGÀY SINH: " + birthDateDisplay);

      if (!isNoDate && thaiAtChart) {
        const formatPhiRanges = (arr: any[], maxItems: number) =>
          arr.slice(0, maxItems).map((x: any) => `${x.age}–${x.age + 9}t(${x.chi}-${thaiAtChart.palaces[x.palaceId]?.cungPhu || ""})`).join(", ");
        const formatHanRanges = (arr: any[], maxItems: number) =>
          arr.slice(0, maxItems).map((x: any, idx: number, list: any[]) => {
            const startAge = idx === 0 ? 1 : list[idx - 1].age + 1;
            const rangeStr = startAge === x.age ? `${x.age}t` : `${startAge}–${x.age}t`;
            return `${rangeStr}(${x.chi}-${thaiAtChart.palaces[x.palaceId]?.cungPhu || ""})`;
          }).join(", ");
        const palaceLabel = (id?: string) => {
          if (!id) return "";
          const p = thaiAtChart.palaces[id];
          return p ? `${p.name}${p.cungPhu ? `(${p.cungPhu})` : ""}` : id;
        };
        const cornerNameMap = ["Góc Tây Bắc (Tuất-Càn-Hợi)", "Góc Đông Bắc (Sửu-Cấn-Dần)", "Góc Đông Nam (Thìn-Tốn-Tỵ)", "Góc Tây Nam (Mùi-Khôn-Thân)"];
        const getCornerLabel = (id: string) => {
          const idx = FOUR_CORNER_GROUPS.findIndex((g) => g.includes(id));
          return idx >= 0 ? cornerNameMap[idx] : "Chính phương (không thuộc góc)";
        };

        // ĐƯA BẢNG XẾP HẠNG XÁC SUẤT HỘI TỤ LÊN ĐẦU ĐỂ AI CHỐT THẲNG PHƯƠNG ÁN #1
        const viewingPred = thaiAtChart.annualTimeline.find((y: any) => y.year === viewingYear) || thaiAtChart.annualTimeline[0];
        if (viewingPred?.domainRankings?.length) {
          const topMonthsArr = thaiAtChart.monthlyForecasts.filter((m: any) => m.rankTag === "Top thuận").sort((a: any, b: any) => (b.score || 0) - (a.score || 0));
          const riskMonthsArr = thaiAtChart.monthlyForecasts.filter((m: any) => m.rankTag === "Top rủi ro").sort((a: any, b: any) => (a.score || 0) - (b.score || 0));
          const allDomainKeys = [
            "Sự nghiệp & Công danh",
            "Tài lộc & Đầu tư",
            "Hôn nhân & Gia đạo",
            "Sức khỏe & Tai ách",
            "Điền trạch & Di chuyển",
            "Pháp lý & Thị phi",
          ];
          const windowTopByDomain = allDomainKeys.map((dk) => {
            const scored = thaiAtChart.annualTimeline
              .map((yr: any) => ({ yr, d: yr.domainRankings?.find((x: any) => x.domain === dk) }))
              .filter((x: any) => x.d)
              .sort((a: any, b: any) => b.d.probabilityPct - a.d.probabilityPct || b.d.layersHit - a.d.layersHit);
            const posTop = scored.filter((x: any) => x.d.direction === "Thuận lợi")[0];
            const negTop = scored.filter((x: any) => x.d.direction !== "Thuận lợi")[0];
            const parts: string[] = [];
            if (posTop) parts.push(`Thuận #1: ${posTop.yr.year} (${posTop.yr.age}t, ~${posTop.d.probabilityPct}% ${posTop.d.layersHit}/5)`);
            if (negTop) parts.push(`Lưu ý/Biến động #1: ${negTop.yr.year} (${negTop.yr.age}t, ~${negTop.d.probabilityPct}% ${negTop.d.layersHit}/5, ${negTop.d.direction})`);
            return `  + ${dk}: ${parts.join(" | ")}`;
          }).join("\n");

          instructionParts.push(`[BẢNG XẾP HẠNG XÁC SUẤT HỘI TỤ ĐÃ TÍNH SẴN — ƯU TIÊN SỐ 1]:
(Ghi chú: % là tỷ lệ hội tụ tín hiệu nội tại của lá số trong 5 tầng Thái Ất, luôn trong 16%–92%, không phải xác suất thống kê y khoa)

A. XẾP HẠNG 6 LĨNH VỰC NĂM ${viewingPred.year} (${viewingPred.yearGanZhi}, ${viewingPred.age}t) — Đánh giá [${viewingPred.yearRating} | điểm ${viewingPred.convergenceScore}]:
   Toán năm: ${viewingPred.toanWinnerSummary || ""} | Hào động: H${viewingPred.luuNienMovingLine.lineNumber} (${viewingPred.luuNienMovingLine.isCorrectPosition ? "Đắc vị" : "Thất vị"}) | Trụ sinh: ${viewingPred.pillarRelations?.join(", ") || "Không xung hợp mạnh"} | Thái Ất năm–gốc: ${viewingPred.natalThaiAtRelation || ""}
${viewingPred.domainRankings.map((d: any, idx: number) => `   #${idx + 1} ${d.domain} [${d.direction}] — ${d.confidence} (${d.layersHit}/${d.totalLayers} tầng — ~${d.probabilityPct}%): ${d.primaryScenario} | Bằng chứng: ${d.evidence.join("; ") || "ít tầng"} | Phân hóa: ${d.discriminant}`).join("\n")}

B. TOP THÁNG RƠI ĐIỂM SẮC NÉT NĂM ${viewingYear} (đã đối chiếu Cung Phụ & Tứ Trụ):
   + Top tháng thuận nhất: ${topMonthsArr.map((m: any) => `T${m.month} ${m.monthCanChi} [điểm ${m.score}] (${m.thaiAtThangCungPhu || "Gián thần"}, trọng tâm ${m.focusDomain}${m.birthRelation ? `, ${m.birthRelation}` : ""}${m.yearRelation ? `, ${m.yearRelation}` : ""})`).join(" | ") || "Không nổi trội"}
   + Top tháng rủi ro nhất: ${riskMonthsArr.map((m: any) => `T${m.month} ${m.monthCanChi} [điểm ${m.score}] (${m.thaiAtThangCungPhu || "Gián thần"}, trọng tâm ${m.focusDomain}${m.birthRelation ? `, ${m.birthRelation}` : ""}${m.yearRelation ? `, ${m.yearRelation}` : ""})`).join(" | ") || "Không nổi trội"}

C. NĂM CAO ĐIỂM #1 TRONG GIAI ĐOẠN ${thaiAtChart.annualTimeline[0]?.year}–${thaiAtChart.annualTimeline[thaiAtChart.annualTimeline.length - 1]?.year} THEO TỪNG LĨNH VỰC:
${windowTopByDomain}

D. TOP NĂM TRỌNG ĐẠI CẢ ĐỜI (18–80 TUỔI, ĐÃ TÁCH RÕ HỶ TÍN VS RỦI RO):
${thaiAtChart.lifetimeMilestones.map((ms: any) => `  + Năm ${ms.year} (${ms.yearGanZhi}, ${ms.age}t) [${ms.type} — ${ms.subtype || ""}] | ${ms.confidence || ""} (${ms.layersHit || "?"}/${ms.totalLayers || 5} tầng — ~${ms.probabilityPct || "?"}%)${ms.keyMonths?.length ? ` | Tháng rơi điểm: T${ms.keyMonths.join(",T")}` : ""} | Bằng chứng: ${ms.triggers.join("; ")}`).join("\n")}`);
        }

        instructionParts.push("- CAN CHI TỨ TRỤ & NẠP GIÁP: " + thaiAtChart.canchi + "\n" +
          thaiAtChart.fourPillars.map((p: any) => `  + Trụ ${p.label}: ${p.ganZhi} (${p.napAm} - ${p.napAmElement}) => Can(${p.canScore}) + Chi(${p.chiScore}) + Nạp Âm(${p.napAmScore}) = ${p.totalScore}`).join("\n") +
          `\n  + TỔNG SỐ KỂ 4 TRỤ = ${thaiAtChart.tongSoKe} (Ngày+Giờ = ${thaiAtChart.ngayGioScore})`);

        instructionParts.push(`- HỆ THỐNG TỨ KỂ & KHÍ TIẾT KHÍ CỬU CUNG:
  + Tuế Kể (Năm): Tích Tuế ${thaiAtChart.tichTue}, Kỷ Dư ${thaiAtChart.kyDu}, ${thaiAtChart.kyName} - Cục ${thaiAtChart.cuc}, Tích Trung Cổ ${thaiAtChart.tichTrungCo}
  + Nguyệt Kể (Tháng): Tích Tháng ${thaiAtChart.tichThang}, Kỷ Dư ${thaiAtChart.nguyetKyDu}, Nguyên ${thaiAtChart.nguyenThang} - Cục ${thaiAtChart.cucThang}
  + Nhật Kể Nhân Mệnh (Ngày - Khối Dương): Khởi từ ngày Giáp Tý sau Đông Chí ${thaiAtChart.ngaySoGiapTySauDongChi}, Kỷ Dư Ngày ${thaiAtChart.nhatKeKyDu}, Nguyên ${thaiAtChart.nguyenNgay} - Cục ${thaiAtChart.cucNgay}
  + Thời Kế (Giờ - ${thaiAtChart.isYangTime ? "Khối Dương" : "Khối Âm"}): Tích Giờ ${thaiAtChart.tichGio}, Cục Giờ ${thaiAtChart.cucGio}, Thái Ất Thời Kế tại ${thaiAtChart.palaces[thaiAtChart.thoiKeThaiAtCung]?.name || ""}
  + Khí Cửu Cung lúc sinh (Bảng trang 109): Tiết ${thaiAtChart.natalSolarTermState.solarTermName}, cung Thái Ất số ${thaiAtChart.natalSolarTermState.palaceNum} đạt trạng thái **${thaiAtChart.natalSolarTermState.qiState}** (${thaiAtChart.natalSolarTermState.qiMeaning})`);

        instructionParts.push(`- TỌA ĐỘ CHÍNH TINH & MỆNH THÂN:
  + Mệnh tại: ${thaiAtChart.palaces[thaiAtChart.menhCung]?.name || ""} (${thaiAtChart.menhCung}) | Thân tại: ${thaiAtChart.palaces[thaiAtChart.thanCung]?.name || ""} (${thaiAtChart.thanCung})
  + Thái Ất: ${thaiAtChart.palaces[thaiAtChart.thaiAtCung]?.name || ""} | Thần Kể: ${thaiAtChart.palaces[thaiAtChart.thanKeCung]?.name || ""} | Văn Xương: ${thaiAtChart.palaces[thaiAtChart.vanXuongCung]?.name || ""}
  + Thủy Kích (Khách Mục): ${thaiAtChart.palaces[thaiAtChart.khachMucCung]?.name || ""} | Kể Định: ${thaiAtChart.palaces[thaiAtChart.keDinhCung]?.name || ""}
  + Thái Tuế: ${thaiAtChart.palaces[thaiAtChart.thaiTueCung]?.name || ""} | Thần Hợp: ${thaiAtChart.palaces[thaiAtChart.thanHopCung]?.name || ""} | Thái Âm: ${thaiAtChart.palaces[thaiAtChart.thaiAmCung]?.name || ""} | Phi Phù (tham khảo hiện đại): ${thaiAtChart.palaces[thaiAtChart.phiPhuCung]?.name || ""}`);

        const ta = thaiAtChart.toanAnalysis;
        instructionParts.push(`- TOÁN CHỦ - KHÁCH - ĐỊNH, TAM TÀI & 13 THỂ THỨC BIẾN:
  + Chủ Toán: ${ta.chuToan} (${ta.chuNature}, Ngũ Âm ${ta.nguAmChu})
  + Khách Toán: ${ta.khachToan} (${ta.khachNature}, Ngũ Âm ${ta.nguAmKhach})
  + Định Toán: ${ta.dinhToan} (${ta.dinhNature})
  + Kết luận Toán số: ${ta.winnerSummary}
  + Cảnh báo Tam Tài: ${ta.tamTaiWarnings.length > 0 ? ta.tamTaiWarnings.join(" | ") : "Không phạm khuyết lớn"}
  + Cửa Đủ & Tướng Phát: ${thaiAtChart.cuaDuTuongPhat.join(" | ")}
  + Thể thức Biến: ${thaiAtChart.theThuc.join(" | ")}
  + Tứ Quách Cố Đổ: ${thaiAtChart.tuQuachCoDo ? "CÓ CẢNH BÁO TỨ QUÁCH CỐ ĐỔ (xem rõ trong Thể thức Biến là đúng nguyên tác tr.125 hay cảnh báo tổng hợp tham khảo — ưu tiên giữ vững nền tảng)" : "Không phạm"}
  + Tương tác sao đặc biệt: ${thaiAtChart.starInteractions.join(" | ") || "Bình hòa"}`);

        const trucPhuLeader = thaiAtChart.cuuTinhTrucPhu[0];
        instructionParts.push(`- BÁT MÔN, QUẺ DỊCH, 6 KỲ BIẾN QUẺ & NGÀY CHỊU KHÍ:
  + Bát Môn Trực Sử (NĂM SINH): Cửa ${thaiAtChart.batMonTrucSu} (${BAT_MON_INFO[thaiAtChart.batMonTrucSu]?.type || ""} - ${BAT_MON_INFO[thaiAtChart.batMonTrucSu]?.desc || ""})
  + Cửu Tinh Trực Phù (Sao dẫn đầu [0]: ${trucPhuLeader ? `${trucPhuLeader.star} (${trucPhuLeader.lucNghi}) tại ${thaiAtChart.palaces[trucPhuLeader.palaceId]?.name || trucPhuLeader.palaceId}` : "Không rõ"}): ${thaiAtChart.cuuTinhTrucPhu.map((c: any) => `${c.star}(${c.lucNghi})->${thaiAtChart.palaces[c.palaceId]?.name || c.palaceId}`).join(", ")}
  + Quẻ Dựng Nghiệp: Số ${thaiAtChart.queDungNghiep.number} - ${thaiAtChart.queDungNghiep.name} (${thaiAtChart.queDungNghiep.element}): ${thaiAtChart.queDungNghiep.meaning}
  + Chu kỳ 6 Kỳ Biến Quẻ (Hào Dương 9 năm / Hào Âm 6 năm):
${thaiAtChart.sixKyBienQue.slice(0, 8).map((k: any) => `    * Kỳ ${k.kyIndex} (${k.startAge}-${k.endAge}t, ${k.yearsPerLine} năm): ${k.hexagramName} động ${k.lineLabel} -> Biến ${k.changedHexagramName}${thaiAtChart.viewingAge >= k.startAge && thaiAtChart.viewingAge <= k.endAge ? " [ĐANG HÀNH KỲ NÀY]" : ""}`).join("\n")}
  + Quẻ Lưu Niên năm ${thaiAtChart.viewingYear} (${thaiAtChart.viewingAge}t): Số ${thaiAtChart.queLuuNien.number} - ${thaiAtChart.queLuuNien.name} (${thaiAtChart.queLuuNien.element}): ${thaiAtChart.queLuuNien.meaning}
  + Hào Vào Việc & Quẻ Biến năm ${thaiAtChart.viewingYear}: ${thaiAtChart.queLuuNienMovingLine.lineLabel} (${thaiAtChart.queLuuNienMovingLine.isCorrectPosition ? "Đắc vị" : "Thất vị"}) -> Quẻ Biến số ${thaiAtChart.queLuuNienMovingLine.changedHexagramNumber} ${thaiAtChart.queLuuNienMovingLine.changedHexagramName} (${thaiAtChart.queLuuNienMovingLine.timingMeaning}) -> Ý nghĩa kết cục: ${thaiAtChart.queLuuNienMovingLine.changedHexagramMeaning}
  + Ngày Chịu Khí: ${thaiAtChart.ngayChiuKhi} (Số Chịu Khí = ${thaiAtChart.soChiuKhi})`);

        instructionParts.push(`- CHI TIẾT 12 THÁNG ÂM LỊCH NĂM ${thaiAtChart.viewingYear} (ĐÃ CHẤM ĐIỂM & XẾP HẠNG):
${thaiAtChart.monthlyForecasts.map((mf: any) => `  + T${mf.month} (${mf.monthCanChi}, Cục ${mf.cucThang}) [${mf.rankTag || "Bình thường"} | ${mf.luckTag} | điểm ${mf.score ?? 0}]: Thái Ất tháng tại ${palaceLabel(mf.thaiAtThangCung)}, Cửa ${mf.batMonThang}, trọng tâm ${mf.focusDomain || ""}${mf.birthRelation ? ` | Tứ Trụ: ${mf.birthRelation}` : ""}${mf.yearRelation ? ` | Năm: ${mf.yearRelation}` : ""}; Quẻ ${mf.hexagram.name} (${mf.hexagram.meaning}) động ${mf.movingLine.lineLabel} (${mf.movingLine.isCorrectPosition ? "Đắc vị" : "Thất vị"}) -> ${mf.movingLine.changedHexagramName} (${mf.movingLine.changedHexagramMeaning}) | Tham khảo: ${mf.movingLine.timingMeaning} | ${mf.actionAdvice}`).join("\n")}`);

        instructionParts.push(`- PHI LỘC - PHI MÃ, HẠN DƯƠNG CỬU / BÁCH LỤC & ĐẠI HẠN THÁI ẤT:
  + Lộc Chủ (Can Năm ${thaiAtChart.phiLocMaInfo.canTuoi}): ${thaiAtChart.locChu}
  + Lịch trình Phi Lộc (thuận, mỗi mốc quản 10 năm kể từ tuổi khởi): ${formatPhiRanges(thaiAtChart.phiLoc, 9)}
  + Lịch trình Phi Mã (nghịch, mỗi mốc quản 10 năm kể từ tuổi khởi): ${formatPhiRanges(thaiAtChart.phiMa, 9)}
  + Hạn Dương Cửu (Can Ngày, Lớn 10 năm — khoảng tuổi): ${formatHanRanges(thaiAtChart.hanDuongCuu, 8)}
  + Hạn Bách Lục (Can Ngày Chịu Khí, Lớn 10 năm — khoảng tuổi): ${formatHanRanges(thaiAtChart.hanBachLuc, 8)}
  + Quy tắc Đại Hạn Thái Ất (tr.240): 1–5 tuổi nằm tại Chi Tháng sinh; từ 6 tuổi trở đi mỗi năm chuyển 1 cung (KHÔNG phải Đại Hạn 10 năm của Tử Vi).
  + Đại Hạn đang xem (${thaiAtChart.viewingAge} tuổi): tại cung ${thaiAtChart.palaces[currentDaiVan?.palaceId]?.name || ""} (${thaiAtChart.palaces[currentDaiVan?.palaceId]?.cungPhu || ""}) (${currentDaiVan?.startAge}-${currentDaiVan?.endAge} tuổi)`);

        instructionParts.push(`- DỰ BÁO HỘI TỤ CHI TIẾT TỪNG NĂM (${thaiAtChart.annualTimeline[0]?.year}–${thaiAtChart.annualTimeline[thaiAtChart.annualTimeline.length - 1]?.year}):
${thaiAtChart.annualTimeline.map((yr: any) => {
  const flags: string[] = [];
  if (yr.isLocMaGiaoTriYear) flags.push("Lộc Mã Giao Trì");
  if (yr.isPhiLocMilestone) flags.push("Mốc Phi Lộc");
  if (yr.isPhiMaMilestone) flags.push("Mốc Phi Mã");
  if (yr.tuQuachCoDoNam) flags.push("Tứ Quách Cố Đổ");
  const kyStr = yr.activeKyBien ? `Kỳ ${yr.activeKyBien.kyIndex}(${yr.activeKyBien.startAge}-${yr.activeKyBien.endAge}t: ${yr.activeKyBien.hexagramName}->${yr.activeKyBien.changedHexagramName})` : "";
  const top2Domains = (yr.domainRankings || []).slice(0, 2).map((d: any) => `${d.domain}[${d.direction}|${d.layersHit}/5|~${d.probabilityPct}%]`).join(" ; ");
  return `  + Năm ${yr.year} (${yr.yearGanZhi}, ${yr.age}t) [${yr.yearRating}|điểm ${yr.convergenceScore ?? 0}]: TOP: ${top2Domains} | Kịch bản #1: ${yr.domainRankings?.[0]?.primaryScenario || ""} | Toán: ${yr.chuToanNam}/${yr.khachToanNam}/${yr.dinhToanNam} (${yr.nguAmToanChu}, ${yr.toanWinnerSummary || ""}) | Quẻ ${yr.queLuuNien.name} H${yr.luuNienMovingLine.lineNumber}(${yr.luuNienMovingLine.isCorrectPosition ? "Đắc vị" : "Thất vị"})->${yr.luuNienMovingLine.changedHexagramName}${kyStr ? ` | ${kyStr}` : ""} | Thái Ất ${palaceLabel(yr.thaiAtNamCung)}(Cửa ${yr.batMonAtThaiAtCung}${yr.natalThaiAtRelation ? `, ${yr.natalThaiAtRelation}` : ""}); Văn Xương ${palaceLabel(yr.vanXuongNamCung)}; Thủy Kích ${palaceLabel(yr.thuyKichNamCung)}; Kể Định ${palaceLabel(yr.keDinhNamCung)}; Phi Phù(tk) ${palaceLabel(yr.phiPhuNamCung)}; Thái Tuế ${palaceLabel(yr.thaiTueNamCung)}; Thái Âm ${palaceLabel(yr.thaiAmNamCung)}; Đại/Tiểu Du ${palaceLabel(yr.daiDuNamCung)}/${palaceLabel(yr.tieuDuNamCung)}; Tiểu Vận ${yr.tieuVanCungPhu}/Đại Hạn ${yr.daiHanCungPhu}; DC ${palaceLabel(yr.hanDuongCuuLonPalaceId)}-${palaceLabel(yr.hanDuongCuuNhoPalaceId)}/BL ${palaceLabel(yr.hanBachLucLonPalaceId)}-${palaceLabel(yr.hanBachLucNhoPalaceId)}; Trụ sinh: ${yr.pillarRelations?.join(", ") || "bình"}; Vận Khí: ${yr.nguVanLucKhiNam.trungVan}(${yr.nguVanLucKhiNam.vanKhiRelation}${yr.nguVanLucKhiNam.thienPhuType ? `-${yr.nguVanLucKhiNam.thienPhuType}` : ""}); Thủy Kích(Can×Hành): ${yr.thuyKichYearOmen}; Thể thức: ${yr.theThucNam.join("; ")}${flags.length ? ` | Cờ: ${flags.join(", ")}` : ""}${yr.peakMonths.length ? ` | Top thuận: T${yr.peakMonths.join(",T")}` : ""}${yr.cautionMonths.length ? ` | Top rủi ro: T${yr.cautionMonths.join(",T")}` : ""}`;
}).join("\n")}`);

        const nv = thaiAtChart.nguVanLucKhi;
        instructionParts.push(`- NGŨ VẬN LỤC KHÍ GỐC NĂM SINH (${nv.yearCanChi}):
  + Trung Vận: ${nv.trungVan} - ${nv.thaiThieu} (${nv.vanStatus})
  + Tư Thiên: ${nv.tuThien} | Tại Tuyền: ${nv.taiTuyen}
  + Tương quan Vận - Khí: ${nv.vanKhiRelation}${nv.thienPhuType ? ` | Đặc cách: ${nv.thienPhuType}` : ""}${nv.healthProfile ? `\n  + Thể chất & Tạng phủ: ${nv.healthProfile}` : ""}`);

        instructionParts.push("- CHI TIẾT 12 CUNG PHỤ:");
        const cungPhuStr = Object.entries(thaiAtChart.palaces)
          .filter(([_, p]: [string, any]) => p.cungPhu)
          .map(([id, p]: [string, any]) => {
            const def = THAI_AT_16_PALACES.find((d) => d.id === id);
            const oppId = ThaiAtEngine.getOppositePalace(id);
            const opp = thaiAtChart.palaces[oppId];
            const flags: string[] = [];
            if (p.isMenh) flags.push("MỆNH");
            if (p.isThan) flags.push("THÂN");
            const agesInfo: string[] = [];
            if (p.phiLocAges?.length) agesInfo.push(`Phi Lộc(${p.phiLocAges.join(",")})`);
            if (p.phiMaAges?.length) agesInfo.push(`Phi Mã(${p.phiMaAges.join(",")})`);
            if (p.hanDuongCuu?.length) agesInfo.push(`Dương Cửu(${p.hanDuongCuu.join(",")})`);
            if (p.hanBachLuc?.length) agesInfo.push(`Bách Lục(${p.hanBachLuc.join(",")})`);
            return `  + Cung ${p.cungPhu}${flags.length ? ` [${flags.join("/")}]` : ""} (tại ${p.name}, ${id}, ${def?.polarity || ""}${def?.thaiAtPolarity ? `/Thái Ất:${def.thaiAtPolarity}` : ""}, ${def?.side || ""}, ${getCornerLabel(id)}, Đối xung: ${opp ? `${opp.name}${opp.cungPhu ? `(${opp.cungPhu})` : ""}` : oppId}): [${p.stars.map((s: any) => s.name).join(", ") || "Không có sao"}], Bát Môn: ${p.batMon || "Gián thần không cửa"}${agesInfo.length ? ` | Mốc tuổi: ${agesInfo.join("; ")}` : ""}`;
          })
          .join("\n");
        instructionParts.push(cungPhuStr);

        const allStarsStr = Object.entries(thaiAtChart.palaces)
          .filter(([_, p]: [string, any]) => p.stars && p.stars.length > 0)
          .map(([_, p]: [string, any]) => p.name + (p.palaceNum ? `(${p.palaceNum})` : "") + ": " + p.stars.map((s: any) => s.name).join(", "))
          .join("; ");
        instructionParts.push("- TỔNG HỢP SAO TẠI TẤT CẢ 16 CUNG & TRUNG CUNG: " + allStarsStr);
      }

      const systemInstruction = instructionParts.join("\n\n");

      if (isInitialAnalysis) {
        const thaiAtPhases = [
          {
            phaseIndex: 1,
            phaseLabelText: "🔮 1/2. Đang lập Cửu Cung, Bảng Xếp Hạng Xác Suất & 12 Cung Phụ...",
            prompt: `Bạn là Đại Tông Sư Thái Ất Thần Kinh. Hãy thực hiện PHẦN 1/2 của bài luận giải chuyên sâu (100% tiếng Việt thuần túy, không dùng chữ Hán, không dùng ký hiệu toán học LaTeX, tuyệt đối không viết chung chung nước đôi).
PHẦN 1 này bắt buộc trình bày đầy đủ và sắc nét các mục sau:
- Tiêu đề lớn: **<span style="color: #d97706; font-size: 20px; font-weight: bold; margin-bottom: 12px; display: block; border-bottom: 2px solid #d97706; padding-bottom: 4px;">Thái Ất Thần Kinh - Diễn Toán Cơ Trời</span>**
- **0. Tóm Tắt Điều Hành — Top Kịch Bản Xác Suất Hội Tụ Cao Nhất:** Lấy trực tiếp từ **[BẢNG XẾP HẠNG XÁC SUẤT HỘI TỤ]** lập bảng hoặc gạch đầu dòng cực sắc gồm: Top 2 lĩnh vực nổi bật nhất năm ${viewingYear} (ghi rõ **Bậc tin cậy — k/5 tầng — ~XX%**, chiều Thuận lợi/Bất lợi/Hai mặt, kịch bản #1 và lý do thắng thế), Top 2–3 tháng thuận nhất & rủi ro nhất năm ${viewingYear}, và Top 3–5 mốc năm xác suất cao nhất cả đời (ghi rõ tỷ lệ hội tụ nội tại là 16%–92%, không phải định mệnh 100%).
- Vẽ **Đồ bản Cửu Cung Thái Ất 3x3** chuẩn Biệt số (Tốn 9, Ngọ 2, Khôn 7 / Mão 4, Trung 5, Dậu 6 / Cấn 3, Tý 8, Càn 1) bằng bảng HTML, **GIỮ ĐỦ CẢ 8 CUNG GIÁN THẦN** có nhãn rõ từng cung ngay trong 4 ô góc (không bỏ sót hay gộp lẫn sao):
<table class="w-full border-collapse text-center border-2 border-amber-700 bg-amber-50 mb-4">
  <tbody>
    <tr>
      <td class="w-1/3 border border-amber-600 p-2 align-top text-[11px]"><b>Tốn(9) [Góc ĐN]</b><br>Thìn: [...]<br>Tốn(9): [...]<br>Tỵ: [...]</td>
      <td class="w-1/3 border border-amber-600 p-2 align-top text-[11px]"><b>Ngọ(2)</b><br>[Sao: ...]</td>
      <td class="w-1/3 border border-amber-600 p-2 align-top text-[11px]"><b>Khôn(7) [Góc TN]</b><br>Mùi: [...]<br>Khôn(7): [...]<br>Thân: [...]</td>
    </tr>
    <tr>
      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Mão(4)</b><br>[Sao: ...]</td>
      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Trung(5)</b><br>[Sao: ...]</td>
      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Dậu(6)</b><br>[Sao: ...]</td>
    </tr>
    <tr>
      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Cấn(3) [Góc ĐB]</b><br>Sửu: [...]<br>Cấn(3): [...]<br>Dần: [...]</td>
      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Tý(8)</b><br>[Sao: ...]</td>
      <td class="border border-amber-600 p-2 align-top text-[11px]"><b>Càn(1) [Góc TB]</b><br>Tuất: [...]<br>Càn(1): [...]<br>Hợi: [...]</td>
    </tr>
  </tbody>
</table>
- **1. Tổng Quan Tứ Kể, Khí Tiết Khí Cửu Cung, Nạp Giáp & Cốt Cách Bản Mệnh:** Phân tích chi tiết Tuế Kể, Nguyệt Kể, Nhật Kể Nhân Mệnh (Khối Dương), Thời Kế (Khối Dương/Âm), Trạng thái Khí (Vượng-Tướng-Thai-Một-Tù-Tử-Hưu-Phế) của cung Thái Ất theo Tiết Khí sinh, Mệnh/Thân và Tổng Số Kể 4 trụ.
- **2. Cục Diện Toán Chủ - Khách - Định, Ngũ Âm, Tam Tài & 13 Thể Thức Biến:** Luận sâu Chủ/Khách/Định Toán, Ngũ Âm Toán Chủ (lưu ý Giốc là dịch tễ/bệnh dịch, tang chế & biến động bên ngoài — tr.207), tính Hòa/Thái Quá/Bất Cập (phối Âm Dương cung Thái Ất & Nhị Mục), Vô Thiên/Vô Địa/Vô Nhân, Đại/Tham Tướng, Cửa Đủ/Tướng Phát và đủ các Thể thức (Xung, Đối/Cách, Yểm, Tù, Nội/Ngoại Bách, Chặn Quan/Bế/Tính, Cắp Hiệp, Đề Hiệp, Chấp Đề, Đề Cách, Nhị Mục Đồng Cung 1,8,3,7 vs 4,9,2,6, Tứ Quách Cố Đổ).
- **3. Luận Giải Chuyên Sâu 12 Cung Phụ:** Luận sâu đủ 12 cung (Mệnh, Huynh Đệ, Thê Thiếp/Phu Quân, Tử Tức, Tài Bạch, Điền Trạch, Quan Lộc, Nô Bộc, Tật Ách, Phúc Đức, Tướng Mạo, Phụ Mẫu), nêu rõ điểm mạnh/yếu, tương tác sao - Dương/Âm - Nội/Ngoại - Bát Môn - 4 góc thông thần - cung đối xung - quãng tuổi Phi Lộc/Phi Mã/Dương Cửu/Bách Lục và kết luận thẳng cung nào vượng nhất, cung nào dễ phát sinh biến cố nhất.`
          },
          {
            phaseIndex: 2,
            phaseLabelText: "🔮 2/2. Đang chốt Quẻ Dịch, Top Tháng & Xếp Hạng Xác Suất Từng Năm...",
            prompt: `Hãy thực hiện PHẦN 2/2 (hoàn thiện trọn vẹn bài luận Thái Ất Thần Kinh, 100% tiếng Việt thuần túy, bám sát **[BẢNG XẾP HẠNG XÁC SUẤT HỘI TỤ ĐÃ TÍNH SẴN]**, cấm từ ngữ nước đôi khi đã có >= 3/5 tầng hội tụ, không bịa đặt năm ngoài phạm vi dữ liệu).
Kiểm tra phần cuối bài trước: nếu có ý đang dở hãy viết nối liền mạch ngay, sau đó trình bày sắc bén 4 mục cuối:
- **4. Thế Trận Thần Sát, Bát Môn Trực Sử (Năm Sinh) & Cửu Tinh Trực Phù:** Phân tích cơ chế tương tác thực tế của Thái Ất, Văn Xương, Thần Kể, Thủy Kích (theo Can Năm × Ngũ Hành cung), Kể Định, Bộ Tứ Thần, Quân Cơ/Thần Cơ/Dân Cơ, Ngũ Phúc, Đại/Tiểu Du, Phi Phù (nêu rõ chỉ tham khảo hiện đại — tr.240), Bát Môn Trực Sử năm sinh và sao dẫn đầu Cửu Tinh Trực Phù.
- **5. Quẻ Dựng Nghiệp (6 Kỳ Biến Quẻ), Quẻ Lưu Niên Năm ${viewingYear} & Xếp Hạng 12 Tháng Âm Lịch Năm ${viewingYear}:** Phân tích từng chặng 6–9 năm trong 6 Kỳ Biến Quẻ, giải mã Quẻ Lưu Niên + Hào Động (**Đắc vị / Thất vị**) + Quẻ Biến năm ${viewingYear} (ghi rõ việc chia Hào 1–6 theo tháng là quy ước tham khảo hiện đại). Lập rõ **Top 2–3 tháng thuận nhất** (chốt việc nên làm) và **Top 2–3 tháng rủi ro nhất** (chốt việc phải tránh) dựa trên điểm số tháng, cung Phụ Thái Ất tháng, tương tác Tứ Trụ và năm.
- **6. Xếp Hạng Xác Suất Các Năm Trọng Đại & Từng Năm Giai Đoạn ${thaiAtChart?.annualTimeline?.[0]?.year || viewingYear}–${thaiAtChart?.annualTimeline?.[thaiAtChart.annualTimeline.length - 1]?.year || viewingYear + 10}:** Dùng trực tiếp dữ liệu **5 tầng hội tụ** để chốt **#1 và #2** kèm **Bậc tin cậy — k/5 tầng — ~XX%** cho từng câu hỏi:
  + Năm nào đỉnh cao Tài lộc / Thăng chức / Ký hợp đồng lớn (tại sao mạnh hơn năm kế cận, rơi vào Top tháng nào)?
  + Năm nào **Hỷ tín Hôn nhân / Sinh con** vs năm nào **Căng thẳng / Rạn nứt gia đạo** (tách bạch tuyệt đối, không nói chung cả hai)?
  + Năm nào **Mua nhà đất / Xây dựng** vs năm nào **Chuyển chỗ / Rủi ro giấy tờ đất**?
  + Năm nào cảnh giác Sức khỏe / Phẫu thuật / Tai ách (chỉ rõ tạng phủ Ngũ Vận Lục Khí)?
  + Năm nào rủi ro Pháp lý / Tranh chấp / Hao tài (nêu rõ Chủ thắng hay Khách thắng nếu có Nhị Mục)?
  + Điểm qua từng năm từ ${thaiAtChart?.annualTimeline?.[0]?.year || viewingYear} đến ${thaiAtChart?.annualTimeline?.[thaiAtChart.annualTimeline.length - 1]?.year || viewingYear + 10} — mỗi năm ghi thẳng: **Kịch bản #1 (k/5 tầng — ~XX%, Thuận/Bất lợi/Hai mặt)** + **Top tháng thuận / rủi ro** + **1 câu lý do phân hóa**.
- **7. Chiến Lược Dụng Thời & Đạo Cải Mệnh:** Lời khuyên hành động và quản trị rủi ro sát từng mốc năm/tháng xác suất cao đã chốt ở trên.`
          }
        ];

        setThaiAtChat((prev) => [
          ...prev,
          { role: "user", text: "Luận giải lá số Thái Ất Thần Kinh chuyên sâu [Chuẩn nguyên tác]" },
          { role: "model", text: "" },
        ]);

        let continuousModelText = "";
        const invisibleApiHistory: any[] = [];
        const aiInstance = getAI();

        for (let p = 0; p < thaiAtPhases.length; p++) {
          const phase = thaiAtPhases[p];
          setPhaseText(phase.phaseLabelText);

          invisibleApiHistory.push({ role: "user", parts: [{ text: phase.prompt }] });

          const apiContents = invisibleApiHistory.map(msg => {
            if (msg.role === "user" || msg.role === "model") {
              if ("parts" in msg) return msg;
              return { role: msg.role, parts: [{ text: msg.text }] };
            }
            return msg;
          });

          const stream = await aiInstance.models.generateContentStream({
            model: getGeminiModel(),
            contents: apiContents,
            config: {
              systemInstruction: systemInstruction,
              temperature: 0.35,
              maxOutputTokens: 16384,
            },
          });

          let fullResp = "";
          let lastUpdate = Date.now();
          for await (const chunk of stream) {
            fullResp += chunk.text || "";
            const combinedText = continuousModelText + (continuousModelText && fullResp ? "\n\n" : "") + fullResp;

            if (Date.now() - lastUpdate > 50) {
              setThaiAtChat((prev) => {
                if (prev.length === 0) return prev;
                const newChat = [...prev];
                newChat[newChat.length - 1] = {
                  ...newChat[newChat.length - 1],
                  text: stripAiDisclaimer(combinedText),
                };
                return newChat;
              });
              lastUpdate = Date.now();
            }
          }

          // Auto continuation if phase cut off mid-sentence
          let autoRetryCount = 0;
          while (isTruncatedText(fullResp) && autoRetryCount < 3) {
            autoRetryCount++;
            setPhaseText(`🔮 Đang tự động viết tiếp Phần ${p + 1}/2 (Lần ${autoRetryCount})...`);
            const snippet = fullResp.slice(-250);
            const continuationPrompt = `[YÊU CẦU TỰ ĐỘNG NỐI TIẾP]: Đoạn phân tích trước của bạn ở Phần ${p + 1} vừa bị dừng ở giữa chừng tại: "...${snippet}". Hãy BẮT ĐẦU VIẾT NỐI TIẾP NGAY LẬP TỨC từ vị trí dừng dở dang này để hoàn thiện đầy đủ trọn vẹn, tuyệt đối không lặp lại bất kỳ câu chữ nào đã xuất hiện trước đó.`;

            const continuationApiContents = [
              ...invisibleApiHistory.map((msg) => {
                if ("parts" in msg) return msg;
                return { role: msg.role, parts: [{ text: msg.text }] };
              }),
              { role: "model", parts: [{ text: fullResp }] },
              { role: "user", parts: [{ text: continuationPrompt }] },
            ];

            const continuationStream = await aiInstance.models.generateContentStream({
              model: getGeminiModel(),
              contents: continuationApiContents,
              config: {
                systemInstruction: systemInstruction,
                temperature: 0.35,
                maxOutputTokens: 16384,
              },
            });

            const needsSpaceOrNewline = /[.?!:]\s*$/.test(fullResp) ? "\n\n" : (/\s$/.test(fullResp) ? "" : " ");
            let addedPart = "";

            for await (const chunk of continuationStream) {
              addedPart += chunk.text || "";
              const updatedResp = fullResp + (addedPart ? needsSpaceOrNewline + addedPart : "");
              const temporaryText = continuousModelText + (continuousModelText && updatedResp ? "\n\n" : "") + updatedResp;
              setThaiAtChat((prev) => {
                if (prev.length === 0) return prev;
                const newChat = [...prev];
                newChat[newChat.length - 1] = { role: "model", text: stripAiDisclaimer(temporaryText) };
                return newChat;
              });
            }

            if (addedPart.trim().length > 0) {
              fullResp += (addedPart ? needsSpaceOrNewline + addedPart : "");
            } else {
              break;
            }
          }

          continuousModelText += (continuousModelText && fullResp ? "\n\n" : "") + fullResp;
          invisibleApiHistory.push({ role: "model", parts: [{ text: fullResp }] });

          setThaiAtChat((prev) => {
            if (prev.length === 0) return prev;
            const newChat = [...prev];
            newChat[newChat.length - 1] = {
              ...newChat[newChat.length - 1],
              text: stripAiDisclaimer(continuousModelText),
            };
            return newChat;
          });

          if (p < thaiAtPhases.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
        }

        setPhaseText("");
      } else {
        setPhaseText(targetImage ? "🔮 Đang xem câu hỏi & luận giải sát theo hình ảnh..." : "🔮 Đang luận đoán...");
        const rawQuestion = customQuestion || userQuestion.trim();
        let userPrompt = "";
        if (rawQuestion) {
          userPrompt = targetImage
            ? `[CÂU HỎI CỦA TÔI]: ${rawQuestion}\n\n[HƯỚNG DẪN BẮT BUỘC]: Hãy quan sát kỹ hình ảnh tôi đã gửi lên, đồng thời kiểm tra xem trên hình ảnh có câu hỏi, chú thích, ghi chú hoặc khoanh tròn nào không. Hãy tập trung trả lời chính xác, trực diện câu hỏi và bám sát 100% nội dung hình ảnh được gửi lên.`
            : rawQuestion;
        } else if (targetImage) {
          userPrompt = `[YÊU CẦU PHÂN TÍCH HÌNH ẢNH THÁI ẤT THẦN KINH]:
1. TẬP TRUNG XEM CÂU HỎI LÀ GÌ: Hãy quan sát và đọc kỹ xem trên hình ảnh có câu hỏi, thắc mắc, chữ viết tay, chữ in, ghi chú hoặc khoanh tròn nào không. Nếu CÓ câu hỏi kèm theo trong ảnh, hãy ƯU TIÊN GIẢI ĐÁP TRỰC DIỆN, SẮC BÉN VÀ CHÍNH XÁC CÂU HỎI ĐÓ trước tiên!
2. NẾU KHÔNG CÓ CÂU HỎI RIÊNG: Hãy phân tích tập trung, bám sát chính xác các thông tin, đồ bản Cửu Cung, Cục số, vị trí Thái Ất, Văn Xương, Kế Thần, Thủy Kích, thế trận Chủ - Khách hiển thị trực tiếp trong bức ảnh này.
3. LUẬN TẬP TRUNG SÁT HÌNH ẢNH: Đi thẳng vào trọng tâm nội dung trong ảnh, không luận lan man ngoài lề, TUYỆT ĐỐI KHÔNG tự động rập khuôn toàn bộ 12 cung nếu ảnh chỉ thể hiện một phần hoặc người dùng đang hỏi vấn đề cụ thể.
4. TUYỆT ĐỐI KHÔNG lấy ngày giờ hiện tại làm ngày sinh của lá số trong ảnh.`;
        } else {
          userPrompt = "Luận đoán tổng quan lá số Thái Ất.";
        }

        const displayPrompt = rawQuestion
          ? rawQuestion + (targetImage ? " [Kèm 1 hình ảnh]" : "")
          : (targetImage ? "Xem câu hỏi & luận giải tập trung sát hình ảnh gửi lên" : "Luận đoán tổng quan lá số Thái Ất.");
        const apiContents = sanitizeApiContents(thaiAtChat, userPrompt, imageInfo);

        setThaiAtChat((prev) => [
          ...prev,
          { 
            role: "user", 
            text: displayPrompt,
            imageInfo: imageInfo || undefined,
          },
          { role: "model", text: "" },
        ]);
        setUserQuestion("");
        setInterimQuestion("");
        setThaiAtImage(null);

        const aiInstance = getAI();
        const stream = await aiInstance.models.generateContentStream({
          model: getGeminiModel(),
          contents: apiContents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.35,
            maxOutputTokens: 16384,
          },
        });

        let fullResp = "";
        let lastUpdate = Date.now();
        for await (const chunk of stream) {
          fullResp += chunk.text || "";
          if (Date.now() - lastUpdate > 50) {
            setThaiAtChat((prev) => {
              if (prev.length === 0) return prev;
              const newChat = [...prev];
              newChat[newChat.length - 1] = {
                ...newChat[newChat.length - 1],
                text: stripAiDisclaimer(fullResp),
              };
              return newChat;
            });
            lastUpdate = Date.now();
          }
        }

        // Auto-continuation for custom question / image analysis
        let autoRetryCount = 0;
        while (isTruncatedText(fullResp) && autoRetryCount < 3) {
          autoRetryCount++;
          setPhaseText(`🔮 Đang tự động viết tiếp (Lần ${autoRetryCount})...`);
          const snippet = fullResp.slice(-250);
          const continuationPrompt = `[YÊU CẦU TỰ ĐỘNG NỐI TIẾP]: Đoạn trả lời của bạn vừa bị ngắt dở ở: "...${snippet}". Hãy BẮT ĐẦU VIẾT NỐI TIẾP NGAY LẬP TỨC từ vị trí dừng dở dang này để hoàn thành câu trả lời, tuyệt đối không lặp lại bất kỳ câu chữ nào đã xuất hiện trước đó, không chào hỏi lại.`;

          const chatWithPartial = [
            ...thaiAtChat,
            { role: "user" as const, text: displayPrompt, imageInfo: imageInfo || undefined },
            { role: "model" as const, text: fullResp },
          ];
          const continuationApiContents = sanitizeApiContents(chatWithPartial, continuationPrompt);
          
          try {
            const continuationStream = await aiInstance.models.generateContentStream({
              model: getGeminiModel(),
              contents: continuationApiContents,
              config: {
                systemInstruction: systemInstruction,
                temperature: 0.35,
                maxOutputTokens: 16384,
              },
            });

            const needsSpaceOrNewline = /[.?!:]\s*$/.test(fullResp) ? "\n\n" : (/\s$/.test(fullResp) ? "" : " ");
            let addedPart = "";

            for await (const chunk of continuationStream) {
              addedPart += chunk.text || "";
              const mergedText = fullResp + (addedPart ? needsSpaceOrNewline + addedPart : "");
              setThaiAtChat((prev) => {
                if (prev.length === 0) return prev;
                const newChat = [...prev];
                newChat[newChat.length - 1] = {
                  ...newChat[newChat.length - 1],
                  text: stripAiDisclaimer(mergedText),
                };
                return newChat;
              });
            }

            if (addedPart.trim().length > 0) {
              fullResp += (addedPart ? needsSpaceOrNewline + addedPart : "");
            } else {
              break;
            }
          } catch (contErr) {
            console.warn("Lỗi tự động viết tiếp:", contErr);
            break;
          }
        }

        setThaiAtChat((prev) => {
          if (prev.length === 0) return prev;
          const newChat = [...prev];
          newChat[newChat.length - 1] = {
            ...newChat[newChat.length - 1],
            text: fullResp ? stripAiDisclaimer(fullResp) : "Hệ thống AI không phản hồi được nội dung. Vui lòng bấm thử lại hoặc chọn model khác.",
          };
          return newChat;
        });
        setPhaseText("");
      }
    } catch (err: any) {
      if (err?.message !== "API_KEY_MISSING") {
        console.error("AI Error:", err);
      }
      setPhaseText("");
      const errorMsg = handleAIError(err);
      if (err?.message === "API_KEY_MISSING") {
        if (onRequireApiKey) onRequireApiKey();
      }
      setThaiAtChat((prev) => {
        if (prev.length === 0) return prev;
        const newChat = [...prev];
        const existingPartial = newChat[newChat.length - 1]?.text;
        const hasGoodPartial = existingPartial && existingPartial.length > 150;
        newChat[newChat.length - 1] = {
          ...newChat[newChat.length - 1],
          text: hasGoodPartial ? `${existingPartial}\n\n*(Quá trình truyền tải bị gián đoạn: ${errorMsg})*` : errorMsg,
        };
        return newChat;
      });
    } finally {
      setIsAiLoading(false);
      setPhaseText("");
    }
  };

  const chartState = useMemo((): { chart: any | null; error: string | null } => {
    const y = parseInt(inputYear, 10);
    const m = parseInt(inputMonth, 10);
    const d = parseInt(inputDay, 10);

    const hasPartialDate = Boolean(inputYear || inputMonth || inputDay || birthTime !== "");
    const isIncomplete = !inputYear || !inputMonth || !inputDay || birthTime === "";
    if (isIncomplete) {
      return { chart: null, error: null };
    }

    if (isNaN(y) || isNaN(m) || isNaN(d) || y < 1900 || y > 2199 || m < 1 || m > 12 || d < 1 || d > 31) {
      return {
        chart: null,
        error: hasPartialDate ? "Ngày, tháng hoặc năm sinh không hợp lệ (hỗ trợ năm 1900–2199)." : null,
      };
    }

    try {
      let sYear = y;
      let sMonth = m;
      let sDay = d;
      let lYear = y;
      let lMonth = m;
      let lDay = d;

      if (isLunarInput) {
        const lunar = Lunar.fromYmd(y, isLeapMonth ? -m : m, d);
        if (lunar.getYear() !== y || Math.abs(lunar.getMonth()) !== m || lunar.getDay() !== d) {
          return {
            chart: null,
            error: `Ngày Âm lịch ${d}/${m}${isLeapMonth ? " (nhuận)" : ""}/${y} không tồn tại.`,
          };
        }
        const solar = lunar.getSolar();
        sYear = solar.getYear();
        sMonth = solar.getMonth();
        sDay = solar.getDay();
        lYear = lunar.getYear();
        lMonth = Math.abs(lunar.getMonth());
        lDay = lunar.getDay();
      } else {
        const checkDate = new Date(Date.UTC(y, m - 1, d));
        if (
          checkDate.getUTCFullYear() !== y ||
          checkDate.getUTCMonth() + 1 !== m ||
          checkDate.getUTCDate() !== d
        ) {
          return {
            chart: null,
            error: `Ngày Dương lịch ${d}/${m}/${y} không tồn tại.`,
          };
        }
        const solar = Solar.fromYmd(y, m, d);
        const lunar = solar.getLunar();
        lYear = lunar.getYear();
        lMonth = Math.abs(lunar.getMonth());
        lDay = lunar.getDay();
      }

      const input: ThaiAtInput = {
        solarYear: sYear,
        solarMonth: sMonth,
        solarDay: sDay,
        solarHour: Number(birthTime),
        lunarYear: lYear,
        lunarMonth: lMonth,
        lunarDay: lDay,
        isLeapMonth: isLunarInput ? isLeapMonth : false,
        gender: gender,
        viewingYear: viewingYear,
      };
      return { chart: ThaiAtEngine.calculateChart(input), error: null };
    } catch (e) {
      console.error("Error calculating ThaiAtChart", e);
      return {
        chart: null,
        error: isLunarInput
          ? `Không thể lập quẻ: ngày Âm lịch ${d}/${m}${isLeapMonth ? " (nhuận)" : ""}/${y} không hợp lệ (có thể năm đó không có tháng nhuận ${m}).`
          : `Không thể lập quẻ: ngày Dương lịch ${d}/${m}/${y} không hợp lệ.`,
      };
    }
  }, [inputDay, inputMonth, inputYear, birthTime, gender, isLunarInput, isLeapMonth, viewingYear]);

  const thaiAtChart = chartState.chart;
  const dateError = chartState.error;

  const currentYear = new Date().getFullYear();
  const currentAge = thaiAtChart?.viewingAge || (inputYear ? Math.max(1, viewingYear - Number(inputYear) + 1) : 1);
  const currentDaiVan =
    thaiAtChart?.daiVan.find(
      (v: any) => currentAge >= v.startAge && currentAge <= v.endAge,
    ) || thaiAtChart?.daiVan[0];
  const nextDaiVanIndex =
    thaiAtChart && currentDaiVan
      ? thaiAtChart.daiVan.indexOf(currentDaiVan) + 1
      : -1;
  const nextDaiVan =
    thaiAtChart &&
    nextDaiVanIndex >= 0 &&
    nextDaiVanIndex < thaiAtChart.daiVan.length
      ? thaiAtChart.daiVan[nextDaiVanIndex]
      : null;

  const activeAnnualPrediction = useMemo(() => {
    if (!thaiAtChart?.annualTimeline?.length) return null;
    return (
      thaiAtChart.annualTimeline.find((y: any) => y.year === viewingYear) ||
      thaiAtChart.annualTimeline[0]
    );
  }, [thaiAtChart, viewingYear]);

  const thaiAtPalace = useMemo(() => {
    if (!thaiAtChart) return null;
    return Object.values(thaiAtChart.palaces).find((p: any) =>
      p.stars.some((s: any) => s.id === "thai_at"),
    );
  }, [thaiAtChart]);

  const [isExportingAiPDF, setIsExportingAiPDF] = useState(false);
  const [exportingMsgIdx, setExportingMsgIdx] = useState<number | null>(null);

  const handleExportThaiAtAIPDF = async (msgText?: string, questionText?: string, msgIdx?: number) => {
    if (isExportingAiPDF) return;
    setIsExportingAiPDF(true);
    if (msgIdx !== undefined) setExportingMsgIdx(msgIdx);

    try {
      let contentToExport = msgText;
      if (!contentToExport) {
        const modelMsgs = thaiAtChat.filter((m) => m.role === "model" && m.text);
        if (modelMsgs.length > 0) {
          contentToExport = modelMsgs
            .map((m, i) => (modelMsgs.length > 1 ? `### **Phần Luận Giải ${i + 1}**\n\n${m.text}` : m.text))
            .join("\n\n---\n\n");
        }
      }

      if (!contentToExport || !contentToExport.trim()) return;

      const timeLabel = birthTime !== "" ? `Giờ ${birthTime}:00` : "Chưa chọn giờ";
      const metadataItems: { label: string; value: string }[] = [
        { label: "Thời gian lập quẻ", value: `${inputDay || date?.day || 1}/${inputMonth || date?.month || 1}/${inputYear || date?.year || currentYear} (${timeLabel})` },
      ];

      if (thaiAtChart) {
        if (thaiAtChart.canchi) metadataItems.push({ label: "Can Chi (Âm lịch)", value: thaiAtChart.canchi });
        if (thaiAtChart.kyName || thaiAtChart.cuc) {
          metadataItems.push({ label: "Kỷ & Cục", value: `${thaiAtChart.kyName || ""} - Cục số ${thaiAtChart.cuc || ""}` });
        }
        if (thaiAtChart.chuToan) metadataItems.push({ label: "Chủ Toán", value: String(thaiAtChart.chuToan) });
        if (thaiAtChart.khachToan) metadataItems.push({ label: "Khách Toán", value: String(thaiAtChart.khachToan) });
      }

      const fileName = `LuanGiai_ThaiAt_${inputDay || 1}_${inputMonth || 1}_${inputYear || currentYear}`;

      await exportAnalysisToPDF({
        title: "LUẬN GIẢI THÁI ẤT THẦN KINH",
        category: "THÁI ẤT THẦN KINH - DỰ ĐOÁN HỌC",
        subtitle: "Bát Quái Linh Phương • Luận Giải Cục Quái & Vận Mệnh",
        metadata: metadataItems,
        question: questionText || userQuestion || undefined,
        contentMarkdown: cleanLatexMath(ensureAiDisclaimer(contentToExport)),
        fileName,
      });
    } catch (err) {
      console.error("Failed to export Thai At AI PDF:", err);
    } finally {
      setIsExportingAiPDF(false);
      setExportingMsgIdx(null);
    }
  };

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save("ThaiAt_Report_" + inputYear + inputMonth + inputDay + ".pdf");
    } catch (error) {
      console.error("Export PDF error:", error);
    }
  };

  const handleExportImage = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = "ThaiAt_Report_" + inputYear + inputMonth + inputDay + ".png";
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Export Image error:", error);
    }
  };

  const GRID_POSITIONS: Record<string, string> = {
    t1: "5 / 3 / 6 / 4",
    t2: "5 / 2 / 6 / 3",
    t3: "5 / 1 / 6 / 2",
    t4: "4 / 1 / 5 / 2",
    t5: "3 / 1 / 4 / 2",
    t6: "2 / 1 / 3 / 2",
    t7: "1 / 1 / 2 / 2",
    t8: "1 / 2 / 2 / 3",
    t9: "1 / 3 / 2 / 4",
    t10: "1 / 4 / 2 / 5",
    t11: "1 / 5 / 2 / 6",
    t12: "2 / 5 / 3 / 6",
    t13: "3 / 5 / 4 / 6",
    t14: "4 / 5 / 5 / 6",
    t15: "5 / 5 / 6 / 6",
    t16: "5 / 4 / 6 / 5",
  };

  const getPalaceColor = (
    cungId: string,
    menhCung?: string,
    thanCung?: string,
    isSelected?: boolean,
  ) => {
    if (menhCung && cungId === menhCung)
      return "bg-blue-100 ring-2 ring-blue-700 shadow-lg z-20";
    if (thanCung && cungId === thanCung)
      return "bg-amber-100 ring-2 ring-amber-800 shadow-lg z-20";
    if (isSelected) return "bg-amber-200 ring-2 ring-amber-600 z-10 shadow-md";
    return "bg-[#fffcf0] ring-1 ring-amber-400/30 hover:bg-amber-50 shadow-sm";
  };

  return (
    <div className="flex flex-col w-full max-w-full mx-auto gap-3 sm:gap-6 px-0 sm:px-1">
      <div className="bg-white rounded-2xl p-2.5 sm:p-3 shadow-sm border border-slate-200 grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 items-end overflow-hidden">
        <div className="flex flex-col col-span-2 sm:col-span-1">
          <label className="text-[9px] uppercase font-bold text-slate-400 mb-1 leading-none">
            Họ và tên
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập họ tên"
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm w-full outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
        <div className="flex flex-col shrink-0 col-span-1">
          <label className="text-[9px] uppercase font-bold text-slate-400 mb-1 leading-none">
            GT & Giờ
          </label>
          <div className="flex gap-1.5">
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as "nam" | "nu")}
              className="px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm w-16 sm:w-20 outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="nam">Nam</option>
              <option value="nu">Nữ</option>
            </select>
            <select
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm flex-1 outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">-- Giờ --</option>
              {Array.from({ length: 24 }).map((_, i) => (
                <option key={i} value={i}>
                  {i}:00
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col col-span-1">
          <label className="text-[9px] uppercase font-bold text-slate-400 mb-1 leading-none">
            Lịch chọn
          </label>
          <div className="flex bg-slate-100/80 rounded-lg p-0.5 shadow-inner border border-slate-200/55 h-[34px] items-center">
            <button
              type="button"
              onClick={() => {
                setIsLunarInput(false);
                setIsLeapMonth(false);
              }}
              className={"flex-1 h-full rounded text-[10px] font-bold transition-all " + (!isLunarInput ? "bg-white text-amber-700 shadow-sm" : "text-slate-500 hover:text-slate-700")}
            >
              DL
            </button>
            <button
              type="button"
              onClick={() => setIsLunarInput(true)}
              className={"flex-1 h-full rounded text-[10px] font-bold transition-all " + (isLunarInput ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-700")}
            >
              ÂL
            </button>
          </div>
          {isLunarInput && (
            <label className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isLeapMonth}
                onChange={(e) => setIsLeapMonth(e.target.checked)}
                className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500 w-3 h-3"
              />
              <span>Tháng nhuận</span>
            </label>
          )}
        </div>
        <div className="flex flex-col col-span-2">
          <div className="flex justify-between items-center mb-1">
            <label className="text-[9px] uppercase font-bold text-slate-400 leading-none">
              Ngày Sinh {isLunarInput ? (isLeapMonth ? "(ÂL Nhuận)" : "(ÂL)") : "(DL)"}
            </label>
            <div className="flex items-center gap-2">
              {(inputDay || inputMonth || inputYear || birthTime) && (
                <button
                  type="button"
                  onClick={() => {
                    setInputDay("");
                    setInputMonth("");
                    setInputYear("");
                    setBirthTime("");
                    setIsLeapMonth(false);
                  }}
                  className="text-[9px] font-bold text-slate-400 hover:text-rose-600 leading-none cursor-pointer"
                  title="Xóa trắng để tự điền lại"
                >
                  Xóa trắng
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setIsLunarInput(false);
                  setIsLeapMonth(false);
                  setInputDay(String(now.getDate()));
                  setInputMonth(String(now.getMonth() + 1));
                  setInputYear(String(now.getFullYear()));
                  setBirthTime(String(now.getHours()));
                }}
                className="text-[9px] font-bold text-amber-600 hover:text-amber-800 leading-none cursor-pointer"
              >
                Lấy giờ hiện tại
              </button>
            </div>
          </div>
          <div className="flex gap-1.5 min-w-0">
            <input
              type="number"
              value={inputDay}
              onChange={(e) => setInputDay(e.target.value)}
              placeholder="Ngày"
              className="px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm flex-1 min-w-0 outline-none focus:ring-2 focus:ring-amber-500/20 text-center font-bold"
            />
            <input
              type="number"
              value={inputMonth}
              onChange={(e) => setInputMonth(e.target.value)}
              placeholder="Tháng"
              className="px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm flex-1 min-w-0 outline-none focus:ring-2 focus:ring-amber-500/20 text-center font-bold"
            />
            <input
              type="number"
              value={inputYear}
              onChange={(e) => setInputYear(e.target.value)}
              placeholder="Năm"
              className="px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm flex-[1.5] min-w-0 outline-none focus:ring-2 focus:ring-amber-500/20 text-center font-bold"
            />
            <div className="flex flex-col shrink-0 w-20">
              <input
                type="number"
                value={viewingYearInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  setViewingYearInput(raw);
                  const val = parseInt(raw, 10);
                  if (!isNaN(val) && val >= 1900 && val <= 2199) setViewingYear(val);
                  else if (raw === "") setViewingYear(new Date().getFullYear());
                }}
                onBlur={() => {
                  const val = parseInt(viewingYearInput, 10);
                  if (isNaN(val) || val < 1900 || val > 2199) {
                    setViewingYearInput(String(viewingYear));
                  }
                }}
                title="Năm xem vận hạn chi tiết"
                placeholder="Năm xem"
                className="px-1.5 py-1.5 bg-amber-50 border border-amber-300 text-amber-950 rounded-lg text-sm w-full outline-none focus:ring-2 focus:ring-amber-500/30 text-center font-bold"
              />
            </div>
          </div>
        </div>
      </div>

      {!thaiAtChart ? (
        <div className="p-8 sm:p-12 text-center text-slate-500 bg-white rounded-3xl border border-dashed border-amber-300 shadow-sm flex flex-col items-center justify-center gap-3">
          <div className={"w-12 h-12 rounded-2xl flex items-center justify-center text-2xl font-black " + (dateError ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600")}>
            {dateError ? "⚠️" : "⚡"}
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {dateError ? "Ngày sinh không hợp lệ" : "Chưa lập quẻ Thái Ất Thần Kinh"}
            </h3>
            <p className={"text-xs mt-1 max-w-md " + (dateError ? "text-rose-600 font-medium" : "text-slate-400")}>
              {dateError || "Vui lòng nhập ngày, tháng, năm sinh và chọn giờ ở trên để lập quẻ và an sao Thái Ất."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setIsLunarInput(false);
              setIsLeapMonth(false);
              setInputDay(String(now.getDate()));
              setInputMonth(String(now.getMonth() + 1));
              setInputYear(String(now.getFullYear()));
              setBirthTime(String(now.getHours()));
            }}
            className="mt-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-600/20 transition-all cursor-pointer"
          >
            Lập Quẻ Theo Giờ Hiện Tại
          </button>
        </div>
      ) : (
        <Fragment>
          <div
            ref={reportRef}
            className="flex flex-col w-full gap-4 bg-[#f2e6d0] p-1 sm:p-2 rounded-3xl border border-amber-300 shadow-inner"
            style={{ minHeight: "800px" }}
          >
            <div className="bg-[#e6d5ba] rounded-2xl p-3 sm:p-4 shadow-sm border border-amber-300 flex flex-col md:flex-row justify-between items-center gap-3">
              <div className="text-center md:text-left">
                <h2 className="text-base font-bold uppercase tracking-wider text-amber-950 font-sans">
                  Bàn Thái Ất Thần Kinh (Nhân Mệnh Kể Ngày • 16 Cung)
                </h2>
                <div className="text-xs text-amber-900 mt-1 flex flex-wrap justify-center md:justify-start gap-x-2.5 gap-y-1 font-medium">
                  <span>Họ tên: <strong className="text-amber-950 font-bold">{fullName || "Chưa nhập"}</strong></span>
                  <span className="hidden md:inline text-amber-300/70">|</span>
                  <span>Giới tính: <strong className="text-amber-950 font-bold">{gender === "nam" ? "Nam" : "Nữ"}</strong> ({thaiAtChart.isClockwise ? "Thuận" : "Nghịch"})</span>
                  <span className="hidden md:inline text-amber-300/70">|</span>
                  <span>Can Chi: <strong className="text-amber-950 font-bold">{thaiAtChart.canchi}</strong></span>
                  <span className="hidden md:inline text-amber-300/70">|</span>
                  <span>Ngày Chịu Khí: <strong className="text-amber-950 font-bold">{thaiAtChart.ngayChiuKhi}</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3 items-center bg-white/70 px-3 py-1.5 rounded-xl border border-amber-200/70 shadow-xs">
                <div className="flex flex-col items-center">
                  <span className="text-[9px] uppercase font-bold text-amber-800/70 leading-none">Tổng Kể</span>
                  <span className="text-sm font-bold text-amber-950 font-mono leading-tight mt-0.5">{thaiAtChart.tongSoKe}</span>
                </div>
                <div className="w-px h-6 bg-amber-300/60"></div>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] uppercase font-bold text-amber-800/70 leading-none">Cục Ngày</span>
                  <span className="text-sm font-bold text-red-700 font-mono leading-tight mt-0.5">N{thaiAtChart.nguyenNgay}·C{thaiAtChart.cucNgay}</span>
                </div>
                <div className="w-px h-6 bg-amber-300/60"></div>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] uppercase font-bold text-amber-800/70 leading-none">Cục Giờ</span>
                  <span className="text-sm font-bold text-amber-950 font-mono leading-tight mt-0.5">{thaiAtChart.cucGio} ({thaiAtChart.isYangTime ? "D+" : "Â-"})</span>
                </div>
                <div className="w-px h-6 bg-amber-300/60"></div>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] uppercase font-bold text-amber-800/70 leading-none">Chủ/Khách/Định</span>
                  <span className="text-sm font-bold text-blue-800 font-mono leading-tight mt-0.5">{thaiAtChart.chuToan}/{thaiAtChart.khachToan}/{thaiAtChart.dinhToan}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-12 flex flex-col items-center w-full">
                <div className="relative w-full aspect-[7/11] max-w-sm sm:max-w-md md:max-w-lg lg:max-w-xl rounded-[1rem] sm:rounded-[2rem] p-0.5 sm:p-1 bg-[#dfc9a5] border-2 border-amber-400/30 shadow-2xl overflow-hidden mx-auto shrink-0">
                  <div className="absolute inset-0 grid grid-cols-5 grid-rows-5 h-full w-full p-1.5 sm:p-3 gap-1 sm:gap-2">
                    {THAI_AT_16_PALACES.map((cung) => {
                      const pInfo = thaiAtChart.palaces[cung.id];
                      const gridArea = GRID_POSITIONS[cung.id];
                      const isActive = selectedCung === cung.id;

                      return (
                        <div
                          key={cung.id}
                          onClick={() => setSelectedCung(cung.id)}
                          style={{ gridArea }}
                          className={"relative rounded-lg sm:rounded-xl cursor-pointer transition-all duration-300 flex flex-col items-center justify-between p-1 sm:p-1.5 overflow-hidden group hover:-translate-y-1 hover:shadow-lg border-opacity-70 " + getPalaceColor(cung.id, thaiAtChart.menhCung, thaiAtChart.thanCung, isActive)}
                        >
                          <div className="flex flex-col w-full items-center flex-grow">
                            <div className="font-bold text-slate-800 z-10 flex flex-col items-center justify-center w-full text-center mb-0.5 truncate">
                              <span className="font-sans leading-tight truncate text-[10px] sm:text-[11.5px] tracking-wider font-bold uppercase text-slate-800">
                                {cung.name}
                              </span>
                              <div className="flex flex-row flex-wrap justify-center items-center gap-1 mt-0.5 opacity-95">
                                {pInfo.isMenh && <span className="text-blue-700 bg-blue-50 px-1 rounded text-[8px] sm:text-[8.5px] font-bold uppercase truncate">Mệnh</span>}
                                {pInfo.isThan && <span className="text-amber-700 bg-amber-50 px-1 rounded text-[8px] sm:text-[8.5px] font-bold uppercase truncate">Thân</span>}
                              </div>
                            </div>

                            <div className="flex flex-col gap-0 w-full z-10 items-center justify-start">
                              {pInfo.stars.map((star: any, idx: number) => (
                                <div
                                  key={idx}
                                  className={"text-[8.5px] sm:text-[9.5px] text-center w-full tracking-tight font-medium leading-tight truncate " + 
                            (star.id === "thai_at" ? "text-red-700 font-bold" : "") + " " +
                            (star.id === "van_xuong" ? "text-blue-700 font-bold" : "") + " " +
                            (star.id === "khach_muc" ? "text-purple-700 font-bold" : "") + " " +
                            (star.id === "dai_tuong" || star.id === "tieu_tuong" ? "text-emerald-700 font-bold" : "") + " " +
                            (star.type === "phu" ? "text-slate-500 text-[8px] sm:text-[8.5px]" : "") + " " +
                            (star.type === "du" ? "text-amber-700 font-semibold" : "") + " " +
                            (star.type === "chinh" && !["thai_at", "van_xuong", "khach_muc", "dai_tuong", "tieu_tuong"].includes(star.id) ? "text-indigo-700 font-semibold" : "")
                          }
                                >
                                  {star.name}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="mt-auto flex flex-col pt-0.5 z-20 w-full rounded-t-sm">
                            <div className={"h-[11px] sm:h-[13px] flex items-center justify-center text-[7px] sm:text-[8px] leading-none font-bold uppercase tracking-wider " + (pInfo.batMon ? "text-blue-700 font-bold" : "")}>
                              {pInfo.batMon || ""}
                            </div>
                            <div className={"h-[18px] sm:h-[22px] flex items-center justify-center text-[10px] sm:text-xs font-bold text-amber-950 uppercase tracking-wide text-center truncate pt-0.5 w-full " + (pInfo.cungPhu ? "border-t border-amber-200/60 shadow-[0_-2px_4px_rgba(0,0,0,0.02)]" : "border-t border-transparent")}>
                              {pInfo.cungPhu || ""}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <div className="col-start-2 col-end-5 row-start-2 row-end-5 rounded-3xl border-2 border-amber-900/40 bg-white/95 m-1 flex flex-col items-center justify-center p-1 sm:p-2 shadow-inner z-0">
                      <h3 className="font-sans font-bold text-amber-950 text-xs sm:text-sm mb-1 leading-none uppercase tracking-wide truncate w-full text-center">
                        Tính Mệnh Thái Ất
                      </h3>

                      <div className="grid grid-cols-3 grid-rows-3 gap-0.5 w-full h-full flex-grow">
                        {THAI_AT_9_PALACE_GRID.map((cc, i) => {
                          if (cc.id === "trung") {
                            const trungInfo = thaiAtChart.palaces["trung"];
                            return (
                              <div key={i} className="bg-white/95 border border-solid border-amber-300 rounded-xl flex flex-col items-center justify-center p-1 text-center shadow-md ring-2 ring-amber-100/50 z-10 relative overflow-hidden">
                                <span className="text-[9.5px] sm:text-xs tracking-wider font-bold text-amber-900 uppercase leading-none mb-0.5">TRUNG {cc.num}</span>
                                <div className="flex flex-col items-center justify-center gap-0.5 w-full">
                                  <div className="flex items-center gap-1 text-[9.5px] sm:text-[11px]">
                                    <span className="text-slate-500 font-semibold">Mệnh:</span>
                                    <span className="font-bold text-blue-700">{thaiAtChart.palaces[thaiAtChart.menhCung]?.name}</span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[9.5px] sm:text-[11px]">
                                    <span className="text-slate-500 font-semibold">Thân:</span>
                                    <span className="font-bold text-amber-700">{thaiAtChart.palaces[thaiAtChart.thanCung]?.name}</span>
                                  </div>
                                  <div className="flex flex-col items-center w-full max-h-[42px] overflow-y-auto no-scrollbar">
                                    {trungInfo?.stars?.map((star: any, sIdx: number) => (
                                      <span key={sIdx} className="text-[7.5px] font-semibold text-indigo-700 leading-tight truncate w-full">{star.name}</span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          const pInfo = thaiAtChart.palaces[cc.id];
                          return (
                            <div key={i} className={"rounded-xl border border-solid border-amber-200 shadow-sm flex flex-col items-center justify-between p-1 transition-all overflow-hidden " + (pInfo?.isMenh ? "bg-blue-50/80 ring-1 ring-blue-300" : pInfo?.isThan ? "bg-amber-50/80 ring-1 ring-amber-300" : "bg-white/80")}>
                              <div className="text-[9.5px] sm:text-xs tracking-wider font-bold text-slate-700 uppercase leading-none mt-0.5">{cc.name} {cc.num}</div>
                              <div className="flex flex-col items-center justify-start flex-grow overflow-y-auto no-scrollbar w-full mt-0.5">
                                {pInfo?.stars?.map((star: any, sIdx: number) => (
                                  <span key={sIdx} className={"text-[7.5px] sm:text-[8.5px] font-semibold leading-tight truncate w-full text-center " + (star.id === "thai_at" ? "text-red-600 font-bold" : star.type === "phu" ? "text-slate-400 text-[7px]" : "text-indigo-700")}>{star.name}</span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {selectedCung && thaiAtChart.palaces[selectedCung] && (
              <div className="bg-white/90 rounded-2xl p-3 sm:p-4 border border-amber-300/80 shadow-sm text-xs text-slate-700">
                <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-amber-200/70">
                  <div className="font-bold text-amber-950 uppercase tracking-wide flex items-center gap-2">
                    <span>Cung {thaiAtChart.palaces[selectedCung].name}{thaiAtChart.palaces[selectedCung].palaceNum ? ` (Biệt số ${thaiAtChart.palaces[selectedCung].palaceNum})` : " (Gián thần)"}</span>
                    {thaiAtChart.palaces[selectedCung].cungPhu && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-md text-[10px]">{thaiAtChart.palaces[selectedCung].cungPhu}</span>
                    )}
                    {thaiAtChart.palaces[selectedCung].batMon && (
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded-md text-[10px]">Môn {thaiAtChart.palaces[selectedCung].batMon}</span>
                    )}
                  </div>
                  <button type="button" onClick={() => setSelectedCung(null)} className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer" title="Đóng chi tiết cung">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="font-semibold text-amber-900">Các sao đóng cung: </span>
                    <span>{thaiAtChart.palaces[selectedCung].stars.map((s: any) => s.name).join(", ") || "Không có sao"}</span>
                  </div>
                  {(thaiAtChart.palaces[selectedCung].phiLocAges?.length || thaiAtChart.palaces[selectedCung].phiMaAges?.length || thaiAtChart.palaces[selectedCung].hanDuongCuu?.length || thaiAtChart.palaces[selectedCung].hanBachLuc?.length) ? (
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {thaiAtChart.palaces[selectedCung].phiLocAges?.length ? <span><strong>Phi Lộc:</strong> {thaiAtChart.palaces[selectedCung].phiLocAges?.join(", ")} tuổi</span> : null}
                      {thaiAtChart.palaces[selectedCung].phiMaAges?.length ? <span><strong>Phi Mã:</strong> {thaiAtChart.palaces[selectedCung].phiMaAges?.join(", ")} tuổi</span> : null}
                      {thaiAtChart.palaces[selectedCung].hanDuongCuu?.length ? <span><strong>Hạn Dương Cửu:</strong> {thaiAtChart.palaces[selectedCung].hanDuongCuu?.join(", ")} tuổi</span> : null}
                      {thaiAtChart.palaces[selectedCung].hanBachLuc?.length ? <span><strong>Hạn Bách Lục:</strong> {thaiAtChart.palaces[selectedCung].hanBachLuc?.join(", ")} tuổi</span> : null}
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
              <div className="bg-white/85 rounded-2xl p-3 border border-amber-200/80 shadow-xs space-y-1">
                <div className="font-bold text-amber-950 uppercase text-[11px] tracking-wide border-b border-amber-100 pb-1">Tứ Kể & Toán Số</div>
                <p><strong className="text-slate-700">Tuế Kể:</strong> {thaiAtChart.kyName} · Cục {thaiAtChart.cuc} (Kỷ dư {thaiAtChart.kyDu})</p>
                <p><strong className="text-slate-700">Nhật Kể (Khối Dương):</strong> Nguyên {thaiAtChart.nguyenNgay} · Cục {thaiAtChart.cucNgay}</p>
                <p><strong className="text-slate-700">Chủ / Khách / Định:</strong> {thaiAtChart.chuToan} ({thaiAtChart.toanAnalysis.chuNature}) / {thaiAtChart.khachToan} / {thaiAtChart.dinhToan}</p>
                {thaiAtChart.natalSolarTermState && (
                  <p className="text-[11px] text-amber-900 font-medium pt-0.5">
                    Tiết <strong>{thaiAtChart.natalSolarTermState.solarTermName}</strong> · Cung {thaiAtChart.natalSolarTermState.palaceNum} khí <strong>{thaiAtChart.natalSolarTermState.qiState}</strong>
                  </p>
                )}
              </div>

              <div className="bg-white/85 rounded-2xl p-3 border border-amber-200/80 shadow-xs space-y-1">
                <div className="font-bold text-amber-950 uppercase text-[11px] tracking-wide border-b border-amber-100 pb-1">Quẻ Dịch & Hào Động ({viewingYear})</div>
                <p><strong className="text-slate-700">Quẻ Dựng Nghiệp:</strong> Số {thaiAtChart.queDungNghiep.number} - <span className="font-bold text-amber-900">{thaiAtChart.queDungNghiep.name}</span></p>
                <p><strong className="text-slate-700">Quẻ Lưu Niên ({currentAge}t):</strong> <span className="font-bold text-blue-800">{thaiAtChart.queLuuNien.name}</span></p>
                {thaiAtChart.queLuuNienMovingLine && (
                  <p className="text-[11px] text-emerald-800 font-semibold">
                    Động {thaiAtChart.queLuuNienMovingLine.lineLabel} → <strong>{thaiAtChart.queLuuNienMovingLine.changedHexagramName}</strong>
                  </p>
                )}
                <p><strong className="text-slate-700">Ngày Chịu Khí:</strong> {thaiAtChart.ngayChiuKhi} · Bát Môn: {thaiAtChart.batMonTrucSu}</p>
              </div>

              <div className="bg-white/85 rounded-2xl p-3 border border-amber-200/80 shadow-xs space-y-1">
                <div className="font-bold text-amber-950 uppercase text-[11px] tracking-wide border-b border-amber-100 pb-1">Phi Lộc - Phi Mã & Vận Hạn</div>
                <p><strong className="text-slate-700">Lộc Chủ:</strong> {thaiAtChart.locChu}</p>
                <p><strong className="text-slate-700">Phi Lộc:</strong> {thaiAtChart.phiLoc.slice(0, 4).map((x: any) => `${x.age}t(${x.chi})`).join(", ")}...</p>
                <p><strong className="text-slate-700">Phi Mã:</strong> {thaiAtChart.phiMa.slice(0, 4).map((x: any) => `${x.age}t(${x.chi})`).join(", ")}...</p>
                <p><strong className="text-slate-700">Đại Hạn ({currentAge}t):</strong> {thaiAtChart.palaces[currentDaiVan?.palaceId]?.name || ""} ({thaiAtChart.palaces[currentDaiVan?.palaceId]?.cungPhu || ""})</p>
              </div>

              <div className="bg-white/85 rounded-2xl p-3 border border-amber-200/80 shadow-xs space-y-1">
                <div className="font-bold text-amber-950 uppercase text-[11px] tracking-wide border-b border-amber-100 pb-1">Thể Thức & Ngũ Vận Lục Khí</div>
                <p><strong className="text-slate-700">Trung Vận:</strong> {thaiAtChart.nguVanLucKhi.trungVan} · {thaiAtChart.nguVanLucKhi.thaiThieu}</p>
                <p><strong className="text-slate-700">Tư Thiên / Tại Tuyền:</strong> {thaiAtChart.nguVanLucKhi.tuThien} / {thaiAtChart.nguVanLucKhi.taiTuyen}</p>
                <p><strong className="text-slate-700">Vận Khí:</strong> {thaiAtChart.nguVanLucKhi.vanKhiRelation}</p>
                <p className={"text-[11px] font-medium pt-0.5 " + (thaiAtChart.tuQuachCoDo ? "text-red-700 font-bold" : "text-rose-800")}>{thaiAtChart.theThuc[0]}</p>
              </div>
            </div>

            {activeAnnualPrediction && (
              <div className="bg-white/90 rounded-2xl p-3 sm:p-4 border border-amber-300/80 shadow-sm space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-200/70">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-700" />
                    <span className="font-bold text-amber-950 uppercase tracking-wide text-xs sm:text-sm">
                      Định Thời Sự Kiện Cụ Thể • Năm {viewingYear} ({activeAnnualPrediction.yearGanZhi}, {activeAnnualPrediction.age} tuổi âm)
                    </span>
                    <span className={"px-2 py-0.5 rounded-full text-[10px] font-bold uppercase " + (
                      activeAnnualPrediction.yearRating === "Đại Vượng" || activeAnnualPrediction.yearRating === "Hanh Thông"
                        ? "bg-emerald-100 text-emerald-800"
                        : activeAnnualPrediction.yearRating === "Hung Hiểm" || activeAnnualPrediction.yearRating === "Biến Động"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-900"
                    )}>
                      {activeAnnualPrediction.yearRating}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateViewingYear(Math.max(1900, viewingYear - 1))}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg font-bold text-amber-900 cursor-pointer"
                    >
                      −1 năm
                    </button>
                    <button
                      type="button"
                      onClick={() => updateViewingYear(new Date().getFullYear())}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg font-bold text-amber-900 cursor-pointer"
                    >
                      Năm nay
                    </button>
                    <button
                      type="button"
                      onClick={() => updateViewingYear(Math.min(2199, viewingYear + 1))}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg font-bold text-amber-900 cursor-pointer"
                    >
                      +1 năm
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "year", label: `Chi tiết năm ${viewingYear}`, icon: Crosshair },
                    { id: "months", label: `12 Tháng ÂL năm ${viewingYear}`, icon: Clock },
                    { id: "milestones", label: "Các năm trọng đại cả đời", icon: TrendingUp },
                    { id: "kybien", label: "6 Kỳ Biến Quẻ & Khí cung", icon: Activity },
                  ].map((tab) => {
                    const IconComp = tab.icon;
                    const active = activeForecastTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveForecastTab(tab.id as any)}
                        className={"flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer " + (
                          active
                            ? "bg-amber-800 text-white shadow-sm"
                            : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                        )}
                      >
                        <IconComp className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {activeForecastTab === "year" && (
                  <div className="space-y-2.5">
                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-amber-950 font-medium leading-relaxed">
                      {activeAnnualPrediction.keySummary}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {activeAnnualPrediction.convergedSignals.map((sig: any, idx: number) => (
                        <div
                          key={idx}
                          className={"p-2.5 rounded-xl border space-y-1 " + (
                            sig.severity === "Đại Cát" || sig.severity === "Cát"
                              ? "bg-emerald-50/60 border-emerald-200"
                              : sig.severity === "Đại Hung" || sig.severity === "Cảnh Báo"
                                ? "bg-rose-50/60 border-rose-200"
                                : "bg-slate-50 border-slate-200"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-800">{sig.category}</span>
                            <span className={"text-[10px] font-bold px-1.5 py-0.5 rounded " + (
                              sig.severity === "Đại Cát" || sig.severity === "Cát"
                                ? "bg-emerald-200/70 text-emerald-900"
                                : sig.severity === "Đại Hung" || sig.severity === "Cảnh Báo"
                                  ? "bg-rose-200/70 text-rose-900"
                                  : "bg-slate-200 text-slate-700"
                            )}>{sig.severity}</span>
                          </div>
                          <div className="font-semibold text-amber-950">{sig.title}</div>
                          <div className="text-[11px] text-slate-600"><strong>Cơ sở:</strong> {sig.cause}</div>
                          <div className="text-[11.5px] text-slate-800 font-medium"><strong>Sự việc cụ thể:</strong> {sig.concretePrediction}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeForecastTab === "months" && thaiAtChart.monthlyForecasts && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {thaiAtChart.monthlyForecasts.map((mf: any) => (
                      <div key={mf.month} className="p-2.5 rounded-xl border border-amber-200/70 bg-[#fffcf5] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-950">Tháng {mf.month} ÂL ({mf.monthCanChi})</span>
                          <span className={"text-[10px] font-bold px-1.5 py-0.5 rounded " + (
                            mf.luckTag === "Đại Cát" || mf.luckTag === "Thuận Lợi"
                              ? "bg-emerald-100 text-emerald-800"
                              : mf.luckTag === "Bất Lợi" || mf.luckTag === "Cẩn Trọng"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-900"
                          )}>{mf.luckTag}</span>
                        </div>
                        <div className="text-[11px] text-slate-700 font-medium">{mf.summary}</div>
                        <div className="text-[11px] text-slate-600">{mf.actionAdvice}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activeForecastTab === "milestones" && thaiAtChart.lifetimeMilestones && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {thaiAtChart.lifetimeMilestones.map((ms: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-xl border border-amber-200 bg-[#fffcf5] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-950">
                            Năm {ms.year} ({ms.yearGanZhi} • {ms.age} tuổi)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              updateViewingYear(ms.year);
                              setActiveForecastTab("year");
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-md cursor-pointer"
                          >
                            Xem năm này
                          </button>
                        </div>
                        <div className="text-[11px] font-bold text-blue-800">{ms.type} — {ms.headline}</div>
                        <div className="text-[11px] text-slate-600"><strong>Cơ sở hội tụ:</strong> {ms.triggers.join(", ")}</div>
                        <div className="text-[11px] text-slate-800 font-medium">{ms.concreteOutcome}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activeForecastTab === "kybien" && thaiAtChart.sixKyBienQue && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {thaiAtChart.sixKyBienQue.slice(0, 6).map((kb: any) => {
                        const isActiveKy = currentAge >= kb.startAge && currentAge <= kb.endAge;
                        return (
                          <div
                            key={kb.kyIndex}
                            className={"p-2.5 rounded-xl border space-y-1 " + (
                              isActiveKy ? "bg-amber-100/70 border-amber-500 ring-1 ring-amber-400" : "bg-[#fffcf5] border-amber-200"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-amber-950">Kỳ {kb.kyIndex} ({kb.startAge}–{kb.endAge} tuổi)</span>
                              <span className="text-[10px] font-semibold text-amber-800">{kb.yearsPerLine} năm</span>
                            </div>
                            <div className="text-[11px] font-semibold text-blue-900">
                              {kb.hexagramName} động {kb.lineLabel} → <strong>{kb.changedHexagramName}</strong>
                            </div>
                            <div className="text-[11px] text-slate-600">{kb.changedMeaning}</div>
                          </div>
                        );
                      })}
                    </div>
                    {thaiAtChart.starInteractions?.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-slate-800 space-y-1">
                        <div className="font-bold text-amber-950">Tương tác bộ sao đặc biệt trong lá số:</div>
                        {thaiAtChart.starInteractions.map((txt: string, i: number) => (
                          <div key={i}>• {txt}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Fragment>
      )}

          <div className="w-full max-w-full flex flex-col gap-3 mt-3 sm:mt-5 min-w-0 px-0">
            <div className="bg-[#f2e6d0] rounded-xl sm:rounded-2xl border border-amber-300 shadow-md overflow-hidden flex flex-col w-full min-w-0 p-0.5 sm:p-1.5">
              <div className="bg-[#e6d5ba] px-2.5 py-2 sm:px-4 sm:py-3 rounded-lg sm:rounded-xl border-b border-amber-300/40 flex flex-wrap justify-between items-center gap-2 text-left">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="bg-amber-100 p-1.5 rounded-xl shadow-md border border-white/50 shrink-0"><BrainCircuit className="w-5 h-5 text-amber-800" /></div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-amber-950 uppercase tracking-wide leading-none truncate font-sans">Chuyên Gia Thái Ất AI</h3>
                    </div>
                    <p className="text-[11px] text-amber-900/70 uppercase font-semibold tracking-wide mt-0.5 truncate font-sans">Hệ thống phân tích lá số</p>
                  </div>
                </div>
                    <div className="flex gap-1.5 sm:gap-2 flex-wrap items-center justify-end">
                       {thaiAtChat.some((m) => m.role === "model" && m.text) && (
                         <button 
                           onClick={() => handleExportThaiAtAIPDF()} 
                           disabled={isExportingAiPDF} 
                           aria-label="Xuất file PDF toàn bộ luận giải AI" 
                           className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-amber-900 text-white text-xs font-bold uppercase rounded-xl border border-amber-950 hover:bg-amber-950 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50 font-sans cursor-pointer"
                           title="Xuất file PDF toàn bộ luận giải AI về máy"
                         >
                           {isExportingAiPDF && exportingMsgIdx === null ? (
                             <Loader2 className="w-3.5 h-3.5 animate-spin" />
                           ) : (
                             <FileDown className="w-3.5 h-3.5" />
                           )}
                           <span>Xuất file PDF</span>
                         </button>
                       )}
                       {thaiAtChat.length > 0 && (
                         <button 
                           onClick={handleResetThaiAtChat}
                           className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-rose-50 text-rose-600 text-xs font-bold uppercase rounded-xl border border-rose-200 hover:bg-rose-100 shadow-sm transition-all flex items-center gap-1.5 font-sans cursor-pointer"
                           title="Xóa luận giải cũ để bắt đầu lại"
                         >
                           <RotateCcw className="w-3.5 h-3.5" />
                           Reset
                         </button>
                       )}
                       <button onClick={() => generateAIInterpretation()} disabled={isAiLoading} className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-amber-800 text-white rounded-xl text-xs font-bold uppercase hover:bg-amber-950 disabled:opacity-50 transition-all shadow-lg border border-white/20 font-sans cursor-pointer">
                        {isAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        {thaiAtChat.length > 0 ? "Cập Nhật" : "Phân Tích"}
                      </button>
                    </div>
                  </div>

                  {validationWarning && (
                    <div className="mx-2 sm:mx-4 mt-2 p-2.5 bg-amber-100/95 border border-amber-300 rounded-xl text-amber-900 text-xs font-semibold flex items-center justify-between gap-2 shadow-sm animate-in fade-in font-sans">
                      <div className="flex items-center gap-2">
                        <span className="text-base shrink-0">⚠️</span>
                        <span>{validationWarning}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setValidationWarning(null)}
                        className="text-amber-800 hover:text-amber-950 text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
                        title="Đóng thông báo"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  <div className="p-0.5 sm:p-2 min-h-[100px] relative text-left w-full min-w-0 overflow-hidden">
                    {thaiAtChat.length > 0 || isAiLoading ? (
                      <div className="overflow-y-auto sm:max-h-[700px] space-y-3 rounded-lg sm:rounded-xl p-0.5 sm:p-1 custom-scrollbar select-text w-full min-w-0 font-sans">
                        {thaiAtChat.map((msg, idx) => (
                          <div key={idx} className={"flex flex-col " + (msg.role === "user" ? "items-end" : "items-start") + " w-full min-w-0 animate-in fade-in duration-200 font-sans"}>
                            {msg.role === "user" ? (
                              <div className="relative group max-w-[95%] sm:max-w-[85%] mb-1 select-text">
                                <div className="bg-[#4a1d12] text-white border border-orange-900/10 px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl rounded-tr-none text-xs sm:text-[13px] font-medium shadow-md leading-relaxed select-text flex flex-col gap-2 break-words font-sans">
                                  {msg.imageInfo && (
                                    <div
                                      className="relative group cursor-zoom-in overflow-hidden rounded-xl border border-amber-500/30 bg-black/20 max-w-full inline-block"
                                      onClick={() => setViewingThaiAtImage(`data:${msg.imageInfo?.mimeType || 'image/jpeg'};base64,${msg.imageInfo?.data}`)}
                                      title="Bấm để phóng to đọc chi tiết"
                                    >
                                      <img
                                        src={`data:${msg.imageInfo.mimeType || 'image/jpeg'};base64,${msg.imageInfo.data}`}
                                        alt="Lá số Thái Ất đã gửi"
                                        className="max-h-48 rounded-xl object-contain transition-transform duration-200 group-hover:scale-105"
                                      />
                                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold pointer-events-none">
                                        <ZoomIn className="w-4 h-4 text-amber-300" />
                                        <span>Phóng to lá số</span>
                                      </div>
                                    </div>
                                  )}
                                  <span className="break-words font-sans">{msg.text}</span>
                                </div>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(msg.text);
                                    setCopiedIndex(idx);
                                    setTimeout(() => setCopiedIndex(null), 2000);
                                  }}
                                  className="absolute -top-1 -left-1 p-1 text-orange-200 hover:text-white bg-orange-900 rounded border border-orange-100 opacity-0 group-hover:opacity-100 transition-all z-10 shadow-sm animate-in fade-in cursor-pointer"
                                  title="Sao chép câu hỏi"
                                >
                                  {copiedIndex === idx ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <div className="w-full min-w-0 bg-white/95 rounded-xl sm:rounded-2xl border border-amber-200/80 shadow-xs relative group select-text overflow-hidden font-sans">
                                {msg.text && (
                                  <div className="flex items-center justify-end gap-1.5 px-2.5 py-1.5 border-b border-amber-100/70 bg-amber-50/40">
                                    <button
                                      onClick={() => handleExportThaiAtAIPDF(stripAiDisclaimer(msg.text), undefined, idx)}
                                      disabled={isExportingAiPDF && exportingMsgIdx === idx}
                                      className="p-1 sm:p-1.5 bg-white text-amber-700 hover:text-amber-900 hover:bg-amber-100 rounded-lg border border-amber-200 shadow-sm transition-all flex items-center gap-1 text-[11px] sm:text-xs font-semibold disabled:opacity-50 cursor-pointer font-sans"
                                      title="Xuất file PDF đoạn luận giải này về máy"
                                    >
                                      {isExportingAiPDF && exportingMsgIdx === idx ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
                                      ) : (
                                        <FileDown className="w-3.5 h-3.5 text-amber-700" />
                                      )}
                                      <span>Xuất file PDF</span>
                                    </button>
                                    <button
                                      onClick={() => speakText(stripAiDisclaimer(msg.text), idx)}
                                      className={`p-1 sm:p-1.5 rounded-lg border transition-all shadow-sm flex items-center gap-1 text-[11px] sm:text-xs font-semibold cursor-pointer font-sans ${
                                        speakingIndex === idx
                                          ? "bg-amber-100 text-amber-800 border-amber-300"
                                          : "bg-white text-amber-600 hover:text-amber-800 border-amber-200"
                                      }`}
                                      title={
                                        speakingIndex === idx
                                          ? "Dừng đọc"
                                          : "Đọc văn bản"
                                      }
                                    >
                                      {speakingIndex === idx ? (
                                        <Square className="w-3.5 h-3.5 fill-current" />
                                      ) : (
                                        <Volume2 className="w-3.5 h-3.5" />
                                      )}
                                      <span className="hidden sm:inline">{speakingIndex === idx ? "Dừng" : "Đọc"}</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(cleanLatexMath(stripAiDisclaimer(msg.text)));
                                        setCopiedIndex(idx);
                                        setTimeout(() => setCopiedIndex(null), 2000);
                                      }}
                                      className="p-1 sm:p-1.5 bg-white text-amber-600 hover:text-amber-800 rounded-lg border border-amber-200 shadow-sm transition-all flex items-center gap-1 text-[11px] sm:text-xs font-semibold cursor-pointer font-sans"
                                      title="Sao chép"
                                    >
                                      {copiedIndex === idx ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                      <span className="hidden sm:inline">{copiedIndex === idx ? "Đã chép" : "Chép"}</span>
                                    </button>
                                  </div>
                                )}
                                <div className="w-full min-w-0 max-w-full text-[12.5px] sm:text-[13px] leading-[1.6] font-sans markdown-body px-2.5 py-2.5 sm:px-4 sm:py-3.5 select-text overflow-x-auto break-words">
                                  {msg.text ? (
                                    <>
                                      <Markdown rehypePlugins={[rehypeRaw]} remarkPlugins={[remarkGfm]}>{cleanLatexMath(stripAiDisclaimer(msg.text))}</Markdown>
                                      {idx === thaiAtChat.length - 1 && isAiLoading && (
                                        <div className="mt-3 pt-2.5 border-t border-dashed border-amber-800/15 flex items-center justify-between gap-3 bg-amber-800/5 p-2 sm:p-2.5 rounded-xl animate-pulse">
                                          <div className="flex items-center gap-2 text-xs font-sans font-semibold uppercase text-amber-900 tracking-wide">
                                            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700 shrink-0" />
                                            <span>{phaseText || "Đang tiếp tục luận giải..."}</span>
                                          </div>
                                          <div className="flex gap-1 pl-2">
                                            <div className="w-1.5 h-1.5 bg-amber-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                            <div className="w-1.5 h-1.5 bg-amber-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                            <div className="w-1.5 h-1.5 bg-amber-600 rounded-full animate-bounce"></div>
                                          </div>
                                        </div>
                                      )}

                                      {isTruncatedText(msg.text) && !isAiLoading && (
                                        <div className="mt-3 p-2.5 sm:p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-center justify-between gap-2.5 text-xs text-amber-950 shadow-xs animate-in fade-in">
                                          <div className="flex items-center gap-2">
                                            <span className="text-base">⚠️</span>
                                            <span className="font-medium text-[11.5px] sm:text-xs">Luận giải dừng dở dang (chưa hết ý).</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => generateAIInterpretation("Viết tiếp nối tiếp ngay đoạn trước")}
                                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shadow-xs transition-all shrink-0 flex items-center gap-1 active:scale-95 cursor-pointer text-xs"
                                          >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            <span>Viết tiếp ngay</span>
                                          </button>
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    <div className="flex items-center gap-3 text-amber-800/60 italic py-6 justify-center w-full font-sans">
                                      {isAiLoading ? (
                                        <>
                                          <Loader2 className="w-5 h-5 animate-spin text-amber-700" />
                                          <span className="text-xs sm:text-sm font-medium">{phaseText || "Đang thỉnh giáo Đại Tông Sư..."}</span>
                                        </>
                                      ) : (
                                        <div className="flex flex-col items-center gap-2 text-center text-amber-900 not-italic text-xs py-2">
                                          <span>Không có phản hồi từ hệ thống AI.</span>
                                          <button
                                            onClick={() => generateAIInterpretation()}
                                            className="px-3.5 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 shadow-xs cursor-pointer not-italic"
                                          >
                                            Bấm để thử lại
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                        <div ref={chatEndRef} />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 px-4 text-center font-sans">
                        <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mb-3 shadow-inner"><Cpu className="w-7 h-7 text-amber-800/30" /></div>
                        <h4 className="text-amber-950 font-bold text-sm uppercase tracking-wider mb-1.5">Sẵn Sàng Luận Giải</h4>
                        <p className="text-amber-900/70 text-xs leading-relaxed max-w-[240px]">Nhấn <b>Phân Tích</b> để AI bắt đầu diễn giải ý nghĩa của lá số Thái Ất này cho bạn.</p>
                      </div>
                    )}
                  </div>

                  <div className="p-2 sm:p-3 bg-[#e6d5ba]/50 border-t border-amber-300/40 rounded-b-lg sm:rounded-b-xl">
                    {thaiAtImage && (
                      <div className="mb-2 inline-flex items-center gap-2 p-1.5 bg-white rounded-xl shadow-md border border-amber-200 animate-in fade-in">
                        <div
                          className="relative group cursor-zoom-in w-12 h-12 rounded-lg overflow-hidden border border-amber-200 bg-amber-50"
                          onClick={() => setViewingThaiAtImage(thaiAtImage.previewUrl)}
                          title="Bấm để phóng to xem trước"
                        >
                          <img
                            src={thaiAtImage.previewUrl}
                            alt="Preview"
                            className="w-full h-full object-cover transition-transform group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <ZoomIn className="w-4 h-4 text-white drop-shadow" />
                          </div>
                        </div>
                        <span className="text-xs text-amber-900 font-medium truncate max-w-[160px]">Ảnh đã chọn</span>
                        <button
                          type="button"
                          onClick={() => setThaiAtImage(null)}
                          className="p-1 hover:bg-rose-50 rounded-full text-slate-400 hover:text-rose-600 transition-colors"
                          title="Xóa ảnh"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    <div className="relative flex items-center gap-2">
                      <ImageUploadInput
                        image={thaiAtImage}
                        onImageChange={setThaiAtImage}
                        disabled={isAiLoading}
                        className="p-2.5 bg-amber-50 text-amber-700 rounded-xl shadow-sm hover:bg-amber-100 border border-amber-200 transition-all active:scale-90 shrink-0"
                        iconSize={18}
                      />
                      <input
                        type="text"
                        value={userQuestion + (interimQuestion ? " " + interimQuestion : "")}
                        onChange={(e) => {
                          setUserQuestion(e.target.value);
                          setInterimQuestion("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (userQuestion.trim() || interimQuestion.trim() || thaiAtImage)) {
                            const query = userQuestion + (interimQuestion ? " " + interimQuestion : "");
                            generateAIInterpretation(query);
                          }
                        }}
                        placeholder="Hỏi thêm về lá số hoặc đính kèm ảnh phân tích..."
                        className="flex-1 bg-white border border-amber-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500/20 shadow-sm select-text"
                      />
                      <VoiceInput
                        onResult={(text, isFinal) => {
                          if (isFinal) {
                            setUserQuestion((prev) =>
                              prev ? prev + " " + text : text,
                            );
                            setInterimQuestion("");
                          } else {
                            setInterimQuestion(text);
                          }
                        }}
                        className="p-2.5 bg-amber-50 text-amber-700 rounded-xl shadow-sm hover:bg-amber-100 border border-amber-200 transition-all active:scale-90 shrink-0"
                        iconSize={18}
                      />
                      <button
                        onClick={() => {
                          const query = userQuestion + (interimQuestion ? " " + interimQuestion : "");
                          generateAIInterpretation(query);
                        }}
                        disabled={isAiLoading || (!userQuestion.trim() && !interimQuestion.trim() && !thaiAtImage)}
                        aria-label="Gửi câu hỏi"
                        className="bg-amber-800 text-white p-2.5 rounded-xl hover:bg-amber-950 disabled:opacity-50 transition-all shadow-md active:scale-95 shrink-0"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* IMAGE VIEWER LIGHTBOX MODAL */}
              <ImageViewerModal
                isOpen={!!viewingThaiAtImage}
                imageUrl={viewingThaiAtImage}
                title="Chi Tiết Hình Ảnh Lá Số Thái Ất Thần Kinh Đã Gửi"
                onClose={() => setViewingThaiAtImage(null)}
              />
            </div>
      );
    };

export default ThaiAtTab;
