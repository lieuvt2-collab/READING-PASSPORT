import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Crown,
  Download,
  Flame,
  Lock,
  Quote,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import type {
  BookRecord,
  CitizenProfile,
  CitizenStats,
  LeaderboardData,
} from '../types/passport';
import { LeaderboardCard } from './LeaderboardCard';

const ACHIEVEMENTS_HERO_IMG = '/src/assets/images/achievements_hero_banner_1796892548737.jpg';

export interface StageBadgeDefinition {
  stage: 1 | 2 | 3 | 4;
  stageLabel: string;
  rangeLabel: string;
  badgeTitle: string;
  honorRank: string;
  startBook: number;
  targetBooks: number;
  imageUrl: string;
  motto: string;
  rewardText: string;
  accentGradient: string;
  ringColor: string;
  pillTextColor: string;
  cardBgUnlocked: string;
  cardBorderUnlocked: string;
}

export const STAGE_BADGES: StageBadgeDefinition[] = [
  {
    stage: 1,
    stageLabel: 'Chặng 1',
    rangeLabel: 'Cuốn 1–5',
    badgeTitle: 'Huy hiệu Chặng 1',
    honorRank: 'Nhà Thám Hiểm Trang Sách',
    startBook: 1,
    targetBooks: 5,
    imageUrl: '/src/assets/images/badge_stage1_explorer_1796892545282.jpg',
    motto: 'Mở cánh cửa hành trình đọc sách với 5 cuốn sách đầu tiên được xác nhận.',
    rewardText: 'Mở khóa trọn 5 mức Mini Game Chặng 1 & Dấu La Bàn Vàng',
    accentGradient: 'from-[#0EA5E9] via-[#1D4ED8] to-[#0B2D73]',
    ringColor: 'ring-[#38BDF8]',
    pillTextColor: 'text-[#0B3A8F]',
    cardBgUnlocked: 'bg-gradient-to-br from-[#F0F9FF] via-[#FFFFFF] to-[#FFFBEB]',
    cardBorderUnlocked: 'border-[#F59E0B]',
  },
  {
    stage: 2,
    stageLabel: 'Chặng 2',
    rangeLabel: 'Cuốn 6–10',
    badgeTitle: 'Huy hiệu Chặng 2',
    honorRank: 'Học Giả Đọc Sách FSC',
    startBook: 6,
    targetBooks: 10,
    imageUrl: '/src/assets/images/badge_stage2_knowledge_1796892547039.jpg',
    motto: 'Bồi đắp tư duy sâu sắc và mở rộng tủ sách cá nhân chạm mốc 10 cuốn.',
    rewardText: 'Mở khóa trọn 5 mức Mini Game Chặng 2 & Khiên Cú Thông Thái',
    accentGradient: 'from-[#2563EB] via-[#1E40AF] to-[#0F2463]',
    ringColor: 'ring-[#60A5FA]',
    pillTextColor: 'text-[#1E3A8A]',
    cardBgUnlocked: 'bg-gradient-to-br from-[#EFF6FF] via-[#FFFFFF] to-[#FEF9E7]',
    cardBorderUnlocked: 'border-[#EAB308]',
  },
  {
    stage: 3,
    stageLabel: 'Chặng 3',
    rangeLabel: 'Cuốn 11–15',
    badgeTitle: 'Huy hiệu Chặng 3',
    honorRank: 'Sứ Giả Ngôi Sao Đọc Sách',
    startBook: 11,
    targetBooks: 15,
    imageUrl: '/src/assets/images/badge_stage3_inspiration_1796892547188.jpg',
    motto: 'Chia sẻ tình yêu đọc sách đến bạn bè khi hoàn thành 15 cuốn sách hay.',
    rewardText: 'Mở khóa trọn 5 mức Mini Game Chặng 3 & Ngôi Sao Sách Mở',
    accentGradient: 'from-[#F59E0B] via-[#D97706] to-[#9A3412]',
    ringColor: 'ring-[#FBBF24]',
    pillTextColor: 'text-[#92400E]',
    cardBgUnlocked: 'bg-gradient-to-br from-[#FFFBEB] via-[#FFFFFF] to-[#FFF7ED]',
    cardBorderUnlocked: 'border-[#F59E0B]',
  },
  {
    stage: 4,
    stageLabel: 'Chặng 4',
    rangeLabel: 'Cuốn 16–20',
    badgeTitle: 'Huy hiệu Chặng 4',
    honorRank: 'Đại Sứ Đọc Sách Xuất Sắc',
    startBook: 16,
    targetBooks: 20,
    imageUrl: '/src/assets/images/badge_stage4_dream_crown_1796892549392.jpg',
    motto: 'Cán đích trọn vẹn 20 cuốn sách trong năm học & nâng cao Cúp Vàng Độc Giả.',
    rewardText: 'Vinh danh Đại Sứ Đọc Sách, Cúp Vàng & mở toàn bộ 20 cấp độ Mini Game',
    accentGradient: 'from-[#1D4ED8] via-[#0B2D73] to-[#071B4A]',
    ringColor: 'ring-[#FACC15]',
    pillTextColor: 'text-[#0B224C]',
    cardBgUnlocked: 'bg-gradient-to-br from-[#EFF6FF] via-[#FFFDF2] to-[#FEF3C7]',
    cardBorderUnlocked: 'border-[#D97706]',
  },
];

