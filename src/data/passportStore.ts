import type {
  AvatarStampId,
  BookRecord,
  CheckInDraft,
  CitizenProfile,
  CitizenStats,
  LeaderboardData,
  LeaderboardEntry,
  LibraryLinks,
  MoodDefinition,
  MoodId,
  PassportStageInfo,
  RecommendedBook,
  SchoolRosterStudent,
} from '../types/passport';

const STORAGE_KEY_CITIZENS = 'hcds_citizens_v3';
const STORAGE_KEY_BOOKS = 'hcds_books_v3';
const STORAGE_KEY_ROSTER = 'hcds_roster_v3';
const STORAGE_KEY_LIBRARY = 'hcds_library_links_v3';
const STORAGE_KEY_SESSION = 'hcds_active_citizen_id_v3';

export const DEFAULT_READER_PORTRAIT =
  '/src/assets/images/reader_portrait_default_1796869421993.jpg';

export const MOOD_OPTIONS: MoodDefinition[] = [
  { id: 'gentle', label: 'Nhẹ nhàng', score: 3, summary: 'Dịu êm, dễ đọc trước giờ đi ngủ' },
  { id: 'reflective', label: 'Sâu lắng', score: 4, summary: 'Đọng lại nhiều suy ngẫm đẹp' },
  { id: 'interesting', label: 'Thú vị', score: 4, summary: 'Nhiều kiến thức và chi tiết bất ngờ' },
  { id: 'loved', label: 'Rất thích', score: 5, summary: 'Cuốn hút từ đầu đến trang cuối' },
  { id: 'amazing', label: 'Tuyệt vời!', score: 5, summary: 'Muốn giới thiệu ngay cho bạn bè' },
];

export const AVATAR_STAMP_OPTIONS: { id: AvatarStampId; label: string; caption: string }[] = [
  { id: 'book', label: 'Sách Mở', caption: 'Biểu tượng tri thức' },
  { id: 'compass', label: 'La Bàn', caption: 'Nhà thám hiểm trang sách' },
  { id: 'owl', label: 'Cú Thông Thái', caption: 'Tư duy sâu sắc' },
  { id: 'star', label: 'Ngôi Sao', caption: 'Độc giả tỏa sáng' },
  { id: 'quill', label: 'Bút Lông', caption: 'Yêu ghi chép trích dẫn' },
  { id: 'globe', label: 'Địa Cầu', caption: 'Du hành qua từng chương' },
];

export function getMoodById(id: MoodId): MoodDefinition {
  return MOOD_OPTIONS.find((m) => m.id === id) ?? MOOD_OPTIONS[3];
}

export function getCurrentSchoolYear(now = new Date()): string {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  return month >= 7 ? `${year} – ${year + 1}` : `${year - 1} – ${year}`;
}

export function getStageForBookCount(count: number): PassportStageInfo {
  const safe = Math.max(0, Math.floor(count));
  if (safe < 5) {
    return {
      stage: 1,
      label: 'Chặng 1',
      difficultyName: 'Dễ · Khởi hành',
      passThresholdPercent: 50,
      rangeText: '1–5 cuốn',
    };
  }
  if (safe < 10) {
    return {
      stage: 2,
      label: 'Chặng 2',
      difficultyName: 'Trung bình · Khám phá',
      passThresholdPercent: 60,
      rangeText: '6–10 cuốn',
    };
  }
  if (safe < 15) {
    return {
      stage: 3,
      label: 'Chặng 3',
      difficultyName: 'Khá · Chinh phục',
      passThresholdPercent: 70,
      rangeText: '11–15 cuốn',
    };
  }
  return {
    stage: 4,
    label: 'Chặng 4',
    difficultyName: 'Nâng cao · Sứ giả đọc sách',
    passThresholdPercent: 75,
    rangeText: '16–20+ cuốn',
  };
}

