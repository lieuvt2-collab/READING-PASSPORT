import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type {
  AiEvaluationResult,
  CheckInDraft,
  CitizenProfile,
  GeneratedPuzzle,
  PassportStageInfo,
} from '../types/passport';

interface QuizPuzzleViewProps {
  citizen: CitizenProfile;
  stage: PassportStageInfo;
  draft: CheckInDraft;
  puzzle: GeneratedPuzzle;
  onSavePassedBook: (evaluation: AiEvaluationResult, keywordSolved: boolean) => void;
  onCancelToDashboard: () => void;
}

type PieceStatus = 'unopened' | 'active' | 'correct' | 'wrong' | 'timeout';

const SECONDS_PER_PIECE = 30;

function normalizeVietnameseForCompare(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
}

export function QuizPuzzleView({
  citizen,
  stage,
  draft,
  puzzle,
  onSavePassedBook,
  onCancelToDashboard,
}: QuizPuzzleViewProps) {
  const [pieceStatus, setPieceStatus] = useState<Record<number, PieceStatus>>(() => {
    const map: Record<number, PieceStatus> = {};
    for (const p of puzzle.pieces) map[p.id] = 'unopened';
    return map;
  });
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [activePieceId, setActivePieceId] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(SECONDS_PER_PIECE);
  const [muted, setMuted] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);

  const [keywordInput, setKeywordInput] = useState('');
  const [keywordSolved, setKeywordSolved] = useState(false);
  const [keywordMessage, setKeywordMessage] = useState<string | null>(null);

  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<AiEvaluationResult | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (type: 'correct' | 'wrong' | 'victory') => {
      if (muted) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        if (type === 'correct') {
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
          osc.start(now);
          osc.stop(now + 0.26);
        } else if (type === 'wrong') {
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.exponentialRampToValueAtTime(170, now + 0.18);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.start(now);
          osc.stop(now + 0.25);
        } else {
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.1);
          osc.frequency.setValueAtTime(783.99, now + 0.2);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.start(now);
          osc.stop(now + 0.46);
        }
      } catch {
        // Audio optional
      }
    },
    [muted]
  );

  // Countdown timer for active puzzle piece
  useEffect(() => {
    if (activePieceId === null) return;
    if (secondsLeft <= 0) {
      setPieceStatus((prev) => ({ ...prev, [activePieceId]: 'timeout' }));
      setLastFeedback({
        correct: false,
        message: 'Hết 30 giây! Mảnh ghép này đã khóa, em hãy chọn mảnh ghép tiếp theo nhé.',
      });
      playTone('wrong');
      setActivePieceId(null);
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [activePieceId, secondsLeft, playTone]);

  const completedCount = Object.values(pieceStatus).filter(
    (s) => s === 'correct' || s === 'wrong' || s === 'timeout'
  ).length;
  const correctCount = Object.values(pieceStatus).filter((s) => s === 'correct').length;
  const totalPieces = puzzle.pieces.length;
  const allFinished = completedCount === totalPieces;

  const basePercent = Math.round((correctCount / Math.max(1, totalPieces)) * 100);
  const currentScorePercent = Math.min(100, basePercent + (keywordSolved ? 15 : 0));

  const activePiece =
    activePieceId !== null
      ? puzzle.pieces.find((p) => p.id === activePieceId) ?? null
      : null;

  const handleOpenPiece = (pieceId: number) => {
    if (activePieceId !== null) return;
    if (pieceStatus[pieceId] !== 'unopened') return;
    setLastFeedback(null);
    setActivePieceId(pieceId);
    setSecondsLeft(SECONDS_PER_PIECE);
    setPieceStatus((prev) => ({ ...prev, [pieceId]: 'active' }));
  };

  const handleChooseOption = (pieceId: number, optionIndex: number) => {
    const piece = puzzle.pieces.find((p) => p.id === pieceId);
    if (!piece || activePieceId !== pieceId) return;

    const isCorrect = optionIndex === piece.correctIndex;
    setSelectedAnswers((prev) => ({ ...prev, [pieceId]: optionIndex }));
    setPieceStatus((prev) => ({
      ...prev,
      [pieceId]: isCorrect ? 'correct' : 'wrong',
    }));
    setLastFeedback({
      correct: isCorrect,
      message: isCorrect
        ? `Chính xác! ${piece.explanation}`
        : `Chưa chính xác. Đáp án đúng là "${piece.options[piece.correctIndex]}". ${piece.explanation}`,
    });
    playTone(isCorrect ? 'correct' : 'wrong');
    setActivePieceId(null);
  };

  const handleCheckKeyword = (e: FormEvent) => {
    e.preventDefault();
    if (keywordSolved || !keywordInput.trim()) return;
    const expected = normalizeVietnameseForCompare(puzzle.secretKeyword);
    const actual = normalizeVietnameseForCompare(keywordInput);

    if (actual === expected || (actual.length >= 4 && expected.includes(actual) && actual.length >= expected.length * 0.75)) {
      setKeywordSolved(true);
      setKeywordMessage(`Tuyệt vời! Từ khóa bí mật chính là "${puzzle.secretKeyword}" (+15% điểm thử thách).`);
      playTone('victory');
    } else {
      setKeywordMessage('Từ khóa chưa khớp. Em hãy mở thêm mảnh ghép để đọc gợi ý kỹ hơn nhé!');
      playTone('wrong');
    }
  };

  const handleFinalizeEvaluation = async () => {
    setEvaluating(true);
    setEvalError(null);
    try {
      const res = await fetch('/api/quiz/ai-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draft.title,
          author: draft.author,
          studentName: citizen.fullName,
          stageLabel: stage.label,
          passThresholdPercent: stage.passThresholdPercent,
          scorePercent: currentScorePercent,
          correctCount,
          totalCount: totalPieces,
          keywordSolved,
          studentReflection: draft.reflection,
          favoriteQuote: draft.favoriteQuote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Hệ thống AI chưa thể chấm bài lúc này.');
      }
      const result = data as AiEvaluationResult;
      setEvaluation(result);
      if (result.passed) {
        playTone('victory');
      }
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Lỗi chấm bài cùng AI.');
    } finally {
      setEvaluating(false);
    }
  };

  const secretLength = puzzle.secretKeyword.replace(/\s+/g, '').length;

  return (
    <div className="min-h-screen bg-[#F4F0E6] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FCF9F2]/95 backdrop-blur-xs border-b border-[#DED6C6]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onCancelToDashboard}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Quay về Hộ chiếu</span>
          </button>

          <p className="hidden sm:block text-xs font-mono text-slate-600 truncate">
            {stage.label} · Ngưỡng đạt {stage.passThresholdPercent}%
          </p>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Bật âm thanh trò chơi' : 'Tắt âm thanh trò chơi'}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#D8D0C0] bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{muted ? 'Đang tắt âm' : 'Âm thanh'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Book Banner */}
        <section className="passport-paper rounded-xl border border-[#D8D0C0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="font-mono text-xs font-semibold text-[#B78828]">
              THỬ THÁCH ĐỌC HIỂU CÙNG AI · {puzzle.bookThemeTag.toUpperCase()}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E3A8A]">
              {draft.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              <span>Tác giả: {draft.author}</span>
              <span aria-hidden="true"> · </span>
              <span>Học sinh: {citizen.fullName}</span>
            </p>
          </div>

          <div className="sm:text-right shrink-0 space-y-0.5">
            <p className="text-xs text-slate-500">Điểm thử thách hiện tại</p>
            <p className="font-mono text-2xl font-bold text-[#1E3A8A] tabular-nums">
              {currentScorePercent}%
            </p>
            <p className="font-mono text-xs text-slate-600 tabular-nums">
              Đã mở {completedCount}/{totalPieces} mảnh ghép
            </p>
          </div>
        </section>

        {/* Final AI Evaluation Screen */}
        {evaluation ? (
          <section className="passport-paper rounded-xl border border-[#D4CBB8] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E3DCCD]">
              <div className="flex items-start gap-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${
                    evaluation.passed
                      ? 'bg-emerald-100 text-emerald-800 border-2 border-emerald-600'
                      : 'bg-amber-100 text-amber-800 border-2 border-amber-600'
                  }`}
                >
                  {evaluation.passed ? (
                    <Award className="w-7 h-7" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-7 h-7" aria-hidden="true" />
                  )}
                </div>
                <div className="space-y-1">
                  <p
                    className={`font-mono text-xs font-bold ${
                      evaluation.passed ? 'text-emerald-800' : 'text-amber-800'
                    }`}
                  >
                    {evaluation.passed ? '✓ ĐẠT CHUẨN HỘ CHIẾU' : '✕ CHƯA ĐẠT NGƯỠNG'} ·{' '}
                    {evaluation.stampTitle}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#1E3A8A]">
                    {evaluation.feedbackTitle}
                  </h2>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <p className="font-mono text-3xl font-bold text-[#1E3A8A] tabular-nums">
                  {evaluation.scorePercent}%
                </p>
                <p className="font-mono text-xs text-slate-600 tabular-nums">
                  Yêu cầu tối thiểu {stage.passThresholdPercent}%
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-800 leading-relaxed">
              <p>{evaluation.encouragement}</p>
              <p className="text-xs sm:text-sm text-slate-600">
                <span className="font-semibold text-[#1E3A8A]">Gợi ý đọc tiếp: </span>
                {evaluation.readingTip}
              </p>
              <p className="text-xs text-slate-500">
                Từ khóa bí mật của cuốn sách:{' '}
                <span className="font-mono font-bold text-[#1E3A8A]">{puzzle.secretKeyword}</span>
              </p>
            </div>

            <div className="pt-4 border-t border-[#E3DCCD] flex flex-wrap items-center justify-end gap-3">
              {evaluation.passed ? (
                <button
                  type="button"
                  onClick={() => onSavePassedBook(evaluation, keywordSolved)}
                  className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Đóng dấu & Lưu vào Hộ chiếu</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCancelToDashboard}
                  className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Quay lại đọc kỹ sách hơn</span>
                </button>
              )}
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: 4-Piece Jigsaw Board + Active Question */}
            <div className="lg:col-span-7 space-y-5">
              <section className="passport-paper rounded-xl border border-[#D8D0C0] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-[#1E3A8A]">
                    Bảng 4 mảnh ghép đọc hiểu
                  </h2>
                  <span className="text-xs text-slate-600">
                    30 giây / mỗi mảnh ghép
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Mỗi lần chỉ được chọn 1 mảnh ghép. Trả lời đúng câu hỏi hoặc hết 30 giây (mảnh ghép khóa màu xám) mới được chọn mảnh ghép tiếp theo.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  {puzzle.pieces.map((piece) => {
                    const status = pieceStatus[piece.id];
                    const canOpen = status === 'unopened' && activePieceId === null;
                    return (
                      <button
                        key={piece.id}
                        type="button"
                        disabled={!canOpen}
                        onClick={() => handleOpenPiece(piece.id)}
                        className={`p-4 rounded-xl border text-left transition-all min-h-[108px] flex flex-col justify-between ${
                          status === 'active'
                            ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm'
                            : status === 'correct'
                              ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                              : status === 'wrong'
                                ? 'bg-rose-50 text-rose-950 border-rose-200'
                                : status === 'timeout'
                                  ? 'bg-slate-200/80 text-slate-600 border-slate-300'
                                  : canOpen
                                    ? 'bg-white text-slate-900 border-[#CFC6B4] hover:border-[#1E3A8A] hover:bg-blue-50/40 cursor-pointer'
                                    : 'bg-white/60 text-slate-400 border-[#E3DCCD] cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold tabular-nums">
                            Mảnh #{piece.id}
                          </span>
                          {status === 'correct' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                          )}
                          {status === 'wrong' && (
                            <XCircle className="w-4 h-4 text-rose-600" aria-hidden="true" />
                          )}
                          {status === 'timeout' && (
                            <Lock className="w-4 h-4 text-slate-500" aria-hidden="true" />
                          )}
                          {status === 'active' && (
                            <Clock className="w-4 h-4 text-[#FDE68A]" aria-hidden="true" />
                          )}
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold leading-snug">
                            {piece.pieceTitle}
                          </p>
                          <p
                            className={`text-xs ${
                              status === 'active'
                                ? 'text-blue-100'
                                : status === 'correct'
                                  ? 'text-emerald-700'
                                  : status === 'wrong'
                                    ? 'text-rose-700'
                                    : status === 'timeout'
                                      ? 'text-slate-600'
                                      : 'text-slate-500'
                            }`}
                          >
                            {status === 'unopened'
                              ? canOpen
                                ? 'Bấm để mở câu hỏi'
                                : 'Chờ mảnh đang mở'
                              : status === 'active'
                                ? `Đang trả lời · Còn ${secondsLeft}s`
                                : status === 'correct'
                                  ? 'Hoàn thành chính xác'
                                  : status === 'wrong'
                                    ? 'Chưa chính xác'
                                    : 'Hết giờ · Đã khóa'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Active Piece Question Card */}
              {activePiece && (
                <section className="passport-paper rounded-xl border-2 border-[#1E3A8A] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-xs font-bold text-[#1E3A8A]">
                      MẢNH GHÉP #{activePiece.id} · {activePiece.pieceTitle.toUpperCase()}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
                        secondsLeft <= 8 ? 'text-rose-600' : 'text-[#1E3A8A]'
                      }`}
                    >
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      {secondsLeft}s
                    </span>
                  </div>

                  <p className="text-base font-semibold text-slate-900 leading-relaxed">
                    {activePiece.question}
                  </p>

                  <div className="space-y-2.5">
                    {activePiece.options.map((opt, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleChooseOption(activePiece.id, idx)}
                          className="w-full min-h-[44px] px-4 py-3 rounded-lg border border-[#D4CBB8] bg-white hover:border-[#1E3A8A] hover:bg-blue-50/50 text-left text-sm text-slate-900 flex items-start gap-3 transition-colors cursor-pointer"
                        >
                          <span className="font-mono font-bold text-[#1E3A8A] shrink-0">
                            {letter}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Immediate answer feedback */}
              {lastFeedback && !activePiece && (
                <div
                  className={`rounded-xl border px-4 py-3.5 text-xs sm:text-sm leading-relaxed ${
                    lastFeedback.correct
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {lastFeedback.message}
                </div>
              )}
            </div>

            {/* Right 5 cols: Secret Keyword Bonus + Submit */}
            <div className="lg:col-span-5 space-y-5">
              <section className="passport-paper rounded-xl border border-[#D8D0C0] p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#1E3A8A]">
                  <KeyRound className="w-5 h-5 text-[#B78828]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold">
                    Giải mã từ khóa bí mật
                  </h2>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Gợi ý ({secretLength} chữ cái): {puzzle.keywordHint}
                </p>

                <div className="flex flex-wrap gap-1.5 py-1">
                  {puzzle.secretKeyword.split('').map((ch, i) =>
                    ch === ' ' ? (
                      <span key={i} className="w-3" />
                    ) : (
                      <span
                        key={i}
                        className={`w-7 h-8 rounded border font-mono text-xs font-bold flex items-center justify-center ${
                          keywordSolved
                            ? 'bg-[#1E3A8A] text-[#FDE68A] border-[#1E3A8A]'
                            : 'bg-white text-slate-400 border-[#D4CBB8]'
                        }`}
                      >
                        {keywordSolved ? ch : '?'}
                      </span>
                    )
                  )}
                </div>

                {!keywordSolved ? (
                  <form onSubmit={handleCheckKeyword} className="space-y-2.5">
                    <input
                      type="text"
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      placeholder="Nhập từ khóa em đoán được..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                    />
                    <button
                      type="submit"
                      disabled={!keywordInput.trim()}
                      className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-blue-50/70 disabled:opacity-50 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Kiểm tra từ khóa (+15% thưởng)
                    </button>
                  </form>
                ) : (
                  <p className="text-xs font-semibold text-emerald-800">
                    ✓ Đã giải mã thành công từ khóa thưởng!
                  </p>
                )}

                {keywordMessage && (
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {keywordMessage}
                  </p>
                )}
              </section>

              {/* Finalize CTA Card */}
              <section className="passport-paper rounded-xl border border-[#D8D0C0] p-5 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    Hoàn thành & Chấm bài cùng AI
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {allFinished
                      ? 'Em đã mở hết cả 4 mảnh ghép! Bấm nút bên dưới để AI tổng kết điểm và cấp con dấu Hộ chiếu.'
                      : `Em cần mở hết ${totalPieces} mảnh ghép trước khi gửi bài chấm (còn ${totalPieces - completedCount} mảnh).`}
                  </p>
                </div>

                {evalError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{evalError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!allFinished || evaluating}
                  onClick={handleFinalizeEvaluation}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {evaluating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>AI đang chấm bài & tạo nhận xét...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      <span>Gửi kết quả cho AI xác nhận</span>
                    </>
                  )}
                </button>

                {Object.keys(selectedAnswers).length > 0 && (
                  <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                    Trả lời đúng: {correctCount}/{totalPieces} câu · Điểm dự kiến:{' '}
                    {currentScorePercent}%
                  </p>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