export function getUnlockedStageBadges(totalBooks: number): StageBadgeDefinition[] {
  return STAGE_BADGES.filter((b) => totalBooks >= b.targetBooks);
}

export function getReaderHonorTitle(totalBooks: number): string {
  if (totalBooks >= 20) return 'Đại Sứ Đọc Sách Xuất Sắc';
  if (totalBooks >= 15) return 'Sứ Giả Ngôi Sao Đọc Sách';
  if (totalBooks >= 10) return 'Học Giả Đọc Sách FSC';
  if (totalBooks >= 5) return 'Nhà Thám Hiểm Trang Sách';
  if (totalBooks >= 1) return 'Người Khởi Hành Đọc Sách';
  return 'Tân Công Dân Đọc Sách';
}

interface AchievementsViewProps {
  citizen: CitizenProfile;
  stats: CitizenStats;
  books: BookRecord[];
  leaderboardData: LeaderboardData;
  isAdminInspect?: boolean;
  onGoToCheckIn?: (bookNum?: number) => void;
}

export function AchievementsView({
  citizen,
  stats,
  books,
  leaderboardData,
  isAdminInspect = false,
  onGoToCheckIn,
}: AchievementsViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedBadges, setFailedBadges] = useState<Record<number, boolean>>({});
  const [inspectBadge, setInspectBadge] = useState<StageBadgeDefinition | null>(null);
  const [downloadingCert, setDownloadingCert] = useState(false);

  const chronologicalBooks = useMemo(() => [...books].reverse(), [books]);
  const unlockedBadges = useMemo(
    () => getUnlockedStageBadges(stats.totalBooks),
    [stats.totalBooks]
  );
  const honorTitle = getReaderHonorTitle(stats.totalBooks);
  const nextBookNumber = stats.totalBooks + 1;

  // Real data-driven bonus honors derived strictly from actual reading history
  const bonusHonors = useMemo(() => {
    const keywordSolvedCount = books.filter((b) => b.keywordSolved).length;
    const perfectScoreCount = books.filter((b) => b.quizScorePercent >= 100).length;
    const quoteCount = books.filter((b) => b.favoriteQuote.trim().length >= 8).length;
    const bonusBeyond20 = Math.max(0, stats.totalBooks - 20);

    return [
      {
        id: 'decoder',
        title: 'Bậc Thầy Giải Mã',
        desc: 'Giải mã thành công từ khóa bí mật của 3 cuốn sách',
        current: Math.min(3, keywordSolvedCount),
        target: 3,
        unlocked: keywordSolvedCount >= 3,
        Icon: Compass,
        accent: 'text-[#0284C7] bg-[#E0F2FE] border-[#BAE6FD]',
      },
      {
        id: 'perfect',
        title: 'Đọc Hiểu Tuyệt Đối 100%',
        desc: 'Đạt điểm 100% trong ít nhất 2 thử thách đọc hiểu cùng AI',
        current: Math.min(2, perfectScoreCount),
        target: 2,
        unlocked: perfectScoreCount >= 2,
        Icon: Target,
        accent: 'text-[#059669] bg-[#D1FAE5] border-[#A7F3D0]',
      },
      {
        id: 'quotes',
        title: 'Người Sưu Tầm Trích Dẫn',
        desc: 'Lưu giữ ít nhất 3 câu trích dẫn tâm đắc vào Hộ chiếu',
        current: Math.min(3, quoteCount),
        target: 3,
        unlocked: quoteCount >= 3,
        Icon: Quote,
        accent: 'text-[#D97706] bg-[#FEF3C7] border-[#FDE68A]',
      },
      {
        id: 'superstar',
        title: 'Ngôi Sao Vượt Đích',
        desc: 'Đọc vượt mốc 20 cuốn để tích lũy Ngôi sao vàng đặc biệt',
        current: Math.min(1, bonusBeyond20),
        target: 1,
        unlocked: bonusBeyond20 >= 1,
        Icon: Flame,
        accent: 'text-[#DC2626] bg-[#FEE2E2] border-[#FECACA]',
      },
    ];
  }, [books, stats.totalBooks]);

  const handleDownloadCertificate = async (badge: StageBadgeDefinition) => {
    if (downloadingCert) return;
    setDownloadingCert(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 820;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Royal blue & parchment background
      const bgGrad = ctx.createLinearGradient(0, 0, 1200, 820);
      bgGrad.addColorStop(0, '#072462');
      bgGrad.addColorStop(0.5, '#0B3B96');
      bgGrad.addColorStop(1, '#061D4F');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1200, 820);

      // Inner warm cream parchment card
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.roundRect(42, 42, 1116, 736, 28);
      ctx.fill();

      // Double gold ornamental border
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(56, 56, 1088, 708, 22);
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(68, 68, 1064, 684, 16);
      ctx.stroke();

      // Top header text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('AI READING PASSPORT - HỘ CHIẾU SÁCH THÔNG MINH', 600, 122);

      ctx.fillStyle = '#0B2D73';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(`GIẤY CHỨNG NHẬN ${badge.stageLabel.toUpperCase()}`, 600, 178);

      // Load and draw circular badge artwork
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = badge.imageUrl;
        });

        ctx.save();
        ctx.beginPath();
        ctx.arc(600, 315, 104, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 496, 211, 208, 208);
        ctx.restore();

        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(600, 315, 106, 0, Math.PI * 2);
        ctx.stroke();
      } catch {
        // Fallback gold medallion circle if image fails to load
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(600, 315, 96, 0, Math.PI * 2);
        ctx.fill();
      }

      // Badge title & student details
      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`${badge.badgeTitle} · ${badge.rangeLabel}`, 600, 468);

      ctx.fillStyle = '#475569';
      ctx.font = '20px sans-serif';
      ctx.fillText('Trân trọng trao tặng học sinh', 600, 514);

      ctx.fillStyle = '#0B224C';
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText(citizen.fullName, 600, 574);

      ctx.fillStyle = '#334155';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(
        `Lớp ${citizen.className}  ·  Mã Hộ chiếu: ${citizen.citizenId}  ·  Năm học ${citizen.schoolYear}`,
        600,
        618
      );

      ctx.fillStyle = '#475569';
      ctx.font = '19px sans-serif';
      ctx.fillText(
        `Đã hoàn thành xuất sắc mốc ${badge.targetBooks} cuốn sách và nhận danh hiệu "${badge.honorRank}".`,
        600,
        662
      );

      const milestoneBook = chronologicalBooks[badge.targetBooks - 1];
      const achievedDate = milestoneBook
        ? new Date(milestoneBook.completedAt).toLocaleDateString('vi-VN')
        : new Date().toLocaleDateString('vi-VN');

      ctx.fillStyle = '#92400E';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`Ngày chứng nhận: ${achievedDate}  ·  AI Reading Passport - Hộ chiếu sách thông minh`, 600, 720);

      const link = document.createElement('a');
      link.download = `huy-hieu-chang-${badge.stage}-${citizen.citizenId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloadingCert(false);
    }
  };

  return (
    <div className="space-y-5 pb-4">
      {/* Grand Illustrated Hall of Fame Hero Banner */}
      <section className="relative rounded-[28px] overflow-hidden border-[2.5px] border-white/95 shadow-[0_14px_38px_rgba(7,38,99,0.24)] bg-gradient-to-r from-[#08307E] via-[#0F49AC] to-[#082B6F]">
        {!heroImgFailed && (
          <img
            src={ACHIEVEMENTS_HERO_IMG}
            alt="Đại sảnh Thành tích & Huy hiệu Đọc Sách"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        )}
        {/* Measured scrim ensuring WCAG AA legibility over bright sunlit terrace */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#06225E]/92 via-[#0A3485]/82 to-[#06225E]/86 pointer-events-none"
        />

        <div className="relative z-10 px-5 sm:px-8 py-6 sm:py-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-display font-extrabold text-[#FFE57F] tracking-wide">
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tủ Huy Hiệu 4 Chặng · AI Reading Passport - Hộ chiếu sách thông minh</span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-white leading-tight [text-wrap:balance] drop-shadow-[0_2px_8px_rgba(3,18,48,0.55)]">
              Thành Tích &amp; Huy Hiệu Độc Giả
            </h2>

            <p className="text-xs sm:text-sm text-sky-100/95 leading-relaxed max-w-xl">
              Hoàn thành mỗi chặng 5 cuốn sách để mở khóa huy hiệu vàng danh giá, lưu dấu trên Hộ chiếu cá nhân và tải về Giấy chứng nhận của riêng em.
            </p>

            {/* Clean unboxed metadata strip with typographic separators */}
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-[13px] font-semibold text-white">
              <span>
                Danh hiệu: <strong className="text-[#FFE57F]">{honorTitle}</strong>
              </span>
              <span className="text-sky-300/60" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Đã mở <strong className="text-[#FFE57F]">{unlockedBadges.length}/4</strong> huy hiệu
              </span>
              <span className="text-sky-300/60" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                <strong className="text-white">{stats.totalBooks}/20</strong> cuốn
              </span>
              <span className="text-sky-300/60" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Hạng <strong className="text-[#FFE57F]">#{stats.overallRank}</strong>
              </span>
            </div>
          </div>

          {/* 4-Medallion Royal Trophy Tray Preview */}
          <div className="shrink-0 bg-[#061D4F]/60 backdrop-blur-md border border-white/25 rounded-[22px] p-3.5 sm:p-4">
            <p className="text-[11px] font-display font-bold text-sky-100/90 text-center mb-2.5">
              Bộ sưu tập 4 Huy hiệu Chặng
            </p>
            <div className="flex items-center justify-center gap-2.5 sm:gap-3.5">
              {STAGE_BADGES.map((badge) => {
                const unlocked = stats.totalBooks >= badge.targetBooks;
                return (
                  <button
                    key={badge.stage}
                    type="button"
                    onClick={() => setInspectBadge(badge)}
                    title={
                      unlocked
                        ? `${badge.badgeTitle} — Bấm để xem Giấy chứng nhận`
                        : `${badge.badgeTitle} — Đọc đủ ${badge.targetBooks} cuốn để mở khóa`
                    }
                    className="group flex flex-col items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 rounded-xl"
                  >
                    <div
                      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full p-0.5 transition-transform duration-150 group-hover:scale-108 ${
                        unlocked
                          ? 'bg-gradient-to-b from-[#FFF3A8] via-[#FACC15] to-[#D97706] shadow-[0_0_20px_rgba(250,204,21,0.6)]'
                          : 'bg-white/20'
                      }`}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-[#0A2C6B] relative">
                        {!failedBadges[badge.stage] ? (
                          <img
                            src={badge.imageUrl}
                            alt={badge.badgeTitle}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedBadges((prev) => ({ ...prev, [badge.stage]: true }))
                            }
                            className={`w-full h-full object-cover ${
                              unlocked ? '' : 'grayscale opacity-35 brightness-75'
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Trophy className="w-6 h-6 text-[#FFE57F]" aria-hidden="true" />
                          </div>
                        )}
                        {!unlocked && (
                          <span className="absolute inset-0 flex items-center justify-center bg-[#061D4F]/35">
                            <Lock className="w-4 h-4 text-white/90" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`font-display text-[10.5px] font-extrabold whitespace-nowrap ${
                        unlocked ? 'text-[#FFE57F]' : 'text-sky-200/75'
                      }`}
                    >
                      {badge.stageLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main 4-Stage Collectible Badges Showcase (2x2 Grid) */}
      <section aria-label="Bộ sưu tập 4 Huy hiệu Chặng" className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2D73]">
              Huy Hiệu 4 Chặng Hành Trình Đọc Sách
            </h3>
            <p className="text-xs sm:text-sm text-[#1E3A6D]/85">
              Mỗi chặng gồm 5 cuốn sách — hoàn thành đủ 5 cuốn trong chặng sẽ tự động trao huy hiệu chính thức.
            </p>
          </div>
          {!isAdminInspect && onGoToCheckIn && stats.totalBooks < 20 && (
            <button
              type="button"
              onClick={() => onGoToCheckIn(nextBookNumber)}
              className="px-4 py-2 min-h-[40px] rounded-full bg-gradient-to-b from-[#FFE985] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#2B1700] border-2 border-white shadow-[0_6px_16px_rgba(245,158,11,0.38)] text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-transform hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Check-in cuốn #{nextBookNumber} ngay</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {STAGE_BADGES.map((badge) => {
            const unlocked = stats.totalBooks >= badge.targetBooks;
            const stageBooksDone = Math.max(
              0,
              Math.min(5, stats.totalBooks - (badge.startBook - 1))
            );
            const inProgress = !unlocked && stageBooksDone > 0;
            const percentInStage = Math.round((stageBooksDone / 5) * 100);
            const milestoneBook = unlocked ? chronologicalBooks[badge.targetBooks - 1] : null;
            const achievedDateLabel = milestoneBook
              ? new Date(milestoneBook.completedAt).toLocaleDateString('vi-VN')
              : null;

            return (
              <article
                key={badge.stage}
                className={`relative rounded-[26px] border-2 overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 ${
                  unlocked
                    ? `${badge.cardBgUnlocked} ${badge.cardBorderUnlocked} shadow-[0_14px_34px_rgba(217,119,6,0.18)]`
                    : inProgress
                      ? 'bg-white/95 border-[#93C5FD] shadow-[0_10px_26px_rgba(18,58,128,0.12)]'
                      : 'bg-white/88 border-[#DCEBFA] shadow-[0_8px_20px_rgba(18,58,128,0.08)]'
                }`}
              >
                {/* Top Stage Header Ribbon Bar */}
                <div
                  className={`px-5 py-2.5 flex items-center justify-between gap-2 bg-gradient-to-r ${
                    unlocked
                      ? badge.accentGradient
                      : inProgress
                        ? 'from-[#1D4ED8] to-[#0E368A]'
                        : 'from-[#475569] to-[#334155]'
                  } text-white`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-display font-extrabold text-sm tracking-wide whitespace-nowrap">
                      {badge.stageLabel} · {badge.rangeLabel}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums whitespace-nowrap text-[#FFE57F]">
                    {unlocked
                      ? 'ĐÃ ĐẠT HUY HIỆU'
                      : inProgress
                        ? `ĐANG CHINH PHỤC (${stageBooksDone}/5)`
                        : `MỐC ${badge.targetBooks} CUỐN`}
                  </span>
                </div>

                {/* Card Body: Left Collectible 3D Medallion + Right Details */}
                <div className="p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                  {/* Collectible Circular Medallion */}
                  <div className="relative shrink-0 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setInspectBadge(badge)}
                      aria-label={`Xem chi tiết ${badge.badgeTitle}`}
                      className={`group relative w-32 h-32 sm:w-36 sm:h-36 rounded-full p-1.5 transition-transform duration-200 hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                        unlocked
                          ? 'bg-gradient-to-b from-[#FFF3A8] via-[#FACC15] to-[#D97706] shadow-[0_10px_28px_rgba(245,158,11,0.45)]'
                          : inProgress
                            ? 'bg-gradient-to-b from-[#DBEAFE] via-[#60A5FA] to-[#1D4ED8] shadow-[0_8px_20px_rgba(37,99,235,0.22)]'
                            : 'bg-gradient-to-b from-[#E2E8F0] to-[#94A3B8]'
                      }`}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-[#0A2C6B] relative">
                        {!failedBadges[badge.stage] ? (
                          <img
                            src={badge.imageUrl}
                            alt={badge.badgeTitle}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedBadges((prev) => ({ ...prev, [badge.stage]: true }))
                            }
                            className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-105 ${
                              unlocked
                                ? ''
                                : inProgress
                                  ? 'grayscale-[55%] opacity-75'
                                  : 'grayscale opacity-40 brightness-75'
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Trophy className="w-12 h-12 text-[#FFE57F]" aria-hidden="true" />
                          </div>
                        )}

                        {!unlocked && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/35">
                            <span className="w-9 h-9 rounded-full bg-white/95 text-[#0B2D73] shadow-md flex items-center justify-center">
                              <Lock className="w-4 h-4" aria-hidden="true" />
                            </span>
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Golden Seal / Progress Caption directly under medallion */}
                    <p
                      className={`mt-2.5 text-[11px] font-display font-extrabold text-center ${
                        unlocked ? 'text-[#B45309]' : 'text-slate-500'
                      }`}
                    >
                      {unlocked
                        ? `Đạt ngày ${achievedDateLabel ?? 'Hôm nay'}`
                        : `Còn thiếu ${Math.max(0, badge.targetBooks - stats.totalBooks)} cuốn`}
                    </p>
                  </div>

                  {/* Right Details & 5 Book Slots */}
                  <div className="flex-1 min-w-0 space-y-3 text-center sm:text-left w-full">
                    <div>
                      <h4 className="font-display text-lg sm:text-xl font-extrabold text-[#0B224C] leading-snug">
                        {badge.badgeTitle}
                      </h4>
                      <p className="text-xs font-semibold text-[#1D4ED8] mt-0.5">
                        Danh hiệu: {badge.honorRank}
                      </p>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {badge.motto}
                      </p>
                    </div>

                    {/* 5 Checkpoint Slots (Books in this stage) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>5 cuốn sách của {badge.stageLabel}</span>
                        <span className="font-mono font-bold text-[#0B2D73] tabular-nums">
                          {stageBooksDone}/5 cuốn ({percentInStage}%)
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {[0, 1, 2, 3, 4].map((offset) => {
                          const bookNumber = badge.startBook + offset;
                          const done = bookNumber <= stats.totalBooks;
                          const isCurrentNext = bookNumber === nextBookNumber;
                          const readBook = done ? chronologicalBooks[bookNumber - 1] : null;
                          return (
                            <div
                              key={bookNumber}
                              title={
                                readBook
                                  ? `Cuốn #${bookNumber}: ${readBook.title} (${readBook.quizScorePercent}%)`
                                  : `Mốc sách số #${bookNumber}`
                              }
                              className={`h-9 rounded-xl border flex items-center justify-center gap-0.5 font-mono text-xs font-bold tabular-nums transition-colors ${
                                done
                                  ? 'bg-gradient-to-b from-[#34D399] to-[#16A34A] border-[#15803D] text-white shadow-xs'
                                  : isCurrentNext
                                    ? 'bg-[#FEF9C3] border-[#F59E0B] text-[#92400E]'
                                    : 'bg-slate-50 border-slate-200 text-slate-400'
                              }`}
                            >
                              {done && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                              <span>{bookNumber}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Slim stage progress bar */}
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            unlocked
                              ? 'bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#EA580C]'
                              : 'bg-gradient-to-r from-[#38BDF8] to-[#1D4ED8]'
                          }`}
                          style={{ width: `${percentInStage}%` }}
                        />
                      </div>
                    </div>

                    {/* Reward line + Action button */}
                    <p className="text-[11.5px] text-slate-600 leading-snug">
                      <strong className="text-[#0B2D73]">Quyền lợi:</strong> {badge.rewardText}
                    </p>

                    <div className="pt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => setInspectBadge(badge)}
                          className="px-4 py-2 min-h-[38px] rounded-full bg-gradient-to-b from-[#FFE985] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#2B1700] border border-[#D97706]/60 shadow-sm text-xs font-display font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Award className="w-4 h-4" aria-hidden="true" />
                          <span>Xem Giấy chứng nhận</span>
                        </button>
                      ) : (
                        <>
                          {!isAdminInspect && onGoToCheckIn && stats.totalBooks >= badge.startBook - 1 && (
                            <button
                              type="button"
                              onClick={() => onGoToCheckIn(nextBookNumber)}
                              className="px-4 py-2 min-h-[38px] rounded-full bg-[#1D4ED8] hover:bg-[#153A75] text-white text-xs font-display font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Check-in cuốn #{nextBookNumber}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInspectBadge(badge)}
                            className="px-3.5 py-2 min-h-[38px] rounded-full border border-[#CBD5E1] bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer"
                          >
                            Xem trước huy hiệu
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Bonus Special Honors + Top 5 Reader FSC Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-white/96 rounded-[24px] border border-[#DCEBFA] shadow-[0_8px_24px_rgba(18,58,128,0.1)] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1 pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-extrabold text-[#143772]">
                Danh Hiệu Đặc Biệt &amp; Kỷ Lục Đọc
              </h3>
              <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                {bonusHonors.filter((h) => h.unlocked).length}/{bonusHonors.length} đã mở
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              Những dấu ấn xuất sắc ghi nhận chất lượng đọc hiểu, trích dẫn tâm đắc và tinh thần chinh phục sách.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
            {bonusHonors.map((honor) => {
              const Icon = honor.Icon;
              const pct = Math.min(100, Math.round((honor.current / honor.target) * 100));
              return (
                <div
                  key={honor.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    honor.unlocked
                      ? 'bg-[#FFFDF2] border-[#F6C84C]'
                      : 'bg-[#F8FBFF] border-[#E2EEFB]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        honor.unlocked
                          ? honor.accent
                          : 'bg-slate-100 border-slate-200 text-slate-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold text-[#0B224C] leading-snug">
                        {honor.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {honor.desc}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className={honor.unlocked ? 'text-emerald-700' : 'text-slate-500'}>
                        {honor.unlocked ? '✓ Đã đạt danh hiệu' : 'Đang tích lũy'}
                      </span>
                      <span className="font-mono text-[#143772] tabular-nums">
                        {honor.current}/{honor.target}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          honor.unlocked ? 'bg-emerald-500' : 'bg-[#3B82F6]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Reading Stats Footer inside Honors Panel */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Điểm đọc hiểu AI trung bình:{' '}
              <strong className="font-mono text-[#0B2D73] tabular-nums">{stats.avgQuizScore}%</strong>
            </span>
            <span>
              Đánh giá sách trung bình:{' '}
              <strong className="font-mono text-[#D97706] tabular-nums">
                {stats.avgBookRating > 0 ? `${stats.avgBookRating}/5 ★` : 'Chưa có'}
              </strong>
            </span>
          </div>
        </section>

        <div className="lg:col-span-5">
          <LeaderboardCard
            data={leaderboardData}
            currentCitizenId={citizen.citizenId}
          />
        </div>
      </div>

      {/* Stage Badge Detail & Official Certificate Lightbox Modal */}
      {inspectBadge && (() => {
        const unlocked = stats.totalBooks >= inspectBadge.targetBooks;
        const stageBooks = chronologicalBooks.slice(
          inspectBadge.startBook - 1,
          inspectBadge.targetBooks
        );
        const milestoneBook = unlocked ? chronologicalBooks[inspectBadge.targetBooks - 1] : null;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết ${inspectBadge.badgeTitle}`}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setInspectBadge(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl rounded-[28px] bg-gradient-to-b from-[#08307E] via-[#0B3E9E] to-[#06225E] p-2 shadow-2xl max-h-[92vh] overflow-y-auto"
            >
              <div className="rounded-[22px] bg-[#FFFDF6] border-2 border-[#FACC15] p-5 sm:p-7 text-center relative space-y-4">
                <button
                  type="button"
                  onClick={() => setInspectBadge(null)}
                  aria-label="Đóng hộp thoại huy hiệu"
                  className="absolute top-3.5 right-3.5 p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-amber-100/70 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>

                <div className="space-y-1 pt-1">
                  <p className="font-mono text-[11px] font-bold tracking-[0.16em] text-[#B45309]">
                    AI READING PASSPORT · {inspectBadge.stageLabel.toUpperCase()}
                  </p>
                  <h3 className="font-display text-2xl sm:text-[26px] font-extrabold text-[#0B2D73] leading-tight">
                    {unlocked ? 'Giấy Chứng Nhận Hoàn Thành' : `Xem Trước ${inspectBadge.badgeTitle}`}
                  </h3>
                </div>

                {/* Large Glowing Medallion Showcase */}
                <div className="flex justify-center py-1">
                  <div
                    className={`relative w-40 h-40 sm:w-44 sm:h-44 rounded-full p-2 ${
                      unlocked
                        ? 'bg-gradient-to-b from-[#FFF3A8] via-[#FACC15] to-[#D97706] shadow-[0_12px_36px_rgba(245,158,11,0.5)]'
                        : 'bg-gradient-to-b from-[#CBD5E1] to-[#64748B]'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#0A2C6B] relative">
                      <img
                        src={inspectBadge.imageUrl}
                        alt={inspectBadge.badgeTitle}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${
                          unlocked ? '' : 'grayscale opacity-55'
                        }`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/30">
                          <Lock className="w-8 h-8 text-white" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="font-display text-xl font-extrabold text-[#B45309]">
                    {inspectBadge.badgeTitle}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-[#143772]">
                    {inspectBadge.stageLabel} ({inspectBadge.rangeLabel}) · Danh hiệu “{inspectBadge.honorRank}”
                  </p>
                  {unlocked ? (
                    <p className="text-xs sm:text-sm text-slate-700 pt-1">
                      Chứng nhận học sinh <strong className="text-[#0B224C]">{citizen.fullName}</strong> (Lớp {citizen.className} · ID {citizen.citizenId}) đã hoàn thành xuất sắc mốc <strong>{inspectBadge.targetBooks} cuốn sách</strong>
                      {milestoneBook
                        ? ` vào ngày ${new Date(milestoneBook.completedAt).toLocaleDateString('vi-VN')}.`
                        : '.'}
                    </p>
                  ) : (
                    <p className="text-xs sm:text-sm text-slate-600 pt-1">
                      Hoàn thành đủ <strong className="text-[#0B2D73]">{inspectBadge.targetBooks} cuốn sách</strong> (hiện tại {stats.totalBooks}/{inspectBadge.targetBooks}) để chính thức mở khóa huy hiệu này và tải về Giấy chứng nhận!
                    </p>
                  )}
                </div>

                {/* Books Read in this Stage */}
                <div className="rounded-2xl bg-[#F8FBFF] border border-[#DCEBFA] p-4 text-left space-y-2">
                  <p className="text-xs font-display font-extrabold text-[#0B2D73]">
                    5 cuốn sách thuộc {inspectBadge.stageLabel} ({stageBooks.length}/5):
                  </p>
                  {stageBooks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Chưa có cuốn sách nào được ghi nhận ở chặng này.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {stageBooks.map((bk, idx) => (
                        <li
                          key={bk.id}
                          className="flex items-center justify-between gap-2 text-xs text-slate-700"
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                            <span className="truncate font-semibold text-[#0B224C]">
                              #{inspectBadge.startBook + idx}. {bk.title}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] font-bold text-[#1D4ED8] tabular-nums shrink-0">
                            {bk.quizScorePercent}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Modal Actions */}
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={downloadingCert}
                      onClick={() => handleDownloadCertificate(inspectBadge)}
                      className="px-5 py-2.5 min-h-[42px] rounded-full bg-gradient-to-b from-[#FFE985] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#2B1700] border border-[#D97706] shadow-md text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>{downloadingCert ? 'Đang tạo ảnh...' : 'Tải Giấy chứng nhận (PNG)'}</span>
                    </button>
                  ) : (
                    !isAdminInspect &&
                    onGoToCheckIn && (
                      <button
                        type="button"
                        onClick={() => {
                          setInspectBadge(null);
                          onGoToCheckIn(nextBookNumber);
                        }}
                        className="px-5 py-2.5 min-h-[42px] rounded-full bg-[#1D4ED8] hover:bg-[#153A75] text-white text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Star className="w-4 h-4 fill-[#FFE57F] text-[#FFE57F]" aria-hidden="true" />
                        <span>Check-in cuốn #{nextBookNumber} ngay</span>
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => setInspectBadge(null)}
                    className="px-5 py-2.5 min-h-[42px] rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