export function normalizeCitizenId(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

function daysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

function buildSeedRoster(): SchoolRosterStudent[] {
  const sy = getCurrentSchoolYear();
  return [
    { citizenId: 'FHU20204', fullName: 'Hoàng Phúc Khang', className: '6A5', schoolYear: sy },
    { citizenId: 'FSC2026-5A1', fullName: 'Lê Khánh Nhã Thy', className: '5A1', schoolYear: sy },
    { citizenId: 'FSC2026-4A2', fullName: 'Nguyễn Minh Khôi', className: '4A2', schoolYear: sy },
    { citizenId: 'FSC2026-6A1', fullName: 'Trần Gia Hân', className: '6A1', schoolYear: sy },
    { citizenId: 'FSC2026-3A3', fullName: 'Phạm Hoàng Bách', className: '3A3', schoolYear: sy },
    { citizenId: 'FSC2026-5A2', fullName: 'Vũ Ngọc Bảo Châu', className: '5A2', schoolYear: sy },
  ];
}

function buildSeedCitizens(): CitizenProfile[] {
  const sy = getCurrentSchoolYear();
  return [
    {
      citizenId: 'FHU20204',
      fullName: 'Hoàng Phúc Khang',
      className: '6A5',
      schoolYear: sy,
      nickname: 'Red',
      favoriteGenre: 'Truyện tranh',
      avatarStamp: 'book',
      avatarPhoto: DEFAULT_READER_PORTRAIT,
      createdAt: daysAgoIso(10),
    },
    {
      citizenId: 'FSC2026-5A1',
      fullName: 'Lê Khánh Nhã Thy',
      className: '5A1',
      schoolYear: sy,
      nickname: 'Chú Lính Chì',
      favoriteGenre: 'Văn học thiếu nhi, Phiêu lưu',
      avatarStamp: 'compass',
      createdAt: daysAgoIso(65),
    },
    {
      citizenId: 'FSC2026-4A2',
      fullName: 'Nguyễn Minh Khôi',
      className: '4A2',
      schoolYear: sy,
      nickname: 'Nhà Thám Hiểm Sao',
      favoriteGenre: 'Khoa học, Thiên văn',
      avatarStamp: 'globe',
      createdAt: daysAgoIso(58),
    },
    {
      citizenId: 'FSC2026-6A1',
      fullName: 'Trần Gia Hân',
      className: '6A1',
      schoolYear: sy,
      nickname: 'Cú Đọc Sách',
      favoriteGenre: 'Trinh thám, Kỹ năng sống',
      avatarStamp: 'owl',
      createdAt: daysAgoIso(52),
    },
    {
      citizenId: 'FSC2026-3A3',
      fullName: 'Phạm Hoàng Bách',
      className: '3A3',
      schoolYear: sy,
      nickname: 'Dế Mèn Nhỏ',
      favoriteGenre: 'Cổ tích, Thiên nhiên',
      avatarStamp: 'book',
      createdAt: daysAgoIso(40),
    },
    {
      citizenId: 'FSC2026-5A2',
      fullName: 'Vũ Ngọc Bảo Châu',
      className: '5A2',
      schoolYear: sy,
      nickname: 'Mọt Sách FSC',
      favoriteGenre: 'Truyện ngắn, Nghệ thuật',
      avatarStamp: 'quill',
      createdAt: daysAgoIso(34),
    },
  ];
}

function buildSeedBooks(): BookRecord[] {
  return [
    {
      id: 'bk-1',
      citizenId: 'FSC2026-5A1',
      title: 'Dế Mèn phiêu lưu ký',
      author: 'Tô Hoài',
      moodId: 'amazing',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Đi một ngày đàng, học một sàng khôn — phải biết sửa sai để trưởng thành.',
      reflection: 'Em rất ấn tượng với hành trình trưởng thành của Dế Mèn từ chú dế kiêu căng trở thành người bạn dũng cảm.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Xuất sắc! Em đã thấu hiểu tinh thần tác phẩm.',
      aiEncouragement: 'Nhã Thy nắm rất vững bài học trưởng thành và tình bạn của Dế Mèn.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(2),
    },
    {
      id: 'bk-2',
      citizenId: 'FSC2026-5A1',
      title: 'Hoàng tử bé',
      author: 'Antoine de Saint-Exupéry',
      moodId: 'reflective',
      moodScore: 4,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Người ta chỉ nhìn thấy rõ bằng trái tim. Điều cốt yếu thì mắt thường không thấy được.',
      reflection: 'Cuộc trò chuyện giữa Hoàng tử bé và chú Cáo giúp em hiểu thế nào là trân trọng bạn bè.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Cảm nhận sâu sắc và tinh tế!',
      aiEncouragement: 'Em đã ghi lại đúng câu trích dẫn biểu tượng nhất của cuốn sách.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(6),
    },
    {
      id: 'bk-3',
      citizenId: 'FSC2026-5A1',
      title: 'Chuyện con mèo dạy hải âu bay',
      author: 'Luis Sepúlveda',
      moodId: 'loved',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Chỉ có kẻ nào dám bay thì mới có thể bay được.',
      reflection: 'Chú mèo Zorba giữ trọn ba lời hứa rất cảm động, dạy em sự trách nhiệm và lòng yêu thương.',
      quizScorePercent: 75,
      keywordSolved: true,
      aiFeedbackTitle: 'Hoàn thành xuất sắc thử thách!',
      aiEncouragement: 'Em hiểu rõ ý nghĩa ba lời hứa của Zorba và bài học vượt qua nỗi sợ.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(11),
    },
    {
      id: 'bk-4',
      citizenId: 'FSC2026-5A1',
      title: 'Totto-chan bên cửa sổ',
      author: 'Kuroyanagi Tetsuko',
      moodId: 'amazing',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Em là một cô bé ngoan!',
      reflection: 'Ngôi trường toa tàu Tomoe thật kỳ diệu vì thầy hiệu trưởng luôn lắng nghe mọi học sinh.',
      quizScorePercent: 100,
      keywordSolved: false,
      aiFeedbackTitle: 'Rất tuyệt vời!',
      aiEncouragement: 'Em đã cảm nhận được tình yêu thương trong phương pháp giáo dục ở trường Tomoe.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(18),
    },
    {
      id: 'bk-5',
      citizenId: 'FSC2026-5A1',
      title: 'Cho tôi xin một vé đi tuổi thơ',
      author: 'Nguyễn Nhật Ánh',
      moodId: 'loved',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 4,
      valueRating: 5,
      favoriteQuote: 'Tuổi thơ là thế giới kỳ diệu nơi mọi trò chơi đều có phép màu.',
      reflection: 'Những trò chơi tinh nghịch của cu Mùi khiến em cười mãi và thêm quý quãng thời gian đi học.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Chinh phục Chặng 1 thành công!',
      aiEncouragement: 'Em đã mở khóa Chặng 2 với điểm đọc hiểu tuyệt đối.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(36),
    },
    {
      id: 'bk-6',
      citizenId: 'FSC2026-5A1',
      title: 'Đất rừng phương Nam',
      author: 'Đoàn Giỏi',
      moodId: 'interesting',
      moodScore: 4,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Rừng U Minh hiện lên bao la, kỳ bí và đầy tình người.',
      reflection: 'Em học thêm nhiều điều về thiên nhiên Nam Bộ và lòng dũng cảm của cậu bé An.',
      quizScorePercent: 85,
      keywordSolved: true,
      aiFeedbackTitle: 'Vững vàng ở Chặng 2!',
      aiEncouragement: 'Em ghi nhớ tốt khung cảnh thiên nhiên và các nhân vật tiêu biểu.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(44),
    },
    {
      id: 'bk-7',
      citizenId: 'FSC2026-4A2',
      title: 'Vũ trụ trong vỏ hạt dẻ',
      author: 'Stephen Hawking',
      moodId: 'interesting',
      moodScore: 4,
      contentRating: 5,
      engagingRating: 4,
      valueRating: 5,
      favoriteQuote: 'Hãy luôn ngước nhìn lên những vì sao thay vì cúi xuống đôi chân mình.',
      reflection: 'Cuốn sách giúp em tò mò hơn về hố đen, thời gian và cách các nhà khoa học đặt câu hỏi.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Tư duy khoa học tuyệt vời!',
      aiEncouragement: 'Minh Khôi trả lời rất chính xác các khái niệm thiên văn cơ bản.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(3),
    },
    {
      id: 'bk-8',
      citizenId: 'FSC2026-4A2',
      title: 'Dế Mèn phiêu lưu ký',
      author: 'Tô Hoài',
      moodId: 'loved',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Thế giới loài vật thật sinh động và nhiều bài học sâu sắc.',
      reflection: 'Em thích nhất đoạn Dế Mèn và Dế Trũi kết nghĩa anh em cùng nhau chu du.',
      quizScorePercent: 75,
      keywordSolved: true,
      aiFeedbackTitle: 'Hoàn thành xuất sắc!',
      aiEncouragement: 'Em đã ghi nhớ các tình tiết nổi bật trong chuyến phiêu lưu.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(8),
    },
    {
      id: 'bk-9',
      citizenId: 'FSC2026-4A2',
      title: '10 vạn câu hỏi vì sao — Vũ trụ & Trái Đất',
      author: 'Nhiều tác giả',
      moodId: 'amazing',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 4,
      favoriteQuote: 'Mỗi câu hỏi vì sao là một cánh cửa mở ra khoa học.',
      reflection: 'Em giải đáp được vì sao bầu trời màu xanh và vì sao mặt trăng thay đổi hình dạng.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Khám phá ấn tượng!',
      aiEncouragement: 'Em có nền tảng kiến thức tự nhiên rất tốt.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(14),
    },
    {
      id: 'bk-10',
      citizenId: 'FSC2026-4A2',
      title: 'Hai vạn dặm dưới đáy biển',
      author: 'Jules Verne',
      moodId: 'amazing',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Đại dương ẩn chứa vô vàn kỳ quan đang chờ con người khám phá.',
      reflection: 'Con tàu Nautilus của thuyền trưởng Nemo khiến em mê mẩn từ chương đầu tiên.',
      quizScorePercent: 75,
      keywordSolved: false,
      aiFeedbackTitle: 'Độc giả khám phá xuất sắc!',
      aiEncouragement: 'Chuyến hải hành cùng tàu Nautilus đã được ghi dấu vào Hộ chiếu.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(39),
    },
    {
      id: 'bk-11',
      citizenId: 'FSC2026-5A1',
      title: 'Hoàng tử bé (Bản minh họa đặc biệt)',
      author: 'Antoine de Saint-Exupéry',
      moodId: 'reflective',
      moodScore: 4,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Bạn mãi mãi có trách nhiệm với những gì bạn đã cảm hóa.',
      reflection: 'Mỗi hành tinh nhỏ là một bài học về cách người lớn đôi khi quên mất điều thực sự quan trọng.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Cảm nhận sâu sắc!',
      aiEncouragement: 'Nhã Thy nắm bắt rất rõ thông điệp nhân văn của câu chuyện.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(4),
    },
    {
      id: 'bk-12',
      citizenId: 'FSC2026-5A1',
      title: 'Không gia đình',
      author: 'Hector Malot',
      moodId: 'reflective',
      moodScore: 4,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Nghị lực và lòng nhân ái sẽ soi đường qua mọi gian khó.',
      reflection: 'Cậu bé Rémi và cụ Vitalis dạy em biết kiên cường và yêu thương động vật.',
      quizScorePercent: 75,
      keywordSolved: true,
      aiFeedbackTitle: 'Vượt qua thử thách!',
      aiEncouragement: 'Em hiểu sâu sắc tình thầy trò giữa cụ Vitalis và Rémi.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(12),
    },
    {
      id: 'bk-13',
      citizenId: 'FSC2026-4A2',
      title: 'Chuyện con mèo dạy hải âu bay',
      author: 'Luis Sepúlveda',
      moodId: 'loved',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Thật dễ để yêu thương một kẻ giống mình, nhưng yêu thương một kẻ khác mình thật khó.',
      reflection: 'Tình thương vượt qua mọi sự khác biệt giữa mèo và hải âu rất đáng trân quý.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Tuyệt vời!',
      aiEncouragement: 'Em đã trả lời chính xác 100% các câu hỏi.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(29),
    },
    {
      id: 'bk-14',
      citizenId: 'FSC2026-4A2',
      title: 'Sự tích quả dưa hấu',
      author: 'Truyện cổ tích Việt Nam',
      moodId: 'interesting',
      moodScore: 4,
      contentRating: 5,
      engagingRating: 4,
      valueRating: 5,
      favoriteQuote: 'Của biếu là của lo, của cho là của nợ — lao động tự lực mới là bền vững.',
      reflection: 'Mai An Tiêm rất chăm chỉ và không nản chí dù ở ngoài đảo hoang.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Rất đáng khen!',
      aiEncouragement: 'Minh Khôi nhớ rõ ý nghĩa về tinh thần tự lập của Mai An Tiêm.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(5),
    },
    {
      id: 'bk-15',
      citizenId: 'FSC2026-5A1',
      title: 'Tôi thấy hoa vàng trên cỏ xanh',
      author: 'Nguyễn Nhật Ánh',
      moodId: 'loved',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Tuổi thơ đẹp nhất là khi ta biết yêu thương và chia sẻ cùng người thân.',
      reflection: 'Những trang viết trong trẻo về tình anh em giữa Thiều và Tường khiến em rất xúc động.',
      quizScorePercent: 90,
      keywordSolved: true,
      aiFeedbackTitle: 'Đạt dấu xác nhận!',
      aiEncouragement: 'Em đọc rất chăm chú và nhớ rõ các nhân vật.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(15),
    },
    {
      id: 'bk-16',
      citizenId: 'FSC2026-4A2',
      title: 'Totto-chan bên cửa sổ',
      author: 'Kuroyanagi Tetsuko',
      moodId: 'amazing',
      moodScore: 5,
      contentRating: 5,
      engagingRating: 5,
      valueRating: 5,
      favoriteQuote: 'Mỗi đứa trẻ đều có một tài năng riêng đáng được lắng nghe.',
      reflection: 'Em ước gì lớp học của mình cũng có một buổi dã ngoại cùng những câu chuyện thật hay.',
      quizScorePercent: 100,
      keywordSolved: true,
      aiFeedbackTitle: 'Đọc hiểu tuyệt vời!',
      aiEncouragement: 'Minh Khôi có cảm nhận rất trong trẻo và giàu cảm xúc.',
      aiStampTitle: 'ĐÃ XÁC NHẬN ĐỌC HIỂU',
      completedAt: daysAgoIso(7),
    },
  ];
}

const DEFAULT_LIBRARY_LINKS: LibraryLinks = {
  literature: 'https://thuvien.vn/van-hoc-thieu-nhi',
  science: 'https://thuvien.vn/khoa-hoc-kham-pha',
  lifeSkills: 'https://thuvien.vn/ky-nang-song',
};

function readStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const initial = fallback();
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function getAllCitizens(): CitizenProfile[] {
  return readStorage<CitizenProfile[]>(STORAGE_KEY_CITIZENS, buildSeedCitizens);
}

export function getAllBooks(): BookRecord[] {
  return readStorage<BookRecord[]>(STORAGE_KEY_BOOKS, buildSeedBooks);
}

export function getSchoolRoster(): SchoolRosterStudent[] {
  return readStorage<SchoolRosterStudent[]>(STORAGE_KEY_ROSTER, buildSeedRoster);
}

export function getLibraryLinks(): LibraryLinks {
  return readStorage<LibraryLinks>(STORAGE_KEY_LIBRARY, () => DEFAULT_LIBRARY_LINKS);
}

export function saveLibraryLinks(links: LibraryLinks): LibraryLinks {
  const cleaned: LibraryLinks = {
    literature: links.literature.trim(),
    science: links.science.trim(),
    lifeSkills: links.lifeSkills.trim(),
  };
  writeStorage(STORAGE_KEY_LIBRARY, cleaned);
  return cleaned;
}

export function getSavedSessionCitizenId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY_SESSION);
  } catch {
    return null;
  }
}

