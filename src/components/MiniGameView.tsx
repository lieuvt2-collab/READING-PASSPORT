import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Gamepad2,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { CitizenProfile, CitizenStats } from '../types/passport';

const MINIGAME_HERO_IMG = '/src/assets/images/minigame_island_hero_1796890661485.jpg';
const MEMORY_COVER_IMG = '/src/assets/images/minigame_memory_art_1796891675167.jpg';
const CLUE_COVER_IMG = '/src/assets/images/minigame_clue_art_1796891674848.jpg';
const TREASURE_COVER_IMG = '/src/assets/images/minigame_treasure_art_1796891678504.jpg';

interface MiniGameViewProps {
  citizen: CitizenProfile;
  stats: CitizenStats;
  isAdminInspect?: boolean;
  onGoToCheckIn: (bookNum?: number) => void;
}

type MiniGameId = 'memory' | 'clues' | 'treasure';
type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

interface LevelConfig {
  level: DifficultyLevel;
  title: string;
  subtitle: string;
  memoryPairs: number;
  clueRounds: number;
  triviaSeconds: number;
  scoreMultiplier: number;
  starBonus: number;
}

// 5 distinct difficulty levels per Chặng (1 book read = 1 new Mini Game level unlocked!)
const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: 1,
    title: 'Mức 1 · Khởi Động',
    subtitle: 'Nhẹ nhàng làm quen (8 thẻ · 3 vòng · 60s)',
    memoryPairs: 4,
    clueRounds: 3,
    triviaSeconds: 60,
    scoreMultiplier: 1.0,
    starBonus: 0,
  },
  {
    level: 2,
    title: 'Mức 2 · Khám Phá',
    subtitle: 'Tăng nhịp tư duy (10 thẻ · 4 vòng · 50s)',
    memoryPairs: 5,
    clueRounds: 4,
    triviaSeconds: 50,
    scoreMultiplier: 1.2,
    starBonus: 0,
  },
  {
    level: 3,
    title: 'Mức 3 · Tăng Tốc',
    subtitle: 'Thử thách cân bằng (12 thẻ · 5 vòng · 45s)',
    memoryPairs: 6,
    clueRounds: 5,
    triviaSeconds: 45,
    scoreMultiplier: 1.4,
    starBonus: 1,
  },
  {
    level: 4,
    title: 'Mức 4 · Chinh Phục',
    subtitle: 'Phản xạ nhạy bén (14 thẻ · 6 vòng · 35s)',
    memoryPairs: 7,
    clueRounds: 6,
    triviaSeconds: 35,
    scoreMultiplier: 1.7,
    starBonus: 1,
  },
  {
    level: 5,
    title: 'Mức 5 · Boss Chặng',
    subtitle: 'Siêu tốc độ & x2 Sao (16 thẻ · 6 vòng · 30s)',
    memoryPairs: 8,
    clueRounds: 6,
    triviaSeconds: 30,
    scoreMultiplier: 2.0,
    starBonus: 2,
  },
];

const STAGE_META: { stage: 1 | 2 | 3 | 4; label: string; range: string; startBook: number }[] = [
  { stage: 1, label: 'Chặng 1', range: 'Ải 1–5', startBook: 1 },
  { stage: 2, label: 'Chặng 2', range: 'Ải 6–10', startBook: 6 },
  { stage: 3, label: 'Chặng 3', range: 'Ải 11–15', startBook: 11 },
  { stage: 4, label: 'Chặng 4', range: 'Ải 16–20', startBook: 16 },
];

interface MiniGameRecord {
  totalStars: number;
  memoryBestScore: number;
  cluesBestScore: number;
  treasureBestScore: number;
  gamesPlayed: number;
}

const DEFAULT_RECORD: MiniGameRecord = {
  totalStars: 0,
  memoryBestScore: 0,
  cluesBestScore: 0,
  treasureBestScore: 0,
  gamesPlayed: 0,
};

function getStorageKey(citizenId: string): string {
  return `hcds_minigame_record_v1_${citizenId.toUpperCase()}`;
}

function loadMiniGameRecord(citizenId: string): MiniGameRecord {
  try {
    const raw = window.localStorage.getItem(getStorageKey(citizenId));
    if (!raw) return DEFAULT_RECORD;
    const parsed = JSON.parse(raw) as Partial<MiniGameRecord>;
    return {
      totalStars: Number(parsed.totalStars) || 0,
      memoryBestScore: Number(parsed.memoryBestScore) || 0,
      cluesBestScore: Number(parsed.cluesBestScore) || 0,
      treasureBestScore: Number(parsed.treasureBestScore) || 0,
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
    };
  } catch {
    return DEFAULT_RECORD;
  }
}

function saveMiniGameRecord(citizenId: string, record: MiniGameRecord) {
  try {
    window.localStorage.setItem(getStorageKey(citizenId), JSON.stringify(record));
  } catch {
    // ignore
  }
}

function playGameTone(type: 'flip' | 'match' | 'wrong' | 'win', muted: boolean) {
  if (muted) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, start: number, dur: number, gainPeak = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (type === 'flip') {
      playNote(520, now, 0.07, 0.05);
    } else if (type === 'match') {
      playNote(587.33, now, 0.1, 0.07);
      playNote(880, now + 0.08, 0.16, 0.08);
    } else if (type === 'wrong') {
      playNote(240, now, 0.14, 0.06);
    } else if (type === 'win') {
      playNote(523.25, now, 0.12, 0.08);
      playNote(659.25, now + 0.1, 0.12, 0.08);
      playNote(783.99, now + 0.2, 0.14, 0.08);
      playNote(1046.5, now + 0.32, 0.28, 0.09);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 800);
  } catch {
    // audio unavailable
  }
}

// ==================== GAME 1 DATA: 8 PAIRS FOR LEVELS 1-5 ====================
interface MemoryPair {
  pairId: string;
  bookTitle: string;
  partnerText: string;
}

const MEMORY_PAIRS: MemoryPair[] = [
  { pairId: 'de-men', bookTitle: 'Dế Mèn phiêu lưu ký', partnerText: 'Tô Hoài' },
  { pairId: 'bup-sen', bookTitle: 'Búp sen xanh', partnerText: 'Sơn Tùng' },
  { pairId: 'hoang-tu-be', bookTitle: 'Hoàng tử bé', partnerText: 'Saint-Exupéry' },
  { pairId: 'totto-chan', bookTitle: 'Totto-chan bên cửa sổ', partnerText: 'Kuroyanagi Tetsuko' },
  { pairId: 'dat-rung', bookTitle: 'Đất rừng phương Nam', partnerText: 'Đoàn Giỏi' },
  { pairId: 've-tuoi-tho', bookTitle: 'Cho tôi xin một vé đi tuổi thơ', partnerText: 'Nguyễn Nhật Ánh' },
  { pairId: 'la-co', bookTitle: 'Lá cờ thêu sáu chữ vàng', partnerText: 'Nguyễn Huy Tưởng' },
  { pairId: 'khong-gia-dinh', bookTitle: 'Không gia đình', partnerText: 'Hector Malot' },
];

