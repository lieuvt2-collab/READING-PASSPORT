import { useState, type ComponentType } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronRight,
  Heart,
  LogOut,
  Menu,
  MessageCircle,
  Pencil,
  Quote,
  Sparkles,
  Star,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type {
  AvatarStampId,
  BookRecord,
  CheckInDraft,
  CitizenProfile,
  CitizenStats,
  LeaderboardData,
  LibraryLinks,
  RecommendedBook,
} from '../types/passport';
import { DEFAULT_READER_PORTRAIT, getMoodById } from '../data/passportStore';
import { AvatarStamp } from './AvatarStamp';
import { JourneyMap } from './JourneyMap';
import { CheckInForm } from './CheckInForm';
import { LeaderboardCard } from './LeaderboardCard';
import { AvatarModal } from './AvatarModal';
import { EditProfileModal } from './EditProfileModal';
import { BookWorldView } from './BookWorldView';
import { AiCompanionModal } from './AiCompanionModal';
import {
  BookStackLargeIcon,
  CheckInCalendarLargeIcon,
  CheckInPinIcon,
  HistoryCalendarIcon,
  HouseStoryIcon,
  LibraryStackIcon,
  OpenBookClockIcon,
  PassportBookIcon,
  TrophyLaurelIcon,
} from './StorybookIcons';

const SIDEBAR_ROBOT_IMG = '/src/assets/images/sidebar_reading_robot_1796870870256.jpg';
const SKY_CANOPY_IMG = '/src/assets/images/sky_canopy_backdrop_1796869421279.jpg';

const NAV_3D_ICONS: Record<SidebarView, string> = {
  home: '/src/assets/images/nav_icon_home_1796872607424.jpg',
  passport: '/src/assets/images/nav_icon_passport_1796872607580.jpg',
  history: '/src/assets/images/nav_icon_history_1796872608596.jpg',
  library: '/src/assets/images/nav_icon_library_1796872609858.jpg',
  checkin: '/src/assets/images/nav_icon_checkin_1796872610541.jpg',
  achievements: '/src/assets/images/nav_icon_trophy_1796872610544.jpg',
};

interface DashboardViewProps {
  citizen: CitizenProfile;
  stats: CitizenStats;
  books: BookRecord[];
  leaderboardData: LeaderboardData;
  recommendedBooks: RecommendedBook[];
  communityBookCount: number;
  libraryLinks: LibraryLinks;
  isAdminInspect?: boolean;
  startingQuiz: boolean;
  startError: string | null;
  toastMessage: string | null;
  onStartQuiz: (draft: CheckInDraft) => Promise<void>;
  onUpdateProfile: (patch: {
    fullName?: string;
    className: string;
    schoolYear: string;
    nickname: string;
    favoriteGenre: string;
  }) => void;
  onUpdateAvatar: (payload: { avatarStamp: AvatarStampId; avatarPhoto: string | null }) => void;
  onBackToAdmin?: () => void;
  onLogout: () => void;
}

type SidebarView = 'home' | 'passport' | 'history' | 'library' | 'checkin' | 'achievements';

function SidebarBrandLogo() {
  return (
    <div className="flex flex-col items-center text-center select-none relative">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 -m-2 rounded-full bg-amber-300/20 blur-xl pointer-events-none"
        />
        <svg viewBox="0 0 116 68" className="w-[96px] h-[56px] relative drop-shadow-[0_6px_12px_rgba(3,18,36,0.45)]" aria-hidden="true">
          <defs>
            <linearGradient id="logoBookGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF7CC" />
              <stop offset="55%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="logoPageCream" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
          </defs>
          {/* Warm magic light behind open book */}
          <ellipse cx="58" cy="34" rx="34" ry="20" fill="#FDE047" opacity="0.22" />
          {/* Rising golden adventure stars */}
          <polygon points="58,3 60.4,9.2 67,9.8 62,14 63.5,20.4 58,17 52.5,20.4 54,14 49,9.8 55.6,9.2" fill="#FDE047" stroke="#D97706" strokeWidth="1" />
          <polygon points="35,12 36.6,15.8 40.8,16.2 37.6,18.8 38.6,22.8 35,20.6 31.4,22.8 32.4,18.8 29.2,16.2 33.4,15.8" fill="#FEF08A" />
          <polygon points="81,12 82.6,15.8 86.8,16.2 83.6,18.8 84.6,22.8 81,20.6 77.4,22.8 78.4,18.8 75.2,16.2 79.4,15.8" fill="#FEF08A" />
          <circle cx="22" cy="27" r="2.3" fill="#FDE047" />
          <circle cx="94" cy="27" r="2.3" fill="#FDE047" />
          {/* Outer 3D leather cover */}
          <path
            d="M14 55 Q36 46 58 53 Q80 46 102 55 L96 34 Q78 27 58 34 Q38 27 20 34 Z"
            fill="url(#logoBookGold)"
            stroke="#B45309"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Plump open cream pages */}
          <path
            d="M19 50 Q38 42 58 49 Q78 42 97 50 L92 31 Q76 25 58 32 Q40 25 24 31 Z"
            fill="url(#logoPageCream)"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="58" y1="32" x2="58" y2="49" stroke="#D97706" strokeWidth="2.2" />
          <path d="M29 36 Q42 33 52 37 M28 42 Q42 39 52 43 M64 37 Q74 33 87 36 M64 43 Q74 39 88 42" stroke="#EAB308" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {/* Bottom golden adventure spine rim */}
          <path d="M13 58 Q36 50 58 57 Q80 50 103 58" fill="none" stroke="#FBBF24" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      </div>
      <p className="font-display font-extrabold text-[22px] leading-[1.08] text-white tracking-tight mt-1 drop-shadow-[0_3px_8px_rgba(3,18,36,0.5)]">
        Hộ Chiếu
        <br />
        <span className="text-[#FFE985]">Đọc Sách</span>
      </p>
      <svg viewBox="0 0 132 14" className="w-28 h-3.5 mt-1" aria-hidden="true">
        <path
          d="M14 5 Q66 13 118 5"
          fill="none"
          stroke="#FACC15"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <polygon points="66,7 67.5,9.6 70.5,10 68.2,11.8 68.8,14 66,12.7 63.2,14 63.8,11.8 61.5,10 64.5,9.6" fill="#FEF08A" />
      </svg>
    </div>
  );
}