export function saveSessionCitizenId(citizenId: string | null): void {
  try {
    if (citizenId) {
      window.localStorage.setItem(STORAGE_KEY_SESSION, normalizeCitizenId(citizenId));
    } else {
      window.localStorage.removeItem(STORAGE_KEY_SESSION);
    }
  } catch {
    // ignore
  }
}

export function getYearWindow(now = new Date()): { start: Date; end: Date; label: string } {
  const startYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const start = new Date(startYear, 6, 1, 0, 0, 0, 0);
  const end = new Date(startYear + 1, 6, 1, 0, 0, 0, 0);
  return {
    start,
    end,
    label: `01/07/${startYear} - 01/07/${startYear + 1}`,
  };
}

export function getMonthWindow(now = new Date()): { start: Date; end: Date; label: string; nextLabel: string } {
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
  const fmt = (d: Date) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  return {
    start,
    end,
    label: `${fmt(start)} - ${fmt(end)}`,
    nextLabel: fmt(end),
  };
}

const STORAGE_KEY_ADMIN_EMAILS = 'hcds_admin_emails_v4';
const STORAGE_KEY_PRIMARY_ADMIN = 'hcds_primary_admin_email_v4';
const STORAGE_KEY_LEGACY_ADMIN_SESSION = 'hcds_admin_session_email_v4';
const STORAGE_KEY_ADMIN_SESSION = 'hcds_admin_session_email_v5';
const STORAGE_KEY_ADMIN_PASSWORDS = 'hcds_admin_pw_hashes_v5';
const STORAGE_KEY_VIEWER_EMAILS = 'hcds_viewer_emails_v4';