interface MemoryCardItem {
  uid: string;
  pairId: string;
  kind: 'book' | 'author';
  label: string;
  subLabel: string;
  matched: boolean;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createShuffledMemoryDeck(pairCount: number): MemoryCardItem[] {
  const chosenPairs = shuffleArray(MEMORY_PAIRS).slice(0, Math.min(pairCount, MEMORY_PAIRS.length));
  const raw: MemoryCardItem[] = chosenPairs.flatMap((pair) => [
    {
      uid: `${pair.pairId}-book`,
      pairId: pair.pairId,
      kind: 'book',
      label: pair.bookTitle,
      subLabel: 'Tác phẩm',
      matched: false,
    },
    {
      uid: `${pair.pairId}-author`,
      pairId: pair.pairId,
      kind: 'author',
      label: pair.partnerText,
      subLabel: 'Tác giả',
      matched: false,
    },
  ]);
  return shuffleArray(raw);
}

// ==================== GAME 2 DATA: BOOK CLUE SPRINT ====================
interface ClueQuestion {
  id: string;
  clues: [string, string, string];
  options: string[];
  correctIndex: number;
  fact: string;
}

const CLUE_QUESTIONS: ClueQuestion[] = [
  {
    id: 'q1',
    clues: [
      'Thể loại: Truyện đồng thoại phiêu lưu kinh điển của Việt Nam.',
      'Nhân vật chính từng trêu chị Cốc rồi nhận bài học sâu sắc về lòng nhân ái cùng người bạn Dế Trũi.',
      'Tác giả: Nhà văn Tô Hoài.',
    ],
    options: ['Dế Mèn phiêu lưu ký', 'Chú bé rắc rối', 'Đất rừng phương Nam', 'Mắt biếc'],
    correctIndex: 0,
    fact: 'Dế Mèn phiêu lưu ký đã được dịch ra hơn 40 thứ tiếng trên thế giới.',
  },
  {
    id: 'q2',
    clues: [
      'Thể loại: Tiểu thuyết lịch sử nằm trong Tủ sách Bác Hồ.',
      'Kể về thời thơ ấu của cậu bé Nguyễn Sinh Cung tại Làng Sen, Huế cho tới ngày rời Bến Nhà Rồng.',
      'Tác giả: Nhà văn Sơn Tùng.',
    ],
    options: ['Nhật ký trong tù', 'Búp sen xanh', 'Tuổi thơ dữ dội', 'Lá cờ thêu sáu chữ vàng'],
    correctIndex: 1,
    fact: 'Búp sen xanh khắc họa sâu sắc tuổi thơ và chí lớn của Chủ tịch Hồ Chí Minh.',
  },
  {
    id: 'q3',
    clues: [
      'Thể loại: Truyện thiếu nhi và triết lý sống nổi tiếng thế giới.',
      'Nhân vật chính sống trên tiểu hành tinh B612, chăm sóc một bông hoa hồng kiêu kỳ và làm bạn với chú cáo.',
      'Tác giả: Antoine de Saint-Exupéry.',
    ],
    options: ['Không gia đình', 'Những tấm lòng cao cả', 'Hoàng tử bé', 'Alice ở xứ sở diệu kỳ'],
    correctIndex: 2,
    fact: 'Câu nói nổi tiếng trong truyện: “Người ta chỉ nhìn thấy thật rõ bằng trái tim”.',
  },
  {
    id: 'q4',
    clues: [
      'Thể loại: Truyện thiếu nhi Nhật Bản về ngôi trường hạnh phúc.',
      'Lớp học diễn ra trong những toa tàu điện cũ, nơi thầy hiệu trưởng Kobayashi luôn lắng nghe học trò.',
      'Tác giả: Kuroyanagi Tetsuko.',
    ],
    options: ['Totto-chan bên cửa sổ', 'Cô bé bán diêm', 'Anne tóc đỏ dưới chái nhà xanh', 'Pippi tất dài'],
    correctIndex: 0,
    fact: 'Ngôi trường Tomoe trong sách dựa trên ký ức tuổi thơ có thật của chính tác giả.',
  },
  {
    id: 'q5',
    clues: [
      'Thể loại: Tiểu thuyết lịch sử về thiếu niên anh hùng thời Trần.',
      'Cậu bé bóp nát quả cam khi không được dự hội nghị Bình Than, rồi phất cờ phá giặc Nguyên.',
      'Tác giả: Nguyễn Huy Tưởng.',
    ],
    options: ['Lá cờ thêu sáu chữ vàng', 'Sơn Tinh Thủy Tinh', 'Kính vạn hoa', 'Đất rừng phương Nam'],
    correctIndex: 0,
    fact: 'Nhân vật chính là Hoài Văn Hầu Trần Quốc Toản — biểu tượng lòng yêu nước của tuổi trẻ Việt Nam.',
  },
  {
    id: 'q6',
    clues: [
      'Thể loại: Truyện phiêu lưu về thiên nhiên và con người Nam Bộ.',
      'Theo chân cậu bé An lưu lạc khắp vùng rừng U Minh, học cách lấy mật ong cùng tía nuôi và chú bé Cò.',
      'Tác giả: Nhà văn Đoàn Giỏi.',
    ],
    options: ['Tuổi thơ dữ dội', 'Đất rừng phương Nam', 'Cho tôi xin một vé đi tuổi thơ', 'Cánh đồng bất tận'],
    correctIndex: 1,
    fact: 'Tác phẩm tái hiện sống động vẻ đẹp hào sảng, trù phú của thiên nhiên phương Nam.',
  },
];

// ==================== GAME 3 DATA: TREASURE TRIVIA RUSH ====================
interface TriviaQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

const TRIVIA_BANK: TriviaQuestion[] = [
  {
    prompt: 'Ngày Sách và Văn hóa đọc Việt Nam được tổ chức vào ngày nào hằng năm?',
    options: ['21 tháng 4', '1 tháng 6', '20 tháng 11', '2 tháng 9'],
    correctIndex: 0,
  },
  {
    prompt: 'Nhân vật cậu bé Mùi tinh nghịch xuất hiện trong tác phẩm nào của Nguyễn Nhật Ánh?',
    options: ['Cho tôi xin một vé đi tuổi thơ', 'Kính vạn hoa', 'Tôi thấy hoa vàng trên cỏ xanh', 'Mắt biếc'],
    correctIndex: 0,
  },
  {
    prompt: 'Tập thơ “Nhật ký trong tù” của Chủ tịch Hồ Chí Minh gồm hơn 130 bài thơ viết bằng chữ gì?',
    options: ['Chữ Hán', 'Chữ Pháp', 'Chữ Nôm', 'Chữ Anh'],
    correctIndex: 0,
  },
  {
    prompt: 'Ai là tác giả của bộ truyện “Kính vạn hoa” gắn liền với bộ ba Quý Ròm, Tiểu Long, Hạnh?',
    options: ['Tô Hoài', 'Nguyễn Nhật Ánh', 'Nam Cao', 'Vũ Trọng Phụng'],
    correctIndex: 1,
  },
  {
    prompt: 'Trong truyện “Không gia đình” (Hector Malot), chú bé Rémi đi rong ruổi biểu diễn cùng cụ già nào?',
    options: ['Cụ Vitalis', 'Cụ Geppetto', 'Cụ Đồ Chiểu', 'Cụ Mết'],
    correctIndex: 0,
  },
  {
    prompt: 'Cuốn sách “Ở nơi xa tít mù khơi” trong Tủ sách Thiếu nhi do nhà văn nào sáng tác?',
    options: ['Lê Minh Quốc', 'Nguyễn Quang Sáng', 'Trần Đăng Khoa', 'Ma Văn Kháng'],
    correctIndex: 0,
  },
  {
    prompt: 'Nhà thơ Trần Đăng Khoa sáng tác tập thơ nổi tiếng nào khi mới còn là thiếu nhi?',
    options: ['Góc sân và khoảng trời', 'Lượm', 'Tre Việt Nam', 'Mùa xuân nho nhỏ'],
    correctIndex: 0,
  },
  {
    prompt: 'Nhân vật Mai An Tiêm trong kho tàng cổ tích Việt Nam gắn liền với loại quả nào?',
    options: ['Quả dưa hấu', 'Quả khế', 'Quả thị', 'Quả bưởi'],
    correctIndex: 0,
  },
  {
    prompt: 'Trong “AI Reading Passport - Hộ chiếu sách thông minh”, mỗi Chặng đọc sách gồm bao nhiêu ải Mini Game tăng dần độ khó?',
    options: ['3 ải', '5 ải', '8 ải', '10 ải'],
    correctIndex: 1,
  },
  {
    prompt: 'Tác phẩm “Những tấm lòng cao cả” của Edmondo De Amicis lấy bối cảnh ở quốc gia nào?',
    options: ['Pháp', 'Nhật Bản', 'Ý (Italia)', 'Anh'],
    correctIndex: 2,
  },
];

export function MiniGameView({
  citizen,
  stats,
  isAdminInspect = false,
  onGoToCheckIn,
}: MiniGameViewProps) {
  const totalBooks = stats.totalBooks;
  const currentActiveStage = (Math.min(4, Math.floor(Math.max(0, totalBooks - 1) / 5) + 1) as 1 | 2 | 3 | 4);
  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3 | 4>(currentActiveStage);

  const stageInfo = STAGE_META.find((s) => s.stage === selectedStage) ?? STAGE_META[0];
  const unlockedInStage = Math.max(0, Math.min(5, totalBooks - (stageInfo.startBook - 1)));
  const hasAnyUnlockedInStage = unlockedInStage > 0;

  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>(() =>
    (Math.max(1, Math.min(5, unlockedInStage || 1)) as DifficultyLevel)
  );

  // Sync selected level cleanly when switching Chặng or reading new books
  useEffect(() => {
    if (unlockedInStage > 0 && selectedLevel > unlockedInStage) {
      setSelectedLevel(unlockedInStage as DifficultyLevel);
    } else if (unlockedInStage > 0 && selectedLevel < 1) {
      setSelectedLevel(1);
    }
  }, [unlockedInStage, selectedLevel]);

  const activeConfig = LEVEL_CONFIGS[selectedLevel - 1] ?? LEVEL_CONFIGS[0];
  const isCurrentLevelPlayable = unlockedInStage >= selectedLevel;

  const [record, setRecord] = useState<MiniGameRecord>(() =>
    loadMiniGameRecord(citizen.citizenId)
  );
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [muted, setMuted] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);
  const [cardImgFailed, setCardImgFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setRecord(loadMiniGameRecord(citizen.citizenId));
    setActiveGame(null);
  }, [citizen.citizenId]);

  const commitGameResult = useCallback(
    (gameId: MiniGameId, score: number, earnedStars: number) => {
      setRecord((prev) => {
        const next: MiniGameRecord = {
          totalStars: prev.totalStars + earnedStars,
          memoryBestScore:
            gameId === 'memory' ? Math.max(prev.memoryBestScore, score) : prev.memoryBestScore,
          cluesBestScore:
            gameId === 'clues' ? Math.max(prev.cluesBestScore, score) : prev.cluesBestScore,
          treasureBestScore:
            gameId === 'treasure'
              ? Math.max(prev.treasureBestScore, score)
              : prev.treasureBestScore,
          gamesPlayed: prev.gamesPlayed + 1,
        };
        saveMiniGameRecord(citizen.citizenId, next);
        return next;
      });
    },
    [citizen.citizenId]
  );

  // ==================== GAME 1 STATE: MEMORY MATCH (Scaled by activeConfig.memoryPairs) ====================
  const [memCards, setMemCards] = useState<MemoryCardItem[]>(() =>
    createShuffledMemoryDeck(activeConfig.memoryPairs)
  );
  const [memFlipped, setMemFlipped] = useState<string[]>([]);
  const [memMoves, setMemMoves] = useState(0);
  const [memCombo, setMemCombo] = useState(0);
  const [memScore, setMemScore] = useState(0);
  const [memSeconds, setMemSeconds] = useState(0);
  const [memDone, setMemDone] = useState(false);
  const [memLocked, setMemLocked] = useState(false);
  const memTimerRef = useRef<number | null>(null);

  const startMemoryGame = useCallback(() => {
    if (!isCurrentLevelPlayable) return;
    setMemCards(createShuffledMemoryDeck(activeConfig.memoryPairs));
    setMemFlipped([]);
    setMemMoves(0);
    setMemCombo(0);
    setMemScore(0);
    setMemSeconds(0);
    setMemDone(false);
    setMemLocked(false);
    setActiveGame('memory');
  }, [activeConfig.memoryPairs, isCurrentLevelPlayable]);

  useEffect(() => {
    if (activeGame !== 'memory' || memDone) return;
    memTimerRef.current = window.setInterval(() => {
      setMemSeconds((s) => s + 1);
    }, 1000);
    return () => {
      if (memTimerRef.current !== null) window.clearInterval(memTimerRef.current);
    };
  }, [activeGame, memDone]);

  const handleFlipMemoryCard = (card: MemoryCardItem) => {
    if (memLocked || memDone || card.matched || memFlipped.includes(card.uid)) return;
    playGameTone('flip', muted);
    const nextFlipped = [...memFlipped, card.uid];
    setMemFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemMoves((m) => m + 1);
      setMemLocked(true);
      const first = memCards.find((c) => c.uid === nextFlipped[0]);
      const second = card;

      if (first && first.pairId === second.pairId) {
        const nextCombo = memCombo + 1;
        const pointsEarned = Math.round((100 + nextCombo * 25) * activeConfig.scoreMultiplier);
        const nextScore = memScore + pointsEarned;
        setMemCombo(nextCombo);
        setMemScore(nextScore);
        playGameTone('match', muted);

        window.setTimeout(() => {
          setMemCards((prev) => {
            const updated = prev.map((c) =>
              c.pairId === second.pairId ? { ...c, matched: true } : c
            );
            if (updated.every((c) => c.matched)) {
              setMemDone(true);
              playGameTone('win', muted);
              const bonus = Math.max(0, 120 - memSeconds * 2);
              const finalScore = nextScore + bonus;
              setMemScore(finalScore);
              const baseStars =
                memMoves <= activeConfig.memoryPairs + 3
                  ? 3
                  : memMoves <= activeConfig.memoryPairs + 7
                    ? 2
                    : 1;
              commitGameResult('memory', finalScore, baseStars + activeConfig.starBonus);
            }
            return updated;
          });
          setMemFlipped([]);
          setMemLocked(false);
        }, 300);
      } else {
        setMemCombo(0);
        playGameTone('wrong', muted);
        window.setTimeout(() => {
          setMemFlipped([]);
          setMemLocked(false);
        }, 680);
      }
    }
  };

  // ==================== GAME 2 STATE: BOOK CLUE SPRINT (Scaled by activeConfig.clueRounds) ====================
  const [clueDeck, setClueDeck] = useState<ClueQuestion[]>(() =>
    shuffleArray(CLUE_QUESTIONS).slice(0, activeConfig.clueRounds)
  );
  const [clueIndex, setClueIndex] = useState(0);
  const [clueHintsShown, setClueHintsShown] = useState(1);
  const [clueSelected, setClueSelected] = useState<number | null>(null);
  const [clueScore, setClueScore] = useState(0);
  const [clueCorrectCount, setClueCorrectCount] = useState(0);
  const [clueDone, setClueDone] = useState(false);

  const startClueGame = useCallback(() => {
    if (!isCurrentLevelPlayable) return;
    setClueDeck(shuffleArray(CLUE_QUESTIONS).slice(0, activeConfig.clueRounds));
    setClueIndex(0);
    setClueHintsShown(1);
    setClueSelected(null);
    setClueScore(0);
    setClueCorrectCount(0);
    setClueDone(false);
    setActiveGame('clues');
  }, [activeConfig.clueRounds, isCurrentLevelPlayable]);

  const handleAnswerClue = (optionIdx: number) => {
    if (clueSelected !== null || clueDone) return;
    const current = clueDeck[clueIndex];
    setClueSelected(optionIdx);
    const isRight = optionIdx === current.correctIndex;
    if (isRight) {
      const basePts = clueHintsShown === 1 ? 150 : clueHintsShown === 2 ? 110 : 80;
      const gained = Math.round(basePts * activeConfig.scoreMultiplier);
      setClueScore((s) => s + gained);
      setClueCorrectCount((c) => c + 1);
      playGameTone('match', muted);
    } else {
      playGameTone('wrong', muted);
    }
  };

  const handleNextClue = () => {
    if (clueIndex + 1 >= clueDeck.length) {
      setClueDone(true);
      playGameTone('win', muted);
      const ratio = clueCorrectCount / Math.max(1, clueDeck.length);
      const baseStars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
      commitGameResult('clues', clueScore, baseStars + activeConfig.starBonus);
      return;
    }
    setClueIndex((i) => i + 1);
    setClueHintsShown(1);
    setClueSelected(null);
  };

  // ==================== GAME 3 STATE: TREASURE TRIVIA RUSH (Scaled by activeConfig.triviaSeconds) ====================
  const [triviaDeck, setTriviaDeck] = useState<TriviaQuestion[]>(() => shuffleArray(TRIVIA_BANK));
  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaTimeLeft, setTriviaTimeLeft] = useState(activeConfig.triviaSeconds);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [triviaAnswered, setTriviaAnswered] = useState(0);
  const [triviaFeedback, setTriviaFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [triviaDone, setTriviaDone] = useState(false);
  const triviaScoredRef = useRef(false);

  const startTriviaGame = useCallback(() => {
    if (!isCurrentLevelPlayable) return;
    setTriviaDeck(shuffleArray(TRIVIA_BANK));
    setTriviaIdx(0);
    setTriviaTimeLeft(activeConfig.triviaSeconds);
    setTriviaScore(0);
    setTriviaStreak(0);
    setTriviaAnswered(0);
    setTriviaFeedback(null);
    setTriviaDone(false);
    triviaScoredRef.current = false;
    setActiveGame('treasure');
  }, [activeConfig.triviaSeconds, isCurrentLevelPlayable]);

  useEffect(() => {
    if (activeGame !== 'treasure' || triviaDone) return;
    const id = window.setInterval(() => {
      setTriviaTimeLeft((t) => {
        if (t <= 1) {
          setTriviaDone(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGame, triviaDone]);

  useEffect(() => {
    if (activeGame === 'treasure' && triviaDone && !triviaScoredRef.current) {
      triviaScoredRef.current = true;
      playGameTone('win', muted);
      const baseStars = triviaScore >= 500 ? 3 : triviaScore >= 250 ? 2 : triviaScore > 0 ? 1 : 0;
      commitGameResult(
        'treasure',
        triviaScore,
        baseStars > 0 ? baseStars + activeConfig.starBonus : 0
      );
    }
  }, [activeGame, triviaDone, triviaScore, muted, commitGameResult, activeConfig.starBonus]);

  const handleTriviaPick = (idx: number) => {
    if (triviaDone || triviaFeedback !== null) return;
    const current = triviaDeck[triviaIdx % triviaDeck.length];
    const isRight = idx === current.correctIndex;
    setTriviaAnswered((n) => n + 1);
    if (isRight) {
      const nextStreak = triviaStreak + 1;
      setTriviaStreak(nextStreak);
      setTriviaScore((s) => s + Math.round((100 + nextStreak * 20) * activeConfig.scoreMultiplier));
      setTriviaFeedback('correct');
      playGameTone('match', muted);
    } else {
      setTriviaStreak(0);
      setTriviaFeedback('wrong');
      playGameTone('wrong', muted);
    }

    window.setTimeout(() => {
      setTriviaFeedback(null);
      if (triviaIdx + 1 >= triviaDeck.length) {
        setTriviaDone(true);
      } else {
        setTriviaIdx((i) => i + 1);
      }
    }, 450);
  };

  const chestTier =
    triviaScore >= 850
      ? 'Rương Kim Cương'
      : triviaScore >= 500
        ? 'Rương Vàng Rực Rỡ'
        : triviaScore >= 240
          ? 'Rương Bạc Tri Thức'
          : 'Rương Đồng Khởi Đầu';

  const nextBookToUnlock = totalBooks + 1;
  const stageProgressPercent = Math.round((unlockedInStage / 5) * 100);

  const portalGames = useMemo(
    () => [
      {
        id: 'memory' as MiniGameId,
        tag: `MỨC ${selectedLevel} · ${activeConfig.memoryPairs * 2} THẺ`,
        title: 'Lật Thẻ Truy Tìm Tác Giả',
        desc: `Ghép đôi ${activeConfig.memoryPairs} cặp Tác phẩm – Tác giả (${activeConfig.memoryPairs * 2} thẻ phép thuật) với hệ số điểm x${activeConfig.scoreMultiplier}.`,
        cover: MEMORY_COVER_IMG,
        fallbackBg: 'from-[#1D4ED8] via-[#2563EB] to-[#0EA5E9]',
        ctaBg: 'from-[#38BDF8] via-[#2563EB] to-[#1D4ED8] text-white border-[#93C5FD]',
        accentText: 'text-[#93C5FD]',
        bestScore: record.memoryBestScore,
        ctaLabel: `Chơi Mức ${selectedLevel} ngay`,
        Icon: BookOpen,
        onPlay: startMemoryGame,
      },
      {
        id: 'clues' as MiniGameId,
        tag: `MỨC ${selectedLevel} · ${activeConfig.clueRounds} VÒNG`,
        title: 'Đoán Tựa Sách Qua Manh Mối',
        desc: `Giải mã ${activeConfig.clueRounds} bí ẩn văn học với kính lúp thần kỳ. Đoán trúng sớm để nhân x${activeConfig.scoreMultiplier} điểm thưởng!`,
        cover: CLUE_COVER_IMG,
        fallbackBg: 'from-[#B45309] via-[#D97706] to-[#F59E0B]',
        ctaBg: 'from-[#FFE57F] via-[#FACC15] to-[#F59E0B] text-[#3B1702] border-[#FEF08A]',
        accentText: 'text-[#FDE047]',
        bestScore: record.cluesBestScore,
        ctaLabel: `Chơi Mức ${selectedLevel} ngay`,
        Icon: Lightbulb,
        onPlay: startClueGame,
      },
      {
        id: 'treasure' as MiniGameId,
        tag: `MỨC ${selectedLevel} · ${activeConfig.triviaSeconds} GIÂY`,
        title: 'Rương Kho Báu Tri Thức',
        desc: `Thử thách phản xạ ${activeConfig.triviaSeconds} giây tốc độ cao. Hoàn thành Mức ${selectedLevel} nhận thêm +${activeConfig.starBonus} Sao thưởng!`,
        cover: TREASURE_COVER_IMG,
        fallbackBg: 'from-[#047857] via-[#059669] to-[#10B981]',
        ctaBg: 'from-[#34D399] via-[#10B981] to-[#047857] text-white border-[#A7F3D0]',
        accentText: 'text-[#6EE7B7]',
        bestScore: record.treasureBestScore,
        ctaLabel: `Mở Rương Mức ${selectedLevel}`,
        Icon: Zap,
        onPlay: startTriviaGame,
      },
    ],
    [
      selectedLevel,
      activeConfig,
      record.memoryBestScore,
      record.cluesBestScore,
      record.treasureBestScore,
      startMemoryGame,
      startClueGame,
      startTriviaGame,
    ]
  );

  return (
    <div className="space-y-6 pb-8">
      {/* ==================== GRAND ILLUSTRATED ISLAND HERO BANNER ==================== */}
      <section className="relative rounded-[30px] overflow-hidden border-[3px] border-white/95 shadow-[0_18px_45px_rgba(10,44,96,0.28)] bg-[#08224A] text-white">
        {!heroFailed && (
          <img
            src={MINIGAME_HERO_IMG}
            alt="Đảo Mini Game Kho Báu Tri Thức"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70 pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#061A3A]/92 via-[#0A2D63]/74 to-[#0A3A70]/35 pointer-events-none"
        />

        <div className="relative z-10 px-6 sm:px-9 py-7 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-extrabold text-[#FFE57F] tracking-wide">
              <Gamepad2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>ĐẢO MINI GAME · 5 ẢI / CHẶNG · 1 QUYỂN SÁCH = 1 MỨC ĐỘ MỚI</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)]">
              KHO BÁU MINI GAME{' '}
              <span className="bg-gradient-to-b from-[#FFF3B0] via-[#FFE066] to-[#F59E0B] bg-clip-text text-transparent">
                TRI THỨC
              </span>
            </h2>

            <p className="text-sm sm:text-[15px] text-sky-100/95 leading-relaxed max-w-xl">
              {totalBooks > 0
                ? `${citizen.fullName} đã mở khóa ${totalBooks} mức độ đọc sách! Chọn bất kỳ ải nào đã mở bên dưới để trải nghiệm độ khó tăng dần từ Mức 1 đến Boss Chặng Mức 5.`
                : 'Mỗi cuốn sách em đọc và Check-in thành công sẽ mở khóa ngay 1 mức độ Mini Game mới (từ Mức 1 Khởi Động đến Mức 5 Boss Chặng)!'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-[#071A38]/75 backdrop-blur-md border border-[#FFE57F]/40 flex items-center gap-3 shadow-lg">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#FFE57F] to-[#F59E0B] text-[#3B1702] flex items-center justify-center shadow-inner">
                <Crown className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <p className="text-[10px] font-mono uppercase tracking-wider text-sky-200/85">
                  Sao Kho Báu
                </p>
                <p className="font-display text-xl font-extrabold text-[#FFE57F] tabular-nums">
                  {record.totalStars} ★
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="px-3.5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#FFE57F]" aria-hidden="true" />
              )}
              <span>{muted ? 'Tắt âm' : 'Âm thanh'}</span>
            </button>

            {activeGame && (
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                className="px-4 py-3 rounded-2xl bg-white text-[#0B224C] hover:bg-sky-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Chọn trò khác</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 5-LEVEL-PER-STAGE STEPPING PATH (INTERACTIVE DIFFICULTY PICKER) ==================== */}
      {!activeGame && (
        <section className="relative rounded-[28px] overflow-hidden bg-gradient-to-br from-[#0B2B63] via-[#134691] to-[#0D6296] border-[3px] border-white/90 shadow-[0_18px_42px_rgba(11,43,99,0.28)] p-5 sm:p-7 text-white space-y-5">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(253,224,71,0.22),transparent_48%)] pointer-events-none"
          />

          {/* Stage Switcher Tabs (Chặng 1–4, 5 ải/chặng) */}
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {STAGE_META.map((st) => {
                const active = selectedStage === st.stage;
                const stUnlocked = Math.max(0, Math.min(5, totalBooks - (st.startBook - 1)));
                return (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => {
                      setSelectedStage(st.stage);
                      setSelectedLevel((Math.max(1, stUnlocked) as DifficultyLevel));
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-display font-extrabold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-b from-[#FFE985] to-[#F59E0B] text-[#3B1702] shadow-md'
                        : 'bg-white/12 hover:bg-white/20 text-sky-100 border border-white/20'
                    }`}
                  >
                    {st.label} ({st.range}) · {stUnlocked}/5
                  </button>
                );
              })}
            </div>

            {!isAdminInspect && totalBooks < 20 && (
              <button
                type="button"
                onClick={() => onGoToCheckIn(nextBookToUnlock)}
                className="px-5 py-2.5 min-h-[44px] rounded-2xl bg-gradient-to-b from-[#FFE57F] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#3B1702] border-2 border-[#FFFBEB] border-b-[3px] border-b-[#B45309] font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Đọc & Check-in Ải #{nextBookToUnlock} để mở Mức mới</span>
              </button>
            )}
          </div>

          {/* 5 Interactive Stepping Stones (1 book = 1 difficulty level!) */}
          <div className="relative z-10 pt-2 pb-1">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute top-11 left-[10%] right-[10%] h-2.5 rounded-full bg-white/15 overflow-hidden"
            >
              <div
                style={{ width: `${stageProgressPercent}%` }}
                className="h-full bg-gradient-to-r from-[#34D399] via-[#FFE57F] to-[#F59E0B] rounded-full transition-all duration-500"
              />
            </div>

            <div className="relative grid grid-cols-5 gap-2 sm:gap-4">
              {LEVEL_CONFIGS.map((cfg) => {
                const bookNumber = stageInfo.startBook + (cfg.level - 1);
                const isLevelUnlocked = totalBooks >= bookNumber;
                const isNextToCheckIn = totalBooks + 1 === bookNumber;
                const isSelected = selectedLevel === cfg.level && isLevelUnlocked;

                return (
                  <button
                    key={cfg.level}
                    type="button"
                    onClick={() => {
                      if (isLevelUnlocked) {
                        setSelectedLevel(cfg.level);
                      } else if (isNextToCheckIn && !isAdminInspect) {
                        onGoToCheckIn(bookNumber);
                      }
                    }}
                    className={`group flex flex-col items-center gap-2 text-center transition-transform ${
                      isLevelUnlocked || (isNextToCheckIn && !isAdminInspect)
                        ? 'cursor-pointer hover:-translate-y-1'
                        : 'cursor-default'
                    }`}
                  >
                    <div
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border-[3px] shadow-xl transition-all ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#FFF099] via-[#FACC15] to-[#D97706] border-white text-[#3B1702] shadow-[0_0_28px_rgba(250,204,21,0.85)] ring-4 ring-[#FDE047]/45 scale-110'
                          : isLevelUnlocked
                            ? 'bg-gradient-to-b from-[#34D399] to-[#059669] border-[#D1FAE5] text-white shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                            : isNextToCheckIn
                              ? 'bg-gradient-to-b from-[#38BDF8] to-[#1D4ED8] border-[#FFE57F] text-white ring-4 ring-sky-300/35'
                              : 'bg-gradient-to-b from-[#1E3F73] to-[#11274D] border-sky-300/30 text-sky-200/65'
                      }`}
                    >
                      {isSelected ? (
                        <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-[#3B1702] ml-0.5" aria-hidden="true" />
                      ) : isLevelUnlocked ? (
                        <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
                      ) : isNextToCheckIn ? (
                        <Sparkles className="w-6 h-6 text-[#FFE57F]" aria-hidden="true" />
                      ) : (
                        <Lock className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <p
                        className={`font-display text-xs sm:text-sm font-extrabold tabular-nums ${
                          isSelected
                            ? 'text-[#FFE57F]'
                            : isLevelUnlocked
                              ? 'text-[#6EE7B7]'
                              : isNextToCheckIn
                                ? 'text-white'
                                : 'text-sky-200/70'
                        }`}
                      >
                        Ải #{bookNumber} · Mức {cfg.level}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-semibold text-sky-100/80">
                        {isSelected
                          ? 'Đang chọn chơi'
                          : isLevelUnlocked
                            ? 'Đã mở · Bấm chọn'
                            : isNextToCheckIn
                              ? 'Check-in để mở'
                              : `Đọc cuốn #${bookNumber}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Level Spec Strip */}
          <div className="relative z-10 rounded-2xl bg-white/10 border border-white/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <p className="font-semibold text-sky-50">
              {hasAnyUnlockedInStage ? (
                <>
                  Đang chọn: <strong className="text-[#FFE57F]">{activeConfig.title}</strong> — {activeConfig.subtitle}
                </>
              ) : (
                <>
                  Chặng này chưa có ải nào được mở. Hãy Check-in cuốn sách số <strong className="text-[#FFE57F]">#{stageInfo.startBook}</strong> để mở khóa ngay <strong>Mức 1 · Khởi Động</strong>!
                </>
              )}
            </p>
            <span className="font-mono font-bold text-[#6EE7B7] shrink-0">
              Hệ số điểm: x{activeConfig.scoreMultiplier}
            </span>
          </div>
        </section>
      )}

      {/* ==================== 3 ILLUSTRATED 3D GAME PORTAL CARDS ==================== */}
      {!activeGame && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {portalGames.map((game) => {
            const Icon = game.Icon;
            return (
              <article
                key={game.id}
                className={`group relative rounded-[28px] overflow-hidden border-[3px] border-white/95 shadow-[0_16px_38px_rgba(10,36,80,0.26)] bg-[#0A234B] text-white flex flex-col justify-between transition-all duration-300 ${
                  isCurrentLevelPlayable
                    ? 'hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(10,36,80,0.36)]'
                    : ''
                }`}
              >
                <div className={`relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br ${game.fallbackBg}`}>
                  {!cardImgFailed[game.id] && (
                    <img
                      src={game.cover}
                      alt={game.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setCardImgFailed((prev) => ({ ...prev, [game.id]: true }))
                      }
                      className={`w-full h-full object-cover transition-transform duration-500 ${
                        isCurrentLevelPlayable ? 'group-hover:scale-108' : 'brightness-90 saturate-90'
                      }`}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0A234B] via-[#0A234B]/20 to-transparent"
                  />

                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#071A38]/82 backdrop-blur-xs border border-white/25 inline-flex items-center gap-1.5 text-[10.5px] font-mono font-extrabold text-white">
                    <Icon className={`w-3.5 h-3.5 ${game.accentText}`} aria-hidden="true" />
                    <span>{game.tag}</span>
                  </div>

                  {isCurrentLevelPlayable ? (
                    game.bestScore > 0 && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#FFE57F] text-[#3B1702] text-[11px] font-mono font-extrabold shadow-md tabular-nums">
                        ★ {game.bestScore}
                      </div>
                    )
                  ) : (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#071A38]/85 border border-[#FFE57F]/50 text-[#FFE57F] text-[11px] font-bold inline-flex items-center gap-1 shadow-md">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      <span>Đọc Ải #{stageInfo.startBook}</span>
                    </div>
                  )}
                </div>

                <div className="p-5 pt-2 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <h3 className="font-display text-xl font-extrabold text-white leading-snug">
                      {game.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-sky-100/85 leading-relaxed">
                      {game.desc}
                    </p>
                  </div>

                  {isCurrentLevelPlayable ? (
                    <button
                      type="button"
                      onClick={game.onPlay}
                      className={`w-full min-h-[48px] px-4 py-3 rounded-2xl bg-gradient-to-b ${game.ctaBg} border-2 font-display text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-lg hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer`}
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>{game.ctaLabel}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isAdminInspect}
                      onClick={() => {
                        if (!isAdminInspect) onGoToCheckIn(nextBookToUnlock);
                      }}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/30 text-[#FFE57F] font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>Check-in cuốn #{nextBookToUnlock} để mở khóa</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* ==================== GAME 1 ARENA: MEMORY MATCH ==================== */}
      {isCurrentLevelPlayable && activeGame === 'memory' && (
        <section className="rounded-[28px] bg-gradient-to-b from-[#0E2E63] to-[#081C3E] border-[3px] border-white/90 shadow-2xl p-5 sm:p-7 text-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#FFE57F]">
                Lật Thẻ Truy Tìm Tác Giả · {activeConfig.title}
              </h3>
              <p className="text-xs text-sky-100/85">
                Ghép đúng {activeConfig.memoryPairs} cặp Tác phẩm – Tác giả ({memCards.filter((c) => c.matched).length / 2}/{activeConfig.memoryPairs} cặp · x{activeConfig.scoreMultiplier} điểm)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-mono tabular-nums">
              <span>Điểm: <strong className="text-[#FFE57F]">{memScore}</strong></span>
              <span>Lượt: <strong>{memMoves}</strong></span>
              <span>Combo: <strong className="text-[#6EE7B7]">x{Math.max(1, memCombo)}</strong></span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                {memSeconds}s
              </span>
              <button
                type="button"
                onClick={startMemoryGame}
                className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chơi lại</span>
              </button>
            </div>
          </div>

          {memDone ? (
            <div className="rounded-3xl bg-white text-[#0B224C] p-6 sm:p-8 text-center space-y-4 max-w-lg mx-auto shadow-xl">
              <Trophy className="w-14 h-14 text-[#F59E0B] mx-auto" aria-hidden="true" />
              <h4 className="font-display text-2xl font-extrabold">
                Xuất sắc! Hoàn thành {activeConfig.title}!
              </h4>
              <p className="text-sm text-slate-600">
                Tổng điểm <strong className="font-mono text-[#1D4ED8]">{memScore}</strong> · {memMoves} lượt lật · {memSeconds} giây
              </p>
              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-8 h-8 ${
                      n <= (memMoves <= activeConfig.memoryPairs + 3 ? 3 : memMoves <= activeConfig.memoryPairs + 7 ? 2 : 1)
                        ? 'fill-[#FACC15] text-[#D97706]'
                        : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startMemoryGame}
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#153A75] text-white text-sm font-bold cursor-pointer"
                >
                  Chơi lại ngay
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  Về Đảo Mini Game
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {memCards.map((card) => {
                const revealed = card.matched || memFlipped.includes(card.uid);
                return (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={card.matched || memLocked}
                    onClick={() => handleFlipMemoryCard(card)}
                    className={`min-h-[112px] sm:min-h-[124px] rounded-2xl p-3.5 text-center flex flex-col items-center justify-center gap-1.5 border-2 transition-all duration-150 ${
                      card.matched
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950 scale-[0.98] cursor-default'
                        : revealed
                          ? 'bg-white border-[#FACC15] text-[#0B224C] shadow-lg scale-[1.03] cursor-default'
                          : 'bg-gradient-to-b from-[#2157A3] to-[#133368] border-[#60A5FA]/60 border-b-[4px] border-b-[#0B1E42] text-white hover:-translate-y-1 hover:border-[#FFE57F] cursor-pointer shadow-md'
                    }`}
                  >
                    {revealed ? (
                      <>
                        <span
                          className={`text-[10.5px] font-mono font-bold uppercase tracking-wide ${
                            card.kind === 'book' ? 'text-[#1D4ED8]' : 'text-[#B45309]'
                          }`}
                        >
                          {card.subLabel}
                        </span>
                        <span className="font-display text-sm sm:text-[15px] font-extrabold leading-snug">
                          {card.label}
                        </span>
                      </>
                    ) : (
                      <>
                        <Star className="w-7 h-7 text-[#FFE57F]" aria-hidden="true" />
                        <span className="text-xs font-display font-bold text-sky-100">
                          Lật thẻ
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== GAME 2 ARENA: BOOK CLUE SPRINT ==================== */}
      {isCurrentLevelPlayable && activeGame === 'clues' && (
        <section className="rounded-[28px] bg-gradient-to-b from-[#132F63] to-[#0A1E44] border-[3px] border-[#FDE047]/80 shadow-2xl p-5 sm:p-7 text-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#FFE57F]">
                Đoán Tựa Sách · {activeConfig.title}
              </h3>
              <p className="text-xs text-sky-100/85">
                Vòng {Math.min(clueIndex + 1, clueDeck.length)}/{clueDeck.length} · Hệ số điểm x{activeConfig.scoreMultiplier}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs sm:text-sm font-mono tabular-nums">
              <span>Điểm: <strong className="text-[#FFE57F]">{clueScore}</strong></span>
              <span>Đúng: <strong className="text-[#6EE7B7]">{clueCorrectCount}/{clueDeck.length}</strong></span>
              <button
                type="button"
                onClick={startClueGame}
                className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chơi lại</span>
              </button>
            </div>
          </div>

          {clueDone ? (
            <div className="rounded-3xl bg-white text-[#0B224C] p-6 sm:p-8 text-center space-y-4 max-w-lg mx-auto shadow-xl">
              <Award className="w-14 h-14 text-[#D97706] mx-auto" aria-hidden="true" />
              <h4 className="font-display text-2xl font-extrabold">
                Hoàn thành {activeConfig.title}!
              </h4>
              <p className="text-sm text-slate-600">
                Em đoán đúng <strong className="text-emerald-700">{clueCorrectCount}/{clueDeck.length}</strong> tác phẩm · Tổng điểm{' '}
                <strong className="font-mono text-[#D97706]">{clueScore}</strong>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startClueGame}
                  className="px-5 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-bold cursor-pointer"
                >
                  Chơi lại ngay
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  Về Đảo Mini Game
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const current = clueDeck[clueIndex];
              return (
                <div className="space-y-5 max-w-3xl mx-auto">
                  <div className="rounded-2xl bg-white/10 border border-[#FDE047]/45 p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-[#FFE57F]">
                        ĐIỂM THƯỞNG NẾU ĐOÁN ĐÚNG NGAY:{' '}
                        {Math.round(
                          (clueHintsShown === 1 ? 150 : clueHintsShown === 2 ? 110 : 80) *
                            activeConfig.scoreMultiplier
                        )}{' '}
                        ĐIỂM
                      </span>
                      {clueHintsShown < 3 && clueSelected === null && (
                        <button
                          type="button"
                          onClick={() => setClueHintsShown((h) => Math.min(3, h + 1))}
                          className="px-3 py-1.5 rounded-xl bg-[#FFE57F] hover:brightness-105 text-[#3B1702] text-xs font-extrabold cursor-pointer"
                        >
                          Mở thêm manh mối #{clueHintsShown + 1}
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {current.clues.slice(0, clueHintsShown).map((clue, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-white/95 text-[#0B224C] px-4 py-3 text-sm font-semibold leading-relaxed"
                        >
                          <strong className="text-[#B45309]">Manh mối {idx + 1}:</strong> {clue}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {current.options.map((option, idx) => {
                      const picked = clueSelected === idx;
                      const isCorrect = idx === current.correctIndex;
                      const showResult = clueSelected !== null;
                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={showResult}
                          onClick={() => handleAnswerClue(idx)}
                          className={`min-h-[54px] px-4 py-3 rounded-2xl border-2 text-left text-sm font-bold transition-all cursor-pointer ${
                            showResult
                              ? isCorrect
                                ? 'bg-emerald-500 border-emerald-200 text-white'
                                : picked
                                  ? 'bg-rose-500 border-rose-200 text-white'
                                  : 'bg-white/10 border-white/15 text-sky-200/60'
                              : 'bg-white/95 border-white text-[#0B224C] hover:border-[#FACC15] hover:-translate-y-0.5 shadow-md'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}. {option}
                        </button>
                      );
                    })}
                  </div>

                  {clueSelected !== null && (
                    <div className="rounded-2xl bg-white/12 border border-white/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm text-sky-50 leading-relaxed">
                        <strong className="text-[#FFE57F]">Bật mí thú vị:</strong> {current.fact}
                      </p>
                      <button
                        type="button"
                        onClick={handleNextClue}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFE57F] to-[#F59E0B] text-[#3B1702] text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {clueIndex + 1 >= clueDeck.length ? 'Xem tổng kết' : 'Vòng tiếp theo →'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* ==================== GAME 3 ARENA: TREASURE TRIVIA RUSH ==================== */}
      {isCurrentLevelPlayable && activeGame === 'treasure' && (
        <section className="rounded-[28px] bg-gradient-to-b from-[#083B35] to-[#062624] border-[3px] border-[#6EE7B7]/80 shadow-2xl p-5 sm:p-7 text-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#FFE57F]">
                Rương Kho Báu {activeConfig.triviaSeconds}s · {activeConfig.title}
              </h3>
              <p className="text-xs text-emerald-100/85">
                Hệ số điểm x{activeConfig.scoreMultiplier} · Trả lời thật nhanh để mở Rương Kim Cương!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-mono tabular-nums">
              <span>Điểm: <strong className="text-[#FFE57F]">{triviaScore}</strong></span>
              <span>Chuỗi: <strong className="text-[#6EE7B7]">x{Math.max(1, triviaStreak)}</strong></span>
              <span
                className={`inline-flex items-center gap-1 font-extrabold ${
                  triviaTimeLeft <= 10 ? 'text-rose-300 animate-pulse' : 'text-white'
                }`}
              >
                <Clock className="w-4 h-4" aria-hidden="true" />
                {triviaTimeLeft}s
              </span>
              <button
                type="button"
                onClick={startTriviaGame}
                className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chơi lại</span>
              </button>
            </div>
          </div>

          {triviaDone ? (
            <div className="rounded-3xl bg-white text-[#0B224C] p-6 sm:p-8 text-center space-y-4 max-w-lg mx-auto shadow-xl">
              <Trophy className="w-14 h-14 text-[#10B981] mx-auto" aria-hidden="true" />
              <p className="font-mono text-xs font-extrabold text-emerald-700 uppercase">
                PHẦN THƯỞNG {activeConfig.title}
              </p>
              <h4 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B224C]">
                {chestTier}
              </h4>
              <p className="text-sm text-slate-600">
                Tổng điểm <strong className="font-mono text-emerald-700">{triviaScore}</strong> · Đã vượt qua{' '}
                <strong>{triviaAnswered}</strong> câu hỏi tốc độ
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startTriviaGame}
                  className="px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-bold cursor-pointer"
                >
                  Chơi lại Mức {selectedLevel}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  Về Đảo Mini Game
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const current = triviaDeck[triviaIdx % triviaDeck.length];
              return (
                <div className="max-w-3xl mx-auto space-y-5">
                  <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, (triviaTimeLeft / activeConfig.triviaSeconds) * 100)
                        )}%`,
                      }}
                      className={`h-full transition-all duration-1000 ease-linear ${
                        triviaTimeLeft <= 10 ? 'bg-rose-400' : 'bg-[#34D399]'
                      }`}
                    />
                  </div>

                  <div className="rounded-2xl bg-white/10 border border-white/20 p-5 sm:p-6">
                    <p className="font-mono text-xs font-bold text-[#6EE7B7] mb-2">
                      CÂU HỎI #{triviaIdx + 1}/{triviaDeck.length}
                    </p>
                    <h4 className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug">
                      {current.prompt}
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {current.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={triviaFeedback !== null}
                        onClick={() => handleTriviaPick(idx)}
                        className="min-h-[54px] px-4 py-3 rounded-2xl bg-white/95 hover:bg-white border-2 border-white hover:border-[#FFE57F] hover:-translate-y-0.5 text-left text-sm font-bold text-[#0B224C] shadow-md transition-all cursor-pointer"
                      >
                        {String.fromCharCode(65 + idx)}. {opt}
                      </button>
                    ))}
                  </div>

                  {triviaFeedback && (
                    <p
                      className={`text-center font-display text-sm font-extrabold ${
                        triviaFeedback === 'correct' ? 'text-[#6EE7B7]' : 'text-rose-300'
                      }`}
                    >
                      {triviaFeedback === 'correct'
                        ? `Chính xác! +Điểm Combo x${activeConfig.scoreMultiplier}!`
                        : 'Chưa đúng rồi, chuyển sang câu kế tiếp!'}
                    </p>
                  )}
                </div>
              );
            })()
          )}
        </section>
      )}
    </div>
  );
}
