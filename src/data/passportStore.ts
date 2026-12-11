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
  StudentGender,
} from '../types/passport';

const STORAGE_KEY_CITIZENS = 'hcds_citizens_v3';
const STORAGE_KEY_BOOKS = 'hcds_books_v3';
const STORAGE_KEY_ROSTER = 'hcds_roster_v3';
const STORAGE_KEY_LIBRARY = 'hcds_library_links_v3';
const STORAGE_KEY_SESSION = 'hcds_active_citizen_id_v3';

export const DEFAULT_READER_PORTRAIT =
  '/src/assets/images/reader_portrait_default_1796869421993.jpg';
export const BOY_READER_PORTRAIT =
  '/src/assets/images/reader_avatar_boy_1796951658693.jpg';
export const GIRL_READER_PORTRAIT =
  '/src/assets/images/reader_avatar_girl_1796951660709.jpg';
export const HERO_LIBRARY_BOY =
  '/src/assets/images/hero_library_boy_1796951660210.jpg';
export const HERO_LIBRARY_GIRL =
  '/src/assets/images/hero_library_girl_1796951659227.jpg';

const FEMALE_NAME_TOKENS = new Set([
  'thị', 'thi', 'ngọc', 'ngoc', 'nhã', 'nha', 'thy', 'thư', 'thu', 'hân', 'han',
  'châu', 'chau', 'linh', 'trang', 'thảo', 'thao', 'hương', 'huong', 'lan', 'mai',
  'my', 'nhi', 'phương', 'phuong', 'quỳnh', 'quynh', 'vy', 'yến', 'yen', 'chi',
  'diệp', 'diep', 'trâm', 'tram', 'ngân', 'ngan', 'uyên', 'uyen', 'hà', 'ha',
  'vân', 'van', 'trinh', 'huyền', 'huyen', 'nhung', 'tâm', 'tam', 'bích', 'bich',
  'tuyết', 'tuyet', 'như', 'nhu', 'yên', 'hồng', 'hong', 'hoa', 'cúc', 'cuc',
  'nga', 'nguyệt', 'nguyet', 'đào', 'dao', 'diễm', 'diem', 'hiền', 'hien',
]);

export function inferGenderFromName(fullName: string): StudentGender {
  const tokens = fullName
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return 'male';
  // Check middle/given name tokens (skip family name at index 0)
  const givenTokens = tokens.length > 1 ? tokens.slice(1) : tokens;
  if (givenTokens.some((t) => FEMALE_NAME_TOKENS.has(t))) {
    return 'female';
  }
  return 'male';
}

export function resolveCitizenGender(
  citizen: Pick<CitizenProfile, 'gender' | 'fullName'>
): StudentGender {
  if (citizen.gender === 'male' || citizen.gender === 'female') {
    return citizen.gender;
  }
  return inferGenderFromName(citizen.fullName);
}

export function getDefaultPortraitForGender(gender: StudentGender): string {
  return gender === 'female' ? GIRL_READER_PORTRAIT : BOY_READER_PORTRAIT;
}

export function getHeroBannerForGender(gender: StudentGender): string {
  return gender === 'female' ? HERO_LIBRARY_GIRL : HERO_LIBRARY_BOY;
}