interface StoredPasswordRecord {
  salt: string;
  hash: string;
}

function getStoredPasswordMap(): Record<string, StoredPasswordRecord> {
  return readStorage<Record<string, StoredPasswordRecord>>(STORAGE_KEY_ADMIN_PASSWORDS, () => ({}));
}

function saveStoredPasswordMap(map: Record<string, StoredPasswordRecord>): void {
  writeStorage(STORAGE_KEY_ADMIN_PASSWORDS, map);
}

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic digest if Web Crypto Subtle is unavailable
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function hasAdminPassword(rawEmail: string): boolean {
  const email = rawEmail.trim().toLowerCase();
  if (!email) return false;
  const map = getStoredPasswordMap();
  return Boolean(map[email]?.hash);
}

export function getPrimaryAdminEmail(): string | null {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY_PRIMARY_ADMIN);
    return val ? val.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function getAdminSessionEmail(): string | null {
  try {
    // Clear legacy non-password localStorage session if present
    window.localStorage.removeItem(STORAGE_KEY_LEGACY_ADMIN_SESSION);
    const val = window.sessionStorage.getItem(STORAGE_KEY_ADMIN_SESSION);
    const email = val ? val.trim().toLowerCase() : null;
    if (!email) return null;
    // Session is only valid if account has a configured password
    if (!hasAdminPassword(email)) {
      window.sessionStorage.removeItem(STORAGE_KEY_ADMIN_SESSION);
      return null;
    }
    return email;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY_ADMIN_SESSION);
    window.localStorage.removeItem(STORAGE_KEY_LEGACY_ADMIN_SESSION);
  } catch {
    // ignore
  }
}

export function getAdminEmails(): string[] {
  const list = readStorage<string[]>(STORAGE_KEY_ADMIN_EMAILS, () => []);
  const primary = getPrimaryAdminEmail();
  if (primary && !list.includes(primary)) {
    return [primary, ...list];
  }
  return list;
}