function CuteCrownIcon() {
  return (
    <svg
      viewBox="0 0 40 32"
      className="w-8 h-7 drop-shadow-sm rotate-12"
      aria-hidden="true"
    >
      <path
        d="M5 24 L3 9 L13 16 L20 5 L27 16 L37 9 L35 24 Z"
        fill="#FACC15"
        stroke="#CA8A04"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="4" r="2.2" fill="#FEF08A" />
      <circle cx="3" cy="8" r="2" fill="#FEF08A" />
      <circle cx="37" cy="8" r="2" fill="#FEF08A" />
    </svg>
  );
}

function OpenBookStatTopIcon() {
  return (
    <svg viewBox="0 0 44 34" className="w-10 h-8 drop-shadow-xs" aria-hidden="true">
      <path
        d="M5 26 Q13.5 22 22 25.5 Q30.5 22 39 26 V8 Q30.5 4.5 22 8 Q13.5 4.5 5 8 Z"
        fill="#FFF7D6"
        stroke="#F59E0B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="22" y1="8" x2="22" y2="25.5" stroke="#F59E0B" strokeWidth="2" />
      <path d="M9 13 Q14 11.5 18 13 M9 18 Q14 16.5 18 18 M26 13 Q30 11.5 35 13 M26 18 Q30 16.5 35 18" stroke="#EAB308" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M4 28 Q13 24.5 22 27.8 Q31 24.5 40 28" fill="none" stroke="#EA580C" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function CrownLaurelStatTopIcon() {
  return (
    <svg viewBox="0 0 88 46" className="w-20 h-11 drop-shadow-sm" aria-hidden="true">
      {/* Left golden laurel */}
      <path d="M24 38 C14 34, 10 22, 16 12" fill="none" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="14" cy="28" rx="4.5" ry="2.4" transform="rotate(-35 14 28)" fill="#FBBF24" />
      <ellipse cx="12" cy="20" rx="4.5" ry="2.4" transform="rotate(-15 12 20)" fill="#FACC15" />
      <ellipse cx="18" cy="35" rx="4.5" ry="2.4" transform="rotate(-55 18 35)" fill="#F59E0B" />
      {/* Right golden laurel */}
      <path d="M64 38 C74 34, 78 22, 72 12" fill="none" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="74" cy="28" rx="4.5" ry="2.4" transform="rotate(35 74 28)" fill="#FBBF24" />
      <ellipse cx="76" cy="20" rx="4.5" ry="2.4" transform="rotate(15 76 20)" fill="#FACC15" />
      <ellipse cx="70" cy="35" rx="4.5" ry="2.4" transform="rotate(55 70 35)" fill="#F59E0B" />
      {/* Center glossy golden crown */}
      <path
        d="M27 36 L24 16 L36 24 L44 9 L52 24 L64 16 L61 36 Z"
        fill="#FACC15"
        stroke="#CA8A04"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="27" y="34" width="34" height="5" rx="2.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />
      <circle cx="44" cy="7.5" r="2.8" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
      <circle cx="24" cy="14" r="2.4" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
      <circle cx="64" cy="14" r="2.4" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
      <circle cx="44" cy="27" r="2.6" fill="#EA580C" />
    </svg>
  );
}

function PinkCalendarStatTopIcon() {
  return (
    <svg viewBox="0 0 42 40" className="w-9 h-9 drop-shadow-xs" aria-hidden="true">
      <rect x="5" y="9" width="32" height="26" rx="5.5" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2.2" />
      <path d="M5 14.5 C5 11.5 7.5 9 10.5 9 H31.5 C34.5 9 37 11.5 37 14.5 V17.5 H5 Z" fill="#FB7185" />
      <rect x="12" y="4.5" width="3.8" height="8" rx="1.9" fill="#F43F5E" />
      <rect x="26.2" y="4.5" width="3.8" height="8" rx="1.9" fill="#F43F5E" />
      <rect x="10.5" y="21.5" width="4.5" height="4" rx="1" fill="#FBCFE8" />
      <rect x="18.8" y="21.5" width="4.5" height="4" rx="1" fill="#FBCFE8" />
      <rect x="27" y="21.5" width="4.5" height="4" rx="1" fill="#FBCFE8" />
      <rect x="10.5" y="27.8" width="4.5" height="4" rx="1" fill="#FBCFE8" />
      <rect x="18.8" y="27.8" width="4.5" height="4" rx="1" fill="#F43F5E" />
    </svg>
  );
}

export function DashboardView({
  citizen,
  stats,
  books,
  leaderboardData,
  recommendedBooks,
  communityBookCount,
  libraryLinks,
  isAdminInspect = false,
  startingQuiz,
  startError,
  toastMessage,
  onStartQuiz,
  onUpdateProfile,
  onUpdateAvatar,
  onBackToAdmin,
  onLogout,
}: DashboardViewProps) {
  const [activeView, setActiveView] = useState<SidebarView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(null);
  const [robotFailed, setRobotFailed] = useState(false);
  const [canopyFailed, setCanopyFailed] = useState(false);
  const [failedNavIcons, setFailedNavIcons] = useState<Record<string, boolean>>({});

  const navItems: {
    id: SidebarView;
    label: string;
    Icon: ComponentType<{ className?: string }>;
    disabled?: boolean;
  }[] = [
    { id: 'home', label: 'Trang chủ', Icon: HouseStoryIcon },
    { id: 'passport', label: 'Hộ chiếu cá nhân', Icon: PassportBookIcon },
    { id: 'history', label: 'Lịch sử đọc sách', Icon: HistoryCalendarIcon },
    { id: 'library', label: 'Thư viện sách', Icon: LibraryStackIcon },
    {
      id: 'checkin',
      label: 'Check-in đọc sách',
      Icon: CheckInPinIcon,
      disabled: isAdminInspect,
    },
    { id: 'achievements', label: 'Thành tích & Huy hiệu', Icon: TrophyLaurelIcon },
  ];

  const handleSelectNav = (id: SidebarView) => {
    setActiveView(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const lastReadLabel = stats.lastReadAt
    ? new Date(stats.lastReadAt).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
      })
    : 'Chưa có';

  const avatarPhotoToShow =
    citizen.avatarPhoto || (citizen.avatarStamp === 'book' ? DEFAULT_READER_PORTRAIT : undefined);

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-gradient-to-b from-[#0A5A6C] via-[#073E56] to-[#07213E] text-white pt-4 pb-3 select-none overflow-y-auto relative border-r border-cyan-200/20">
      {/* Subtle storybook starlight & open-book aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(125,211,252,0.22),transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-[radial-gradient(ellipse_at_bottom,rgba(250,204,21,0.14),transparent_74%)]"
      />

      {/* Top Logo + 6 Cream-White 3D Storybook Cards */}
      <div className="space-y-4 relative z-10">
        <div className="px-3 flex items-center justify-between md:justify-center">
          <button
            type="button"
            onClick={() => handleSelectNav('home')}
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 rounded-xl transition-transform duration-150 hover:scale-[1.03]"
          >
            <SidebarBrandLogo />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng menu"
            className="md:hidden p-1.5 rounded-lg text-cyan-100 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Điều hướng Hộ Chiếu Đọc Sách" className="px-2.5 space-y-2">
          {navItems
            .filter((item) => !item.disabled)
            .map((item) => {
              const FallbackIcon = item.Icon;
              const active = activeView === item.id;
              const imgFailed = Boolean(failedNavIcons[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`group w-full min-h-[54px] px-2.5 py-2 rounded-[16px] flex items-center gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    active
                      ? 'bg-gradient-to-b from-[#FFF3A3] via-[#FFD94A] to-[#F5B014] text-[#2B1700] border-2 border-[#FFFBE0] border-b-[4px] border-b-[#C27803] shadow-[0_0_20px_rgba(253,224,71,0.52),0_6px_14px_rgba(3,20,38,0.34)] -translate-y-0.5'
                      : 'bg-gradient-to-b from-[#FFFDF8] via-[#FFF9EC] to-[#F7EEDB] text-[#0C2B52] border border-[#F3E5CA] border-b-[3.5px] border-b-[#D4C19B] shadow-[0_5px_12px_rgba(3,20,38,0.28)] hover:-translate-y-0.5 hover:from-[#FFFFFF] hover:to-[#FFF2D4] hover:shadow-[0_8px_18px_rgba(3,20,38,0.34)] active:translate-y-0.5'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-[12px] shrink-0 overflow-hidden flex items-center justify-center bg-[#FFFBF0] transition-transform duration-150 group-hover:scale-105 ${
                      active
                        ? 'ring-2 ring-white/95 shadow-[0_3px_8px_rgba(180,83,9,0.35)]'
                        : 'ring-1 ring-amber-200/80 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_2px_5px_rgba(12,43,82,0.14)]'
                    }`}
                  >
                    {!imgFailed ? (
                      <img
                        src={NAV_3D_ICONS[item.id]}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedNavIcons((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover scale-105"
                      />
                    ) : (
                      <FallbackIcon className="w-7 h-7" />
                    )}
                  </span>
                  <span className="flex-1 min-w-0 font-display font-extrabold text-[13px] leading-[1.2] tracking-tight">
                    {item.label}
                  </span>
                  {active && (
                    <Star
                      className="w-3.5 h-3.5 shrink-0 fill-[#B45309] text-[#B45309] drop-shadow-2xs"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
        </nav>
      </div>

      {/* Bottom Clickable 3D Reading Robot Mascot (Opens Smart AI Chat) */}
      <div className="px-2.5 pt-2 relative z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setAiChatOpen(true);
          }}
          aria-label="Mở trợ lý Robot AI thông minh để hỏi đáp về sách"
          className="group w-full rounded-2xl px-1.5 pt-1 pb-2 flex flex-col items-center text-center cursor-pointer transition-all duration-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          {/* Floating storybook golden stars around mascot */}
          <svg
            viewBox="0 0 180 34"
            className="w-40 h-7 -mb-4 relative z-20 pointer-events-none transition-transform duration-200 group-hover:-translate-y-0.5"
            aria-hidden="true"
          >
            <polygon points="28,16 30,21 35,21.5 31.2,24.8 32.3,29.8 28,27.2 23.7,29.8 24.8,24.8 21,21.5 26,21" fill="#FDE047" />
            <polygon points="150,10 151.6,14 156,14.5 152.7,17.2 153.6,21.2 150,19 146.4,21.2 147.3,17.2 144,14.5 148.4,14" fill="#FEF08A" />
            <circle cx="132" cy="24" r="2" fill="#7DD3FC" opacity="0.85" />
            <circle cx="48" cy="11" r="1.8" fill="#FEF08A" opacity="0.9" />
          </svg>

          {!robotFailed ? (
            <div className="w-32 h-32 overflow-hidden [mask-image:radial-gradient(ellipse_84%_84%_at_50%_50%,black_62%,transparent_100%)] transition-transform duration-200 group-hover:scale-105">
              <img
                src={SIDEBAR_ROBOT_IMG}
                alt="Chú robot AI 3D đang đọc sách — nhấn để trò chuyện"
                referrerPolicy="no-referrer"
                onError={() => setRobotFailed(true)}
                className="w-full h-full object-cover scale-105 mix-blend-lighten"
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full bg-amber-300/20 border border-amber-300/50 flex items-center justify-center my-3">
              <Sparkles className="w-7 h-7 text-[#FDE047]" aria-hidden="true" />
            </div>
          )}

          <span className="-mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FFE875] via-[#FACC15] to-[#F59E0B] text-[#2B1700] text-[11.5px] font-display font-extrabold shadow-[0_4px_14px_rgba(250,204,21,0.45)] group-hover:brightness-105 transition-all">
            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Hỏi AI thông minh</span>
          </span>

          {/* Subtle stacked mini storybook cushion accent */}
          <div className="mt-1.5 flex items-center justify-center gap-1.5 pointer-events-none opacity-90">
            <BookStackLargeIcon className="w-9 h-7 drop-shadow-[0_3px_6px_rgba(3,18,36,0.45)]" />
            <span className="font-display text-[11px] font-bold text-[#CBEBF7]/90 tracking-wide">
              Khám phá tri thức
            </span>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#6CC4FA]">
      {/* Fixed Left Sidebar visible on tablet & desktop (>= md), 210–218px wide */}
      <aside className="hidden md:block w-[210px] lg:w-[218px] shrink-0 sticky top-0 h-screen z-30 shadow-[6px_0_26px_rgba(4,24,46,0.34)]">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer (< md) */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[224px] max-w-[84vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Continuous Sky Workspace with Sunlit Green Foliage Top Corners */}
      <div className="flex-1 min-w-0 relative overflow-x-hidden bg-gradient-to-b from-[#6CC4FA] via-[#98D8FD] to-[#C8EAFF] flex flex-col">
        {/* Overhanging sunlit green leaves canopy along top corners */}
        {!canopyFailed && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[250px] z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,black_52%,transparent_100%)]"
          >
            <img
              src={SKY_CANOPY_IMG}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setCanopyFailed(true)}
              className="w-full h-[360px] object-cover object-top opacity-95"
            />
          </div>
        )}

        {/* Top-Right Floating Quản trị Admin + Đăng xuất Pills + Frosted Profile Header Card */}
        <div className="relative z-20 px-4 sm:px-6 pt-3 pb-1 space-y-2.5">
          <div className="flex justify-between md:justify-end items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu Hộ Chiếu Đọc Sách"
              className="md:hidden px-3 py-1 min-h-[32px] rounded-full bg-white/96 border border-white shadow-sm text-[#0D3478] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
              <span>Menu</span>
            </button>
            <div className="flex items-center gap-2">
              {isAdminInspect && onBackToAdmin ? (
                <button
                  type="button"
                  onClick={onBackToAdmin}
                  className="px-3.5 py-1 min-h-[32px] rounded-full bg-white/96 hover:bg-white border border-white shadow-[0_4px_12px_rgba(14,74,132,0.16)] text-[#0D3478] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#E11D48]" aria-hidden="true" />
                  <span>Quay lại Admin</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3.5 py-1 min-h-[32px] rounded-full bg-white/96 hover:bg-white border border-white shadow-[0_4px_12px_rgba(14,74,132,0.16)] text-[#0D3478] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#E11D48]" aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              )}
            </div>
          </div>

          {toastMessage && (
            <div
              role="status"
              className="rounded-2xl border border-emerald-200 bg-white/95 shadow-sm px-4 py-2.5 text-xs sm:text-sm text-emerald-900 font-semibold flex items-center gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{toastMessage}</span>
            </div>
          )}

          <section
            aria-label="Thông tin Hộ chiếu cá nhân"
            className="bg-white/90 backdrop-blur-md rounded-[26px] border border-white/95 shadow-[0_10px_28px_rgba(14,74,132,0.13)] px-4 sm:px-6 py-4"
          >
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
              {/* Avatar + Student Identity */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                <div className="relative w-fit shrink-0">
                  <AvatarStamp
                    stamp={citizen.avatarStamp}
                    photoUrl={avatarPhotoToShow}
                    altName={citizen.fullName}
                    size="xl"
                  />
                  <div className="absolute -top-2.5 -right-2 pointer-events-none">
                    <CuteCrownIcon />
                  </div>
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    <span className="tracking-wide">
                      <span className="text-[#EA580C]">READER</span>{' '}
                      <span className="text-[#0B224C]">FSC</span>
                    </span>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="font-mono text-[#0F2F6B]">ID {citizen.citizenId}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#D8E6FB] text-[#143772] font-extrabold text-[11px]">
                      Lớp {citizen.className}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-2xl sm:text-[31px] font-extrabold text-[#0B224C] leading-tight truncate">
                      {citizen.fullName}
                    </h1>
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      aria-label="Sửa thông tin học sinh"
                      className="p-1 rounded-lg text-[#143772] hover:bg-blue-50 transition-colors cursor-pointer shrink-0"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-700 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-[#3B82F6]" aria-hidden="true" />
                      <span>
                        Biệt danh: <strong className="text-[#0B224C]">{citizen.nickname}</strong>
                      </span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">|</span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-[#EC4899] fill-[#F472B6]" aria-hidden="true" />
                      <span>
                        Sở thích: <strong className="text-[#0B224C]">{citizen.favoriteGenre}</strong>
                      </span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">|</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>
                        Năm học: <strong className="text-[#0B224C]">{citizen.schoolYear}</strong>
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
                    <button
                      type="button"
                      onClick={() => setAvatarOpen(true)}
                      className="px-4 py-1 min-h-[34px] rounded-full border border-[#B8D4F6] bg-white hover:bg-[#F0F7FF] text-[#102E63] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Thêm ảnh đại diện</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="px-5 py-1 min-h-[34px] rounded-full bg-gradient-to-r from-[#2864EB] to-[#133D9C] hover:from-[#1D4ED8] hover:to-[#0F317E] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-all whitespace-nowrap cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Chỉnh sửa thông tin</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right 3 Framed Storybook Stat Cards matching image_5f2adc6d.png */}
              <div className="grid grid-cols-3 gap-3 shrink-0 pt-4 xl:pt-2 items-stretch">
                {/* Sách đã đọc */}
                <div className="relative rounded-[20px] bg-gradient-to-b from-[#EDF6FF] to-[#DFF0FF] border-2 border-[#B3D8FC] px-3 pt-6 pb-3 text-center flex flex-col items-center justify-center min-w-[98px] sm:min-w-[118px] shadow-[0_4px_12px_rgba(24,104,196,0.1)]">
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <OpenBookStatTopIcon />
                  </div>
                  <p className="text-[11.5px] font-bold text-[#143772] leading-tight">
                    Sách đã đọc
                  </p>
                  <p className="font-display text-2xl sm:text-[28px] font-extrabold text-[#0B224C] tabular-nums leading-tight mt-0.5">
                    {stats.totalBooks}
                  </p>
                </div>

                {/* Thứ hạng — Crowned Golden Shield Crest + M/Y/F detail */}
                <div className="relative rounded-[22px] bg-gradient-to-b from-[#FFF9DD] via-[#FFEFB2] to-[#FDE08B] border-[2.5px] border-[#F59E0B] px-3 pt-6 pb-2.5 text-center flex flex-col items-center justify-center min-w-[110px] sm:min-w-[136px] shadow-[0_6px_18px_rgba(245,158,11,0.28)]">
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                    <CrownLaurelStatTopIcon />
                  </div>
                  <p className="text-[11.5px] font-extrabold text-[#78350F] leading-tight">
                    Thứ hạng
                  </p>
                  <div className="mt-1 flex items-center justify-center gap-1">
                    <span className="text-[#F59E0B] text-xs" aria-hidden="true">★</span>
                    <span className="px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#FF8B1F] to-[#EA580C] text-white font-display text-lg sm:text-xl font-extrabold tabular-nums leading-tight shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_2px_6px_rgba(234,88,12,0.38)]">
                      #{stats.overallRank}
                    </span>
                    <span className="text-[#F59E0B] text-xs" aria-hidden="true">★</span>
                  </div>
                  <p className="mt-1 font-mono text-[9.5px] font-bold text-[#92400E]/90 tabular-nums whitespace-nowrap">
                    M #{stats.monthlyRank} · Y #{stats.yearlyRank} · F #{stats.overallRank}
                  </p>
                </div>

                {/* Lần đọc gần nhất */}
                <div className="relative rounded-[20px] bg-gradient-to-b from-[#F5F1FF] to-[#EAE2FF] border-2 border-[#D2C2FA] px-3 pt-6 pb-3 text-center flex flex-col items-center justify-center min-w-[98px] sm:min-w-[118px] shadow-[0_4px_12px_rgba(124,58,237,0.1)]">
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <PinkCalendarStatTopIcon />
                  </div>
                  <p className="text-[11.5px] font-bold text-[#143772] leading-tight">
                    Lần đọc gần nhất
                  </p>
                  <p className="font-display text-base sm:text-[19px] font-extrabold text-[#0B224C] tabular-nums leading-tight mt-0.5">
                    {lastReadLabel}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3 Illustrated Quick Action Cards Row */}
          <section
            aria-label="Truy cập nhanh chức năng đọc sách"
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <button
              type="button"
              onClick={() => handleSelectNav('history')}
              className={`rounded-[18px] px-4 py-2.5 border text-left flex items-center justify-between gap-2 transition-all cursor-pointer shadow-[0_5px_16px_rgba(20,58,125,0.08)] hover:-translate-y-0.5 ${
                activeView === 'history'
                  ? 'bg-[#FFF2C9] border-[#EAB308] ring-2 ring-[#FACC15]/50'
                  : 'bg-gradient-to-r from-[#FFFDF5] via-[#FFF8E2] to-[#FEF0C8] border-[#F3DFA8]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <OpenBookClockIcon className="w-12 h-10 shrink-0 drop-shadow-xs" />
                <div className="min-w-0">
                  <p className="font-display text-[16px] font-extrabold text-[#0A1E44] truncate leading-tight">
                    Lịch sử đọc sách
                  </p>
                  <p className="text-[11px] text-slate-600 truncate mt-0.5">
                    Thời gian, tên sách, đánh giá
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#143772] shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleSelectNav('library')}
              className={`rounded-[18px] px-4 py-2.5 border text-left flex items-center justify-between gap-2 transition-all cursor-pointer shadow-[0_5px_16px_rgba(20,58,125,0.08)] hover:-translate-y-0.5 ${
                activeView === 'library'
                  ? 'bg-[#D9F6E7] border-[#16A34A] ring-2 ring-emerald-400/40'
                  : 'bg-gradient-to-r from-[#F1FDF7] via-[#E7FAF0] to-[#D9F6E7] border-[#BBEAD0]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BookStackLargeIcon className="w-12 h-10 shrink-0 drop-shadow-xs" />
                <div className="min-w-0">
                  <p className="font-display text-[16px] font-extrabold text-[#0A1E44] truncate leading-tight">
                    Thư viện sách
                  </p>
                  <p className="text-[11px] text-slate-600 truncate mt-0.5">
                    Văn học · Truyện · Khoa học · Kỹ năng sống
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#143772] shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={isAdminInspect}
              onClick={() => handleSelectNav('checkin')}
              className={`rounded-[18px] px-4 py-2.5 border text-left flex items-center justify-between gap-2 transition-all shadow-[0_7px_20px_rgba(23,64,153,0.26)] ${
                isAdminInspect
                  ? 'bg-slate-200 border-slate-300 text-slate-500 cursor-not-allowed'
                  : activeView === 'checkin'
                    ? 'bg-gradient-to-r from-[#2457D1] to-[#113184] border-[#FDE047] ring-2 ring-amber-300/60 text-white cursor-pointer'
                    : 'bg-gradient-to-r from-[#5582EE] via-[#3461D6] to-[#1A42B2] border-[#6F97F5] text-white hover:-translate-y-0.5 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <CheckInCalendarLargeIcon className="w-10 h-10 shrink-0 drop-shadow-sm" />
                <div className="min-w-0">
                  <p className="font-display text-[16px] font-extrabold tracking-wide truncate leading-tight">
                    CHECK IN
                  </p>
                  <p className="text-[11px] text-blue-100 truncate mt-0.5">
                    Ghi nhận hành trình đọc sách
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
            </button>
          </section>
        </div>

        {/* Full-Bleed Home Reading Map OR Sub-section Workspace */}
        {activeView === 'home' ? (
          <div className="flex-1 w-full">
            <JourneyMap
              stats={stats}
              books={books}
              seamless
              onStartCheckIn={isAdminInspect ? undefined : () => handleSelectNav('checkin')}
            />
          </div>
        ) : (
          <div className="flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-6 py-4 space-y-4">
            {activeView === 'passport' && (
              <div className="space-y-4">
                <JourneyMap
                  stats={stats}
                  books={books}
                  seamless={false}
                  onStartCheckIn={isAdminInspect ? undefined : () => handleSelectNav('checkin')}
                />

                <section className="bg-white/95 rounded-[24px] border border-[#DCEBFA] shadow-sm p-5 sm:p-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Tổng sách xác nhận', value: `${stats.totalBooks} cuốn`, sub: 'Mục tiêu năm: 20 cuốn' },
                      { label: 'Đọc trong tháng này', value: `${stats.monthlyBooks} cuốn`, sub: 'Tính từ mùng 1 hàng tháng' },
                      { label: 'Điểm check AI TB', value: `${stats.avgQuizScore}%`, sub: `Ngưỡng hiện tại: ${stats.stage.passThresholdPercent}%` },
                      { label: 'Đánh giá sách TB', value: stats.avgBookRating > 0 ? `${stats.avgBookRating}/5 ★` : 'Chưa có', sub: stats.stage.label },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-2xl border border-[#E2EEFB] bg-[#F8FBFF] p-4 space-y-1"
                      >
                        <p className="text-xs text-slate-600">{item.label}</p>
                        <p className="font-display text-2xl font-extrabold text-[#143772] tabular-nums">
                          {item.value}
                        </p>
                        <p className="text-[11px] text-slate-500">{item.sub}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

          {activeView === 'checkin' && !isAdminInspect && (
            <CheckInForm
              stage={stats.stage}
              startingQuiz={startingQuiz}
              startError={startError}
              onStartQuiz={onStartQuiz}
            />
          )}

          {activeView === 'history' && (
            <section className="bg-white/96 rounded-[24px] border border-[#DCEBFA] shadow-sm p-5 sm:p-7 space-y-5">
              <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#143772]">
                    Lịch sử đọc sách & Dấu xác nhận AI
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Ghi nhận thời gian hoàn thành, cảm xúc, trích dẫn tâm đắc và điểm xác nhận đọc hiểu.
                  </p>
                </div>
                {!isAdminInspect && (
                  <button
                    type="button"
                    onClick={() => handleSelectNav('checkin')}
                    className="px-4 py-2 min-h-[40px] rounded-full bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold hover:bg-[#153A75] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Đi tới CHECK IN
                  </button>
                )}
              </div>

              {books.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <BookOpen className="w-10 h-10 text-[#93C5FD] mx-auto" aria-hidden="true" />
                  <p className="text-sm font-bold text-[#143772]">
                    Bạn chưa có lịch sử đọc sách nào được xác nhận.
                  </p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    Hãy chọn một cuốn sách yêu thích, đọc thật kỹ và bấm nút CHECK IN để cất cánh trên bản đồ đọc sách nhé!
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {books.map((book) => {
                    const mood = getMoodById(book.moodId);
                    const avgStars = (
                      (book.contentRating + book.engagingRating + book.valueRating) /
                      3
                    ).toFixed(1);
                    return (
                      <article
                        key={book.id}
                        className="py-5 first:pt-1 last:pb-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                      >
                        <div className="lg:col-span-8 space-y-2">
                          <div>
                            <h3 className="font-display text-lg font-bold text-[#143772]">
                              {book.title}
                            </h3>
                            <p className="text-xs text-slate-600">
                              <span>{book.author}</span>
                              <span aria-hidden="true"> · </span>
                              <span>Cảm xúc: {mood.label}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">
                                {new Date(book.completedAt).toLocaleDateString('vi-VN')}
                              </span>
                            </p>
                          </div>

                          {book.favoriteQuote && (
                            <p className="text-xs sm:text-sm italic text-slate-700 flex items-start gap-2">
                              <Quote
                                className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>“{book.favoriteQuote}”</span>
                            </p>
                          )}

                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {book.reflection}
                          </p>

                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            Đánh giá TB {avgStars}/5 ★ · Nội dung {book.contentRating}/5 · Cuốn hút{' '}
                            {book.engagingRating}/5 · Giá trị {book.valueRating}/5
                          </p>
                        </div>

                        <div className="lg:col-span-4 rounded-2xl border border-[#DCEBFA] bg-[#F8FBFF] p-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-emerald-700">
                              ✓ {book.aiStampTitle}
                            </span>
                            <span className="font-mono text-sm font-bold text-[#1D4ED8] tabular-nums">
                              {book.quizScorePercent}%
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-900">
                            {book.aiFeedbackTitle}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {book.aiEncouragement}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeView === 'library' && (
            <BookWorldView
              citizen={citizen}
              readBooks={books}
              libraryLinks={libraryLinks}
              recommendedBooks={recommendedBooks}
              communityBookCount={communityBookCount}
              isAdminInspect={isAdminInspect}
              onGoToCheckIn={() => handleSelectNav('checkin')}
              onAskAiAboutBook={(prompt) => {
                setAiInitialPrompt(prompt);
                setAiChatOpen(true);
              }}
            />
          )}

          {activeView === 'achievements' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 bg-white/96 rounded-[24px] border border-[#DCEBFA] shadow-sm p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#143772]">
                    Huy hiệu 4 chặng hành trình đọc sách
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Hoàn thành từng mốc 5 cuốn sách để mở khóa huy hiệu chính thức trên Hộ chiếu.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    { stage: 1, title: 'Chặng 1 · Khám phá thế giới', target: 5, desc: 'Hoàn thành 5 cuốn đầu tiên' },
                    { stage: 2, title: 'Chặng 2 · Vươn tới tri thức', target: 10, desc: 'Chạm mốc 10 cuốn trong năm học' },
                    { stage: 3, title: 'Chặng 3 · Lan tỏa cảm hứng', target: 15, desc: 'Chinh phục 15 cuốn sách hay' },
                    { stage: 4, title: 'Chặng 4 · Chinh phục ước mơ', target: 20, desc: 'Cán đích 20 cuốn & nhận Cúp vàng' },
                  ].map((badge) => {
                    const unlocked = stats.totalBooks >= badge.target;
                    const progress = Math.min(badge.target, stats.totalBooks);
                    return (
                      <div
                        key={badge.stage}
                        className={`rounded-2xl border p-4 space-y-2 ${
                          unlocked
                            ? 'bg-[#FEF9E7] border-[#F6C84C]'
                            : 'bg-[#F8FBFF] border-[#E2EEFB]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Trophy
                            className={`w-5 h-5 ${unlocked ? 'text-[#D97706]' : 'text-slate-400'}`}
                            aria-hidden="true"
                          />
                          <span className="font-mono text-xs font-bold text-[#143772] tabular-nums">
                            {progress}/{badge.target} cuốn
                          </span>
                        </div>
                        <p className="font-display text-base font-bold text-[#143772]">
                          {badge.title}
                        </p>
                        <p className="text-xs text-slate-600">{badge.desc}</p>
                        <p
                          className={`text-xs font-bold ${
                            unlocked ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {unlocked ? '✓ Đã đạt huy hiệu' : 'Đang chinh phục'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5">
                <LeaderboardCard
                  data={leaderboardData}
                  currentCitizenId={citizen.citizenId}
                />
              </div>
            </div>
          )}
          </div>
        )}
      </div>

      <EditProfileModal
        open={editOpen}
        citizen={citizen}
        allowFullNameEdit={isAdminInspect}
        onClose={() => setEditOpen(false)}
        onSave={onUpdateProfile}
      />

      <AvatarModal
        open={avatarOpen}
        fullName={citizen.fullName}
        currentStamp={citizen.avatarStamp}
        currentPhotoUrl={citizen.avatarPhoto}
        onClose={() => setAvatarOpen(false)}
        onSaveAvatar={onUpdateAvatar}
      />

      <AiCompanionModal
        open={aiChatOpen}
        citizen={citizen}
        stats={stats}
        initialPrompt={aiInitialPrompt}
        onConsumeInitialPrompt={() => setAiInitialPrompt(null)}
        onClose={() => setAiChatOpen(false)}
      />
    </div>
  );
}
