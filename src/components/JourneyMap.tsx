import { useState } from 'react';
import { Check, Maximize2, Sparkles, Star, X } from 'lucide-react';
import type { BookRecord, CitizenStats } from '../types/passport';

const SKY_ISLANDS_MAP_BG = '/src/assets/images/reading_map_canvas_1796869420984.jpg';

interface JourneyMapProps {
  stats: CitizenStats;
  books: BookRecord[];
  seamless?: boolean;
  onStartCheckIn?: () => void;
}

interface StopCoord {
  num: number;
  x: number;
  y: number;
  stage: 1 | 2 | 3 | 4;
}

const STOP_COORDS: StopCoord[] = [
  // Chặng 1: Khám phá thế giới (curving beneath the Earth globe island)
  { num: 1, x: 6.2, y: 52.5, stage: 1 },
  { num: 2, x: 9.8, y: 61.5, stage: 1 },
  { num: 3, x: 15.2, y: 63.8, stage: 1 },
  { num: 4, x: 20.8, y: 60.8, stage: 1 },
  { num: 5, x: 24.0, y: 51.8, stage: 1 },
  // Chặng 2: Vươn tới tri thức (curving around graduation cap & books island)
  { num: 6, x: 33.4, y: 41.8, stage: 2 },
  { num: 7, x: 36.8, y: 49.8, stage: 2 },
  { num: 8, x: 42.4, y: 52.2, stage: 2 },
  { num: 9, x: 48.0, y: 49.6, stage: 2 },
  { num: 10, x: 51.6, y: 41.8, stage: 2 },
  // Chặng 3: Lan tỏa cảm hứng (curving beneath open book & star island)
  { num: 11, x: 49.4, y: 73.2, stage: 3 },
  { num: 12, x: 54.4, y: 80.2, stage: 3 },
  { num: 13, x: 60.8, y: 82.6, stage: 3 },
  { num: 14, x: 67.0, y: 80.0, stage: 3 },
  { num: 15, x: 71.8, y: 72.8, stage: 3 },
  // Chặng 4: Chinh phục ước mơ (curving beneath fairytale castle island)
  { num: 16, x: 65.8, y: 46.5, stage: 4 },
  { num: 17, x: 70.8, y: 52.4, stage: 4 },
  { num: 18, x: 76.4, y: 53.6, stage: 4 },
  { num: 19, x: 82.0, y: 50.0, stage: 4 },
  { num: 20, x: 86.2, y: 43.2, stage: 4 },
];

const STAGE_BANNERS: {
  stage: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  x: number;
  y: number;
}[] = [
  { stage: 1, title: 'Chặng 1', subtitle: 'Khám phá thế giới', x: 14.5, y: 31.5 },
  { stage: 2, title: 'Chặng 2', subtitle: 'Vươn tới tri thức', x: 42.2, y: 23.8 },
  { stage: 3, title: 'Chặng 3', subtitle: 'Lan tỏa cảm hứng', x: 60.8, y: 59.2 },
  { stage: 4, title: 'Chặng 4', subtitle: 'Chinh phục ước mơ', x: 75.8, y: 23.8 },
];


function ReadingMapScrollBanner() {
  return (
    <div className="relative inline-block pointer-events-none select-none">
      <div className="relative px-9 sm:px-14 py-2 sm:py-2.5 rounded-[22px] bg-gradient-to-b from-[#FCE9B5] via-[#F9D381] to-[#E6AD4F] border-[2.5px] border-[#A76219] shadow-[0_8px_20px_rgba(120,66,18,0.26)] text-center">
        {/* Rolled parchment scroll edges */}
        <span
          aria-hidden="true"
          className="absolute -left-4 top-1 bottom-1 w-5 rounded-l-full rounded-r-md bg-gradient-to-r from-[#B86E22] via-[#E9AE52] to-[#C97F2D] border-2 border-[#8D4F12] shadow-sm -rotate-6"
        />
        <span
          aria-hidden="true"
          className="absolute -right-4 top-1 bottom-1 w-5 rounded-r-full rounded-l-md bg-gradient-to-l from-[#B86E22] via-[#E9AE52] to-[#C97F2D] border-2 border-[#8D4F12] shadow-sm rotate-6"
        />
        <h2 className="font-display font-extrabold text-2xl sm:text-[38px] lg:text-[42px] tracking-wide text-[#0D3478] leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
          READING MAP
        </h2>
        <p className="mt-1 text-[11px] sm:text-[15px] font-display font-extrabold text-[#123570] tracking-wide flex items-center justify-center gap-2">
          <span className="text-[#F59E0B]" aria-hidden="true">★</span>
          <span>Explore · Read · Grow</span>
          <span className="text-[#F59E0B]" aria-hidden="true">★</span>
        </p>
      </div>
    </div>
  );
}