export function saveAdminEmails(emails: string[]): string[] {
  const primary = getPrimaryAdminEmail();
  const base = primary ? [primary, ...emails] : emails;
  const cleaned = Array.from(
    new Set(base.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );
  writeStorage(STORAGE_KEY_ADMIN_EMAILS, cleaned);
  return cleaned;
}

export function getViewerEmails(): string[] {
  return readStorage<string[]>(STORAGE_KEY_VIEWER_EMAILS, () => []);
}

export function saveViewerEmails(emails: string[]): string[] {
  const cleaned = Array.from(
    new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );
  writeStorage(STORAGE_KEY_VIEWER_EMAILS, cleaned);
  return cleaned;
}

export async function loginAdminWithPassword(
  rawEmail: string,
  rawPassword: string,
  confirmPassword?: string
): Promise<{
  email: string;
  role: 'admin' | 'viewer';
  isFirstClaim: boolean;
  passwordCreated: boolean;
}> {
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Vui lòng nhập địa chỉ email hợp lệ (ví dụ: giaovien@fpt.edu.vn).');
  }
  if (!password || password.length < 6) {
    throw new Error('Mật khẩu quản trị phải có tối thiểu 6 ký tự.');
  }

  const primary = getPrimaryAdminEmail();
  const admins = getAdminEmails();
  const viewers = getViewerEmails();
  const pwMap = getStoredPasswordMap();

  // Case 1: First email ever to log into Admin becomes the permanent Primary Admin
  if (!primary && admins.length === 0) {
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new Error('Mật khẩu xác nhận chưa khớp. Vui lòng kiểm tra lại.');
    }
    const salt = generateSalt();
    const hash = await hashPasswordWithSalt(password, salt);
    pwMap[email] = { salt, hash };
    saveStoredPasswordMap(pwMap);
    try {
      window.localStorage.setItem(STORAGE_KEY_PRIMARY_ADMIN, email);
      window.sessionStorage.setItem(STORAGE_KEY_ADMIN_SESSION, email);
    } catch {
      // ignore
    }
    writeStorage(STORAGE_KEY_ADMIN_EMAILS, [email]);
    return { email, role: 'admin', isFirstClaim: true, passwordCreated: true };
  }

  // Determine authorization role
  const isAdmin = email === primary || admins.includes(email);
  const isViewer = !isAdmin && viewers.includes(email);
  if (!isAdmin && !isViewer) {
    throw new Error(
      `Email "${email}" chưa được phân quyền vào Trang Quản Trị. Email Quản trị gốc là "${primary ?? admins[0]}".`
    );
  }
  const role: 'admin' | 'viewer' = isAdmin ? 'admin' : 'viewer';

  // Case 2: Authorized account setting its initial password (newly invited or upgraded)
  const existingRecord = pwMap[email];
  if (!existingRecord?.hash) {
    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw new Error('Mật khẩu xác nhận chưa khớp. Vui lòng nhập lại.');
    }
    const salt = generateSalt();
    const hash = await hashPasswordWithSalt(password, salt);
    pwMap[email] = { salt, hash };
    saveStoredPasswordMap(pwMap);
    try {
      window.sessionStorage.setItem(STORAGE_KEY_ADMIN_SESSION, email);
    } catch {
      // ignore
    }
    return { email, role, isFirstClaim: false, passwordCreated: true };
  }

  // Case 3: Verify existing password hash
  const computed = await hashPasswordWithSalt(password, existingRecord.salt);
  if (computed !== existingRecord.hash) {
    throw new Error('Mật khẩu quản trị chưa chính xác. Vui lòng kiểm tra và thử lại.');
  }

  try {
    window.sessionStorage.setItem(STORAGE_KEY_ADMIN_SESSION, email);
  } catch {
    // ignore
  }
  return { email, role, isFirstClaim: false, passwordCreated: false };
}

export async function changeAdminPassword(
  rawEmail: string,
  currentPassword: string,
  newPassword: string,
  confirmNewPassword: string
): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const pwMap = getStoredPasswordMap();
  const existing = pwMap[email];
  if (!existing?.hash) {
    throw new Error('Không tìm thấy thông tin mật khẩu của tài khoản này.');
  }
  const currentHash = await hashPasswordWithSalt(currentPassword, existing.salt);
  if (currentHash !== existing.hash) {
    throw new Error('Mật khẩu hiện tại chưa chính xác.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Mật khẩu mới phải có tối thiểu 6 ký tự.');
  }
  if (newPassword !== confirmNewPassword) {
    throw new Error('Mật khẩu mới và xác nhận mật khẩu chưa khớp.');
  }
  const salt = generateSalt();
  const hash = await hashPasswordWithSalt(newPassword, salt);
  pwMap[email] = { salt, hash };
  saveStoredPasswordMap(pwMap);
}

export function loginAdminByEmail(rawEmail: string): {
  email: string;
  role: 'admin' | 'viewer';
  isFirstClaim: boolean;
} {
  throw new Error(
    `Tài khoản "${rawEmail}" cần đăng nhập bằng Email và Mật khẩu để truy cập Trang Quản Trị.`
  );
}