export function isPresetReaderPortrait(photoUrl?: string): boolean {
  return (
    !photoUrl ||
    photoUrl === DEFAULT_READER_PORTRAIT ||
    photoUrl === BOY_READER_PORTRAIT ||
    photoUrl === GIRL_READER_PORTRAIT
  );
}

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
      gender: 'male',
      avatarStamp: 'book',
      avatarPhoto: BOY_READER_PORTRAIT,
      createdAt: daysAgoIso(10),
    },
    {
      citizenId: 'FSC2026-5A1',
      fullName: 'Lê Khánh Nhã Thy',
      className: '5A1',
      schoolYear: sy,
      nickname: 'Chú Lính Chì',
      favoriteGenre: 'Văn học thiếu nhi, Phiêu lưu',
      gender: 'female',
      avatarStamp: 'compass',
      avatarPhoto: GIRL_READER_PORTRAIT,
      createdAt: daysAgoIso(65),
    },
    {
      citizenId: 'FSC2026-4A2',
      fullName: 'Nguyễn Minh Khôi',
      className: '4A2',
      schoolYear: sy,
      nickname: 'Nhà Thám Hiểm Sao',
      favoriteGenre: 'Khoa học, Thiên văn',
      gender: 'male',
      avatarStamp: 'globe',
      avatarPhoto: BOY_READER_PORTRAIT,
      createdAt: daysAgoIso(58),
    },
    {
      citizenId: 'FSC2026-6A1',
      fullName: 'Trần Gia Hân',
      className: '6A1',
      schoolYear: sy,
      nickname: 'Cú Đọc Sách',
      favoriteGenre: 'Trinh thám, Kỹ năng sống',
      gender: 'female',
      avatarStamp: 'owl',
      avatarPhoto: GIRL_READER_PORTRAIT,
      createdAt: daysAgoIso(52),
    },
    {
      citizenId: 'FSC2026-3A3',
      fullName: 'Phạm Hoàng Bách',
      className: '3A3',
      schoolYear: sy,
      nickname: 'Dế Mèn Nhỏ',
      favoriteGenre: 'Cổ tích, Thiên nhiên',
      gender: 'male',
      avatarStamp: 'book',
      avatarPhoto: BOY_READER_PORTRAIT,
      createdAt: daysAgoIso(40),
    },
    {
      citizenId: 'FSC2026-5A2',
      fullName: 'Vũ Ngọc Bảo Châu',
      className: '5A2',
      schoolYear: sy,
      nickname: 'Mọt Sách FSC',
      favoriteGenre: 'Truyện ngắn, Nghệ thuật',
      gender: 'female',
      avatarStamp: 'quill',
      avatarPhoto: GIRL_READER_PORTRAIT,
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

const LEGACY_CLIENT_ADMIN_KEYS = [
  'hcds_admin_emails_v4',
  'hcds_primary_admin_email_v4',
  'hcds_admin_session_email_v4',
  'hcds_admin_session_email_v5',
  'hcds_admin_pw_hashes_v5',
  'hcds_viewer_emails_v4',
];

export function purgeLegacyClientAdminStorage(): void {
  if (typeof window === 'undefined') return;
  for (const key of LEGACY_CLIENT_ADMIN_KEYS) {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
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
  gender?: StudentGender;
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
  const gender: StudentGender = input.gender ?? inferGenderFromName(fullName);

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
    gender,
    avatarStamp: input.avatarStamp ?? 'book',
    avatarPhoto: getDefaultPortraitForGender(gender),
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
    gender?: StudentGender;
  }
): { citizen: CitizenProfile; stats: CitizenStats; books: BookRecord[] } {
  const normalized = normalizeCitizenId(citizenId);
  const citizens = getAllCitizens();
  const idx = citizens.findIndex((c) => normalizeCitizenId(c.citizenId) === normalized);
  if (idx === -1) {
    throw new Error('Không tìm thấy tài khoản công dân đọc sách để cập nhật.');
  }

  const current = citizens[idx];
  const nextFullName = patch.fullName?.trim() || current.fullName;
  const nextGender: StudentGender =
    patch.gender ?? current.gender ?? inferGenderFromName(nextFullName);
  const nextAvatarPhoto =
    patch.gender && isPresetReaderPortrait(current.avatarPhoto)
      ? getDefaultPortraitForGender(nextGender)
      : current.avatarPhoto;

  const updated: CitizenProfile = {
    ...current,
    fullName: nextFullName,
    className: patch.className.trim() || current.className,
    schoolYear: patch.schoolYear.trim() || current.schoolYear,
    nickname: patch.nickname.trim() || current.nickname,
    favoriteGenre: patch.favoriteGenre.trim() || current.favoriteGenre,
    gender: nextGender,
    avatarPhoto: nextAvatarPhoto,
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
  const inferredPresetGender: StudentGender | undefined =
    payload.avatarPhoto === BOY_READER_PORTRAIT
      ? 'male'
      : payload.avatarPhoto === GIRL_READER_PORTRAIT
        ? 'female'
        : current.gender;

  const updated: CitizenProfile = {
    ...current,
    gender: inferredPresetGender,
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
        gender: resolveCitizenGender(citizen),
        avatarStamp: citizen.avatarStamp,
        avatarPhoto:
          citizen.avatarPhoto && citizen.avatarPhoto !== DEFAULT_READER_PORTRAIT
            ? citizen.avatarPhoto
            : getDefaultPortraitForGender(resolveCitizenGender(citizen)),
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

export interface BulkStudentImportInput {
  citizenId: string;
  fullName: string;
  className: string;
  schoolYear?: string;
  gender?: StudentGender;
  nickname?: string;
  favoriteGenre?: string;
}

export interface BulkStudentImportResult {
  addedRoster: number;
  updatedRoster: number;
  skippedRoster: number;
  createdPassports: number;
  updatedPassports: number;
}

export function importSchoolStudentsBulk(
  rows: BulkStudentImportInput[],
  options: { activatePassports?: boolean; overwriteExisting?: boolean } = {}
): BulkStudentImportResult {
  const { activatePassports = true, overwriteExisting = false } = options;
  const defaultSchoolYear = getCurrentSchoolYear();

  const roster = [...getSchoolRoster()];
  const rosterIndexById = new Map<string, number>();
  roster.forEach((s, idx) => rosterIndexById.set(normalizeCitizenId(s.citizenId), idx));

  const citizens = [...getAllCitizens()];
  const citizenIndexById = new Map<string, number>();
  citizens.forEach((c, idx) => citizenIndexById.set(normalizeCitizenId(c.citizenId), idx));

  let addedRoster = 0;
  let updatedRoster = 0;
  let skippedRoster = 0;
  let createdPassports = 0;
  let updatedPassports = 0;

  const newRosterItems: SchoolRosterStudent[] = [];
  const newCitizenItems: CitizenProfile[] = [];
  const seenInBatch = new Set<string>();

  for (const raw of rows) {
    const normalizedId = normalizeCitizenId(raw.citizenId);
    const fullName = raw.fullName.trim();
    if (!normalizedId || !fullName || seenInBatch.has(normalizedId)) {
      skippedRoster += 1;
      continue;
    }
    seenInBatch.add(normalizedId);

    const className = raw.className.trim() || 'FSC';
    const schoolYear = raw.schoolYear?.trim() || defaultSchoolYear;
    const resolvedGender: StudentGender = raw.gender ?? inferGenderFromName(fullName);

    const existingRosterIdx = rosterIndexById.get(normalizedId);
    if (existingRosterIdx === undefined) {
      newRosterItems.push({
        citizenId: normalizedId,
        fullName,
        className,
        schoolYear,
      });
      addedRoster += 1;
    } else if (overwriteExisting) {
      roster[existingRosterIdx] = {
        citizenId: normalizedId,
        fullName,
        className,
        schoolYear,
      };
      updatedRoster += 1;
    } else {
      skippedRoster += 1;
    }

    if (activatePassports) {
      const existingCitizenIdx = citizenIndexById.get(normalizedId);
      const firstToken = fullName.split(/\s+/).filter(Boolean).pop() || 'Reader';
      const defaultNickname = raw.nickname?.trim() || `Reader ${firstToken}`;
      const defaultGenre = raw.favoriteGenre?.trim() || 'Văn học thiếu nhi, Khám phá';

      if (existingCitizenIdx === undefined) {
        newCitizenItems.push({
          citizenId: normalizedId,
          fullName,
          className,
          schoolYear,
          nickname: defaultNickname,
          favoriteGenre: defaultGenre,
          gender: resolvedGender,
          avatarStamp: 'book',
          avatarPhoto: getDefaultPortraitForGender(resolvedGender),
          createdAt: new Date().toISOString(),
        });
        createdPassports += 1;
      } else if (overwriteExisting) {
        const cur = citizens[existingCitizenIdx];
        const nextAvatarPhoto = isPresetReaderPortrait(cur.avatarPhoto)
          ? getDefaultPortraitForGender(resolvedGender)
          : cur.avatarPhoto;
        citizens[existingCitizenIdx] = {
          ...cur,
          fullName,
          className,
          schoolYear,
          gender: resolvedGender,
          nickname: raw.nickname?.trim() || cur.nickname,
          favoriteGenre: raw.favoriteGenre?.trim() || cur.favoriteGenre,
          avatarPhoto: nextAvatarPhoto,
        };
        updatedPassports += 1;
      }
    }
  }

  if (addedRoster > 0 || updatedRoster > 0) {
    writeStorage(STORAGE_KEY_ROSTER, [...newRosterItems, ...roster]);
  }
  if (createdPassports > 0 || updatedPassports > 0) {
    writeStorage(STORAGE_KEY_CITIZENS, [...newCitizenItems, ...citizens]);
  }

  return {
    addedRoster,
    updatedRoster,
    skippedRoster,
    createdPassports,
    updatedPassports,
  };
}

export function buildCsvReport(_mode: 'monthly' | 'yearly' | 'allTime' | 'full' = 'allTime'): string {
  const citizens = getAllCitizens();
  const books = getAllBooks();

  const escapeCsv = (val: string | number | null | undefined) => {
    let str = String(val ?? '');
    if (/^[\s\uFEFF]*[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[][] = [
    [
      'Hạng',
      'Mã chuẩn (Citizen ID)',
      'Họ và tên',
      'Lớp học',
      'Biệt danh đọc sách',
      'Năm học',
      'Tổng số sách đã đọc',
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

  enriched.sort((a, b) => a.stats.overallRank - b.stats.overallRank);

  for (const item of enriched) {
    const status =
      item.stats.totalBooks === 0
        ? 'Chưa có sách'
        : (item.stats.daysSinceLastRead ?? 99) <= 14
          ? 'Hoạt động tốt'
          : 'Cần nhắc đọc';
    rows.push([
      `#${item.stats.overallRank}`,
      item.citizen.citizenId,
      item.citizen.fullName,
      item.citizen.className,
      item.citizen.nickname,
      item.citizen.schoolYear,
      String(item.stats.totalBooks),
      String(item.stats.avgQuizScore),
      String(item.stats.avgBookRating),
      status,
      item.citizenBooks,
    ]);
  }

  return '\uFEFF' + rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}
