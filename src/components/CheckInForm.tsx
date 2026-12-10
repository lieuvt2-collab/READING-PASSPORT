import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Play,
  Sparkles,
  Star,
  Wand2,
} from 'lucide-react';
import type {
  CheckInDraft,
  MoodId,
  PassportStageInfo,
  SpellcheckResult,
} from '../types/passport';
import { MOOD_OPTIONS } from '../data/passportStore';

interface CheckInFormProps {
  stage: PassportStageInfo;
  startingQuiz: boolean;
  startError: string | null;
  onStartQuiz: (draft: CheckInDraft) => Promise<void>;
}

const SAMPLE_BOOKS = [
  { title: 'Dế Mèn phiêu lưu ký', author: 'Tô Hoài' },
  { title: 'Hoàng tử bé', author: 'Antoine de Saint-Exupéry' },
  { title: 'Totto-chan bên cửa sổ', author: 'Kuroyanagi Tetsuko' },
  { title: 'Sự tích quả dưa hấu', author: 'Truyện cổ tích Việt Nam' },
];

export function CheckInForm({
  stage,
  startingQuiz,
  startError,
  onStartQuiz,
}: CheckInFormProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [moodId, setMoodId] = useState<MoodId>('loved');
  const [contentRating, setContentRating] = useState(5);
  const [engagingRating, setEngagingRating] = useState(5);
  const [valueRating, setValueRating] = useState(5);
  const [favoriteQuote, setFavoriteQuote] = useState('');
  const [reflection, setReflection] = useState('');

  const [checkingSpell, setCheckingSpell] = useState(false);
  const [spellSuggestion, setSpellSuggestion] = useState<SpellcheckResult | null>(null);
  const [spellError, setSpellError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSpellcheck = async () => {
    if (!title.trim()) {
      setSpellError('Hãy nhập tên cuốn sách trước khi kiểm tra chính tả.');
      return;
    }
    setSpellError(null);
    setSpellSuggestion(null);
    setCheckingSpell(true);
    try {
      const res = await fetch('/api/books/spellcheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), author: author.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể kiểm tra chính tả lúc này.');
      }
      setSpellSuggestion(data as SpellcheckResult);
    } catch (err) {
      setSpellError(err instanceof Error ? err.message : 'Lỗi kiểm tra chính tả.');
    } finally {
      setCheckingSpell(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError('Vui lòng nhập tên cuốn sách em vừa đọc.');
      return;
    }
    if (reflection.trim().length < 10) {
      setFormError('Hãy viết ít nhất một câu cảm nhận ngắn (từ 10 ký tự) trước khi vào thử thách AI.');
      return;
    }
    await onStartQuiz({
      title: title.trim(),
      author: author.trim() || 'Đang cập nhật',
      moodId,
      contentRating,
      engagingRating,
      valueRating,
      favoriteQuote: favoriteQuote.trim(),
      reflection: reflection.trim(),
    });
  };

  const renderStarPicker = (
    label: string,
    value: number,
    onChange: (n: number) => void
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800">{label}</span>
        <span className="font-mono font-semibold text-[#1E3A8A] tabular-nums">
          {value}/5
        </span>
      </div>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${label}: ${star} sao`}
            className="p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md hover:bg-[#EAE3D3]/60 transition-colors cursor-pointer"
          >
            <Star
              className={`w-5 h-5 ${
                star <= value
                  ? 'fill-[#D4AF37] text-[#B78828]'
                  : 'text-slate-300'
              }`}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section className="passport-paper rounded-xl border border-[#D8D0C0] p-5 sm:p-7 space-y-6">
      <div className="pb-4 border-b border-[#E3DCCD] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E3A8A]">
            Check-in sách mới & Cảm xúc đọc sách
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Ghi lại cảm nhận chân thực của em rồi bấm CHECK để bước vào trò chơi 4 mảnh ghép đọc hiểu cùng AI.
          </p>
        </div>
        <p className="font-mono text-xs text-slate-600 shrink-0 tabular-nums">
          {stage.label} · Ngưỡng đạt {stage.passThresholdPercent}%
        </p>
      </div>

      {/* Quick suggestions for testing or inspiration */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-600 font-medium">Gợi ý chọn nhanh:</span>
        {SAMPLE_BOOKS.map((item) => (
          <button
            key={item.title}
            type="button"
            disabled={startingQuiz}
            onClick={() => {
              setTitle(item.title);
              setAuthor(item.author);
              setSpellSuggestion(null);
              setSpellError(null);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#D8CEBA] bg-white/80 hover:bg-[#F3EFE4] text-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {item.title}
          </button>
        ))}
      </div>

      {(formError || startError) && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{formError || startError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Book Title & Author + AI Spellcheck */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="checkin-title"
              className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
            >
              Tên cuốn sách <span className="text-rose-600">*</span>
            </label>
            <input
              id="checkin-title"
              type="text"
              required
              maxLength={140}
              disabled={startingQuiz}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setSpellSuggestion(null);
              }}
              placeholder="Ví dụ: Sự tích quả dưa hấu / Dế Mèn phiêu lưu ký"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
          </div>

          <div>
            <label
              htmlFor="checkin-author"
              className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
            >
              Tác giả
            </label>
            <div className="flex gap-2">
              <input
                id="checkin-author"
                type="text"
                maxLength={100}
                disabled={startingQuiz}
                value={author}
                onChange={(e) => {
                  setAuthor(e.target.value);
                  setSpellSuggestion(null);
                }}
                placeholder="Ví dụ: Tô Hoài / Truyện cổ tích Việt Nam"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
              <button
                type="button"
                disabled={checkingSpell || startingQuiz || !title.trim()}
                onClick={handleSpellcheck}
                className="px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#1E3A8A]/30 bg-white text-[#1E3A8A] text-xs font-semibold hover:bg-blue-50/70 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {checkingSpell ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Chuẩn hóa AI</span>
              </button>
            </div>
          </div>
        </div>

        {/* Spellcheck Result Callout */}
        {spellError && (
          <p className="text-xs text-rose-700">{spellError}</p>
        )}
        {spellSuggestion && (
          <div className="rounded-lg border border-[#D4CBB8] bg-white px-4 py-3 text-xs space-y-2">
            {spellSuggestion.hasSuggestion ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#1E3A8A]">
                    Gợi ý chuẩn hóa tên sách: {spellSuggestion.suggestedTitle}
                    {spellSuggestion.suggestedAuthor ? ` — ${spellSuggestion.suggestedAuthor}` : ''}
                  </p>
                  <p className="text-slate-600">{spellSuggestion.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(spellSuggestion.suggestedTitle || title);
                      if (spellSuggestion.suggestedAuthor) {
                        setAuthor(spellSuggestion.suggestedAuthor);
                      }
                      setSpellSuggestion(null);
                    }}
                    className="px-3 py-1.5 rounded-md bg-[#1E3A8A] text-white font-semibold hover:bg-[#172E6E] whitespace-nowrap cursor-pointer"
                  >
                    Sửa theo gợi ý
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpellSuggestion(null)}
                    className="px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    Giữ nguyên
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-emerald-800 font-medium inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Tên sách và tác giả đã chính xác: {spellSuggestion.reason}</span>
              </p>
            )}
          </div>
        )}

        {/* Emotional Check-in Selector */}
        <div className="space-y-2.5">
          <label className="block text-xs sm:text-sm font-semibold text-slate-800">
            Cảm xúc sau khi gấp sách lại
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {MOOD_OPTIONS.map((mood) => {
              const active = moodId === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  disabled={startingQuiz}
                  onClick={() => setMoodId(mood.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-white text-slate-800 border-[#D8D0C0] hover:border-[#1E3A8A]/50'
                  }`}
                >
                  <p className="text-xs font-bold">{mood.label}</p>
                  <p
                    className={`text-[11px] mt-0.5 leading-snug ${
                      active ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {mood.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Axis Star Rating */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-[#E6DFD1]">
          {renderStarPicker('Nội dung', contentRating, setContentRating)}
          {renderStarPicker('Độ hấp dẫn', engagingRating, setEngagingRating)}
          {renderStarPicker('Giá trị bài học', valueRating, setValueRating)}
        </div>

        {/* Favorite Quote & Student Reflection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="checkin-quote"
              className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
            >
              Trích dẫn tâm đắc (không bắt buộc)
            </label>
            <textarea
              id="checkin-quote"
              rows={3}
              maxLength={280}
              disabled={startingQuiz}
              value={favoriteQuote}
              onChange={(e) => setFavoriteQuote(e.target.value)}
              placeholder="Ghi lại một câu văn hoặc lời thoại khiến em ấn tượng nhất..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="checkin-reflection"
              className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5"
            >
              Cảm nhận của học sinh <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="checkin-reflection"
              rows={3}
              required
              maxLength={480}
              disabled={startingQuiz}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Cuốn sách kể về điều gì và em thích nhất nhân vật hoặc bài học nào?"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] resize-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6DFD1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Sparkles className="w-4 h-4 text-[#B78828] shrink-0" aria-hidden="true" />
            <span>
              AI sẽ tạo 4 mảnh ghép câu hỏi và 1 từ khóa bí mật riêng cho cuốn sách này.
            </span>
          </div>

          <button
            type="submit"
            disabled={startingQuiz}
            className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {startingQuiz ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Đang khởi tạo câu hỏi từ nội dung sách...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>CHECK · Bắt đầu thử thách AI</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