export function computeCitizenStats(
  citizenId: string,
  allBooks?: BookRecord[],
  allCitizens?: CitizenProfile[]
): CitizenStats {
  const normalized = normalizeCitizenId(citizenId);
  const everyBook = allBooks ?? getAllBooks();
  const everyCitizen = allCitizens ?? getAllCitizens();

  const books = everyBook
    .filter((b) => normalizeCitizenId(b.citizenId) === normalized)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

  const now = new Date();
  const mWin = getMonthWindow(now);
  const yWin = getYearWindow(now);

  const monthlyBooks = books.filter((b) => {
    const t = new Date(b.completedAt).getTime();
    return t >= mWin.start.getTime() && t < mWin.end.getTime();
  }).length;

  const yearlyBooks = books.filter((b) => {
    const t = new Date(b.completedAt).getTime();
    return t >= yWin.start.getTime() && t < yWin.end.getTime();
  }).length;

  const totalBooks = books.length;
  const avgQuizScore =
    totalBooks > 0
      ? Math.round(books.reduce((sum, b) => sum + b.quizScorePercent, 0) / totalBooks)
      : 0;
  const avgBookRating =
    totalBooks > 0
      ? Number(
          (
            books.reduce((sum, b) => sum + (b.contentRating + b.engagingRating + b.valueRating) / 3, 0) /
            totalBooks
          ).toFixed(1)
        )
      : 0;

  const lastReadAt = books[0]?.completedAt ?? null;
  const daysSinceLastRead = lastReadAt
    ? Math.max(0, Math.floor((now.getTime() - new Date(lastReadAt).getTime()) / (1000 * 60 * 60 * 24)))
    : null;

  // Compute monthly, yearly, and overall ranks across all citizens
  const rankForFilter = (filterFn: (b: BookRecord) => boolean): number => {
    const counts = everyCitizen.map((c) => {
      const cid = normalizeCitizenId(c.citizenId);
      const cBooks = everyBook.filter(
        (b) => normalizeCitizenId(b.citizenId) === cid && filterFn(b)
      );
      const avg =
        cBooks.length > 0
          ? cBooks.reduce((s, b) => s + b.quizScorePercent, 0) / cBooks.length
          : 0;
      return { cid, count: cBooks.length, avg, name: c.fullName };
    });
    counts.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.avg !== a.avg) return b.avg - a.avg;
      return a.name.localeCompare(b.name, 'vi');
    });
    const idx = counts.findIndex((c) => c.cid === normalized);
    return idx >= 0 ? idx + 1 : counts.length + 1;
  };

  const monthlyRank = rankForFilter((b) => {
    const t = new Date(b.completedAt).getTime();
    return t >= mWin.start.getTime() && t < mWin.end.getTime();
  });
  const yearlyRank = rankForFilter((b) => {
    const t = new Date(b.completedAt).getTime();
    return t >= yWin.start.getTime() && t < yWin.end.getTime();
  });
  const overallRank = rankForFilter(() => true);

  return {
    totalBooks,
    monthlyBooks,
    yearlyBooks,
    avgQuizScore,
    avgBookRating,
    lastReadAt,
    daysSinceLastRead,
    stage: getStageForBookCount(totalBooks),
    bonusStars: Math.max(0, totalBooks - 20),
    monthlyRank,
    yearlyRank,
    overallRank,
  };
}

export function getCitizenBundle(citizenId: string): {
  citizen: CitizenProfile;
  stats: CitizenStats;
  books: BookRecord[];
} | null {
  const normalized = normalizeCitizenId(citizenId);
  const citizens = getAllCitizens();
  const citizen = citizens.find((c) => normalizeCitizenId(c.citizenId) === normalized);
  if (!citizen) return null;
  const allBooks = getAllBooks();
  const books = allBooks
    .filter((b) => normalizeCitizenId(b.citizenId) === normalized)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  return {
    citizen,
    stats: computeCitizenStats(normalized, allBooks, citizens),
    books,
  };
}

export function loginCitizen(fullName: string, citizenId: string): {
  citizen: CitizenProfile;
  stats: CitizenStats;
  books: BookRecord[];
} {
  const normalized = normalizeCitizenId(citizenId);
  const cleanedName = fullName.trim().toLowerCase();
  if (!normalized || !cleanedName) {
    throw new Error('Vui lòng nhập đầy đủ Họ và tên cùng Mã ID Hộ chiếu.');
  }
  const bundle = getCitizenBundle(normalized);
  if (!bundle) {
    throw new Error(
      `Không tìm thấy Hộ chiếu mang mã "${normalized}". Nếu bạn chưa có Hộ chiếu, hãy chọn mục "Đăng ký Hộ chiếu mới".`
    );
  }
  if (bundle.citizen.fullName.trim().toLowerCase() !== cleanedName) {
    throw new Error(
      `Họ và tên chưa khớp với mã ID "${normalized}". Vui lòng kiểm tra lại chính tả có dấu.`
    );
  }
  saveSessionCitizenId(normalized);
  return bundle;
}

export function registerCitizen(input: {
  fullName: string;
  citizenId: string;
  className: string;
  schoolYear: string;
  nickname: string;
  favoriteGenre: string;
  avatarStamp?: AvatarStampId;
}): {
  citizen: CitizenProfile;
  stats: CitizenStats;
  books: BookRecord[];
} {
  const normalized = normalizeCitizenId(input.citizenId);
  const fullName = input.fullName.trim();
  const nickname = input.nickname.trim();
  const favoriteGenre = input.favoriteGenre.trim();
  const className = input.className.trim() || 'FSC';
  const schoolYear = input.schoolYear.trim() || getCurrentSchoolYear();

  if (!fullName || !normalized || !nickname || !favoriteGenre) {
    throw new Error('Vui lòng điền đầy đủ các thông tin bắt buộc để kích hoạt Hộ chiếu.');
  }

  const citizens = getAllCitizens();
  const existing = citizens.find((c) => normalizeCitizenId(c.citizenId) === normalized);
  if (existing) {
    throw new Error(
      `Mã ID "${normalized}" đã được kích hoạt Hộ chiếu. Vui lòng chuyển sang tab "Đã có tài khoản" để đăng nhập.`
    );
  }

  const newCitizen: CitizenProfile = {
    citizenId: normalized,
    fullName,
    className,
    schoolYear,
    nickname,
    favoriteGenre,
    avatarStamp: input.avatarStamp ?? 'book',
    avatarPhoto: DEFAULT_READER_PORTRAIT,
    createdAt: new Date().toISOString(),
  };

  const nextCitizens = [newCitizen, ...citizens];
  writeStorage(STORAGE_KEY_CITIZENS, nextCitizens);

  const roster = getSchoolRoster();
  if (!roster.some((s) => normalizeCitizenId(s.citizenId) === normalized)) {
    writeStorage(STORAGE_KEY_ROSTER, [
      { citizenId: normalized, fullName, className, schoolYear },
      ...roster,
    ]);
  }

  saveSessionCitizenId(normalized);
  return {
    citizen: newCitizen,
    stats: computeCitizenStats(normalized, undefined, nextCitizens),
    books: [],
  };
}

