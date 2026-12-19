import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config({ override: true });
import sharp from 'sharp';
// @ts-ignore
import convert from 'heic-convert';
// @ts-ignore
import libheif from 'libheif-js/wasm-bundle.js';

// Setup asynchronous monkeypatching of libheif to disable security limits
(async () => {
  try {
    await libheif.ready;
    if (typeof libheif.heif_context_alloc === 'function') {
      const originalAlloc = libheif.heif_context_alloc;
      libheif.heif_context_alloc = function() {
        const context = originalAlloc.apply(this, arguments);
        if (context && context.$$ && typeof context.$$.ptr === 'number') {
          try {
            // Disables security limits (e.g. max memory, size, etc.) on decodes to prevent out of memory constraints for huge photos
            libheif._heif_context_set_security_limits(context.$$.ptr, 0, 1);
            console.log('[HEIC-MONKEYPATCH] Successfully bypassed security limits on allocated HEIF context.');
          } catch (e) {
            console.error('[HEIC-MONKEYPATCH] Error setting context security limits:', e);
          }
        }
        return context;
      };
      console.log('[HEIC-MONKEYPATCH] Setup completed successfully.');
    }
  } catch (err) {
    console.error('[HEIC-MONKEYPATCH] Failed to setup libheif-js monkeypatch:', err);
  }
})();

let serverFilename = '';
let serverDirname = '';

try {
  // @ts-ignore
  if (typeof __filename !== 'undefined') {
    // @ts-ignore
    serverFilename = __filename;
  }
} catch (e) {}

try {
  // @ts-ignore
  if (typeof __dirname !== 'undefined') {
    // @ts-ignore
    serverDirname = __dirname;
  }
} catch (e) {}

if (!serverFilename && typeof import.meta !== 'undefined' && import.meta && import.meta.url) {
  serverFilename = fileURLToPath(import.meta.url);
}
if (!serverDirname && serverFilename) {
  serverDirname = path.dirname(serverFilename);
}
if (!serverDirname) {
  serverDirname = process.cwd();
}

const app = express();
const PORT = 3000;

const AI_DISCLAIMER_HEADER = "";

function stripAiDisclaimer(text: string): string {
  if (!text) return "";
  let res = text
    .replace(/(?:<div[^>]*>\s*)?(?:<(?:p|em|i|small|span)[^>]*>\s*|\*|_|>|\s)*Ứng dụng là công cụ kỹ thuật hỗ trợ tính toán[\s\S]*?do hệ thống cung cấp\.?(?:\s*<\/(?:p|em|i|small|span)>|\*|_|\s)*(?:<hr\s*\/?>|[-_—*]{3,})?/gi, (match) => {
      if (match.trim().startsWith("<div")) {
        const divTag = match.match(/<div[^>]*>/i);
        return divTag ? divTag[0] + "\n" : "";
      }
      return "";
    })
    .replace(/Ứng dụng là công cụ kỹ thuật hỗ trợ tính toán[\s\S]*?do hệ thống cung cấp\.?/gi, "")
    .replace(/^(?:\s*(?:<hr\s*\/?>|[-_—*]{3,})\s*)+/g, "")
    .trimStart();
  return res;
}

function ensureAiDisclaimer(text: string): string {
  return stripAiDisclaimer(text);
}

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

function parseRetryDelay(message: string): number {
  if (message.includes("Please retry in")) {
    const match = message.match(/Please retry in (\d+\.?\d*)s/);
    if (match) {
        return parseFloat(match[1]) * 1000;
    }
  }
  return 2000; // Default fallback delay 2s
}

function createGenAI(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isAuthError(err: any): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  const status = Number(err.status || err.statusCode || 0);
  return (
    status === 401 ||
    msg.includes('invalid authentication credentials') ||
    msg.includes('expected oauth 2') ||
    msg.includes('access_token_type_unsupported') ||
    msg.includes('unauthenticated') ||
    msg.includes('api key not valid') ||
    msg.includes('api_key_invalid') ||
    msg.includes('api_key_missing') ||
    msg.includes('unauthorized')
  );
}

function cleanApiKeyString(key: any): string {
  if (!key || typeof key !== 'string') return '';
  let clean = key.replace(/[^\x20-\x7E]/g, '').trim();
  // Remove outer single/double quotes if present
  clean = clean.replace(/^['"]|['"]$/g, '').trim();
  if (
    clean.toLowerCase() === 'undefined' ||
    clean.toLowerCase() === 'null' ||
    clean === 'GEMINI_API_KEY' ||
    clean === 'YOUR_API_KEY' ||
    clean.length < 8
  ) {
    return '';
  }
  return clean;
}

function resolveApiKey(clientApiKey?: string): string {
  const candidates = [
    clientApiKey,
    process.env.GEMINI_API_KEY,
    process.env.VITE_GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.API_KEY,
    process.env.GOOGLE_GENAI_API_KEY,
  ];
  for (const c of candidates) {
    const clean = cleanApiKeyString(c);
    if (clean) return clean;
  }
  return '';
}

app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ limit: '12mb', extended: true }));

// Dynamic CORS middleware to support seamless iframe embedding
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Restores the original client-facing URL on serverless platforms (like Vercel) after internal rewrites
app.use((req, res, next) => {
  const forwardedPath = req.headers['x-vercel-forwarded-path'] || req.headers['x-rewrite-url'] || req.headers['x-original-url'];
  
  // Only log API endpoints or when path restoration occurs to keep console neat and clean
  if (req.url.startsWith('/api') || forwardedPath) {
    console.log(`[Middleware] Incoming request: ${req.method} ${req.url}`);
  }
  
  if (forwardedPath && typeof forwardedPath === 'string') {
    // Keep internal express state in sync with the real client path
    req.url = forwardedPath;
    console.log(`[Middleware] Restored req.url of Express to: ${req.url}`);
  }
  next();
});

  app.get('/api/v1/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString(), env: process.env.NODE_ENV });
  });

const loadedImagesMap = new Map<string, string>();

