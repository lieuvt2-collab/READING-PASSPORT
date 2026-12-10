import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình khóa GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets trong AI Studio.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getFriendlyError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Hệ thống AI đang vượt hạn mức tạm thời. Vui lòng thử lại sau ít phút hoặc kiểm tra hạn mức API.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Khóa Gemini API chưa hợp lệ. Vui lòng kiểm tra lại tại mục Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Hệ thống AI đang bận một chút, chưa thể xử lý yêu cầu ngay. Vui lòng thử lại sau vài giây nhé!',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. AI Spellcheck for Book Title & Author
  app.post('/api/books/spellcheck', async (req: Request, res: Response) => {
    try {
      const title = String(req.body?.title ?? '').trim().slice(0, 160);
      const author = String(req.body?.author ?? '').trim().slice(0, 120);
      if (!title) {
        res.status(400).json({ error: 'Vui lòng nhập tên cuốn sách cần kiểm tra.' });
        return;
      }

      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Kiểm tra chính tả và chuẩn hóa tên sách tiếng Việt (hoặc tên sách dịch phổ biến tại Việt Nam) và tên tác giả sau:
- Tên sách học sinh nhập: "${title}"
- Tác giả học sinh nhập: "${author || '(chưa nhập)'}"

Nếu tên sách hoặc tác giả bị lỗi chính tả, thiếu dấu, sai viết hoa tên riêng hoặc sai tên tác giả rõ ràng, hãy đề xuất bản chuẩn hóa (hasSuggestion = true). Nếu đã đúng và tự nhiên, đặt hasSuggestion = false.`,
        config: {
          systemInstruction:
            'Bạn là thủ thư trường học thân thiện, chuyên chuẩn hóa tên sách thiếu nhi, văn học, khoa học và kỹ năng sống tại Việt Nam. Trả về JSON đúng schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hasSuggestion: { type: Type.BOOLEAN },
              suggestedTitle: { type: Type.STRING },
              suggestedAuthor: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ['hasSuggestion', 'suggestedTitle', 'suggestedAuthor', 'reason'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 2. AI Jigsaw Reading Comprehension Generator
  app.post('/api/puzzles/ai-generate', async (req: Request, res: Response) => {
    try {
      const title = String(req.body?.title ?? '').trim().slice(0, 160);
      const author = String(req.body?.author ?? '').trim().slice(0, 120);
      const stage = Number(req.body?.stage ?? 1);
      const difficultyName = String(req.body?.difficultyName ?? 'Dễ · Khởi hành').slice(0, 60);
      const studentReflection = String(req.body?.studentReflection ?? '').trim().slice(0, 500);

      if (!title) {
        res.status(400).json({ error: 'Vui lòng cung cấp tên cuốn sách để tạo thử thách đọc hiểu.' });
        return;
      }

      const ai = createGeminiClient();
      const prompt = `Hãy tạo bộ thử thách giải đố đọc hiểu gồm đúng 4 mảnh ghép (4 câu hỏi trắc nghiệm 4 lựa chọn) và 1 từ khóa bí mật liên quan trực tiếp đến cuốn sách sau:
- Tên sách: "${title}"
- Tác giả: "${author || 'Chưa rõ'}"
- Cấp độ thử thách: Chặng ${stage} (${difficultyName})
- Cảm nhận ban đầu của học sinh: "${studentReflection || 'Học sinh vừa hoàn thành cuốn sách'}"

Yêu cầu quan trọng:
1. Câu hỏi phải bằng tiếng Việt trong sáng, gần gũi với học sinh, kiểm tra thật sự việc học sinh có đọc và hiểu nội dung, nhân vật, chi tiết tiêu biểu hoặc thông điệp cốt lõi của cuốn sách.
2. Nếu cuốn sách ít phổ biến hoặc là sách kỹ năng/truyện ngắn ít biết, hãy kết hợp kiến thức chuẩn xác về chủ đề/tác giả và khai thác tinh tế từ cảm nhận học sinh mà KHÔNG bịa đặt chi tiết sai lệch.
3. Mỗi câu hỏi có đúng 4 phương án ngắn gọn, 1 đáp án đúng (correctIndex từ 0 đến 3) và 1 lời giải thích ngắn thân thiện (1-2 câu).
4. Từ khóa bí mật (secretKeyword) là 1 từ hoặc cụm từ tiếng Việt ngắn gọn (4–16 ký tự không tính dấu cách, ví dụ: "LÒNG DŨNG CẢM", "DẾ MÈN", "TÌNH BẠN", "HOÀNG TỬ BÉ") đại diện cho linh hồn cuốn sách, kèm gợi ý (keywordHint) thú vị.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là giáo viên ngôn ngữ và thủ thư sáng tạo cho dự án Hộ Chiếu Đọc Sách học đường. Luôn tạo câu hỏi rõ ràng, chuẩn xác, truyền cảm hứng đọc sách và trả về đúng JSON schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bookThemeTag: {
                type: Type.STRING,
                description: 'Chủ đề ngắn của cuốn sách (2-4 từ tiếng Việt)',
              },
              secretKeyword: {
                type: Type.STRING,
                description: 'Từ khóa bí mật viết hoa bằng tiếng Việt có dấu (1-3 từ ngắn)',
              },
              keywordHint: {
                type: Type.STRING,
                description: 'Gợi ý giúp học sinh đoán từ khóa bí mật sau khi mở mảnh ghép',
              },
              pieces: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    pieceTitle: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['id', 'pieceTitle', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['bookThemeTag', 'secretKeyword', 'keywordHint', 'pieces'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!Array.isArray(parsed.pieces) || parsed.pieces.length === 0) {
        res.status(502).json({ error: 'AI chưa tạo đủ mảnh ghép câu hỏi. Em vui lòng bấm thử lại nhé!' });
        return;
      }

      const normalizedPieces = parsed.pieces.slice(0, 4).map((piece: Record<string, unknown>, idx: number) => {
        const opts = Array.isArray(piece.options) ? piece.options.slice(0, 4).map(String) : [];
        const rawIdx = Number(piece.correctIndex ?? 0);
        const safeIdx = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < opts.length ? rawIdx : 0;
        return {
          id: idx + 1,
          pieceTitle: String(piece.pieceTitle || `Mảnh ghép ${idx + 1}`),
          question: String(piece.question || ''),
          options: opts,
          correctIndex: safeIdx,
          explanation: String(piece.explanation || 'Rất tốt! Em đã nắm được ý chính của cuốn sách.'),
        };
      });

      res.json({
        bookThemeTag: String(parsed.bookThemeTag || 'Hành trình đọc sách'),
        secretKeyword: String(parsed.secretKeyword || 'TRI THỨC').toUpperCase(),
        keywordHint: String(parsed.keywordHint || 'Giá trị lớn nhất mà cuốn sách gửi gắm đến người đọc.'),
        pieces: normalizedPieces,
      });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 3. AI Reading Comprehension Evaluation & Stamp Feedback
  app.post('/api/quiz/ai-evaluate', async (req: Request, res: Response) => {
    try {
      const title = String(req.body?.title ?? '').trim().slice(0, 160);
      const author = String(req.body?.author ?? '').trim().slice(0, 120);
      const studentName = String(req.body?.studentName ?? 'Bạn đọc').trim().slice(0, 80);
      const stageLabel = String(req.body?.stageLabel ?? 'Chặng 1').slice(0, 60);
      const passThresholdPercent = Number(req.body?.passThresholdPercent ?? 50);
      const scorePercent = Math.max(0, Math.min(100, Number(req.body?.scorePercent ?? 0)));
      const correctCount = Number(req.body?.correctCount ?? 0);
      const totalCount = Math.max(1, Number(req.body?.totalCount ?? 4));
      const keywordSolved = Boolean(req.body?.keywordSolved);
      const studentReflection = String(req.body?.studentReflection ?? '').trim().slice(0, 500);
      const favoriteQuote = String(req.body?.favoriteQuote ?? '').trim().slice(0, 300);

      const passed = scorePercent >= passThresholdPercent;

      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Học sinh "${studentName}" vừa hoàn thành thử thách đọc hiểu cho cuốn sách "${title}" (${author || 'chưa rõ tác giả'}) ở ${stageLabel}:
- Kết quả mảnh ghép: ${correctCount}/${totalCount} câu đúng (${scorePercent}%, ngưỡng đạt: ${passThresholdPercent}%)
- Giải mã từ khóa bí mật: ${keywordSolved ? 'Thành công (+thưởng)' : 'Chưa giải mã'}
- Trích dẫn tâm đắc: "${favoriteQuote || 'Chưa ghi'}"
- Cảm nhận của học sinh: "${studentReflection || 'Chưa ghi'}"
- Trạng thái: ${passed ? 'ĐẠT - Đủ điều kiện đóng dấu Hộ chiếu đọc sách' : 'CHƯA ĐẠT - Khuyến khích đọc kỹ lại sách'}

Hãy viết nhận xét ngắn gọn, ấm áp, khích lệ đúng tinh thần giáo dục học đường Việt Nam (2–3 câu cho phần nhận xét chính và 1 gợi ý đọc tiếp ngắn gọn).`,
        config: {
          systemInstruction:
            'Bạn là cố vấn đọc sách AI của chương trình Hộ Chiếu Đọc Sách học đường. Giọng văn tích cực, gần gũi, trân trọng cảm nhận của học sinh. Trả về đúng JSON schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              feedbackTitle: { type: Type.STRING },
              encouragement: { type: Type.STRING },
              readingTip: { type: Type.STRING },
              stampTitle: { type: Type.STRING },
            },
            required: ['feedbackTitle', 'encouragement', 'readingTip', 'stampTitle'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        passed,
        scorePercent,
        feedbackTitle: String(
          parsed.feedbackTitle ||
            (passed ? 'Chúc mừng em đã vượt qua thử thách!' : 'Em hãy đọc kỹ thêm một chút nhé!')
        ),
        encouragement: String(
          parsed.encouragement ||
            (passed
              ? 'Em đã nắm bắt rất tốt nội dung và tinh thần của cuốn sách. Con dấu đọc sách chính thức đã sẵn sàng lưu vào Hộ chiếu của em.'
              : 'Em đã có khởi đầu đáng khen. Hãy lật lại vài trang quan trọng để hiểu sâu hơn các chi tiết và thử chinh phục lại nhé!')
        ),
        readingTip: String(
          parsed.readingTip || 'Hãy ghi lại 1 câu nói khiến em nhớ nhất mỗi khi gấp sách lại.'
        ),
        stampTitle: String(parsed.stampTitle || (passed ? 'ĐÃ XÁC NHẬN ĐỌC HIỂU' : 'CẦN RÈN LUYỆN THÊM')),
      });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 4. Smart AI Reading Companion Chat (Sidebar 3D Robot)
  app.post('/api/ai/reading-companion', async (req: Request, res: Response) => {
    try {
      const message = String(req.body?.message ?? '').trim().slice(0, 1000);
      if (!message) {
        res.status(400).json({ error: 'Em hãy nhập câu hỏi cho Robot AI nhé!' });
        return;
      }

      const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
      const student = req.body?.studentContext ?? {};
      const studentName = String(student.fullName ?? 'bạn đọc nhỏ').slice(0, 80);
      const className = String(student.className ?? '').slice(0, 30);
      const favoriteGenre = String(student.favoriteGenre ?? '').slice(0, 120);
      const totalBooks = Number(student.totalBooks ?? 0);
      const stageLabel = String(student.stageLabel ?? 'Chặng 1').slice(0, 80);

      const contents = [
        ...rawHistory
          .filter(
            (m: Record<string, unknown>) =>
              (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim()
          )
          .map((m: Record<string, unknown>) => ({
            role: m.role as 'user' | 'model',
            parts: [{ text: String(m.text).slice(0, 1200) }],
          })),
        { role: 'user' as const, parts: [{ text: message }] },
      ];

      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: `Bạn là "Robot AI Thông Minh" — người bạn đồng hành đọc sách thân thiện trong website Hộ Chiếu Đọc Sách (Reading Passport).
Thông tin bạn đọc đang trò chuyện:
- Học sinh: ${studentName}${className ? ` (Lớp ${className})` : ''}
- Sở thích đọc: ${favoriteGenre || 'Khám phá nhiều thể loại'}
- Tiến độ hiện tại: ${totalBooks} cuốn sách đã check-in (${stageLabel})

Website có 6 Tủ sách chính trong Book World:
1. Tủ sách Bác Hồ
2. Tủ sách Tổ Quốc Trong Tim
3. Tác phẩm Dành cho Thiếu nhi
4. Tác phẩm Dành cho Tuổi Teen
5. Tác phẩm Kinh Điển
6. READ – SHARE – INSPIRE (cộng đồng chia sẻ cảm nhận sách)

Nguyên tắc trả lời:
- Trả lời bằng tiếng Việt trong sáng, ấm áp, gần gũi với học sinh, xưng "mình" hoặc "Robot AI" và gọi học sinh là "bạn" hoặc bằng tên riêng.
- Độ dài vừa phải (3–6 câu hoặc danh sách ngắn gọn 3–4 gạch đầu dòng dễ đọc), không lan man.
- Gợi ý sách phù hợp lứa tuổi, giúp tóm tắt nội dung hấp dẫn (không tiết lộ hết cái kết), hỗ trợ giải thích ý nghĩa sách, gợi ý cách viết cảm nhận hoặc tìm trích dẫn hay để Check-in Hộ Chiếu Đọc Sách.
- Nếu học sinh hỏi ngoài sách vở nhưng mang tính học tập/khám phá tri thức, hãy trả lời ngắn gọn, chính xác và gắn kết khéo léo với niềm vui đọc sách.`,
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Robot AI chưa kịp suy nghĩ xong, em hãy thử gửi lại nhé!' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  // 5. AI PDF Book / Catalog Extractor (extracts 1 or many books from an uploaded PDF)
  app.post('/api/ai/parse-book-catalog-pdf', async (req: Request, res: Response) => {
    try {
      const rawBase64 = String(req.body?.pdfBase64 ?? '').trim();
      const fileName = String(req.body?.fileName ?? 'danh_muc_sach.pdf').slice(0, 180);
      const shelfTitle = String(req.body?.shelfTitle ?? 'Thư viện sách').slice(0, 120);

      if (!rawBase64) {
        res.status(400).json({ error: 'Vui lòng chọn tệp PDF cần trích xuất danh mục sách.' });
        return;
      }

      const cleanBase64 = rawBase64.includes(',') ? rawBase64.split(',').pop() || '' : rawBase64;
      if (cleanBase64.length > 24 * 1024 * 1024) {
        res.status(413).json({
          error: 'Tệp PDF quá lớn để AI trích xuất tự động (tối đa ~18MB). Bạn vẫn có thể tải trực tiếp dưới dạng 1 tệp sách PDF.',
        });
        return;
      }

      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: cleanBase64,
                },
              },
              {
                text: `Hãy đọc kỹ tệp PDF đính kèm ("${fileName}") dành cho "${shelfTitle}".
Nếu đây là DANH MỤC nhiều cuốn sách (ví dụ 01, 02, 03...), hãy trích xuất ĐẦY ĐỦ TẤT CẢ các đầu sách có trong tệp theo đúng thứ tự.
Nếu đây là 1 cuốn sách hoặc tài liệu đơn lẻ, hãy trích xuất thông tin của đúng 1 cuốn sách đó.

Với mỗi cuốn sách, trả về chính xác:
- title: Tên sách (bỏ số thứ tự 01., 02. ở đầu nếu có)
- author: Tên tác giả (nếu không ghi rõ thì ghi "Nhiều tác giả" hoặc "Đang cập nhật")
- publisher: Nhà xuất bản (ví dụ "NXB Kim Đồng", "NXB Trẻ", "Hồng Đức" — để chuỗi rỗng nếu không có)
- year: Năm xuất bản (chuỗi năm, ví dụ "2023")
- pages: Số trang (chuỗi, giữ nguyên dấu * nếu có như "192*", hoặc số trang ước tính nếu không ghi)
- genre: Thể loại ngắn gọn bằng tiếng Việt phù hợp với nội dung sách
- summary: Tóm tắt / giới thiệu nội dung sách bằng tiếng Việt đầy đủ, rõ ràng (2–4 câu).`,
              },
            ],
          },
        ],
        config: {
          systemInstruction:
            'Bạn là thủ thư số chuyên đọc và số hóa danh mục sách PDF tiếng Việt cho thư viện trường học. Luôn trích xuất đầy đủ, chính xác từng đầu sách và trả về đúng JSON schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              books: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    author: { type: Type.STRING },
                    publisher: { type: Type.STRING },
                    year: { type: Type.STRING },
                    pages: { type: Type.STRING },
                    genre: { type: Type.STRING },
                    summary: { type: Type.STRING },
                  },
                  required: ['title', 'author', 'publisher', 'year', 'pages', 'genre', 'summary'],
                },
              },
            },
            required: ['books'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const rawBooks = Array.isArray(parsed.books) ? parsed.books : [];
      const books = rawBooks
        .map((item: Record<string, unknown>) => ({
          title: String(item.title ?? '').replace(/^\d+\.\s*/, '').trim(),
          author: String(item.author ?? '').trim() || 'Đang cập nhật',
          publisher: String(item.publisher ?? '').trim(),
          year: String(item.year ?? '').trim() || String(new Date().getFullYear()),
          pages: String(item.pages ?? '').trim(),
          genre: String(item.genre ?? '').trim() || 'Tài liệu thư viện',
          summary: String(item.summary ?? '').trim(),
        }))
        .filter((b: { title: string }) => b.title.length > 0);

      if (books.length === 0) {
        res.status(422).json({
          error: 'Chưa nhận diện được đầu sách nào trong tệp PDF này. Bạn có thể tải tệp lên theo chế độ 1 tệp PDF trực tiếp.',
        });
        return;
      }

      res.json({ books });
    } catch (error) {
      const { status, message } = getFriendlyError(error);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reading Passport server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