export function updateCitizenProfile(
  citizenId: string,
  patch: {
    fullName?: string;
    className: string;
    schoolYear: string;
    nickname: string;
    favoriteGenre: string;
  }
): { citizen: CitizenProfile; stats: CitizenStats; books: BookRecord[] } {
  const normalized = normalizeCitizenId(citizenId);
  const citizens = getAllCitizens();
  const idx = citizens.findIndex((c) => normalizeCitizenId(c.citizenId) === normalized);
  if (idx === -1) {
    throw new Error('Không tìm thấy tài khoản công dân đọc sách để cập nhật.');
  }

  const updated: CitizenProfile = {
    ...citizens[idx],
    fullName: patch.fullName?.trim() || citizens[idx].fullName,
    className: patch.className.trim() || citizens[idx].className,
    schoolYear: patch.schoolYear.trim() || citizens[idx].schoolYear,
    nickname: patch.nickname.trim() || citizens[idx].nickname,
    favoriteGenre: patch.favoriteGenre.trim() || citizens[idx].favoriteGenre,
  };
  citizens[idx] = updated;
  writeStorage(STORAGE_KEY_CITIZENS, citizens);

  const roster = getSchoolRoster();
  const rIdx = roster.findIndex((r) => normalizeCitizenId(r.citizenId) === normalized);
  if (rIdx !== -1) {
    roster[rIdx] = {
      ...roster[rIdx],
      fullName: updated.fullName,
      className: updated.className,
      schoolYear: updated.schoolYear,
    };
    writeStorage(STORAGE_KEY_ROSTER, roster);
  }

  const bundle = getCitizenBundle(normalized);
  if (!bundle) throw new Error('Không thể tải lại dữ liệu Hộ chiếu.');
  return bundle;
}

export function updateCitizenAvatar(
  citizenId: string,
  payload: { avatarStamp?: AvatarStampId; avatarPhoto?: string | null }
): { citizen: CitizenProfile; stats: CitizenStats; books: BookRecord[] } {
  const normalized = normalizeCitizenId(citizenId);
  const citizens = getAllCitizens();
  const idx = citizens.findIndex((c) => normalizeCitizenId(c.citizenId) === normalized);
  if (idx === -1) {
    throw new Error('Không tìm thấy Hộ chiếu để cập nhật ảnh đại diện.');
  }

  const current = citizens[idx];
  const updated: CitizenProfile = {
    ...current,
    avatarStamp: payload.avatarStamp ?? current.avatarStamp,
    avatarPhoto:
      payload.avatarPhoto === null
        ? undefined
        : payload.avatarPhoto !== undefined
          ? payload.avatarPhoto
          : current.avatarPhoto,
  };
  citizens[idx] = updated;
  writeStorage(STORAGE_KEY_CITIZENS, citizens);

  const bundle = getCitizenBundle(normalized);
  if (!bundle) throw new Error('Không thể tải lại dữ liệu Hộ chiếu.');
  return bundle;
}

export function recordConfirmedBook(
  citizenId: string,
  draft: CheckInDraft,
  evaluation: {
    scorePercent: number;
    keywordSolved: boolean;
    feedbackTitle: string;
    encouragement: string;
    stampTitle: string;
  }
): BookRecord {
  const normalized = normalizeCitizenId(citizenId);
  const mood = getMoodById(draft.moodId);
  const newBook: BookRecord = {
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    citizenId: normalized,
    title: draft.title.trim(),
    author: draft.author.trim() || 'Đang cập nhật',
    moodId: draft.moodId,
    moodScore: mood.score,
    contentRating: draft.contentRating,
    engagingRating: draft.engagingRating,
    valueRating: draft.valueRating,
    favoriteQuote: draft.favoriteQuote.trim(),
    reflection: draft.reflection.trim(),
    quizScorePercent: evaluation.scorePercent,
    keywordSolved: evaluation.keywordSolved,
    aiFeedbackTitle: evaluation.feedbackTitle,
    aiEncouragement: evaluation.encouragement,
    aiStampTitle: evaluation.stampTitle,
    completedAt: new Date().toISOString(),
  };

  const allBooks = getAllBooks();
  writeStorage(STORAGE_KEY_BOOKS, [newBook, ...allBooks]);
  return newBook;
}

export function computeLeaderboard(): LeaderboardData {
  const citizens = getAllCitizens();
  const books = getAllBooks();
  const now = new Date();
  const mWin = getMonthWindow(now);
  const yWin = getYearWindow(now);

  const buildTop5 = (filterFn: (book: BookRecord) => boolean): LeaderboardEntry[] => {
    const map = new Map<string, { count: number; scoreSum: number }>();
    for (const book of books) {
      if (!filterFn(book)) continue;
      const key = normalizeCitizenId(book.citizenId);
      const cur = map.get(key) ?? { count: 0, scoreSum: 0 };
      cur.count += 1;
      cur.scoreSum += book.quizScorePercent;
      map.set(key, cur);
    }

    const list: Omit<LeaderboardEntry, 'rank'>[] = [];
    for (const citizen of citizens) {
      const key = normalizeCitizenId(citizen.citizenId);
      const stat = map.get(key);
      if (!stat || stat.count === 0) continue;
      list.push({
        citizenId: citizen.citizenId,
        fullName: citizen.fullName,
        className: citizen.className,
        nickname: citizen.nickname,
        avatarStamp: citizen.avatarStamp,
        avatarPhoto: citizen.avatarPhoto,
        bookCount: stat.count,
        avgQuizScore: Math.round(stat.scoreSum / stat.count),
      });
    }

    list.sort((a, b) => {
      if (b.bookCount !== a.bookCount) return b.bookCount - a.bookCount;
      if (b.avgQuizScore !== a.avgQuizScore) return b.avgQuizScore - a.avgQuizScore;
      return a.fullName.localeCompare(b.fullName, 'vi');
    });

    return list.slice(0, 5).map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  };

  return {
    monthly: {
      period: 'monthly',
      label: 'Theo tháng',
      rangeLabel: mWin.label,
      entries: buildTop5((b) => {
        const t = new Date(b.completedAt).getTime();
        return t >= mWin.start.getTime() && t < mWin.end.getTime();
      }),
    },
    yearly: {
      period: 'yearly',
      label: 'Theo năm',
      rangeLabel: yWin.label,
      entries: buildTop5((b) => {
        const t = new Date(b.completedAt).getTime();
        return t >= yWin.start.getTime() && t < yWin.end.getTime();
      }),
    },
    allTime: {
      period: 'allTime',
      label: 'Toàn bộ',
      rangeLabel: 'Tích lũy toàn bộ thời gian',
      entries: buildTop5(() => true),
    },
    nextUpdateLabel: mWin.nextLabel,
  };
}