function StorybookAirplane() {
  return (
    <svg
      viewBox="0 0 130 74"
      className="w-20 sm:w-24 md:w-28 h-auto drop-shadow-[0_6px_10px_rgba(15,53,112,0.28)]"
      aria-hidden="true"
    >
      <path d="M2 58 L28 46 M6 65 L32 52" stroke="#FDE047" strokeWidth="3.2" strokeLinecap="round" opacity="0.92" />
      <path d="M56 26 L73 8 L84 12 L68 28 Z" fill="#1D4ED8" stroke="#0F2D6B" strokeWidth="2.2" />
      <path d="M22 39 L13 15 L26 17 L37 36 Z" fill="#2563EB" stroke="#0F2D6B" strokeWidth="2.2" />
      <path
        d="M21 43 C40 28, 80 19, 112 21 C121 22, 121 32, 108 38 C82 49, 46 53, 23 51 Z"
        fill="#FFFFFF"
        stroke="#0F2D6B"
        strokeWidth="2.5"
      />
      <path
        d="M26 47 C52 47, 86 38, 112 27 C114 31, 110 36, 101 39 C76 49, 44 52, 25 50 Z"
        fill="#2563EB"
      />
      <path d="M93 23 C102 23, 108 24, 110 27 L95 29 Z" fill="#7DD3FC" stroke="#0F2D6B" strokeWidth="1.8" />
      <circle cx="79" cy="31" r="3" fill="#1E40AF" />
      <circle cx="68" cy="34" r="3" fill="#1E40AF" />
      <circle cx="57" cy="37" r="3" fill="#1E40AF" />
      <circle cx="46" cy="39.5" r="2.8" fill="#1E40AF" />
      <path d="M54 43 L77 60 L88 55 L70 39 Z" fill="#3B82F6" stroke="#0F2D6B" strokeWidth="2.2" />
    </svg>
  );
}

function FinishTrophy({ bonusStars }: { bonusStars: number }) {
  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      <svg
        viewBox="0 0 128 122"
        className="w-20 sm:w-24 md:w-28 h-auto drop-shadow-[0_6px_14px_rgba(180,115,12,0.36)]"
        aria-hidden="true"
      >
        {/* Warm glow behind trophy */}
        <circle cx="64" cy="62" r="46" fill="#FEF08A" opacity="0.34" />
        {/* Checkered finish flag */}
        <line x1="68" y1="6" x2="68" y2="46" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M69 8 Q88 3 106 10 L103 35 Q86 28 69 33 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <rect x="70" y="9" width="8.5" height="7.5" fill="#1E293B" />
        <rect x="87" y="8" width="8.5" height="7.5" fill="#1E293B" />
        <rect x="78.5" y="16.5" width="8.5" height="7.5" fill="#1E293B" />
        <rect x="95.5" y="15.5" width="7.5" height="7.5" fill="#1E293B" />
        <rect x="70" y="24" width="8.5" height="7" fill="#1E293B" />
        <rect x="87" y="23" width="8.5" height="7" fill="#1E293B" />
        {/* Golden laurel wreaths */}
        <path d="M25 84 C12 70, 12 49, 25 35" fill="none" stroke="#D97706" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M103 84 C116 70, 116 49, 103 35" fill="none" stroke="#D97706" strokeWidth="4.5" strokeLinecap="round" />
        {/* Cup handles */}
        <path d="M39 45 C24 45, 24 67, 43 69" fill="none" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M89 45 C104 45, 104 67, 85 69" fill="none" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" />
        {/* Trophy cup body */}
        <path
          d="M38 39 H90 L85 69 C83 80, 73 86, 64 86 C55 86, 45 80, 43 69 Z"
          fill="#FBBF24"
          stroke="#B45309"
          strokeWidth="2.6"
        />
        <polygon
          points="64,49 67.8,56.5 76,57.6 70,63.2 71.5,71.2 64,67.3 56.5,71.2 58,63.2 52,57.6 60.2,56.5"
          fill="#FEF08A"
          stroke="#B45309"
          strokeWidth="1.6"
        />
        <rect x="57.5" y="86" width="13" height="10" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        <rect x="42" y="96" width="44" height="10" rx="3.5" fill="#D97706" stroke="#92400E" strokeWidth="2" />
      </svg>
      <div className="-mt-4 px-4 py-0.5 rounded-lg bg-gradient-to-b from-[#FDE294] to-[#E5A739] border-2 border-[#9A5B13] shadow-md">
        <span className="font-display font-extrabold text-sm sm:text-base text-[#5E2808] tracking-wide">
          Finish
        </span>
      </div>
      {bonusStars > 0 && (
        <div className="mt-1 px-2.5 py-0.5 rounded-full bg-[#0D3478] text-[#FDE68A] font-mono text-[10px] font-bold shadow-xs">
          +{bonusStars} ★
        </div>
      )}
    </div>
  );
}

