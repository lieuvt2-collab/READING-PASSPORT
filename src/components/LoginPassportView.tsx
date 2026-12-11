import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  BookRecord,
  CitizenProfile,
  CitizenStats,
  LeaderboardData,
  StudentGender,
} from '../types/passport';
import {
  BOY_READER_PORTRAIT,
  DEFAULT_READER_PORTRAIT,
  GIRL_READER_PORTRAIT,
  getAllCitizens,
  getCurrentSchoolYear,
  getDefaultPortraitForGender,
  getHeroBannerForGender,
  inferGenderFromName,
  loginCitizen,
  registerCitizen,
  resolveCitizenGender,
} from '../data/passportStore';
import { LeaderboardCard } from './LeaderboardCard';
import { STAGE_BADGES } from './AchievementsView';
import { MusicToggleButton } from './MusicToggleButton';

const HERO_LIBRARY_IMG = '/src/assets/images/home_hero_library_1796892111996.jpg';
const CASTLE_BOOK_IMG = '/src/assets/images/sidebar_castle_book_1796892114009.jpg';

interface LoginPassportViewProps {
  leaderboardData: LeaderboardData;
  onOpenAdmin: () => void;
  onLoginSuccess: (payload: {
    citizen: CitizenProfile;
    stats: CitizenStats;
    books: BookRecord[];
  }) => void;
}

function LoginGoldenBookCrest() {
  return (
    <svg
      viewBox="0 0 144 68"
      className="w-[116px] h-[54px] drop-shadow-[0_6px_12px_rgba(3,18,48,0.55)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="loginBookGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF7CC" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="loginPageCream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FEF3C7" />
        </linearGradient>
      </defs>
      {/* Left & Right Golden Laurel Wreaths */}
      <path d="M26 54 C12 46, 10 30, 20 18" fill="none" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
      <ellipse cx="14" cy="40" rx="5" ry="2.5" transform="rotate(-38 14 40)" fill="#FDE047" />
      <ellipse cx="13" cy="30" rx="4.8" ry="2.4" transform="rotate(-18 13 30)" fill="#FACC15" />
      <ellipse cx="18" cy="49" rx="4.5" ry="2.3" transform="rotate(-55 18 49)" fill="#F59E0B" />

      <path d="M118 54 C132 46, 134 30, 124 18" fill="none" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
      <ellipse cx="130" cy="40" rx="5" ry="2.5" transform="rotate(38 130 40)" fill="#FDE047" />
      <ellipse cx="131" cy="30" rx="4.8" ry="2.4" transform="rotate(18 131 30)" fill="#FACC15" />
      <ellipse cx="126" cy="49" rx="4.5" ry="2.3" transform="rotate(55 126 49)" fill="#F59E0B" />

      {/* Sunburst glow & star */}
      <ellipse cx="72" cy="36" rx="34" ry="20" fill="#FDE047" opacity="0.28" />
      <polygon
        points="72,4 74.5,10.5 81.5,11 76,15.4 77.6,22 72,18.2 66.4,22 68,15.4 62.5,11 69.5,10.5"
        fill="#FEF08A"
        stroke="#D97706"
        strokeWidth="0.9"
      />
      {/* Open Golden Storybook */}
      <path
        d="M28 55 Q50 46 72 53 Q94 46 116 55 L110 34 Q92 27 72 34 Q52 27 34 34 Z"
        fill="url(#loginBookGold)"
        stroke="#B45309"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M33 50 Q52 42 72 49 Q92 42 111 50 L106 31 Q90 25 72 32 Q54 25 38 31 Z"
        fill="url(#loginPageCream)"
        stroke="#F59E0B"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <line x1="72" y1="32" x2="72" y2="49" stroke="#D97706" strokeWidth="2" />
    </svg>
  );
}