export function computeTopRecommendedBooks(limit = 10): {
  books: RecommendedBook[];
  communityCount: number;
} {
  const allBooks = getAllBooks();
  const grouped = new Map<
    string,
    { title: string; author: string; count: number; ratingSum: number; latestQuote?: string }
  >();

  for (const book of allBooks) {
    const key = book.title.trim().toLowerCase();
    const avgR = (book.contentRating + book.engagingRating + book.valueRating) / 3;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      existing.ratingSum += avgR;
      if (!existing.latestQuote && book.favoriteQuote) {
        existing.latestQuote = book.favoriteQuote;
      }
    } else {
      grouped.set(key, {
        title: book.title.trim(),
        author: book.author.trim(),
        count: 1,
        ratingSum: avgR,
        latestQuote: book.favoriteQuote || undefined,
      });
    }
  }

  const sorted = [...grouped.values()]
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.ratingSum / b.count - a.ratingSum / a.count;
    })
    .slice(0, limit)
    .map((item) => ({
      title: item.title,
      author: item.author,
      readCount: item.count,
      avgRating: Number((item.ratingSum / item.count).toFixed(1)),
      latestQuote: item.latestQuote,
    }));

  return {
    books: sorted,
    communityCount: allBooks.length,
  };
}

export function addSchoolRosterStudent(student: SchoolRosterStudent): SchoolRosterStudent[] {
  const normalized = normalizeCitizenId(student.citizenId);
  if (!normalized || !student.fullName.trim()) {
    throw new Error('Vui lòng nhập đầy đủ Mã học sinh và Họ tên.');
  }
  const roster = getSchoolRoster();
  if (roster.some((s) => normalizeCitizenId(s.citizenId) === normalized)) {
    throw new Error(`Mã học sinh "${normalized}" đã tồn tại trong danh sách trường.`);
  }
  const next = [
    {
      citizenId: normalized,
      fullName: student.fullName.trim(),
      className: student.className.trim() || 'FSC',
      schoolYear: student.schoolYear.trim() || getCurrentSchoolYear(),
    },
    ...roster,
  ];
  writeStorage(STORAGE_KEY_ROSTER, next);
  return next;
}

export function removeSchoolRosterStudent(citizenId: string): SchoolRosterStudent[] {
  const normalized = normalizeCitizenId(citizenId);
  const next = getSchoolRoster().filter((s) => normalizeCitizenId(s.citizenId) !== normalized);
  writeStorage(STORAGE_KEY_ROSTER, next);
  return next;
}

export function deleteCitizenAccount(citizenId: string): void {
  const normalized = normalizeCitizenId(citizenId);
  const citizens = getAllCitizens().filter((c) => normalizeCitizenId(c.citizenId) !== normalized);
  const books = getAllBooks().filter((b) => normalizeCitizenId(b.citizenId) === normalized ? false : true);
  writeStorage(STORAGE_KEY_CITIZENS, citizens);
  writeStorage(STORAGE_KEY_BOOKS, books);
  if (getSavedSessionCitizenId() === normalized) {
    saveSessionCitizenId(null);
  }
}

export function buildCsvReport(mode: 'monthly' | 'yearly' | 'allTime' | 'full'): string {
  const citizens = getAllCitizens();
  const books = getAllBooks();

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[][] = [
    [
      'Mã chuẩn (Citizen ID)',
      'Họ và tên',
      'Lớp học',
      'Biệt danh đọc sách',
      'Năm học',
      'Số sách tháng',
      'Số sách năm',
      'Tổng sách toàn thời gian',
      'Hạng tổng',
      'Điểm check TB (%)',
      'Đánh giá sách TB (/5)',
      'Trạng thái hoạt động',
      'Danh sách sách đã đọc',
    ],
  ];

  const enriched = citizens.map((c) => {
    const stats = computeCitizenStats(c.citizenId, books, citizens);
    const citizenBooks = books
      .filter((b) => normalizeCitizenId(b.citizenId) === normalizeCitizenId(c.citizenId))
      .map((b) => b.title)
      .join(' | ');
    return { citizen: c, stats, citizenBooks };
  });

  enriched.sort((a, b) => {
    if (mode === 'monthly') return b.stats.monthlyBooks - a.stats.monthlyBooks;
    if (mode === 'yearly') return b.stats.yearlyBooks - a.stats.yearlyBooks;
    return b.stats.totalBooks - a.stats.totalBooks;
  });

  for (const item of enriched) {
    const status =
      item.stats.totalBooks === 0
        ? 'Chưa có sách'
        : (item.stats.daysSinceLastRead ?? 99) <= 14
          ? 'Hoạt động tốt'
          : 'Cần nhắc đọc';
    rows.push([
      item.citizen.citizenId,
      item.citizen.fullName,
      item.citizen.className,
      item.citizen.nickname,
      item.citizen.schoolYear,
      String(item.stats.monthlyBooks),
      String(item.stats.yearlyBooks),
      String(item.stats.totalBooks),
      `#${item.stats.overallRank}`,
      String(item.stats.avgQuizScore),
      String(item.stats.avgBookRating),
      status,
      item.citizenBooks,
    ]);
  }

  return '\uFEFF' + rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}