export function JourneyMap({
  stats,
  books,
  seamless = true,
  onStartCheckIn,
}: JourneyMapProps) {
  const [islandsFailed, setIslandsFailed] = useState(false);
  const [selectedStop, setSelectedStop] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const chronological = [...books].reverse();
  const cappedProgress = Math.min(20, stats.totalBooks);
  const selectedBook =
    selectedStop !== null && selectedStop >= 1 && selectedStop <= chronological.length
      ? chronological[selectedStop - 1]
      : null;

  const planeCoord =
    stats.totalBooks === 0
      ? { x: 18.2, y: 78.5 }
      : STOP_COORDS[Math.min(19, stats.totalBooks - 1)];

  const renderSkyIslandsStage = (isExpanded: boolean) => (
    <div className="overflow-x-auto">
      <div
        className={`relative w-full ${
          isExpanded ? 'min-w-[880px] aspect-[16/9] rounded-2xl' : 'min-w-[760px] aspect-[16/8.8]'
        } ${
          !isExpanded && !seamless ? 'rounded-[24px] shadow-[0_10px_28px_rgba(14,74,132,0.14)] border border-white/80' : ''
        } overflow-hidden bg-gradient-to-b from-[#6CC4FA] via-[#9AD9FD] to-[#D4EEFF] select-none`}
      >
        {!islandsFailed && (
          <img
            src={SKY_ISLANDS_MAP_BG}
            alt="Bản đồ hành trình đọc sách 4 chặng trên mây"
            referrerPolicy="no-referrer"
            onError={() => setIslandsFailed(true)}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        )}

        {/* Top soft sky blend so seamless mode merges invisibly with the header sky */}
        {seamless && !isExpanded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-[#6CC4FA]/45 to-transparent z-10"
          />
        )}


        {/* Top-center Curved READING MAP Parchment Scroll */}
        <div className="absolute left-1/2 -translate-x-1/2 top-[1.5%] z-20">
          <ReadingMapScrollBanner />
        </div>

        {/* Top-right Handwritten Quote + Expand Button */}
        <div className="absolute right-[3.5%] top-[2.5%] z-20 flex flex-col items-end gap-1.5">
          <div className="text-right pointer-events-none max-w-[190px] sm:max-w-[230px]">
            <p className="font-display italic font-extrabold text-[12px] sm:text-[15px] text-[#0D3478] leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
              Books are passports
              <br />
              to infinite worlds
            </p>
            <svg viewBox="0 0 120 14" className="w-24 sm:w-28 h-3 ml-auto mt-0.5" aria-hidden="true">
              <path
                d="M12 10 Q42 3 34 11 Q74 4 112 2"
                fill="none"
                stroke="#1E40AF"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.72"
              />
            </svg>
          </div>
          {!isExpanded && (
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              title="Phóng to bản đồ hành trình đọc sách"
              aria-label="Phóng to bản đồ 20 cuốn"
              className="px-2.5 py-1 rounded-full bg-white/80 hover:bg-white border border-white/90 shadow-xs text-[11px] font-bold text-[#0D3478] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" aria-hidden="true" />
              <span className="font-mono tabular-nums">{cappedProgress}/20</span>
            </button>
          )}
        </div>

        {/* Dashed Navy Flight Path connecting Start -> 4 Islands -> Finish */}
        <svg
          viewBox="0 0 1000 550"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 110 470 C 42 405, 36 315, 62 290 C 90 358, 152 368, 210 340 C 258 312, 268 258, 334 230 C 365 288, 424 302, 482 278 C 522 260, 540 245, 516 230 C 560 270, 455 365, 494 405 C 544 456, 632 468, 690 434 C 736 408, 756 368, 718 400 C 765 340, 628 302, 658 256 C 708 302, 785 308, 845 268 C 882 246, 902 222, 912 195"
            fill="none"
            stroke="#163E88"
            strokeWidth="3.2"
            strokeDasharray="8 7"
            strokeLinecap="round"
            opacity="0.74"
          />
          <polygon points="914,185 904,202 922,202" fill="#163E88" opacity="0.82" />
        </svg>

        {/* 4 Stage Ribbons (Chặng 1–4 only) */}
        {STAGE_BANNERS.map((banner) => {
          const reached = stats.stage.stage >= banner.stage && stats.totalBooks > 0;
          return (
            <div
              key={banner.stage}
              style={{ left: `${banner.x}%`, top: `${banner.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none"
            >
              <div
                className={`px-4 sm:px-5 py-1 rounded-full border-2 shadow-sm flex items-center gap-1.5 whitespace-nowrap ${
                  reached
                    ? 'bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] border-[#FDE047] text-white'
                    : 'bg-gradient-to-b from-[#1E53A8] to-[#143A7A] border-[#93C5FD] text-white'
                }`}
              >
                <span className="text-[#FDE047] text-[10px]" aria-hidden="true">★</span>
                <span className="font-display font-extrabold text-xs sm:text-sm leading-tight">
                  {banner.title}
                </span>
                <span className="text-[#FDE047] text-[10px]" aria-hidden="true">★</span>
              </div>
            </div>
          );
        })}

        {/* Interactive Start Wooden Signpost Button */}
        <button
          type="button"
          disabled={!onStartCheckIn}
          onClick={() => {
            if (!onStartCheckIn) return;
            setFullscreen(false);
            onStartCheckIn();
          }}
          title={
            onStartCheckIn
              ? 'Bắt đầu hành trình — Bấm để Check-in cuốn sách mới!'
              : 'Điểm xuất phát hành trình đọc sách'
          }
          aria-label="Bắt đầu hành trình — Check-in đọc sách"
          style={{ left: '11%', top: '88%' }}
          className={`group absolute -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-300 ${
            onStartCheckIn
              ? 'cursor-pointer hover:scale-110 hover:-translate-y-[54%] active:scale-95'
              : 'cursor-default'
          }`}
        >
          <div
            className={`px-4 py-1 rounded-xl bg-gradient-to-b from-[#FCE29E] to-[#DF9A3E] border-2 border-[#8A4D12] shadow-md -rotate-3 transition-shadow ${
              onStartCheckIn
                ? 'group-hover:shadow-[0_0_0_4px_rgba(253,224,71,0.7),0_8px_18px_rgba(138,77,18,0.35)]'
                : ''
            }`}
          >
            <span className="font-display font-extrabold text-sm sm:text-base text-[#5C2B07]">
              Start
            </span>
          </div>
          <div className="w-2.5 h-4 bg-[#8A4D12] -mt-0.5 rounded-b" />
        </button>

        {/* Dynamic Storybook Airplane tracking student progress */}
        <div
          style={{
            left: `${planeCoord.x}%`,
            top: `${Math.max(12, planeCoord.y - (stats.totalBooks === 0 ? 3 : 8))}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none transition-all duration-700 animate-float-slow"
        >
          <StorybookAirplane />
        </div>

        {/* Finish Golden Trophy with Checkered Flag */}
        <div
          style={{ left: '91.5%', top: '37%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
        >
          <FinishTrophy bonusStars={stats.bonusStars} />
        </div>

        {/* 20 Interactive Golden-Rimmed Book Checkpoints */}
        {STOP_COORDS.map((stop) => {
          const completed = stop.num <= stats.totalBooks;
          const isNext = stop.num === stats.totalBooks + 1;
          const isSelected = selectedStop === stop.num;
          const book = completed ? chronological[stop.num - 1] : null;

          return (
            <button
              key={stop.num}
              type="button"
              onClick={() => {
                if (completed) {
                  setSelectedStop(isSelected ? null : stop.num);
                } else if (isNext && onStartCheckIn) {
                  onStartCheckIn();
                }
              }}
              title={
                book
                  ? `Cuốn #${stop.num}: ${book.title} (${book.quizScorePercent}%)`
                  : isNext
                    ? `Mốc tiếp theo (#${stop.num}) — Bấm để Check-in!`
                    : `Mốc sách số ${stop.num}`
              }
              style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex flex-col items-center justify-center transition-transform duration-150 ${
                completed
                  ? isSelected
                    ? 'bg-gradient-to-b from-[#16A34A] to-[#15803D] text-white border-[2.5px] border-[#FEF08A] scale-115 shadow-lg cursor-pointer ring-4 ring-emerald-300/60'
                    : 'bg-gradient-to-b from-[#22C55E] to-[#16A34A] text-white border-[2.5px] border-[#FEF08A] hover:scale-110 shadow-md cursor-pointer'
                  : isNext
                    ? 'bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#F59E0B] text-[#0B224C] border-[2.5px] border-white hover:scale-110 shadow-[0_0_16px_rgba(250,204,21,0.85)] ring-4 ring-amber-300/70 cursor-pointer'
                    : 'bg-gradient-to-b from-slate-100 to-slate-200/95 text-slate-500 border-2 border-slate-300/95 shadow-xs cursor-default'
              }`}
            >
              {completed && (
                <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3.2] -mb-0.5" aria-hidden="true" />
              )}
              <span className="font-display font-extrabold text-[13px] sm:text-[15px] leading-none tabular-nums">
                {stop.num}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section aria-label="Bản Đồ Hành Trình Đọc Sách 4 Chặng" className="relative">
      {renderSkyIslandsStage(false)}

      {/* Selected Book Stamp Detail Popup Strip */}
      {selectedBook && selectedStop !== null && (
        <div className="mx-4 sm:mx-6 my-3 rounded-2xl bg-white/95 backdrop-blur-sm border border-white shadow-lg px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dấu xác nhận Mốc #{selectedStop} · Điểm AI {selectedBook.quizScorePercent}%</span>
            </p>
            <p className="font-display text-base font-bold text-[#0D3478] truncate">
              {selectedBook.title}
            </p>
            <p className="text-xs text-slate-600">
              <span>Tác giả: {selectedBook.author}</span>
              <span aria-hidden="true"> · </span>
              <span>
                Hoàn thành {new Date(selectedBook.completedAt).toLocaleDateString('vi-VN')}
              </span>
              {selectedBook.favoriteQuote && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="italic">“{selectedBook.favoriteQuote}”</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedStop(null)}
            className="px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Fullscreen Reading Map Lightbox */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bản đồ đọc sách toàn màn hình"
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
        >
          <div className="w-full max-w-6xl bg-white rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 max-h-[94vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Star className="w-5 h-5 fill-[#FACC15] text-[#CA8A04]" aria-hidden="true" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#0D3478]">
                  Bản Đồ Hành Trình Đọc Sách — Reading Map ({cappedProgress}/20 cuốn)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Đóng xem toàn màn hình"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderSkyIslandsStage(true)}
          </div>
        </div>
      )}
    </section>
  );
}
