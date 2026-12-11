import { useCallback, useEffect, useState } from 'react';
import type {
  AvatarStampId,
  BookRecord,
  CheckInDraft,
  CitizenProfile,
  CitizenStats,
  GeneratedPuzzle,
  LeaderboardData,
  LibraryLinks,
  RecommendedBook,
  StudentGender,
} from './types/passport';
import {
  computeLeaderboard,
  computeTopRecommendedBooks,
  getCitizenBundle,
  getLibraryLinks,
  recordConfirmedBook,
  saveSessionCitizenId,
  updateCitizenAvatar,
  updateCitizenProfile,
} from './data/passportStore';
import { LoginPassportView } from './components/LoginPassportView';
import { DashboardView } from './components/DashboardView';
import { QuizPuzzleView } from './components/QuizPuzzleView';
import { AdminModal } from './components/AdminModal';
import { STAGE_BADGES, type StageBadgeDefinition } from './components/AchievementsView';
import { MusicToggleButton } from './components/MusicToggleButton';
import { ambientMusic } from './utils/ambientMusic';

type ActiveScreen = 'login' | 'dashboard' | 'quiz';

export default function App() {
  const [screen, setScreen] = useState<ActiveScreen>('login');
  const [citizen, setCitizen] = useState<CitizenProfile | null>(null);
  const [stats, setStats] = useState<CitizenStats | null>(null);
  const [books, setBooks] = useState<BookRecord[]>([]);

  const [leaderboardData, setLeaderboardData] = useState<LeaderboardData>(() =>
    computeLeaderboard()
  );
  const [recommendedBooks, setRecommendedBooks] = useState<RecommendedBook[]>(
    () => computeTopRecommendedBooks(10).books
  );
  const [communityCount, setCommunityCount] = useState<number>(
    () => computeTopRecommendedBooks(10).communityCount
  );
  const [libraryLinks, setLibraryLinks] = useState<LibraryLinks>(() => getLibraryLinks());

  // AI Quiz Session State
  const [startingQuiz, setStartingQuiz] = useState(false);
  const [startQuizError, setStartQuizError] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<CheckInDraft | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<GeneratedPuzzle | null>(null);

  // Admin & Inspect State
  const [adminOpen, setAdminOpen] = useState(false);
  const [inspectedBundle, setInspectedBundle] = useState<{
    citizen: CitizenProfile;
    stats: CitizenStats;
    books: BookRecord[];
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [newlyUnlockedBadge, setNewlyUnlockedBadge] = useState<StageBadgeDefinition | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 4500);
  }, []);

  const refreshGlobalAggregates = useCallback(() => {
    setLeaderboardData(computeLeaderboard());
    const rec = computeTopRecommendedBooks(10);
    setRecommendedBooks(rec.books);
    setCommunityCount(rec.communityCount);
  }, []);

  const refreshActiveCitizen = useCallback(
    (id?: string) => {
      const targetId = id ?? citizen?.citizenId;
      if (!targetId) return;
      const bundle = getCitizenBundle(targetId);
      if (bundle) {
        setCitizen(bundle.citizen);
        setStats(bundle.stats);
        setBooks(bundle.books);
      }
      refreshGlobalAggregates();
    },
    [citizen?.citizenId, refreshGlobalAggregates]
  );

  // Always open on the Login page first and start gentle reading ambiance
  useEffect(() => {
    refreshGlobalAggregates();
    ambientMusic.initAutoplay();
  }, [refreshGlobalAggregates]);

  const handleLoginSuccess = (payload: {
    citizen: CitizenProfile;
    stats: CitizenStats;
    books: BookRecord[];
  }) => {
    setInspectedBundle(null);
    setCitizen(payload.citizen);
    setStats(payload.stats);
    setBooks(payload.books);
    setScreen('dashboard');
    refreshGlobalAggregates();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    saveSessionCitizenId(null);
    setInspectedBundle(null);
    setCitizen(null);
    setStats(null);
    setBooks([]);
    setActiveDraft(null);
    setActivePuzzle(null);
    setScreen('login');
    refreshGlobalAggregates();
  };

  const handleStartQuiz = async (draft: CheckInDraft) => {
    if (!citizen || !stats) return;
    setStartingQuiz(true);
    setStartQuizError(null);

    const cacheKey = draft.title.toLowerCase().normalize('NFC').replace(/\s+/g, ' ').trim();
    const CACHE_STORAGE_KEY = 'hcds_book_quiz_cache_v2';

    try {
      // 1. Instant 0s client cache check
      try {
        const rawCache = window.localStorage.getItem(CACHE_STORAGE_KEY);
        if (rawCache) {
          const parsedCache = JSON.parse(rawCache) as Record<string, GeneratedPuzzle>;
          const hit = parsedCache[cacheKey];
          if (hit && Array.isArray(hit.pieces) && hit.pieces.length === 4 && hit.secretKeyword) {
            setActiveDraft(draft);
            setActivePuzzle({ ...hit, cached: true });
            setScreen('quiz');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setStartingQuiz(false);
            return;
          }
        }
      } catch {
        // Ignore storage read errors
      }

      // 2. Fetch from server with 7.5s AbortController timeout guard
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 7500);
      let res: Response;
      try {
        res = await fetch('/api/puzzles/ai-generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            title: draft.title,
            author: draft.author,
            stage: stats.stage.stage,
            difficultyName: stats.stage.difficultyName,
            studentReflection: draft.reflection,
          }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || 'Hệ thống AI chưa thể tạo bộ câu hỏi cho cuốn sách này. Vui lòng thử lại!'
        );
      }

      const puzzlePayload = data as GeneratedPuzzle;

      // Save non-fallback AI puzzle to local cache for instant repeat plays
      if (!puzzlePayload.fallbackUsed) {
        try {
          const rawCache = window.localStorage.getItem(CACHE_STORAGE_KEY);
          const map: Record<string, GeneratedPuzzle> = rawCache ? JSON.parse(rawCache) : {};
          map[cacheKey] = puzzlePayload;
          window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(map));
        } catch {
          // Ignore storage quota errors
        }
      }

      setActiveDraft(draft);
      setActivePuzzle(puzzlePayload);
      setScreen('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // Client-side instant fallback if network exceeds 7.5s
        const safeAuthor =
          draft.author && draft.author !== 'Đang cập nhật' ? draft.author : 'tác giả cuốn sách';
        const instantFallback: GeneratedPuzzle = {
          bookThemeTag: 'Khám phá tri thức',
          secretKeyword: 'TRI THỨC',
          keywordHint: 'Kho báu quý giá nhất mà mỗi trang sách mở ra cho người đọc ham học hỏi.',
          keywordExplanation: `Mỗi trang sách trong "${draft.title}" đều bồi đắp thêm tri thức, cảm xúc đẹp và góc nhìn mới cho người đọc.`,
          illustrationEmoji: '📖✨🧭',
          illustrationCaption: `Ánh sáng tri thức tỏa ra từ những trang sách "${draft.title}".`,
          fallbackUsed: true,
          pieces: [
            {
              id: 1,
              pieceTitle: 'Tác phẩm & Tác giả',
              question: `Cuốn sách "${draft.title}" do ai sáng tác hoặc biên soạn?`,
              options: [
                safeAuthor,
                'Một nhà thám hiểm cổ đại không rõ tên',
                'Tập bản đồ địa lý không lời',
                'Sách bài tập công thức toán cao cấp',
              ],
              correctIndex: 0,
              explanation: `Ghi nhớ tác giả (${safeAuthor}) giúp em trân trọng công sức sáng tạo của người viết.`,
            },
            {
              id: 2,
              pieceTitle: 'Cách đọc sâu',
              question: `Khi đọc "${draft.title}", điều gì giúp em hiểu rõ nhất thông điệp của cuốn sách?`,
              options: [
                'Theo dõi hành động, cảm xúc nhân vật và suy ngẫm ý nghĩa bài học',
                'Chỉ xem qua bìa sách trong vài giây',
                'Bỏ qua toàn bộ nội dung chính',
                'Đọc lướt thật nhanh không cần nhớ chi tiết',
              ],
              correctIndex: 0,
              explanation: 'Đọc chậm và suy ngẫm giúp nội dung sách đọng lại lâu bền.',
            },
            {
              id: 3,
              pieceTitle: 'Cảm nhận đọc sách',
              question: `Vì sao ghi lại cảm nhận sau khi đọc "${draft.title}" lại quan trọng?`,
              options: [
                'Giúp lưu giữ cảm xúc chân thực và chia sẻ cảm hứng tới bạn bè',
                'Chỉ để điền cho đủ chữ',
                'Để quên nhanh câu chuyện vừa đọc',
                'Vì sách đọc xong không cần nhớ lại',
              ],
              correctIndex: 0,
              explanation: 'Viết cảm nhận biến tri thức trong sách thành trải nghiệm của riêng em.',
            },
            {
              id: 4,
              pieceTitle: 'Lan tỏa niềm vui đọc',
              question: `Sau khi đọc xong "${draft.title}", hành động nào giúp lan tỏa văn hóa đọc?`,
              options: [
                'Chia sẻ câu chuyện hay và bài học ý nghĩa với bạn bè, thầy cô',
                'Cất kín sách và không nhắc tới nữa',
                'Không chia sẻ điều hay cho bất kỳ ai',
                'Chỉ nhìn tranh mà bỏ qua phần chữ',
              ],
              correctIndex: 0,
              explanation: 'Niềm vui đọc sách nhân đôi khi ta cùng kể lại điều hay với mọi người.',
            },
          ],
        };
        setActiveDraft(draft);
        setActivePuzzle(instantFallback);
        setScreen('quiz');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setStartQuizError(
          err instanceof Error
            ? err.message
            : 'Không thể kết nối máy chủ AI lúc này. Em vui lòng thử lại sau vài giây nhé!'
        );
      }
    } finally {
      setStartingQuiz(false);
    }
  };

  const handleAutoRecordVictory = useCallback(
    (result: {
      scorePercent: number;
      keywordSolved: boolean;
      feedbackTitle: string;
      encouragement: string;
      stampTitle: string;
    }) => {
      if (!citizen || !activeDraft) return;
      const prevCount = stats?.totalBooks ?? books.length;
      recordConfirmedBook(citizen.citizenId, activeDraft, result);
      const nextCount = prevCount + 1;
      const unlockedStage = STAGE_BADGES.find((b) => b.targetBooks === nextCount);
      if (unlockedStage) {
        setNewlyUnlockedBadge(unlockedStage);
      }
      refreshActiveCitizen(citizen.citizenId);
    },
    [citizen, activeDraft, stats, books.length, refreshActiveCitizen]
  );

  const handleUpdateOwnProfile = (patch: {
    fullName?: string;
    className: string;
    schoolYear: string;
    nickname: string;
    favoriteGenre: string;
    gender?: StudentGender;
  }) => {
    if (!citizen) return;
    const updated = updateCitizenProfile(citizen.citizenId, patch);
    setCitizen(updated.citizen);
    setStats(updated.stats);
    setBooks(updated.books);
    refreshGlobalAggregates();
    showToast('Đã cập nhật thông tin AI Reading Passport - Hộ chiếu sách thông minh thành công!');
  };

  const handleUpdateOwnAvatar = (payload: {
    avatarStamp: AvatarStampId;
    avatarPhoto: string | null;
  }) => {
    if (!citizen) return;
    const updated = updateCitizenAvatar(citizen.citizenId, payload);
    setCitizen(updated.citizen);
    setStats(updated.stats);
    setBooks(updated.books);
    refreshGlobalAggregates();
    showToast('Đã cập nhật ảnh đại diện Hộ chiếu thành công!');
  };

  const handleInspectCitizen = (citizenId: string) => {
    const bundle = getCitizenBundle(citizenId);
    if (!bundle) return;
    setInspectedBundle(bundle);
    setAdminOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateInspectedProfile = (patch: {
    fullName?: string;
    className: string;
    schoolYear: string;
    nickname: string;
    favoriteGenre: string;
    gender?: StudentGender;
  }) => {
    if (!inspectedBundle) return;
    const updated = updateCitizenProfile(inspectedBundle.citizen.citizenId, patch);
    setInspectedBundle(updated);
    if (citizen?.citizenId === updated.citizen.citizenId) {
      setCitizen(updated.citizen);
      setStats(updated.stats);
      setBooks(updated.books);
    }
    refreshGlobalAggregates();
    showToast('Đã đồng bộ thông tin học sinh trên toàn hệ thống!');
  };

  const handleUpdateInspectedAvatar = (payload: {
    avatarStamp: AvatarStampId;
    avatarPhoto: string | null;
  }) => {
    if (!inspectedBundle) return;
    const updated = updateCitizenAvatar(inspectedBundle.citizen.citizenId, payload);
    setInspectedBundle(updated);
    if (citizen?.citizenId === updated.citizen.citizenId) {
      setCitizen(updated.citizen);
      setStats(updated.stats);
      setBooks(updated.books);
    }
    refreshGlobalAggregates();
    showToast('Đã cập nhật ảnh đại diện Hộ chiếu cho học sinh!');
  };

  const handleAdminDataUpdated = () => {
    refreshGlobalAggregates();
    if (citizen) {
      const stillExists = getCitizenBundle(citizen.citizenId);
      if (!stillExists) {
        handleLogout();
      } else {
        setCitizen(stillExists.citizen);
        setStats(stillExists.stats);
        setBooks(stillExists.books);
      }
    }
  };

  return (
    <>
      {inspectedBundle ? (
        <DashboardView
          citizen={inspectedBundle.citizen}
          stats={inspectedBundle.stats}
          books={inspectedBundle.books}
          leaderboardData={leaderboardData}
          recommendedBooks={recommendedBooks}
          communityBookCount={communityCount}
          libraryLinks={libraryLinks}
          isAdminInspect
          startingQuiz={false}
          startError={null}
          toastMessage={toastMessage}
          onStartQuiz={async () => {}}
          onUpdateProfile={handleUpdateInspectedProfile}
          onUpdateAvatar={handleUpdateInspectedAvatar}
          onBackToAdmin={() => {
            setInspectedBundle(null);
            setAdminOpen(true);
          }}
          onLogout={() => {
            setInspectedBundle(null);
            setAdminOpen(true);
          }}
        />
      ) : (
        <>
          {screen === 'login' && (
            <LoginPassportView
              leaderboardData={leaderboardData}
              onOpenAdmin={() => setAdminOpen(true)}
              onLoginSuccess={handleLoginSuccess}
            />
          )}

          {screen === 'dashboard' && citizen && stats && (
            <DashboardView
              citizen={citizen}
              stats={stats}
              books={books}
              leaderboardData={leaderboardData}
              recommendedBooks={recommendedBooks}
              communityBookCount={communityCount}
              libraryLinks={libraryLinks}
              startingQuiz={startingQuiz}
              startError={startQuizError}
              toastMessage={toastMessage}
              onStartQuiz={handleStartQuiz}
              onUpdateProfile={handleUpdateOwnProfile}
              onUpdateAvatar={handleUpdateOwnAvatar}
              onLogout={handleLogout}
            />
          )}

          {screen === 'quiz' && citizen && stats && activeDraft && activePuzzle && (
            <QuizPuzzleView
              citizen={citizen}
              stage={stats.stage}
              draft={activeDraft}
              puzzle={activePuzzle}
              onAutoRecordVictory={handleAutoRecordVictory}
              onCancelToDashboard={(msg) => {
                setActiveDraft(null);
                setActivePuzzle(null);
                setScreen('dashboard');
                if (msg) showToast(msg);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </>
      )}

      <AdminModal
        open={adminOpen}
        libraryLinks={libraryLinks}
        onClose={() => setAdminOpen(false)}
        onInspectCitizen={handleInspectCitizen}
        onDataUpdated={handleAdminDataUpdated}
        onLibraryLinksUpdated={(links) => {
          setLibraryLinks(links);
          showToast('Đã cập nhật đường dẫn Thư viện số thành công!');
        }}
      />

      {/* Celebratory Stage Badge Unlock Modal after completing book #5, #10, #15, or #20 */}
      {screen === 'dashboard' && newlyUnlockedBadge && citizen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chúc mừng mở khóa ${newlyUnlockedBadge.badgeTitle}`}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setNewlyUnlockedBadge(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-gradient-to-b from-[#08307E] via-[#0B3E9E] to-[#06225E] p-2 shadow-2xl"
          >
            <div className="rounded-[22px] bg-[#FFFDF6] border-2 border-[#FACC15] p-6 text-center space-y-4">
              <p className="font-mono text-xs font-bold tracking-[0.16em] text-[#B45309]">
                CHÚC MỪNG HOÀN THÀNH {newlyUnlockedBadge.stageLabel.toUpperCase()}
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#0B2D73] leading-tight">
                Mở Khóa {newlyUnlockedBadge.badgeTitle}!
              </h2>

              <div className="flex justify-center py-1">
                <div className="w-40 h-40 rounded-full p-2 bg-gradient-to-b from-[#FFF3A8] via-[#FACC15] to-[#D97706] shadow-[0_12px_36px_rgba(245,158,11,0.55)]">
                  <img
                    src={newlyUnlockedBadge.imageUrl}
                    alt={newlyUnlockedBadge.badgeTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <p className="font-display text-base font-extrabold text-[#B45309]">
                  Danh hiệu: {newlyUnlockedBadge.honorRank}
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Chúc mừng <strong className="text-[#0B224C]">{citizen.fullName}</strong> đã hoàn thành mốc{' '}
                  <strong>{newlyUnlockedBadge.targetBooks} cuốn sách</strong>! Huy hiệu mới đã được lưu vào mục{' '}
                  <strong>Thành tích &amp; Huy hiệu</strong> kèm Giấy chứng nhận tải về.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setNewlyUnlockedBadge(null)}
                className="w-full py-2.5 min-h-[44px] rounded-full bg-gradient-to-b from-[#FFE985] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#2B1700] border border-[#D97706] shadow-md font-display text-sm font-extrabold cursor-pointer"
              >
                Nhận Huy Hiệu Ngay!
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Music toggle lives in the Login header and directly beneath the Reading Map on Dashboard; keep floating toggle on Quiz screen */}
      {!inspectedBundle && screen === 'quiz' && <MusicToggleButton variant="floating" />}
    </>
  );
}