app.post('/api/upload-image', (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Image base64 is required.' });
    }
    const id = 'img_' + Math.random().toString(36).substring(2, 15);
    loadedImagesMap.set(id, imageBase64);
    res.json({ id, url: `/api/get-image/${id}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/get-image/:id', (req, res) => {
  const { id } = req.params;
  const data = loadedImagesMap.get(id);
  if (!data) {
    return res.status(404).send('Not found');
  }
  const matches = data.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.*)$/);
  if (!matches || matches.length !== 3) {
    return res.status(400).send('Invalid data URL');
  }
  const contentType = matches[1];
  const buffer = Buffer.from(matches[2], 'base64');
  res.setHeader('Content-Type', contentType);
  res.send(buffer);
});

app.post('/api/convert-heic', async (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Hình ảnh trống.' });
    }

    const matches = imageBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.*)$/);
    let originalBase64 = imageBase64;
    if (matches && matches.length === 3) {
      originalBase64 = matches[2];
    }

    const inputBuffer = Buffer.from(originalBase64, 'base64');
    
    // Generate a unique temporary filename in a memory-backed /tmp directory
    const tempInPath = path.join('/tmp', `convert_${Date.now()}_${Math.random().toString(36).substring(2, 11)}.heic`);
    let outputBuffer: Buffer;
    
    try {
      // Write the binary data to physical disk to support random seeking by libvips
      await fs.promises.writeFile(tempInPath, inputBuffer);
      
      try {
        console.log('[convert-heic] Starting server-side HEIC to JPEG conversion using sharp with physical file path...');
        outputBuffer = await sharp(tempInPath)
          .resize({
            width: 1200,
            height: 1200,
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality: 85 })
          .toBuffer();
        console.log('[convert-heic] Sharp HEIC to JPEG conversion complete!');
      } catch (sharpErr: any) {
        console.warn('[convert-heic] Sharp processing failed, falling back to heic-convert:', sharpErr);
        
        let heicConvertFn: any = convert;
        if (heicConvertFn && typeof heicConvertFn.default === 'function') {
          heicConvertFn = heicConvertFn.default;
        }

        console.log('[convert-heic] Starting fallback server-side HEIC to JPEG conversion from written disk file...');
        outputBuffer = await heicConvertFn({
          buffer: inputBuffer,
          format: 'JPEG',
          quality: 0.8
        });
        console.log('[convert-heic] Fallback conversion complete!');
      }
    } finally {
      // Clean up the temporary file immediately in all circumstances
      if (fs.existsSync(tempInPath)) {
        await fs.promises.unlink(tempInPath).catch(() => {});
      }
    }

    const outputBase64 = `data:image/jpeg;base64,${outputBuffer.toString('base64')}`;
    res.json({ imageBase64: outputBase64 });
  } catch (err: any) {
    console.error('Unexpected error in /api/convert-heic:', err);
    res.status(500).json({ error: 'Định dạng HEIC trên môi trường máy chủ chưa được hỗ trợ. Vui lòng chụp ảnh màn hình hoặc tải lên tệp ảnh .jpg / .png / .webp.' });
  }
});

app.post('/api/analyze-palm', async (req, res) => {
  try {
    const { gender, handSide, ageBracket, palmType, palmThickness, id, imageBase64, apiKey } = req.body;
    
    // Resolve final image base64 if upload ID was provided
    let finalBase64 = imageBase64;
    if (!finalBase64 && id) {
      finalBase64 = loadedImagesMap.get(id);
    }
    
    const cleanApiKey = resolveApiKey(apiKey);
    if (!cleanApiKey) {
      return res.status(401).json({ error: "API_KEY_MISSING", message: "Chưa cấu hình API Key. Vui lòng nhập AI API Key trong phần Cài Đặt." });
    }
    
    const ai = createGenAI(cleanApiKey);

    const model = 'gemini-4-hydrogen';
    
    const basePrompt = `Bạn là một Đại Sư Chiêm Tinh Học kiêm Học Giả Sinh Trắc Học Chỉ Tay (Palmistry & Biometric Reader) danh tiếng, tinh thông hơn 120 bộ cổ thư Đông - Tây (Ma Y Thần Tướng, Phong Thần Chỉ Mệnh, Tây Phương Sinh Trắc Học Cheiro, Benham).
Hãy lập bài luận đoán chi tiết, chuẩn xác, sắc bén và sâu sắc nhất về bàn tay của đương sự dựa trên hình ảnh và các thông số sinh trắc khảo sát bên dưới.
**Lưu ý quan trọng**: Phân tích khách quan, công tâm, chỉ rõ cả CÁT (điểm mạnh, vận hội) lẫn HUNG (nhược điểm, hạn cản, nguy cơ tạng phủ) để đương sự nắm bắt vận mệnh, tu tâm dưỡng phước.

[THÔNG TIN HIỆU CHUẨN SINH TRẮC KHẢO SÁT]:
- Giới tính: ${gender || 'Chưa xác lập'}
- Bàn tay xem: Bàn tay ${handSide === 'left' ? 'Trái (gốc Can Khí - Mệnh Tiên Thiên / Nội Tại)' : 'Phải (gốc Vận Khí - Vận Hậu Thiên / Thực Hành)'}
- Giai đoạn tuổi: ${ageBracket || 'Chưa xác lập'}
- Loại hình lòng bàn tay (Ngũ Hành Chưởng): ${palmType || 'Tự động giải đoán'}
- Đặc tính cơ xương chưởng chất: ${palmThickness || 'Tự động giải đoán'}

[QUY TẮC PHÂN CHIA CHƯƠNG ĐOÁN - BẮT BUỘC KHÔNG THAY ĐỔI TIÊU ĐỀ HÀNG (## 1. đến ## 6.)]:
Hãy trình bày bằng Markdown sắc nét, chuyên nghiệp, bắt đầu mỗi mục bằng dấu thăng kép theo đúng 6 phần:

## 1. Bản Luận Mệnh Thư & Chưởng Chất Ngũ Hành
[Luận giải chi tiết hình dáng chưởng chất (Kim, Mộc, Thủy, Hỏa, Thổ chưởng), độ dày mỏng mềm cứng của lòng bàn tay, sắc khí hồng nhuận hay xám nhạt. Phân tích trạng thái vượng suy trên các Gò Tinh Tú: Gò Mộc Tinh (khát vọng uy quyền), Gò Thổ Tinh (kỷ luật định mệnh), Gò Thái Dương (danh tiếng nghệ thuật), Gò Thủy Tinh (thương mại ngôn từ), Gò Thái Âm (trực giác sáng tạo viễn du), Gò Kim Tinh (sinh lực phước đức) và Hai Gò Hỏa Tinh (dũng khí chịu đựng).]

## 2. Luận Đường Sinh Đạo, Sinh Đạo Song Hành & Đường Du Lịch
[Giải đoán chi tiết thể lực, mạch sinh khí, thọ nguyên và khả năng chống chọi bệnh tật. Phân tích vệt cắt, đảo chỉ hay nhánh rẽ trên đường Sinh Đạo. Nếu có nét Sinh Đạo Đôi (Sinh Đạo Song Hành) -> giải thích năng lực phục hồi sinh cơ thần kỳ và phúc đức tổ tiên che chở. Phân tích các nét chỉ Du Lịch/Viễn Du ở gò Thái Âm về cơ duyên xuất ngoại, định cư hay dịch chuyển thành công.]

## 3. Luận Đường Trí Đạo, Trí Tuệ & Chữ Thập Huyền Bí
[Đánh giá năng lực tư duy, logic sắc bén, độ dài và độ dốc của đường Trí Đạo (hướng về Thái Âm hay chạy ngang). Giải đoán đuôi cá phân nhánh (óc sáng tạo song song logic) và sự xuất hiện của Chữ Thập Huyền Bí (Chữ X nằm giữa Trí Đạo và Tâm Đạo) - biểu thị cho giác quan thứ sáu, trực giác nhạy bén, khả năng cảm nhận tâm linh và tâm hồn nhân hậu được ơn trên bảo hộ.]

## 4. Luận Đường Tâm Đạo, Nhân Duyên Gia Đạo, Hôn Nhân & Vòng Kim Tinh
[Phân tích tạng cảm xúc, độ chung thủy, cách đối xử trong tình yêu và hôn nhân. Giải đoán thế kết thúc của Tâm Đạo (hướng lên gò Mộc Tinh hay Thổ Tinh, đuôi ba nhánh Poseidon Trident). Luận chi tiết Đường Hôn Nhân (nét chỉ bên hông ngón út): dự trắc độ tuổi lập gia đình, số lượng mối tình sâu sắc, mức độ hòa hợp phu thê. Phân tích Vòng Kim Tinh (Girdle of Venus) về sự nhạy cảm lãng mạn, gu thẩm mỹ và đời sống nghệ thuật.]

## 5. Luận Đường Định Mệnh, Đường Thái Dương, Sức Khỏe & Tài Vận Vận Hạn
[Dự đoán hành trình sự nghiệp qua Đường Định Mệnh (Saturn Line) - tự lực gầy dựng hay có quý nhân nâng đỡ. Phân tích Đường Thái Dương (Sun Line) mang lại danh tiếng, tiền tài đột phá và Đường Thủy Tinh / Sức Khỏe (Mercury Line) phản ánh chính xác tạng phủ nội tạng cùng khiếu kinh doanh thiên bẩm. Chỉ ra các dấu hiệu tài vận: Vân Thuyền Bát Nhã, Vân Kim Cương, Vân Điền Trạch hay Bàn Tay Chữ Nhất (Simian Line).]

## 6. Lời Khuyên Cải Mệnh Tu Tâm Dưỡng Phước
[Đúc kết ý nghĩa phước báu của đương sự, chỉ điểm các thói quen rèn luyện sức khỏe, dưỡng khí, tích đức hành thiện và thiền định để hóa giải vân cản hung rủi, biến tướng tay hung thành tướng tay phước báu tròn đầy trọn vẹn.]

Hãy dùng văn phong uy nghiêm, sâu sắc, vừa mang triết lý cổ phong Á Đông vừa khoa học lý tính hiện đại.`;

    let contentsInput: any = basePrompt;
    
    if (finalBase64) {
      const matches = finalBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.*)$/);
      let mimeType = 'image/jpeg';
      let data = finalBase64;
      if (matches && matches.length === 3) {
        mimeType = matches[1];
        data = matches[2];
      }
      
      if (!mimeType || mimeType === 'application/octet-stream' || !mimeType.startsWith('image/')) {
        // Safe defaults for Gemini
        if (finalBase64.includes('image/heic') || finalBase64.includes('image/heif')) {
          mimeType = 'image/heic';
        } else if (finalBase64.includes('image/png')) {
          mimeType = 'image/png';
        } else if (finalBase64.includes('image/webp')) {
          mimeType = 'image/webp';
        } else {
          mimeType = 'image/jpeg';
        }
      }
      
      contentsInput = {
        parts: [
          { text: basePrompt },
          {
            inlineData: {
              mimeType,
              data
            }
          }
        ]
      };
    }
    
    console.log(`[analyze-palm] Starting multi-model fallback generation...`);
    
    let lastError: any = null;
    let fallbackResponse: any = null;
    const hasCustomKey = !!(apiKey && apiKey.trim() && apiKey.trim() !== process.env.GEMINI_API_KEY);
    const modelAttempts = getFallbackModels('gemini-4-hydrogen', hasCustomKey);
    
    let success = false;
    for (const currentModel of modelAttempts) {
      let innerAttempt = 0;
      const maxInnerAttempts = 3;
      
      while (innerAttempt < maxInnerAttempts) {
        try {
          console.log(`[analyze-palm] Attempting with model: ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts})`);
          fallbackResponse = await ai.models.generateContent({
            model: currentModel,
            contents: contentsInput
          });
          lastError = null;
          success = true;
          break; // Success!
        } catch (err: any) {
          lastError = err;
          const lowerMsg = String(err.message).toLowerCase();
          console.log(`[analyze-palm Status] Candidate ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts}) returned an answer with issue:`, cleanErrorMessage(err.message));
          
          const isQuota = lowerMsg.includes("quota") || lowerMsg.includes("429") || lowerMsg.includes("too many requests") || lowerMsg.includes("exhausted") || lowerMsg.includes("limit: 0") || lowerMsg.includes("limit:0") || lowerMsg.includes("limit exceeded");
          const isHighDemand = lowerMsg.includes("high demand") || 
                               lowerMsg.includes("unavailable") || 
                               lowerMsg.includes("503") || 
                               lowerMsg.includes("service_unavailable") || 
                               lowerMsg.includes("overloaded") || 
                               lowerMsg.includes("try again later") ||
                               err?.status === 503 ||
                               err?.statusCode === 503;

          if (isAuthError(err)) {
            lastError = err;
            break;
          }

          const isRetryable = !isAuthError(err) && (
            isQuota || 
            isHighDemand ||
            lowerMsg.includes("not found") || 
            lowerMsg.includes("not_found") || 
            lowerMsg.includes("not supported for generatecontent") || 
            lowerMsg.includes("is not supported for this model")
          );

          if (!isRetryable) {
            throw err; // For other non-retryable errors, stop
          }

          if (isQuota || isHighDemand) {
            disableModel(currentModel, isQuota ? "Limit/quota exceeded" : "High demand/overloaded/503");
          }

          if (isQuota || isHighDemand || lowerMsg.includes("not found") || lowerMsg.includes("not_found")) {
            console.warn(`[analyze-palm] Model ${currentModel} returned 503/429/404. Instantly advancing to next fallback model...`);
            break;
          }

          innerAttempt++;
          if (innerAttempt < maxInnerAttempts) {
            const backoff = Math.min(1000 * Math.pow(2, innerAttempt) + Math.random() * 500, 8000);
            console.warn(`[analyze-palm] Retrying model ${currentModel} locally in ${Math.round(backoff)}ms...`);
            await delay(backoff);
          }
        }
      }
      if (success || isAuthError(lastError)) {
        break;
      }
      console.warn(`[analyze-palm] Model ${currentModel} exhausted all ${maxInnerAttempts} local retries. Trying next model if available...`);
    }

    if (lastError) throw lastError;
    
    res.json({ result: ensureAiDisclaimer(fallbackResponse.text) });
  } catch (err: any) {
    console.error('[analyze-palm] Error:', err);
    if (isAuthError(err)) {
      return res.status(401).json({ error: "API_KEY_MISSING", message: "Chưa cấu hình API Key hoặc mã API Key không hợp lệ." });
    }
    res.status(500).json({ error: cleanErrorMessage(err.message) || 'Lỗi hệ thống khi giải đoán chỉ tay.' });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { imageParams, category, apiKey } = req.body; // Expecting { mimeType, data }, category, optional apiKey

    if (!imageParams || !imageParams.data) {
      return res.status(400).json({ error: "Missing image data" });
    }

    let mimeType = imageParams.mimeType || 'image/jpeg';
    if (mimeType === 'application/octet-stream' || !mimeType.startsWith('image/')) {
      mimeType = 'image/jpeg';
    }

    const cleanApiKey = resolveApiKey(apiKey);
    if (!cleanApiKey) {
      return res.status(401).json({ error: "API_KEY_MISSING", message: "Chưa cấu hình API Key. Vui lòng nhập AI API Key trong phần Cài Đặt." });
    }

    const ai = createGenAI(cleanApiKey);

    let promptText = `Bạn là một Đại Tông Sư Nhân Tướng Học & Cốt Tướng Học uyên bác, thông hiểu trọn vẹn tinh hoa từ các cổ thư kinh điển: "Ma Y Thần Tướng" (Ma Y Đạo Chiếu), "Tướng Lý Thần Cơ", "Tướng Thần Toàn Thư", "Thủy Kính Tập", "Tướng Mệnh Bát Sâm" và "Thần Tướng Bát Biến".
Xin hãy phân tích hình ảnh này một cách cực kỳ chi tiết, sắc bén, đi thẳng vào bản chất vận mệnh, thần khí và cốt tướng:

`;

    if (category === "face") {
      promptText += `**Phần Diện Tướng (Tướng Mặt & Thập Nhị Cung Chi Tiết):**
1. **Khái quát Tam Đình & Ngũ Nhạc & Khí Sắc**: 
   - Tam Đình: Thượng đình (Trán - tư duy tiền vận 1-30 tuổi), Trung đình (Lông mày, mắt, mũi, gò má - ý chí trung vận 31-50 tuổi), Hạ đình (Nhân trung, miệng, cằm, quai hàm - phước đức hậu vận 51+ tuổi). Đánh giá sự cân đối, hài hòa hay lệch lệch.
   - Ngũ Nhạc Triều Quy: Đông nhạc Thái Sơn (Má trái), Tây nhạc Hằng Sơn (Má phải), Nam nhạc Hành Sơn (Trán), Bắc nhạc Hằng Sơn (Cằm), Trung nhạc Tung Sơn (Mũi - uy quyền trung tâm).
   - Thần & Khí Sắc: Thần quang (sáng, tàng, đục, lộ thần) và khí sắc hiện thời (hồng nhuận, hoàng kim, xanh xám, u tối).
2. **Cung Mệnh (Ấn Đường) & Cung Quan Lộc (Trán / Thiên Cung)**: Vầng trán cao rộng hay hẹp thấp (tổ nghiệp, tư duy, quan vận). Vùng Ấn Đường (giữa hai đầu lông mày): rộng mở rạng rỡ hay u tối hẹp bóp, vết nếp nhăn Trảm Môn Cung - phản ánh ách nạn, ý chí và hoài bão sự nghiệp.
3. **Cung Huynh Đệ & Bảo Thọ Quan (Lông mày)**: Thế dáng, độ rậm thưa, hướng mọc, xương lông mày (Lăng cốt). Biểu thị phước thọ, thọ mệnh dài ngắn, tính tình cương quyết hay nhu nhược, sự nâng đỡ của anh em bạn bè.
4. **Cung Phu Thê / Gian Môn & Giám Sát Quan (Mắt)**: Nhãn thần (sáng tàng hay đục lộ), dáng mắt (mắt phượng, mắt hổ, mắt rùa...), vùng Gian Môn (đuôi mắt / huyệt Thái Dương): nếp nhăn, nốt ruồi hay sắc khí phản ánh đời sống hôn nhân phu thê.
5. **Cung Tài Bạch & Thẩm Biện Quan (Mũi) & Lưỡng Quyền (Gò má)**: Sơn căn (gốc mũi), Niên thọ (sống mũi), Chuẩn đầu (đầu mũi tròn đầy hay nhọn hoắt), Lan đài Đình úy (cánh mũi dày mỏng - kho giữ tiền) kết hợp kết cấu Lưỡng Quyền để giải đoán uy quyền, tài lộc trung vận.
6. **Cung Xuất Nạp (Miệng), Cung Tử Tức (Lệ Đường / Nhân Trung) & Cung Quan Vận (Pháp Lệnh)**: Sắc môi, đường khóe miệng, nếp Pháp Lệnh rành mạch hay đứt đoạn (kỷ luật, danh tiếng), độ sâu Nhân Trung (con cái, thọ mệnh).
7. **Cung Phụ Mẫu (Nhật Nguyệt Giác) & Thái Thính Quan (Tai)**: Vành tai (Luân Quách), dái tai (Thùy Châu) dày mọng hay mỏng quẹt hướng về miệng - phước đức tổ tiên, quý nhân phù trợ và thọ nguyên hậu vận.
8. **Cung Nô Bộc & Địa Các (Cằm, Quai hàm)**: Cằm tròn dặn, nhọn hóp hay cằm 2 ngấn, quai hàm nở hay thu mình - khả năng lãnh đạo, thuộc hạ loyal và phúc họa tuổi già sau 50.
9. **Cung Tật Ách (Sơn Căn), Cung Điền Trạch (Mi mắt) & Cung Thiên Di (Thái Dương)**: Đất đai nhà cửa, cơ hội dịch chuyển xuất ngoại và tai ương sức khỏe.
10. **Tướng Nốt Ruồi, Hung Sẹo & Vệt Lạ**: Vị trí các nốt ruồi cát tường hay hung sẹo phá tướng cản trở vận số.`;
    } else if (category === "hand") {
      promptText += `**Phần Thủ Tướng (Tướng Tay Sinh Trắc):**
1. **Chưởng chất Ngũ Hành & Hình dáng**: Kim, Mộc, Thủy, Hỏa, Thổ chưởng; độ dày mỏng mềm cứng, màu sắc lòng bàn tay.
2. **Ngón tay & Cốt tiết**: Tỷ lệ các ngón tay, kích thước, các đốt ngón tay, ý nghĩa về tài năng và hành vi.
3. **Đường Tâm Đạo (Tình duyên)**: Sự liền mạch, phân nhánh, độ sâu, phản ánh tình cảm, gia đạo.
4. **Đường Trí Đạo (Trí tuệ)**: Chiều dài, độ cong, phản ánh tư duy logic hay nghệ thuật.
5. **Đường Sinh Đạo (Sinh mệnh)**: Độ sâu, vành cung, sức khỏe, thọ trường, vệt Sinh Đạo Đôi.
6. **Gò Tinh Tú & Chỉ Tay Phụ**: Gò Mộc Tinh, Thổ Tinh, Thái Dương, Thủy Tinh, Thái Âm, Kim Tinh; các đường Thái Dương, Định Mệnh, Thủy Tinh, Chữ Thập Huyền Bí.`;
    } else if (category === "body") {
      promptText += `**Phần Cốt Hình & Dáng Vóc (Thân Tướng / Cốt Tướng):**
1. **Tổng quan thân hình**: Cao thấp, tỷ lệ cơ thể, dáng điệu, tư thế. Sự tương phối giữa Đầu - Cổ - Vai - Lưng - Tay - Chân.
2. **Cốt tướng**: Xương cốt lộ hay tàng, khí chất toát ra từ bộ khung (quy thế, ngọc diện, thanh tao hay thô trọc).
3. **Phong thái & Dáng đi đứng**: Điệu bộ, cách ngồi, cách đứng, dáng đi, thần thái uy nghi hay nhẹ nhõm.
4. **Thần - Khí - Âm Thanh**: Thần quang có vững không, khí sắc sáng hay tối, âm thanh giọng nói giòn giã vang xa hay thô đục.`;
    } else {
      // "all" - Toàn diện
      promptText += `Đây là phần xem Toàn Diện (Cốt - Diện - Thần Tướng). Dựa vào những gì bạn nhìn thấy rõ nhất trong ảnh, hãy đưa ra nhận định tổng hợp:
1. **Ngũ quan và Nét mặt (Diện tướng)**: Hình dáng khuôn mặt, thần sắc mắt, khí sắc, nụ cười, cấu trúc Tam Đình Ngũ Nhạc.
2. **Cốt Cách & Hình Thể (Cốt tướng, Thân tướng)**: Dáng vóc, tư thế, phong thái, sự thanh thúy hay nặng nề của khung xương.
3. **Thần, Khí & Thanh**: Thần thái cương hay nhu, khí sắc rạng rỡ hay u tối.
4. **Điểm nhấn đặc biệt & Điểm phá tướng**: Phân tích chi tiết 1-2 đặc điểm then chốt nhất quyết định cát hung cuộc đời.`;
    }

    promptText += `\n\n**Yêu cầu luận giải:** Phân tích khách quan, chân thực, chỉ rõ cả điểm tốt (Cát) và điểm xấu/cần khắc phục (Hung). Tông giọng uy nghiêm, mang đậm tinh thần triết lý Á Đông, nhấn mạnh khẩu quyết "TƯỚNG DO TÂM SINH, TƯỚNG DO TÂM BIẾN" - hướng dẫn đương số tu dưỡng tâm tính, rèn luyện khí chất để chuyển hóa tướng xấu thành tướng lành tròn đầy phước báu. Trình bày bằng Markdown rõ ràng với các đề mục và bullet points.`;

    console.log(`[analyze] Starting multi-model fallback generation...`);
    
    let lastError: any = null;
    let fallbackResponse: any = null;
    const hasCustomKey = !!(apiKey && apiKey.trim() && apiKey.trim() !== process.env.GEMINI_API_KEY);
    const modelAttempts = getFallbackModels('gemini-4-hydrogen', hasCustomKey);

    let success = false;
    for (const currentModel of modelAttempts) {
      let innerAttempt = 0;
      const maxInnerAttempts = 3;
      
      while (innerAttempt < maxInnerAttempts) {
        try {
          console.log(`[analyze] Attempting with model: ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts})`);
          fallbackResponse = await ai.models.generateContent({
            model: currentModel,
            contents: [
              {
                parts: [
                  {
                    text: promptText,
                  },
                  {
                    inlineData: {
                      mimeType,
                      data: imageParams.data,
                    },
                  },
                ],
              },
            ],
          });
          lastError = null;
          success = true;
          break; // Success!
        } catch (err: any) {
          lastError = err;
          const lowerMsg = String(err.message).toLowerCase();
          console.log(`[analyze Status] Candidate ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts}) returned an answer with issue:`, cleanErrorMessage(err.message));
          
          const isQuota = lowerMsg.includes("quota") || lowerMsg.includes("429") || lowerMsg.includes("too many requests") || lowerMsg.includes("exhausted") || lowerMsg.includes("limit: 0") || lowerMsg.includes("limit:0") || lowerMsg.includes("limit exceeded");
          const isHighDemand = lowerMsg.includes("high demand") || 
                               lowerMsg.includes("unavailable") || 
                               lowerMsg.includes("503") || 
                               lowerMsg.includes("service_unavailable") || 
                               lowerMsg.includes("overloaded") || 
                               lowerMsg.includes("try again later") ||
                               err?.status === 503 ||
                               err?.statusCode === 503;

          if (isAuthError(err)) {
            lastError = err;
            break;
          }

          const isRetryable = !isAuthError(err) && (
            isQuota || 
            isHighDemand ||
            lowerMsg.includes("not found") || 
            lowerMsg.includes("not_found") || 
            lowerMsg.includes("not supported for generatecontent") || 
            lowerMsg.includes("is not supported for this model")
          );

          if (!isRetryable) {
            throw err; // For other non-retryable errors, stop
          }

          if (isQuota || isHighDemand) {
            disableModel(currentModel, isQuota ? "Limit/quota exceeded" : "High demand/overloaded/503");
          }

          if (isQuota || isHighDemand || lowerMsg.includes("not found") || lowerMsg.includes("not_found")) {
            console.warn(`[analyze] Model ${currentModel} returned 503/429/404. Instantly advancing to next fallback model...`);
            break;
          }

          innerAttempt++;
          if (innerAttempt < maxInnerAttempts) {
            const backoff = Math.min(1000 * Math.pow(2, innerAttempt) + Math.random() * 500, 8000);
            console.warn(`[analyze] Retrying model ${currentModel} locally in ${Math.round(backoff)}ms...`);
            await delay(backoff);
          }
        }
      }
      if (success || isAuthError(lastError)) {
        break;
      }
      console.warn(`[analyze] Model ${currentModel} exhausted all ${maxInnerAttempts} local retries. Trying next model if available...`);
    }

    if (lastError) throw lastError;

    res.json({ result: ensureAiDisclaimer(fallbackResponse.text) });
  } catch (err: any) {
    console.error('[analyze] Error:', err);
    if (isAuthError(err)) {
      return res.status(401).json({ error: "API_KEY_MISSING", message: "Chưa cấu hình API Key hoặc mã API Key không hợp lệ." });
    }
    res.status(500).json({ error: cleanErrorMessage(err.message) || 'Lỗi hệ thống khi giải đoán nhân tướng.' });
  }
});

const disabledModels = new Map<string, number>();
// Initialize gemini-3.1-pro-preview as disabled for a very long time unless requested specifically
disabledModels.set('gemini-3.1-pro-preview', Date.now() + 365 * 24 * 60 * 60 * 1000);

function isModelCurrentlyDisabled(modelName: string): boolean {
  let cleanModel = String(modelName).trim();
  if (cleanModel.startsWith('models/')) {
    cleanModel = cleanModel.substring(7);
  }
  const expiry = disabledModels.get(cleanModel);
  if (expiry && expiry > Date.now()) {
    return true;
  }
  return false;
}

function disableModel(modelName: string, reason: string, cooldownMs: number = 30000) {
  let cleanModel = String(modelName).trim();
  if (cleanModel.startsWith('models/')) {
    cleanModel = cleanModel.substring(7);
  }
  
  disabledModels.set(cleanModel, Date.now() + cooldownMs);
  console.warn(`[disableModel] Model ${cleanModel} disabled temporarily for ${Math.round(cooldownMs / 1000)}s. Reason: ${reason}`);

  // Safeguard: make sure we don't end up having all main fallback models disabled
  const activeMain = ['gemini-4-hydrogen', 'gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'].filter(m => !isModelCurrentlyDisabled(m));
  if (activeMain.length === 0) {
    console.warn(`[disableModel] All main fallback models are on cooldown. Resetting cooldowns to ensure fallback works.`);
    disabledModels.delete('gemini-4-hydrogen');
    disabledModels.delete('gemini-2.5-flash');
    disabledModels.delete('gemini-3.1-flash-lite');
    disabledModels.delete('gemini-flash-latest');
  }
}

function normalizeModelName(rawModel: string): string {
  let clean = String(rawModel || '').trim();
  if (clean.startsWith('models/')) {
    clean = clean.substring(7);
  }
  const lower = clean.toLowerCase();
  if (lower === 'gemini-1.5-pro' || lower === 'gemini-2.0-pro' || lower === 'gemini-pro' || lower === 'gemini-3-pro' || lower === 'gemini-3.1-pro' || lower === 'gemini-3.1-pro-preview') {
    return 'gemini-4-argon';
  }
  if (lower === 'gemini-1.5-flash' || lower === 'gemini-2.0-flash' || lower === 'gemini-flash' || lower === 'gemini' || lower === 'gemini-3.8-flash' || lower === 'gemini-3.5-flash') {
    return 'gemini-4-hydrogen';
  }
  if (lower === 'gemini-lite' || lower === 'flash-lite' || lower === 'gemini-3-flash-lite') {
    return 'gemini-3.1-flash-lite';
  }
  if (!clean) {
    return 'gemini-4-hydrogen';
  }
  return clean;
}

function getFallbackModels(requestedModel: string, hasCustomKey: boolean = false): string[] {
  const cleanRequested = normalizeModelName(requestedModel);

  const rawModels: string[] = [];
  if (cleanRequested) {
    rawModels.push(cleanRequested);
  }

  const isProType = cleanRequested.toLowerCase().includes('pro') || cleanRequested.toLowerCase().includes('argon') || cleanRequested.toLowerCase().includes('carbon');

  if (isProType) {
    const proSpecificSubList = [
      'gemini-4-argon',
      'gemini-4-hydrogen',
      'gemini-2.5-pro',
      'gemini-2.5-flash',
      'gemini-3.1-flash-lite',
      'gemini-flash-latest'
    ];
    for (const m of proSpecificSubList) {
      if (!rawModels.includes(m)) {
        rawModels.push(m);
      }
    }
  } else {
    const flashSpecificSubList = [
      'gemini-4-hydrogen',
      'gemini-2.5-flash',
      'gemini-3.1-flash-lite',
      'gemini-flash-latest',
      'gemini-4-argon',
      'gemini-2.5-pro'
    ];
    for (const m of flashSpecificSubList) {
      if (!rawModels.includes(m)) {
        rawModels.push(m);
      }
    }
  }

  if (!rawModels.includes('gemini-4-hydrogen')) {
    rawModels.push('gemini-4-hydrogen');
  }

  // If a custom API key is supplied, we let the user access all listed models with no server-side fallback filtering
  if (hasCustomKey) {
    return rawModels;
  }

  // Filter models. Split into healthy (not currently disabled) and on-cooldown (currently disabled).
  const healthy = rawModels.filter(m => !isModelCurrentlyDisabled(m));
  const onCooldown = rawModels.filter(m => isModelCurrentlyDisabled(m));

  // Try healthy models first, followed by on-cooldown models as an absolute last resort
  const filtered = [...healthy, ...onCooldown];

  if (filtered.length === 0) {
    return ['gemini-4-hydrogen'];
  }
  return filtered;
}

function cleanErrorMessage(rawMsg: string): string {
  if (!rawMsg || typeof rawMsg !== 'string') return String(rawMsg);
  let current = rawMsg.trim();
  
  for (let i = 0; i < 3; i++) {
    if (current.includes('{')) {
      const start = current.indexOf('{');
      const end = current.lastIndexOf('}');
      if (start !== -1 && end !== -1 && end > start) {
        try {
          const jsonStr = current.substring(start, end + 1);
          const parsed = JSON.parse(jsonStr);
          
          let actualError = parsed.error || parsed;
          if (Array.isArray(actualError)) actualError = actualError[0];
          
          if (actualError && typeof actualError === 'object') {
            if (actualError.message) {
              current = typeof actualError.message === 'string' ? actualError.message : JSON.stringify(actualError.message);
            } else if (actualError.errorMessage) {
              current = actualError.errorMessage;
            } else if (actualError.reason) {
              current = actualError.reason;
            } else {
              current = JSON.stringify(actualError);
            }
          } else {
            current = String(actualError);
          }
        } catch (_) {
          break;
        }
      } else {
        break;
      }
    } else {
      break;
    }
  }

  if (current.includes("Quota exceeded for metric")) {
    const lines = current.split('\n');
    const briefLines = lines.filter(l => l.toLowerCase().includes("quota exceeded") || l.toLowerCase().includes("please retry"));
    if (briefLines.length > 0) {
      current = briefLines.join(" | ").replace(/\s+/g, " ");
    }
  }

  if (current.length > 250) {
    current = current.substring(0, 250) + "...";
  }
  return current;
}

app.post('/api/ai/stream', async (req, res) => {
    console.log(`[AI Stream] Request started: model=${req.body?.model}`);
    
    // Disable socket timeouts for persistent server-sent events
    req.setTimeout(0);
    res.setTimeout(0);

    let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
    let clientDisconnected = false;

    const cleanupKeepAlive = () => {
      if (keepAliveTimer) {
        clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
    };

    // IMPORTANT: In Node.js 18+/22, `req.on('close')` fires immediately after express.json()
    // finishes reading the POST body, BEFORE the response finishes. Always listen on `res`.
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
      cleanupKeepAlive();
    });
    res.on('finish', cleanupKeepAlive);

    const safeWrite = (payload: string) => {
      if (clientDisconnected || res.writableEnded || res.destroyed) return false;
      try {
        res.write(payload);
        if (typeof (res as any).flush === 'function') {
          (res as any).flush();
        }
        return true;
      } catch (_) {
        clientDisconnected = true;
        return false;
      }
    };

    try {
      const { apiKey, model, contents, config } = req.body || {};
      const cleanApiKey = resolveApiKey(apiKey);
      if (!cleanApiKey) {
        return res.status(401).json({ error: "API_KEY_MISSING" });
      }

      // Set SSE headers only after validating API key so 401 returns a proper HTTP status code
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.setHeader('Content-Encoding', 'none');
      if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }
      // Send initial SSE comment immediately so reverse proxies enter unbuffered streaming mode
      safeWrite(': connected\n\n');

      // Send periodic SSE keepalive comments so proxies and browsers never drop the stream while AI thinks
      keepAliveTimer = setInterval(() => {
        if (!safeWrite(': keepalive\n\n')) {
          cleanupKeepAlive();
        }
      }, 5000);

      const ai = createGenAI(cleanApiKey);
      
      let lastAttemptError: any = null;
      let successfullyStreamed = false;
      let wroteAnyChunks = false;
      let accumulatedText = '';
      const isCustomKey = !!(apiKey && apiKey.trim() && apiKey.trim() !== process.env.GEMINI_API_KEY);
      const modelAttempts = getFallbackModels(model, isCustomKey);

      const defaultSafetySettings = [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_CIVIC_INTEGRITY', threshold: 'BLOCK_NONE' },
      ];

      const buildContinuationContents = (baseContents: any, partialText: string) => {
        const normalized = Array.isArray(baseContents)
          ? [...baseContents]
          : [{ role: 'user', parts: [{ text: String(baseContents || '') }] }];
        return [
          ...normalized,
          { role: 'model', parts: [{ text: partialText }] },
          {
            role: 'user',
            parts: [{
              text: 'Bài viết trên đang bị ngắt giữa chừng. Hãy viết TIẾP TỤC nối ngay vào chữ/câu cuối cùng ở trên (TUYỆT ĐỐI KHÔNG chào hỏi, KHÔNG lặp lại những phần đã viết) cho đến khi hoàn thành trọn vẹn đúng phạm vi được giao trong hướng dẫn hệ thống.'
            }]
          }
        ];
      };
      
      let modelIdx = 0;
      while (modelIdx < modelAttempts.length && !clientDisconnected) {
        const currentModel = modelAttempts[modelIdx];
        
        let innerAttempt = 0;
        const maxInnerAttempts = 3;
        let success = false;
        
        while (innerAttempt < maxInnerAttempts && !clientDisconnected) {
          try {
            console.log(`[AI Stream] Trying model: ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts})`);

            let continuationPass = 0;
            const maxContinuations = 3;
            let activeContents = wroteAnyChunks && accumulatedText
              ? buildContinuationContents(contents, accumulatedText)
              : contents;

            while (continuationPass <= maxContinuations && !clientDisconnected) {
              const streamConfig: any = {
                safetySettings: defaultSafetySettings,
                ...config,
              };
              if (config?.maxOutputTokens) {
                streamConfig.maxOutputTokens = config.maxOutputTokens;
              } else {
                streamConfig.maxOutputTokens = 65536;
              }
              // Gemini 4 models use thinkingLevel instead of legacy thinkingBudget
              if (currentModel.startsWith('gemini-4') && streamConfig.thinkingConfig && 'thinkingBudget' in streamConfig.thinkingConfig) {
                const budget = Number(streamConfig.thinkingConfig.thinkingBudget);
                if (!Number.isNaN(budget) && budget <= 2048) {
                  streamConfig.thinkingConfig = { thinkingLevel: 'LOW' };
                } else {
                  delete streamConfig.thinkingConfig;
                }
              }

              let tempStream: any;
              try {
                tempStream = await ai.models.generateContentStream({
                  model: currentModel,
                  contents: activeContents,
                  config: streamConfig
                });
              } catch (cfgErr: any) {
                const lowerCfgErr = String(cfgErr?.message || '').toLowerCase();
                if (
                  lowerCfgErr.includes('maxoutputtokens') ||
                  lowerCfgErr.includes('thinking') ||
                  lowerCfgErr.includes('invalid argument') ||
                  lowerCfgErr.includes('not supported')
                ) {
                  if (lowerCfgErr.includes('thinking') && streamConfig.thinkingConfig) {
                    delete streamConfig.thinkingConfig;
                  } else if (lowerCfgErr.includes('maxoutputtokens')) {
                    delete streamConfig.maxOutputTokens;
                  } else {
                    delete streamConfig.thinkingConfig;
                    delete streamConfig.maxOutputTokens;
                  }
                  tempStream = await ai.models.generateContentStream({
                    model: currentModel,
                    contents: activeContents,
                    config: streamConfig
                  });
                } else {
                  throw cfgErr;
                }
              }

              let finishReason = '';
              for await (const chunk of tempStream) {
                if (clientDisconnected) {
                  console.log(`[AI Stream] Client disconnected mid-stream on model: ${currentModel}`);
                  break;
                }
                const candidateReason = chunk?.candidates?.[0]?.finishReason;
                if (candidateReason) {
                  finishReason = String(candidateReason);
                }

                let chunkText = '';
                try {
                  chunkText = chunk.text || '';
                } catch (_e) {
                  if (chunk.candidates?.[0]?.content?.parts) {
                    chunkText = chunk.candidates[0].content.parts.map((p: any) => p.text || '').join('');
                  }
                }

                if (chunkText) {
                  accumulatedText += chunkText;
                  if (!safeWrite(`data: ${JSON.stringify({ text: chunkText })}\n\n`)) {
                    break;
                  }
                  wroteAnyChunks = true;
                }
              }

              if (clientDisconnected) break;

              if (finishReason === 'MAX_TOKENS' && continuationPass < maxContinuations) {
                continuationPass++;
                console.log(`[AI Stream] Model ${currentModel} hit MAX_TOKENS. Auto-continuing (pass ${continuationPass}/${maxContinuations})...`);
                activeContents = buildContinuationContents(contents, accumulatedText);
                continue;
              }
              break;
            }
            
            cleanupKeepAlive();
            if (!clientDisconnected && !res.writableEnded) {
              safeWrite('data: [DONE]\n\n');
              res.end();
            }
            console.log(`[AI Stream] Completed successfully with model: ${currentModel} (${accumulatedText.length} chars)`);
            successfullyStreamed = true;
            lastAttemptError = null;
            success = true;
            break; // Successfully streamed!
          } catch (error: any) {
            if (clientDisconnected) {
              successfullyStreamed = true;
              break;
            }
            lastAttemptError = error;
            let errorMessage = error.message;
            const lowerMsg = String(errorMessage).toLowerCase();
            
            console.log(`[AI Stream Status] Candidate ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts}) returned an answer with issue:`, cleanErrorMessage(errorMessage));

            if (isAuthError(error)) {
              break; // Do not retry on credential/authentication error
            }

            const isQuota = lowerMsg.includes("quota") || lowerMsg.includes("429") || lowerMsg.includes("too many requests") || lowerMsg.includes("exhausted") || lowerMsg.includes("limit exceeded") || lowerMsg.includes("limit: 0") || lowerMsg.includes("limit:0");
            const isHighDemand = lowerMsg.includes("high demand") || 
                                 lowerMsg.includes("unavailable") || 
                                 lowerMsg.includes("503") || 
                                 lowerMsg.includes("service_unavailable") || 
                                 lowerMsg.includes("overloaded") || 
                                 lowerMsg.includes("try again later") ||
                                 error?.status === 503 ||
                                 error?.statusCode === 503;

            const isNotFoundOrUnsupported =
              lowerMsg.includes("not found") ||
              lowerMsg.includes("not_found") ||
              lowerMsg.includes("not supported for generatecontent") ||
              lowerMsg.includes("is not supported for this model");

            const isTransientNetwork =
              lowerMsg.includes("fetch failed") ||
              lowerMsg.includes("network") ||
              lowerMsg.includes("econnreset") ||
              lowerMsg.includes("etimedout") ||
              lowerMsg.includes("socket hang up") ||
              lowerMsg.includes("terminated") ||
              lowerMsg.includes("other side closed") ||
              lowerMsg.includes("deadline") ||
              lowerMsg.includes("internal error") ||
              error?.status === 500 ||
              error?.status === 502 ||
              error?.status === 504 ||
              error?.statusCode === 500 ||
              error?.statusCode === 502 ||
              error?.statusCode === 504;

            if (isQuota || isHighDemand) {
              disableModel(currentModel, isQuota ? "Limit/quota exceeded" : "High demand/overloaded/503", 30000);
            } else if (isNotFoundOrUnsupported) {
              disableModel(currentModel, "Model not found / unsupported", 15 * 60 * 1000);
            }

            // If interrupted mid-stream after writing partial chunks, try to continue on the next attempt/model instead of cutting off!
            if (wroteAnyChunks && innerAttempt + 1 < maxInnerAttempts) {
              innerAttempt++;
              console.warn(`[AI Stream] Stream interrupted mid-way after ${accumulatedText.length} chars with ${currentModel}. Retrying continuation...`);
              await delay(1000);
              continue;
            } else if (wroteAnyChunks && modelIdx + 1 < modelAttempts.length) {
              console.warn(`[AI Stream] Stream interrupted mid-way with ${currentModel}. Switching to next fallback model to continue...`);
              break;
            } else if (wroteAnyChunks) {
              console.warn(`[AI Stream] Stream interrupted after writing chunks and all retries exhausted. Finalizing stream output.`);
              cleanupKeepAlive();
              if (!res.writableEnded) {
                safeWrite('data: [DONE]\n\n');
                res.end();
              }
              successfullyStreamed = true;
              lastAttemptError = null;
              success = true;
              break;
            }

            const isRetryable = !isAuthError(error) && (
              isQuota || 
              isHighDemand ||
              isNotFoundOrUnsupported ||
              isTransientNetwork
            );

            if (!isRetryable) {
              throw error;
            }

            if (isQuota || isHighDemand || isNotFoundOrUnsupported) {
              console.warn(`[AI Stream] Model ${currentModel} returned 503/429/404. Instantly advancing to next fallback model...`);
              break;
            }

            innerAttempt++;
            if (innerAttempt < maxInnerAttempts) {
              const backoff = Math.min(1000 * Math.pow(2, innerAttempt) + Math.random() * 500, 8000);
              console.warn(`[AI Stream] Retrying model ${currentModel} locally in ${Math.round(backoff)}ms...`);
              await delay(backoff);
            }
          }
        }

        if (success || isAuthError(lastAttemptError)) {
          break; // Exit outer modelAttempts loop
        }

        console.warn(`[AI Stream] Model ${currentModel} exhausted all ${maxInnerAttempts} local retries. Trying next model if available...`);
        modelIdx++;
      }

      if (!successfullyStreamed && lastAttemptError) {
        throw lastAttemptError;
      }

    } catch (error: any) {
      cleanupKeepAlive();
      // Improved error detection and reporting
      let errorMessage = error.message;
      let statusCode = 500;

      if (isAuthError(error)) {
        statusCode = 401;
        errorMessage = "API_KEY_MISSING";
      } else {
        // Detect status code from common SDK/API error patterns
        if (error.status && Number.isInteger(error.status)) statusCode = error.status;
        else if (error.statusCode && Number.isInteger(error.statusCode)) statusCode = error.statusCode;

        try {
          let currentMessage = errorMessage;
          for (let i = 0; i < 3; i++) {
            if (typeof currentMessage === 'string' && currentMessage.includes('{')) {
              const startIndex = currentMessage.indexOf('{');
              const endIndex = currentMessage.lastIndexOf('}');
              if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
                try {
                  const possibleJson = currentMessage.substring(startIndex, endIndex + 1);
                  const parsed = JSON.parse(possibleJson);
                  
                  let actualError = parsed.error || (parsed.error && parsed.error[0]) || parsed;
                  if (Array.isArray(actualError)) actualError = actualError[0];

                  if (actualError.message) {
                    currentMessage = typeof actualError.message === 'string' ? actualError.message : JSON.stringify(actualError.message);
                  } else if (actualError.errorMessage) {
                    currentMessage = actualError.errorMessage;
                  } else if (actualError.reason) {
                    currentMessage = actualError.reason;
                  } else if (typeof actualError === 'string') {
                     currentMessage = actualError;
                  } else {
                    const keys = Object.keys(actualError);
                    if (keys.length > 0) {
                       currentMessage = JSON.stringify(actualError);
                    } else {
                       break;
                    }
                  }
                  
                  if (actualError.code && (statusCode === 500 || statusCode === 0)) {
                    const possibleStatus = parseInt(actualError.code);
                    if (!isNaN(possibleStatus) && possibleStatus >= 400 && possibleStatus < 600) statusCode = possibleStatus;
                  }
                  errorMessage = currentMessage;
                } catch (e) {
                  break;
                }
              } else {
                break;
              }
            } else {
              break;
            }
          }
        } catch (e) {}

        const lowerMsg = String(errorMessage).toLowerCase();
        const isQuota = lowerMsg.includes("quota") || lowerMsg.includes("429") || lowerMsg.includes("too many requests") || lowerMsg.includes("exhausted");

        if (isQuota) {
          statusCode = 429;
        }

        if (isAuthError(error) || lowerMsg.includes("unauthenticated") || lowerMsg.includes("invalid authentication")) {
          statusCode = 401;
          errorMessage = "API_KEY_MISSING";
        }
      }

      // Ensure statusCode is in valid range for res.status()
      if (statusCode < 100 || statusCode > 599) {
        statusCode = 500;
      }

      if (statusCode !== 401 && statusCode !== 429) {
        console.error(`[AI Stream] Error (${statusCode}):`, error);
      } else {
        console.warn(`[AI Stream] Warning (${statusCode}):`, errorMessage);
      }
      
      // If headers already sent (streaming started), we can't change status code
      if (res.headersSent) {
        if (!res.writableEnded && !clientDisconnected) {
          safeWrite(`data: ${JSON.stringify({ error: errorMessage, status: statusCode })}\n\n`);
          res.end();
        }
      } else {
        res.status(statusCode).json({ error: errorMessage });
      }
    } finally {
      cleanupKeepAlive();
    }
  });

  app.post('/api/ai/generate', async (req, res) => {
    console.log(`[AI Generate] Request started: model=${req.body.model}`);
    try {
      const { apiKey, model, contents, config } = req.body;
      const cleanApiKey = resolveApiKey(apiKey);
      if (!cleanApiKey) {
        throw new Error("API_KEY_MISSING");
      }

      const ai = createGenAI(cleanApiKey);
      
      let response: any = null;
      let lastAttemptError: any = null;
      const isCustomKey = !!(apiKey && apiKey.trim() && apiKey.trim() !== process.env.GEMINI_API_KEY);
      const modelAttempts = getFallbackModels(model, isCustomKey);
      
      let modelIdx = 0;
      while (modelIdx < modelAttempts.length) {
        const currentModel = modelAttempts[modelIdx];
        
        let innerAttempt = 0;
        const maxInnerAttempts = 3;
        let success = false;
        
        while (innerAttempt < maxInnerAttempts) {
          try {
            console.log(`[AI Generate] Trying model: ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts})`);
            const genConfig: any = {
              ...config,
              maxOutputTokens: config?.maxOutputTokens || 65536
            };
            if (currentModel.startsWith('gemini-4') && genConfig.thinkingConfig && 'thinkingBudget' in genConfig.thinkingConfig) {
              const budget = Number(genConfig.thinkingConfig.thinkingBudget);
              if (!Number.isNaN(budget) && budget <= 2048) {
                genConfig.thinkingConfig = { thinkingLevel: 'LOW' };
              } else {
                delete genConfig.thinkingConfig;
              }
            }
            try {
              response = await ai.models.generateContent({
                model: currentModel,
                contents,
                config: genConfig
              });
            } catch (cfgErr: any) {
              const lowerCfgErr = String(cfgErr?.message || '').toLowerCase();
              if (
                lowerCfgErr.includes('thinking') ||
                lowerCfgErr.includes('maxoutputtokens') ||
                lowerCfgErr.includes('invalid argument')
              ) {
                delete genConfig.thinkingConfig;
                if (lowerCfgErr.includes('maxoutputtokens')) delete genConfig.maxOutputTokens;
                response = await ai.models.generateContent({
                  model: currentModel,
                  contents,
                  config: genConfig
                });
              } else {
                throw cfgErr;
              }
            }
            lastAttemptError = null;
            success = true;
            break; // Successfully generated content!
          } catch (error: any) {
            lastAttemptError = error;
            let errorMessage = error.message;
            const lowerMsg = String(errorMessage).toLowerCase();
            
            console.log(`[AI Generate Status] Candidate ${currentModel} (attempt ${innerAttempt + 1}/${maxInnerAttempts}) returned an answer with issue:`, cleanErrorMessage(errorMessage));

            if (isAuthError(error)) {
              break; // Do not retry across models on auth error
            }

            const isQuota = lowerMsg.includes("quota") || lowerMsg.includes("429") || lowerMsg.includes("too many requests") || lowerMsg.includes("exhausted") || lowerMsg.includes("limit exceeded") || lowerMsg.includes("limit: 0") || lowerMsg.includes("limit:0");
            const isHighDemand = lowerMsg.includes("high demand") || 
                                 lowerMsg.includes("unavailable") || 
                                 lowerMsg.includes("503") || 
                                 lowerMsg.includes("service_unavailable") || 
                                 lowerMsg.includes("overloaded") || 
                                 lowerMsg.includes("try again later") ||
                                 error?.status === 503 ||
                                 error?.statusCode === 503;

            const isNotFoundOrUnsupported =
              lowerMsg.includes("not found") ||
              lowerMsg.includes("not_found") ||
              lowerMsg.includes("not supported for generatecontent") ||
              lowerMsg.includes("is not supported for this model");

            const isTransientNetwork =
              lowerMsg.includes("fetch failed") ||
              lowerMsg.includes("network") ||
              lowerMsg.includes("econnreset") ||
              lowerMsg.includes("etimedout") ||
              lowerMsg.includes("socket hang up") ||
              lowerMsg.includes("terminated") ||
              lowerMsg.includes("other side closed") ||
              lowerMsg.includes("deadline") ||
              lowerMsg.includes("internal error") ||
              error?.status === 500 ||
              error?.status === 502 ||
              error?.status === 504 ||
              error?.statusCode === 500 ||
              error?.statusCode === 502 ||
              error?.statusCode === 504;

            if (isQuota || isHighDemand) {
              disableModel(currentModel, isQuota ? "Limit/quota exceeded" : "High demand/overloaded/503", 30000);
            } else if (isNotFoundOrUnsupported) {
              disableModel(currentModel, "Model not found / unsupported", 15 * 60 * 1000);
            }

            const isRetryable = !isAuthError(error) && (
              isQuota || 
              isHighDemand ||
              isNotFoundOrUnsupported ||
              isTransientNetwork
            );

            if (!isRetryable) {
              throw error;
            }

            if (isQuota || isHighDemand || isNotFoundOrUnsupported) {
              console.warn(`[AI Generate] Model ${currentModel} returned 503/429/404. Instantly advancing to next fallback model...`);
              break;
            }

            innerAttempt++;
            if (innerAttempt < maxInnerAttempts) {
              const backoff = Math.min(1000 * Math.pow(2, innerAttempt) + Math.random() * 500, 8000);
              console.warn(`[AI Generate] Retrying model ${currentModel} locally in ${Math.round(backoff)}ms...`);
              await delay(backoff);
            }
          }
        }

        if (success || isAuthError(lastAttemptError)) {
          break; // Exit outer modelAttempts loop
        }

        console.warn(`[AI Generate] Model ${currentModel} exhausted all ${maxInnerAttempts} local retries. Trying next model if available...`);
        modelIdx++;
      }

      if (lastAttemptError) {
        throw lastAttemptError;
      }

      res.json({ text: response.text });
      console.log(`[AI Generate] Completed successfully`);
    } catch (error: any) {
      // Improved error detection and reporting
      let errorMessage = error.message;
      let statusCode = 500;

      if (isAuthError(error)) {
        statusCode = 401;
        errorMessage = "API_KEY_MISSING";
      } else {
        if (error.status && Number.isInteger(error.status)) statusCode = error.status;
        else if (error.statusCode && Number.isInteger(error.statusCode)) statusCode = error.statusCode;

        try {
          let currentMessage = errorMessage;
          for (let i = 0; i < 3; i++) {
            if (typeof currentMessage === 'string' && currentMessage.includes('{')) {
              const startIndex = currentMessage.indexOf('{');
              const endIndex = currentMessage.lastIndexOf('}');
              if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
                try {
                  const possibleJson = currentMessage.substring(startIndex, endIndex + 1);
                  const parsed = JSON.parse(possibleJson);
                  
                  let actualError = parsed.error || (parsed.error && parsed.error[0]) || parsed;
                  if (Array.isArray(actualError)) actualError = actualError[0];

                  if (actualError.message) {
                    currentMessage = typeof actualError.message === 'string' ? actualError.message : JSON.stringify(actualError.message);
                  } else if (actualError.errorMessage) {
                     currentMessage = actualError.errorMessage;
                  } else if (actualError.reason) {
                    currentMessage = actualError.reason;
                  } else if (typeof actualError === 'string') {
                     currentMessage = actualError;
                  } else {
                    break;
                  }
                  
                  if (actualError.code && (statusCode === 500 || statusCode === 0)) {
                    const possibleStatus = parseInt(actualError.code);
                    if (!isNaN(possibleStatus) && possibleStatus >= 400 && possibleStatus < 600) statusCode = possibleStatus;
                  }
                  errorMessage = currentMessage;
                } catch (e) {
                  break;
                }
              } else {
                break;
              }
            } else {
              break;
            }
          }
        } catch (e) {}

        const lowerMsg = String(errorMessage).toLowerCase();
        const isQuota = lowerMsg.includes("quota") || lowerMsg.includes("429") || lowerMsg.includes("too many requests") || lowerMsg.includes("exhausted");
        
        if (isQuota) {
          statusCode = 429;
        }

        if (isAuthError(error) || lowerMsg.includes("unauthenticated") || lowerMsg.includes("invalid authentication")) {
          statusCode = 401;
          errorMessage = "API_KEY_MISSING";
        }
      }

      // Ensure statusCode is in valid range for res.status()
      if (statusCode < 100 || statusCode > 599) {
        statusCode = 500;
      }

      if (statusCode !== 401 && statusCode !== 429) {
        console.error(`[AI Generate] Error (${statusCode}):`, error);
      } else {
        console.warn(`[AI Generate] Warning (${statusCode}):`, errorMessage);
      }
      
      res.status(statusCode).json({ error: errorMessage });
    }
  });

  app.use((err: any, req: any, res: any, next: any) => {
    console.error("[Server Error]", err);
    res.status(500).json({ error: "Internal Server Error" });
  });

  // STATIC HANDLING: Direct public folder serving for tarot assets and images
  const publicPath = path.join(process.cwd(), 'public');
  if (fs.existsSync(publicPath)) {
    app.use('/tarot', express.static(path.join(publicPath, 'tarot'), { maxAge: '7d' }));
    app.use(express.static(publicPath, { maxAge: '7d' }));
  }

  // STATIC HANDLING (Last) - Skip for Vercel builds if it's being handled by vercel.json rewrites
  // but keep for local compatibility. Serve pre-built files if dist/index.html is found.
  const possibleDistPaths = [
    path.join(process.cwd(), 'dist'),
    serverDirname,
    path.join(serverDirname, 'dist')
  ];
  
  let distPath = path.join(process.cwd(), 'dist');
  for (const p of possibleDistPaths) {
    if (fs.existsSync(path.join(p, 'index.html'))) {
      distPath = p;
      break;
    }
  }
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isProd = process.env.NODE_ENV === 'production';

  console.log(`[Static Setup] distPath: ${distPath}, hasDist: ${hasDist}, NODE_ENV: ${process.env.NODE_ENV}, isProd: ${isProd}`);

  if (hasDist && isProd && !process.env.VERCEL) {
    console.log("[Static Setup] Serving static files from dist in Production Mode");
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api/') && !req.path.includes('.')) {
        res.sendFile(path.join(distPath, 'index.html'));
      } else {
        next();
      }
    });
  } else if (!process.env.VERCEL) {
    console.log("[Static Setup] Development mode or missing dist: starting Vite dev middleware");
    const viteStr = 'v' + 'i' + 't' + 'e';
    import(/* @vite-ignore */ viteStr).then(({ createServer: createViteServer }) => {
      createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      }).then((vite: any) => {
        app.use(vite.middlewares);
        app.use(async (req, res, next) => {
          if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.includes('.') || req.path.startsWith('/tarot/')) {
            return next();
          }
          const url = req.originalUrl;
          try {
            let template = fs.readFileSync(
              path.resolve(process.cwd(), 'index.html'),
              'utf-8'
            );
            template = await vite.transformIndexHtml(url, template);
            res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
          } catch (e: any) {
            vite.ssrFixStacktrace(e);
            next(e);
          }
        });
      }).catch((err: any) => {
        console.error("Failed to initialize vite", err);
      });
    });
  }

  // Only listen if we're not running as a Vercel serverless function
  if (!process.env.VERCEL) {
    const httpServer = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running at http://0.0.0.0:${PORT}`);
    });
    // Prevent Node's 5s default keepAliveTimeout from racing Cloud Run / load balancer idle pools
    // and disable request timeouts for long-lived AI SSE streams
    httpServer.keepAliveTimeout = 65000;
    httpServer.headersTimeout = 70000;
    httpServer.requestTimeout = 0;
    httpServer.timeout = 0;
  }
  
export default app;
