import { useCallback, useEffect, useState } from 'react';
import type {
  AiEvaluationResult,
  AvatarStampId,
  BookRecord,
  CheckInDraft,
  CitizenProfile,
  CitizenStats,
  GeneratedPuzzle,
  LeaderboardData,
  LibraryLinks,
  RecommendedBook,
} from './types/passport';
import {
  computeLeaderboard,
  computeTopRecommendedBooks,
  getCitizenBundle,
  getLibraryLinks,
  getSavedSessionCitizenId,
  recordConfirmedBook,
  saveSessionCitizenId,
  updateCitizenAvatar,
  updateCitizenProfile,
} from './data/passportStore';
import { LoginPassportView } from './components/LoginPassportView';
import { DashboardView } from './components/DashboardView';
import { QuizPuzzleView } from './components/QuizPuzzleView';
import { AdminModal } from './components/AdminModal';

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

  // Restore saved session on mount (or open default demo passport on first visit)
  useEffect(() => {
    const savedId = getSavedSessionCitizenId();
    const targetId = savedId ?? 'FHU20204';
    const bundle = getCitizenBundle(targetId);
    if (bundle) {
      setCitizen(bundle.citizen);
      setStats(bundle.stats);
      setBooks(bundle.books);
      setScreen('dashboard');
    } else if (savedId) {
      saveSessionCitizenId(null);
    }
    refreshGlobalAggregates();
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
    try {
      const res = await fetch('/api/puzzles/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draft.title,
          author: draft.author,
          stage: stats.stage.stage,
          difficultyName: stats.stage.difficultyName,
          studentReflection: draft.reflection,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || 'Hệ thống AI chưa thể tạo bộ câu hỏi cho cuốn sách này. Vui lòng thử lại!'
        );
      }
      setActiveDraft(draft);
      setActivePuzzle(data as GeneratedPuzzle);
      setScreen('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setStartQuizError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối máy chủ AI lúc này. Em vui lòng thử lại sau vài giây nhé!'
      );
    } finally {
      setStartingQuiz(false);
    }
  };

  const handleSavePassedBook = (evaluation: AiEvaluationResult, keywordSolved: boolean) => {
    if (!citizen || !activeDraft) return;
    recordConfirmedBook(citizen.citizenId, activeDraft, {
      scorePercent: evaluation.scorePercent,
      keywordSolved,
      feedbackTitle: evaluation.feedbackTitle,
      encouragement: evaluation.encouragement,
      stampTitle: evaluation.stampTitle,
    });
    refreshActiveCitizen(citizen.citizenId);
    setActiveDraft(null);
    setActivePuzzle(null);
    setScreen('dashboard');
    showToast(`Đã đóng dấu xác nhận cuốn "${activeDraft.title}" vào Hộ chiếu đọc sách!`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateOwnProfile = (patch: {
    fullName?: string;
    className: string;
    schoolYear: string;
    nickname: string;
    favoriteGenre: string;
  }) => {
    if (!citizen) return;
    const updated = updateCitizenProfile(citizen.citizenId, patch);
    setCitizen(updated.citizen);
    setStats(updated.stats);
    setBooks(updated.books);
    refreshGlobalAggregates();
    showToast('Đã cập nhật thông tin Hộ chiếu đọc sách thành công!');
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
              onSavePassedBook={handleSavePassedBook}
              onCancelToDashboard={() => {
                setActiveDraft(null);
                setActivePuzzle(null);
                setScreen('dashboard');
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
    </>
  );
}