export function LoginPassportView({
  leaderboardData,
  onOpenAdmin,
  onLoginSuccess,
}: LoginPassportViewProps) {
  const defaultSchoolYear = getCurrentSchoolYear();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [mobileSection, setMobileSection] = useState<'passport' | 'top5'>('passport');
  const [heroFailed, setHeroFailed] = useState(false);
  const [castleFailed, setCastleFailed] = useState(false);

  const [fullName, setFullName] = useState('');
  const [citizenId, setCitizenId] = useState('');
  const [className, setClassName] = useState('');
  const [nickname, setNickname] = useState('');
  const [favoriteGenre, setFavoriteGenre] = useState('');
  const [schoolYear, setSchoolYear] = useState(defaultSchoolYear);
  const [gender, setGender] = useState<StudentGender>('male');
  const [genderTouched, setGenderTouched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sampleCitizens = getAllCitizens().slice(0, 4);
  const activeHeroBanner =
    mode === 'register' ? getHeroBannerForGender(gender) : HERO_LIBRARY_IMG;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = registerCitizen({
          fullName,
          citizenId,
          className,
          schoolYear,
          nickname,
          favoriteGenre,
          gender,
        });
        onLoginSuccess(res);
      } else {
        const res = loginCitizen(fullName, citizenId);
        onLoginSuccess(res);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra khi đăng nhập.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickEnter = (citizen: CitizenProfile) => {
    setErrorMsg(null);
    try {
      const res = loginCitizen(citizen.fullName, citizen.citizenId);
      onLoginSuccess(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể mở Hộ chiếu mẫu.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-gradient-to-b from-[#6CC4FA] via-[#98D8FD] to-[#C8EAFF]">
      {/* Royal Blue Top Bar matching Dashboard Sidebar Palette */}
      <header className="sticky top-0 z-30 bg-[#08307E]/95 backdrop-blur-md border-b border-sky-300/25 shadow-[0_6px_22px_rgba(4,22,68,0.28)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#passport-entry"
            className="font-display text-sm sm:text-lg font-extrabold tracking-wide bg-gradient-to-b from-[#FFF7BD] via-[#FFE066] to-[#F59E0B] bg-clip-text text-transparent whitespace-nowrap shrink-0"
          >
            AI Reading Passport - Hộ chiếu sách thông minh
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-sky-100">
            <a
              href="#passport-entry"
              className="hover:text-[#FFE57F] transition-colors whitespace-nowrap shrink-0"
            >
              Mở Hộ chiếu
            </a>
            <a
              href="#top-readers"
              className="hover:text-[#FFE57F] transition-colors whitespace-nowrap shrink-0"
            >
              Top 5 Reader
            </a>
            <a
              href="#journey-stages"
              className="hover:text-[#FFE57F] transition-colors whitespace-nowrap shrink-0"
            >
              4 Chặng &amp; Huy hiệu
            </a>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className="hover:text-[#FFE57F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kích hoạt mới
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <MusicToggleButton variant="header" />
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 min-h-[40px] rounded-full bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] hover:brightness-105 text-[#0B224C] border border-[#FFFCE0] text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_14px_rgba(250,204,21,0.42)] transition-transform hover:scale-[1.03] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Quản trị</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Width Illustrated Storybook Library Hero Banner matching reference mockup */}
      <section className="relative w-full min-h-[215px] sm:min-h-[250px] lg:min-h-[275px] overflow-hidden bg-gradient-to-b from-[#0A47A8] via-[#1262D1] to-[#6CC4FA] flex items-center justify-center">
        {!heroFailed && (
          <img
            src={activeHeroBanner}
            alt="AI Reading Passport - Hộ chiếu sách thông minh"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        )}
        {/* Measured central radial veil so typography pops with crisp legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_48%_90%_at_50%_46%,rgba(8,52,140,0.85)_0%,rgba(12,72,175,0.48)_58%,transparent_92%)] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 inset-x-0 h-10 bg-gradient-to-t from-[#6CC4FA] to-transparent pointer-events-none"
        />

        <div className="relative z-10 px-4 py-6 text-center flex flex-col items-center max-w-2xl">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#FFE57F] shrink-0" aria-hidden="true" />
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-wide text-white leading-none drop-shadow-[0_4px_12px_rgba(4,22,68,0.72)]">
              AI READING PASSPORT
            </h1>
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#FFE57F] shrink-0" aria-hidden="true" />
          </div>

          <div className="mt-2 px-6 sm:px-9 py-1 rounded-full bg-gradient-to-b from-[#FFF3A8] via-[#FACC15] to-[#E59A1A] border-2 border-[#92400E] shadow-[0_6px_16px_rgba(4,22,68,0.4)]">
            <span className="font-display text-xs sm:text-base font-extrabold tracking-[0.08em] text-[#451A03]">
              HỘ CHIẾU SÁCH THÔNG MINH
            </span>
          </div>

          <p className="mt-2.5 text-xs sm:text-sm lg:text-base font-display font-bold text-white drop-shadow-[0_2px_6px_rgba(4,22,68,0.7)]">
            Hành trình đọc sách kỳ thú qua từng trang sách mở
          </p>

          <div className="mt-2 px-5 py-1 rounded-full bg-[#0A3A96]/65 backdrop-blur-xs border border-white/60 text-[11px] sm:text-xs font-display font-extrabold text-[#FFE57F] tracking-widest shadow-sm">
            Explore &nbsp;·&nbsp; Read &nbsp;·&nbsp; Grow
          </div>
        </div>
      </section>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 space-y-6">
        {/* Mobile switch */}
        <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-full bg-[#08307E]/90 border border-white/40 shadow-md">
          <button
            type="button"
            onClick={() => setMobileSection('passport')}
            className={`min-h-[40px] rounded-full text-xs font-display font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
              mobileSection === 'passport'
                ? 'bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] text-[#0B224C]'
                : 'text-white'
            }`}
          >
            Mở Hộ Chiếu
          </button>
          <button
            type="button"
            onClick={() => setMobileSection('top5')}
            className={`min-h-[40px] rounded-full text-xs font-display font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
              mobileSection === 'top5'
                ? 'bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] text-[#0B224C]'
                : 'text-white'
            }`}
          >
            Top 5 Reader FSC
          </button>
        </div>

        {/* Main Frosted Storybook Login Card + Top 5 Reader FSC */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section
            id="passport-entry"
            className={`${mobileSection === 'passport' ? 'block' : 'hidden lg:block'} lg:col-span-8`}
          >
            <div className="h-full rounded-[28px] overflow-hidden border-[3px] border-white/95 shadow-[0_18px_46px_rgba(7,38,99,0.26)] grid grid-cols-1 md:grid-cols-12 bg-white">
              {/* Left Royal Cobalt-Blue Storybook Passport Cover */}
              <div className="md:col-span-5 bg-gradient-to-b from-[#08307E] via-[#0B429D] to-[#06225E] text-white pt-6 pb-0 flex flex-col justify-between relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(147,197,253,0.28),transparent_72%)]"
                />

                <div className="px-6 space-y-4 relative z-10 text-center flex flex-col items-center">
                  <LoginGoldenBookCrest />

                  <div className="space-y-1">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-tight bg-gradient-to-b from-[#FFF7BD] via-[#FFE066] to-[#F59E0B] bg-clip-text text-transparent">
                      AI Reading Passport
                      <br />
                      Hộ chiếu sách thông minh
                    </h2>
                    <p className="font-mono text-[11px] tracking-[0.16em] text-sky-100/90">
                      NĂM HỌC {defaultSchoolYear}
                    </p>
                  </div>

                  <p className="text-xs text-sky-100/90 leading-relaxed max-w-[240px]">
                    Đăng nhập để bay cùng bản đồ 20 cuốn sách, giải mã từ khóa cùng AI, mở khóa 4 huy hiệu chặng và 20 mức Mini Game.
                  </p>
                </div>

                {/* Bottom Magical Open-Book Castle Artwork matching sidebar */}
                <div className="relative mt-4 w-full h-[185px] overflow-hidden pointer-events-none select-none [mask-image:linear-gradient(to_bottom,transparent_0%,black_26%,black_100%)]">
                  {!castleFailed ? (
                    <img
                      src={CASTLE_BOOK_IMG}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setCastleFailed(true)}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#FFE57F]/70">
                      <Trophy className="w-12 h-12" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Crisp White Storybook Login / Register Form */}
              <div className="md:col-span-7 bg-white p-6 sm:p-8 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2D73]">
                      {mode === 'login' ? 'Mở Hộ chiếu của bạn' : 'Kích hoạt Hộ chiếu mới'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      {mode === 'login'
                        ? 'Nhập Họ và tên cùng Mã ID học sinh để cất cánh trên bản đồ đọc sách.'
                        : 'Điền thông tin học sinh để tạo AI Reading Passport - Hộ chiếu sách thông minh.'}
                    </p>
                  </div>

                  {/* Royal Blue + Golden Glossy Segmented Tabs */}
                  <div
                    role="tablist"
                    aria-label="Chọn chế độ đăng nhập hoặc đăng ký"
                    className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-[#0A3586] border border-[#1D4ED8]/40 shadow-inner"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'login'}
                      onClick={() => {
                        setMode('login');
                        setErrorMsg(null);
                      }}
                      className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-display font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                        mode === 'login'
                          ? 'bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] text-[#0B224C] shadow-[0_3px_10px_rgba(250,204,21,0.45)]'
                          : 'text-white/90 hover:text-[#FFE57F]'
                      }`}
                    >
                      Đã có tài khoản
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'register'}
                      onClick={() => {
                        setMode('register');
                        setErrorMsg(null);
                      }}
                      className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-display font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                        mode === 'register'
                          ? 'bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] text-[#0B224C] shadow-[0_3px_10px_rgba(250,204,21,0.45)]'
                          : 'text-white/90 hover:text-[#FFE57F]'
                      }`}
                    >
                      Đăng ký Hộ chiếu mới
                    </button>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 font-semibold flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="fullName"
                          className="block text-xs font-bold text-[#0B2D73] mb-1"
                        >
                          Họ và tên
                        </label>
                        <input
                          id="fullName"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFullName(val);
                            if (mode === 'register' && !genderTouched && val.trim().length >= 3) {
                              setGender(inferGenderFromName(val));
                            }
                          }}
                          placeholder="Ví dụ: Hoàng Phúc Khang"
                          className="w-full rounded-2xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white focus:border-[#2563EB] focus:outline-none px-4 py-2.5 text-sm font-semibold text-[#0B224C] placeholder:text-slate-400 transition-colors"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="citizenId"
                            className="block text-xs font-bold text-[#0B2D73] mb-1"
                          >
                            Mã ID học sinh
                          </label>
                          <input
                            id="citizenId"
                            type="text"
                            required
                            value={citizenId}
                            onChange={(e) => setCitizenId(e.target.value)}
                            placeholder="Ví dụ: FHU20204"
                            className="w-full rounded-2xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white focus:border-[#2563EB] focus:outline-none px-4 py-2.5 font-mono text-sm font-semibold text-[#0B224C] uppercase placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 transition-colors"
                          />
                        </div>

                        {mode === 'register' && (
                          <div>
                            <label
                              htmlFor="className"
                              className="block text-xs font-bold text-[#0B2D73] mb-1"
                            >
                              Lớp học
                            </label>
                            <input
                              id="className"
                              type="text"
                              required
                              value={className}
                              onChange={(e) => setClassName(e.target.value)}
                              placeholder="Ví dụ: 6A5"
                              className="w-full rounded-2xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white focus:border-[#2563EB] focus:outline-none px-4 py-2.5 text-sm font-semibold text-[#0B224C] placeholder:text-slate-400 transition-colors"
                            />
                          </div>
                        )}
                      </div>

                      {mode === 'register' && (
                        <>
                          <div>
                            <span className="block text-xs font-bold text-[#0B2D73] mb-1.5">
                              Giới tính &amp; Ảnh giao diện
                            </span>
                            <div className="grid grid-cols-2 gap-2.5">
                              {(
                                [
                                  {
                                    id: 'male' as const,
                                    label: 'Bạn đọc Nam',
                                    portrait: BOY_READER_PORTRAIT,
                                  },
                                  {
                                    id: 'female' as const,
                                    label: 'Bạn đọc Nữ',
                                    portrait: GIRL_READER_PORTRAIT,
                                  },
                                ] as const
                              ).map((opt) => {
                                const selected = gender === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setGender(opt.id);
                                      setGenderTouched(true);
                                      setHeroFailed(false);
                                    }}
                                    aria-pressed={selected}
                                    className={`flex items-center gap-2.5 p-2 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                      selected
                                        ? opt.id === 'female'
                                          ? 'border-[#DB2777] bg-rose-50/75 shadow-xs'
                                          : 'border-[#2563EB] bg-[#EFF6FF] shadow-xs'
                                        : 'border-[#D4E6FA] bg-[#F8FBFF] hover:bg-white'
                                    }`}
                                  >
                                    <img
                                      src={opt.portrait}
                                      alt={opt.label}
                                      referrerPolicy="no-referrer"
                                      className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                                    />
                                    <span className="min-w-0">
                                      <span className="block text-xs font-display font-extrabold text-[#0B224C]">
                                        {opt.label}
                                      </span>
                                      <span className="block text-[10px] text-slate-600">
                                        {opt.id === 'male' ? 'Giao diện Nam' : 'Giao diện Nữ'}
                                      </span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label
                                htmlFor="nickname"
                                className="block text-xs font-bold text-[#0B2D73] mb-1"
                              >
                                Biệt danh đọc sách
                              </label>
                              <input
                                id="nickname"
                                type="text"
                                required
                                value={nickname}
                                onChange={(e) => setNickname(e.target.value)}
                                placeholder="Ví dụ: Red"
                                className="w-full rounded-2xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white focus:border-[#2563EB] focus:outline-none px-4 py-2.5 text-sm font-semibold text-[#0B224C] placeholder:text-slate-400 transition-colors"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="schoolYear"
                                className="block text-xs font-bold text-[#0B2D73] mb-1"
                              >
                                Năm học
                              </label>
                              <input
                                id="schoolYear"
                                type="text"
                                required
                                value={schoolYear}
                                onChange={(e) => setSchoolYear(e.target.value)}
                                placeholder={defaultSchoolYear}
                                className="w-full rounded-2xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white focus:border-[#2563EB] focus:outline-none px-4 py-2.5 font-mono text-sm font-semibold text-[#0B224C] placeholder:text-slate-400 transition-colors"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="favoriteGenre"
                              className="block text-xs font-bold text-[#0B2D73] mb-1"
                            >
                              Thể loại yêu thích
                            </label>
                            <input
                              id="favoriteGenre"
                              type="text"
                              required
                              value={favoriteGenre}
                              onChange={(e) => setFavoriteGenre(e.target.value)}
                              placeholder="Ví dụ: Truyện tranh, Văn học, Khoa học..."
                              className="w-full rounded-2xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white focus:border-[#2563EB] focus:outline-none px-4 py-2.5 text-sm font-semibold text-[#0B224C] placeholder:text-slate-400 transition-colors"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] hover:brightness-105 text-[#0B224C] border-2 border-[#D97706]/50 font-display font-extrabold text-sm sm:text-[15px] disabled:opacity-60 transition-all shadow-[0_8px_20px_rgba(245,158,11,0.38)] whitespace-nowrap cursor-pointer"
                      >
                        <span>
                          {submitting
                            ? 'Đang mở Hộ chiếu...'
                            : mode === 'register'
                              ? 'Kích hoạt & Vào AI Reading Passport'
                              : 'Vào AI Reading Passport'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                </div>

                {/* 1-click instant demo passport entry */}
                {mode === 'login' && sampleCitizens.length > 0 && (
                  <div className="pt-5 mt-5 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-bold text-[#0B2D73]">
                      Vào nhanh Hộ chiếu mẫu (bấm để mở ngay):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sampleCitizens.map((c) => {
                        const cGender = resolveCitizenGender(c);
                        const cPhoto =
                          c.avatarPhoto && c.avatarPhoto !== DEFAULT_READER_PORTRAIT
                            ? c.avatarPhoto
                            : getDefaultPortraitForGender(cGender);
                        return (
                          <button
                            key={c.citizenId}
                            type="button"
                            onClick={() => handleQuickEnter(c)}
                            className={`pl-1.5 pr-3.5 py-1.5 min-h-[40px] rounded-full border text-xs text-slate-800 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                              cGender === 'female'
                                ? 'border-rose-200 bg-rose-50/80 hover:bg-rose-100/80'
                                : 'border-[#B8D4F6] bg-[#EFF6FF] hover:bg-[#DBEAFE]'
                            }`}
                          >
                            <img
                              src={cPhoto}
                              alt={c.fullName}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover border border-white shadow-xs shrink-0"
                            />
                            <span className="font-bold text-[#0B2D73]">{c.fullName}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                cGender === 'female'
                                  ? 'bg-rose-200/80 text-rose-800'
                                  : 'bg-sky-200/80 text-sky-900'
                              }`}
                            >
                              {cGender === 'female' ? 'Nữ' : 'Nam'}
                            </span>
                            <span className="font-mono text-[11px] text-[#1D4ED8] font-bold">
                              {c.citizenId}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <aside
            id="top-readers"
            className={`${mobileSection === 'top5' ? 'flex' : 'hidden lg:flex'} lg:col-span-4 flex-col`}
          >
            <LeaderboardCard data={leaderboardData} onOpenAdmin={onOpenAdmin} />
          </aside>
        </div>

        {/* 4 Stages & Collectible Badges Strip (Clean Chặng 1–4 without removed subtitle names) */}
        <section
          id="journey-stages"
          className="bg-white/95 rounded-[28px] border-[3px] border-white/95 shadow-[0_14px_36px_rgba(7,38,99,0.18)] p-6 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2D73]">
                4 Chặng Hành Trình &amp; Bộ Huy Hiệu Vàng
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Mỗi cuốn sách hoàn thành sẽ đưa máy bay tiến sang ô số mới trên Reading Map và mở khóa huy hiệu khi hết chặng.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#0B2D73] shrink-0 font-bold">
              <span className="inline-flex items-center gap-1.5">
                <BookOpenCheck className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                Giải mã 4 mảnh ghép AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                5 mức Mini Game / chặng
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
            {STAGE_BADGES.map((badge, idx) => {
              const thresholds = [50, 60, 70, 75];
              return (
                <div
                  key={badge.stage}
                  className="rounded-2xl border border-[#DCEBFA] bg-gradient-to-b from-[#F8FBFF] to-white p-4 flex flex-col items-center text-center gap-2.5"
                >
                  <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-b from-[#FFF3A8] via-[#FACC15] to-[#D97706] shadow-md">
                    <img
                      src={badge.imageUrl}
                      alt={badge.badgeTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-extrabold text-[#0B2D73]">
                      {badge.stageLabel}
                    </h3>
                    <p className="font-mono text-[11px] font-bold text-[#1D4ED8] tabular-nums">
                      {badge.rangeLabel} · Ngưỡng {thresholds[idx]}%
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{badge.motto}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sunlit rolling green meadow horizon matching Dashboard Home */}
      <div
        aria-hidden="true"
        className="pointer-events-none mt-auto relative z-10 w-full h-14 sm:h-16 overflow-hidden -mt-4"
      >
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full block">
          <defs>
            <linearGradient id="loginMeadowBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#84CC16" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
            <linearGradient id="loginMeadowFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A3E635" />
              <stop offset="55%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
          </defs>
          <path
            d="M0,78 C240,18 460,26 720,70 C980,114 1210,16 1440,56 L1440,120 L0,120 Z"
            fill="url(#loginMeadowBack)"
            opacity="0.88"
          />
          <path
            d="M0,96 C280,52 540,110 860,72 C1120,42 1280,68 1440,48 L1440,120 L0,120 Z"
            fill="url(#loginMeadowFront)"
          />
        </svg>
      </div>
    </div>
  );
}
