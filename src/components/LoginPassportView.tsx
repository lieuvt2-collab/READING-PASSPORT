import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, BookOpenCheck, Compass, Sparkles } from 'lucide-react';
import type { BookRecord, CitizenProfile, CitizenStats, LeaderboardData } from '../types/passport';
import {
  getAllCitizens,
  getCurrentSchoolYear,
  loginCitizen,
  registerCitizen,
} from '../data/passportStore';
import { LeaderboardCard } from './LeaderboardCard';

const SKY_BACKDROP_IMG = '/src/assets/images/sky_canopy_backdrop_1796869421279.jpg';
const PASSPORT_COVER_IMG = '/src/assets/images/passport_emblem_cover_1796868598327.jpg';

interface LoginPassportViewProps {
  leaderboardData: LeaderboardData;
  onOpenAdmin: () => void;
  onLoginSuccess: (payload: {
    citizen: CitizenProfile;
    stats: CitizenStats;
    books: BookRecord[];
  }) => void;
}

export function LoginPassportView({
  leaderboardData,
  onOpenAdmin,
  onLoginSuccess,
}: LoginPassportViewProps) {
  const defaultSchoolYear = getCurrentSchoolYear();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [mobileSection, setMobileSection] = useState<'passport' | 'top5'>('passport');
  const [coverFailed, setCoverFailed] = useState(false);
  const [skyFailed, setSkyFailed] = useState(false);

  const [fullName, setFullName] = useState('');
  const [citizenId, setCitizenId] = useState('');
  const [className, setClassName] = useState('');
  const [nickname, setNickname] = useState('');
  const [favoriteGenre, setFavoriteGenre] = useState('');
  const [schoolYear, setSchoolYear] = useState(defaultSchoolYear);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sampleCitizens = getAllCitizens().slice(0, 3);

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
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-[#D9EEFD]">
      {/* Matching Sunny Sky & Sunlit Leaves Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {!skyFailed && (
          <img
            src={SKY_BACKDROP_IMG}
            alt="Nền trời xanh mây trắng Hộ Chiếu Đọc Sách"
            referrerPolicy="no-referrer"
            onError={() => setSkyFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/25 to-[#E8F4FD]/80" />
      </div>

      {/* Top Bar Contract: 3 zones strictly */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-sm border-b border-[#D5E7FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#passport-entry"
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#143772] whitespace-nowrap shrink-0"
          >
            Hộ Chiếu Đọc Sách
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
            <a
              href="#passport-entry"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Mở Hộ chiếu
            </a>
            <a
              href="#top-readers"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              Top 5 Reader
            </a>
            <a
              href="#journey-stages"
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              4 Chặng Đọc
            </a>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className="hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kích hoạt mới
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 min-h-[40px] rounded-full bg-gradient-to-r from-[#2563EB] to-[#174099] text-white text-xs sm:text-sm font-bold hover:from-[#1D4ED8] hover:to-[#12347E] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Quản trị
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Mobile switch */}
        <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/90 border border-[#CFE2FA]">
          <button
            type="button"
            onClick={() => setMobileSection('passport')}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mobileSection === 'passport' ? 'bg-[#1D4ED8] text-white' : 'text-slate-700'
            }`}
          >
            Hộ Chiếu Đọc Sách
          </button>
          <button
            type="button"
            onClick={() => setMobileSection('top5')}
            className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mobileSection === 'top5' ? 'bg-[#1D4ED8] text-white' : 'text-slate-700'
            }`}
          >
            Top 5 Reader FSC
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <section
            id="passport-entry"
            className={`${mobileSection === 'passport' ? 'block' : 'hidden lg:block'} lg:col-span-8`}
          >
            <div className="h-full rounded-[24px] overflow-hidden border border-white shadow-[0_12px_36px_rgba(18,58,128,0.14)] grid grid-cols-1 md:grid-cols-12">
              {/* Left Cover Page */}
              <div className="md:col-span-5 bg-gradient-to-b from-[#1A478E] via-[#133875] to-[#0D2554] text-white p-6 sm:p-7 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="font-mono text-xs tracking-wider text-[#FDE047]">
                      READING PASSPORT · FPT SCHOOLS
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight text-white">
                      Hộ Chiếu Công Dân Đọc Sách
                    </h1>
                  </div>

                  <div className="rounded-2xl overflow-hidden border-2 border-[#FACC15]/45 bg-[#0F2050] aspect-square max-w-[210px] mx-auto shadow-lg">
                    {!coverFailed ? (
                      <img
                        src={PASSPORT_COVER_IMG}
                        alt="Biểu trưng Hộ Chiếu Đọc Sách dập nhũ vàng trên nền xanh hải quân"
                        referrerPolicy="no-referrer"
                        onError={() => setCoverFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#FDE047]">
                        <Compass className="w-12 h-12 mb-2" aria-hidden="true" />
                        <span className="font-display text-sm font-bold">Hộ Chiếu Đọc Sách</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-white/15 space-y-2 text-xs text-blue-100 leading-relaxed">
                  <p>
                    Khám phá Bản Đồ Đọc Sách 4 chặng (20 cuốn), check-in cảm xúc và nhận dấu xác nhận đọc hiểu cùng AI.
                  </p>
                  <p className="font-mono text-[11px] text-[#FDE047]">
                    Năm học {defaultSchoolYear} · Explore · Read · Grow
                  </p>
                </div>
              </div>

              {/* Right Form Page */}
              <div className="md:col-span-7 bg-white/98 p-6 sm:p-8 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#143772]">
                      {mode === 'login' ? 'Mở Hộ chiếu của bạn' : 'Kích hoạt Hộ chiếu mới'}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {mode === 'login'
                        ? 'Nhập Họ và tên cùng ID học sinh để mở bản đồ hành trình đọc sách.'
                        : 'Điền thông tin học sinh để cấp sổ Hộ Chiếu Đọc Sách cá nhân.'}
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Chọn chế độ đăng nhập hoặc đăng ký"
                    className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EEF5FF] border border-[#D4E6FA]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'login'}
                      onClick={() => {
                        setMode('login');
                        setErrorMsg(null);
                      }}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        mode === 'login'
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'text-slate-700 hover:text-[#1D4ED8]'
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
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        mode === 'register'
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'text-slate-700 hover:text-[#1D4ED8]'
                      }`}
                    >
                      Đăng ký Hộ chiếu mới
                    </button>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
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
                          className="block text-xs font-bold text-slate-800"
                        >
                          Họ và tên
                        </label>
                        <input
                          id="fullName"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ví dụ: Hoàng Phúc Khang"
                          className="passport-dotted-input w-full py-2 text-sm font-semibold text-[#143772] placeholder:text-slate-400"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="citizenId"
                            className="block text-xs font-bold text-slate-800"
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
                            className="passport-dotted-input w-full py-2 font-mono text-sm font-semibold text-[#143772] uppercase placeholder:normal-case placeholder:font-sans placeholder:text-slate-400"
                          />
                        </div>

                        {mode === 'register' && (
                          <div>
                            <label
                              htmlFor="className"
                              className="block text-xs font-bold text-slate-800"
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
                              className="passport-dotted-input w-full py-2 text-sm font-semibold text-[#143772] placeholder:text-slate-400"
                            />
                          </div>
                        )}
                      </div>

                      {mode === 'register' && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label
                                htmlFor="nickname"
                                className="block text-xs font-bold text-slate-800"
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
                                className="passport-dotted-input w-full py-2 text-sm font-semibold text-[#143772] placeholder:text-slate-400"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="schoolYear"
                                className="block text-xs font-bold text-slate-800"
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
                                className="passport-dotted-input w-full py-2 font-mono text-sm font-semibold text-[#143772] placeholder:text-slate-400"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="favoriteGenre"
                              className="block text-xs font-bold text-slate-800"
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
                              className="passport-dotted-input w-full py-2 text-sm font-semibold text-[#143772] placeholder:text-slate-400"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#174099] text-white font-bold text-sm hover:from-[#1D4ED8] hover:to-[#12347E] disabled:opacity-60 transition-all shadow-sm whitespace-nowrap cursor-pointer"
                      >
                        <span>
                          {submitting
                            ? 'Đang kiểm tra...'
                            : mode === 'register'
                              ? 'Kích hoạt & Vào Hộ chiếu'
                              : 'Vào Hộ chiếu'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                </div>

                {/* 1-click instant demo passport entry */}
                {mode === 'login' && sampleCitizens.length > 0 && (
                  <div className="pt-5 mt-5 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-600">
                      Vào nhanh Hộ chiếu mẫu (bấm để mở ngay):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sampleCitizens.map((c) => (
                        <button
                          key={c.citizenId}
                          type="button"
                          onClick={() => handleQuickEnter(c)}
                          className="px-3.5 py-2 min-h-[38px] rounded-full border border-[#CFE2FA] bg-[#F5FAFF] hover:bg-[#E4F0FF] text-xs text-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span className="font-bold text-[#143772]">{c.fullName}</span>
                          <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono text-[11px] text-[#1D4ED8] font-semibold">
                            {c.citizenId}
                          </span>
                        </button>
                      ))}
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

        {/* 4 Stages Strip matching Image 2's 4 Islands */}
        <section
          id="journey-stages"
          className="bg-white/95 rounded-[24px] border border-white shadow-[0_8px_24px_rgba(18,58,128,0.08)] p-6 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#143772]">
                4 Chặng trên Bản Đồ Đọc Sách — Reading Map
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Mỗi cuốn sách vượt qua bài giải đố AI sẽ mở khóa một điểm dừng mới và đưa máy bay tiến gần hơn đến Cúp Finish.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <BookOpenCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                Kiểm tra 4 mảnh ghép AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                Vượt 20 cuốn tặng ★ vàng
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-5">
            {[
              {
                index: '01',
                title: 'Chặng 1 · Khám phá thế giới',
                meta: 'Cuốn 1–5 · Ngưỡng đạt 50%',
                desc: 'Khởi hành cùng quả địa cầu tri thức, làm quen với thói quen check-in cảm xúc và lưu trích dẫn hay.',
              },
              {
                index: '02',
                title: 'Chặng 2 · Vươn tới tri thức',
                meta: 'Cuốn 6–10 · Ngưỡng đạt 60%',
                desc: 'Mở rộng tủ sách từ văn học đến khoa học, rèn kỹ năng nắm bắt chi tiết nhân vật và cốt truyện.',
              },
              {
                index: '03',
                title: 'Chặng 3 · Lan tỏa cảm hứng',
                meta: 'Cuốn 11–15 · Ngưỡng đạt 70%',
                desc: 'Đào sâu thông điệp nhân văn của từng tác phẩm, giải mã từ khóa ẩn và chia sẻ góc nhìn riêng.',
              },
              {
                index: '04',
                title: 'Chặng 4 · Chinh phục ước mơ',
                meta: 'Cuốn 16–20+ · Ngưỡng đạt 75%',
                desc: 'Tiến vào lâu đài ước mơ, cán đích Cúp Finish và tích lũy thêm sao vàng thưởng cho mỗi cuốn vượt mốc.',
              },
            ].map((item) => (
              <div key={item.index} className="space-y-1.5">
                <p className="font-mono text-xs font-bold text-[#D97706]">{item.index}.</p>
                <h3 className="font-display text-base font-bold text-[#143772]">{item.title}</h3>
                <p className="font-mono text-xs text-slate-500">{item.meta}</p>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
