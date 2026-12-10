export type BookShelfId =
  | 'bac-ho'
  | 'to-quoc'
  | 'thieu-nhi'
  | 'tuoi-teen'
  | 'kinh-dien'
  | 'read-share-inspire';

export interface BookShelfDefinition {
  id: BookShelfId;
  order: number;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  image: string;
  isCommunity?: boolean;
  theme: {
    cardBg: string;
    cardBorder: string;
    badgeBg: string;
    badgeText: string;
    buttonBg: string;
    headerGradient: string;
    accentColor: string;
  };
}

export interface LibraryBookItem {
  id: string;
  shelfIds: BookShelfId[];
  title: string;
  author: string;
  publisher?: string;
  genre: string;
  year: string;
  pages: number;
  pagesLabel?: string;
  ageGroup: string;
  shortDesc: string;
  fullSummary: string;
  highlights: string[];
  cover: {
    gradientFrom: string;
    gradientTo: string;
    spineColor: string;
    accentColor: string;
    textColor: string;
    motif: 'lotus' | 'star' | 'castle' | 'compass' | 'classic' | 'spark';
  };
}

export type InspirePostCategory = 'recommend' | 'reflection' | 'inspire';

export interface InspirePost {
  id: string;
  authorId: string;
  authorName: string;
  authorClass: string;
  category: InspirePostCategory;
  bookTitle: string;
  bookAuthor: string;
  quote?: string;
  content: string;
  createdAt: string;
  likedBy: string[];
}

export const BOOK_SHELVES: BookShelfDefinition[] = [
  {
    id: 'bac-ho',
    order: 1,
    title: 'Tủ sách Bác Hồ',
    shortTitle: 'Bác Hồ',
    tagline: 'Ánh sáng tư tưởng · Đạo đức · Phong cách Hồ Chí Minh',
    description:
      'Những câu chuyện giản dị, ấm áp và các tác phẩm tiêu biểu về cuộc đời, tư tưởng, đạo đức và phong cách cao đẹp của Bác Hồ kính yêu.',
    image: '/src/assets/images/shelf_bac_ho_1796872978615.jpg',
    theme: {
      cardBg: 'from-[#FFFDF6] via-[#FFF7E2] to-[#FDECC4]',
      cardBorder: 'border-[#E6B85C]',
      badgeBg: 'bg-[#991B1B]',
      badgeText: 'text-[#FEF3C7]',
      buttonBg: 'from-[#B91C1C] via-[#991B1B] to-[#7F1D1D]',
      headerGradient: 'from-[#7C2D12] via-[#991B1B] to-[#B45309]',
      accentColor: '#B45309',
    },
  },
  {
    id: 'to-quoc',
    order: 2,
    title: 'Tủ sách Tổ Quốc Trong Tim',
    shortTitle: 'Tổ Quốc Trong Tim',
    tagline: 'Lịch sử hào hùng · Văn hóa · Biển đảo Việt Nam',
    description:
      'Khám phá trang sử vàng dân tộc, vẻ đẹp văn hóa, con người Việt Nam, chủ quyền biển đảo và lòng tự hào quê hương đất nước.',
    image: '/src/assets/images/shelf_to_quoc_1796872978745.jpg',
    theme: {
      cardBg: 'from-[#FFF9F7] via-[#FEECE8] to-[#E6F3FF]',
      cardBorder: 'border-[#F29E8E]',
      badgeBg: 'bg-[#DC2626]',
      badgeText: 'text-[#FEF08A]',
      buttonBg: 'from-[#DC2626] via-[#C81E1E] to-[#1D4ED8]',
      headerGradient: 'from-[#991B1B] via-[#B91C1C] to-[#1D4ED8]',
      accentColor: '#DC2626',
    },
  },
  {
    id: 'thieu-nhi',
    order: 3,
    title: 'Tác phẩm Dành cho Thiếu nhi',
    shortTitle: 'Dành cho Thiếu nhi',
    tagline: 'Thế giới cổ tích · Phiêu lưu · Kỹ năng đầu đời',
    description:
      'Kho truyện cổ tích, truyện phiêu lưu kỳ thú, những người bạn động vật đáng yêu và bài học kỹ năng sống dịu dàng cho tuổi thơ.',
    image: '/src/assets/images/shelf_thieu_nhi_1796872979979.jpg',
    theme: {
      cardBg: 'from-[#FFFDF3] via-[#F2FDE9] to-[#FEF3D4]',
      cardBorder: 'border-[#9AD87C]',
      badgeBg: 'bg-[#15803D]',
      badgeText: 'text-[#FEF9C3]',
      buttonBg: 'from-[#16A34A] via-[#15803D] to-[#EA580C]',
      headerGradient: 'from-[#15803D] via-[#0F766E] to-[#CA8A04]',
      accentColor: '#15803D',
    },
  },
  {
    id: 'tuoi-teen',
    order: 4,
    title: 'Tác phẩm Dành cho Tuổi Teen',
    shortTitle: 'Dành cho Tuổi Teen',
    tagline: 'Tuổi mới lớn · Tình bạn · Định hướng tương lai',
    description:
      'Đồng hành cùng tuổi học trò qua những câu chuyện tâm lý, tình bạn, gia đình, kỹ năng tự tin và hành trang phát triển bản thân.',
    image: '/src/assets/images/shelf_tuoi_teen_1796872980493.jpg',
    theme: {
      cardBg: 'from-[#F7F6FF] via-[#EEF2FF] to-[#E6FBF3]',
      cardBorder: 'border-[#A7B5F8]',
      badgeBg: 'bg-[#1E3A8A]',
      badgeText: 'text-[#D1FAE5]',
      buttonBg: 'from-[#3730A3] via-[#1E3A8A] to-[#0D9488]',
      headerGradient: 'from-[#1E1B4B] via-[#312E81] to-[#0F766E]',
      accentColor: '#4338CA',
    },
  },
  {
    id: 'kinh-dien',
    order: 5,
    title: 'Tác phẩm Kinh Điển',
    shortTitle: 'Tác phẩm Kinh Điển',
    tagline: 'Tinh hoa văn học Việt Nam & Thế giới vượt thời gian',
    description:
      'Những kiệt tác văn học bất hủ của Việt Nam và nhân loại — nơi mỗi trang sách là một kho báu tư tưởng và cảm xúc sâu lắng.',
    image: '/src/assets/images/shelf_kinh_dien_1796872981730.jpg',
    theme: {
      cardBg: 'from-[#FFFBF4] via-[#F9EFE0] to-[#F2E2C9]',
      cardBorder: 'border-[#CFA974]',
      badgeBg: 'bg-[#78350F]',
      badgeText: 'text-[#FEF3C7]',
      buttonBg: 'from-[#92400E] via-[#78350F] to-[#451A03]',
      headerGradient: 'from-[#451A03] via-[#78350F] to-[#A16207]',
      accentColor: '#92400E',
    },
  },
  {
    id: 'read-share-inspire',
    order: 6,
    title: 'READ – SHARE – INSPIRE',
    shortTitle: 'Read · Share · Inspire',
    tagline: 'Cộng đồng đọc sách · Chia sẻ cảm nhận · Lan tỏa cảm hứng',
    description:
      'Không gian kết nối học sinh yêu sách: giới thiệu cuốn sách tâm đắc, viết cảm nhận sau khi đọc và truyền cảm hứng tới bạn bè.',
    image: '/src/assets/images/shelf_read_share_1796872981632.jpg',
    isCommunity: true,
    theme: {
      cardBg: 'from-[#F2FAFF] via-[#E5F7FC] to-[#FEF9DC]',
      cardBorder: 'border-[#7DD3FC]',
      badgeBg: 'bg-[#0369A1]',
      badgeText: 'text-[#FEF08A]',
      buttonBg: 'from-[#0284C7] via-[#0D9488] to-[#1D4ED8]',
      headerGradient: 'from-[#0C4A6E] via-[#0369A1] to-[#0F766E]',
      accentColor: '#0284C7',
    },
  },
];

export const LIBRARY_BOOKS: LibraryBookItem[] = [
  // TỦ SÁCH 1: BÁC HỒ
  {
    id: 'bh-bup-sen-xanh',
    shelfIds: ['bac-ho', 'kinh-dien'],
    title: 'Búp sen xanh',
    author: 'Sơn Tùng',
    genre: 'Tiểu thuyết lịch sử',
    year: '1982',
    pages: 364,
    ageGroup: 'Từ 9 tuổi trở lên',
    shortDesc:
      'Tác phẩm nổi tiếng tái hiện chân thực tuổi thơ, tuổi trẻ và bước chân ra đi tìm đường cứu nước của cậu bé Nguyễn Sinh Cung.',
    fullSummary:
      'Búp sen xanh khắc họa sâu sắc hành trình lớn lên của Bác Hồ từ làng Sen quê hương, những năm tháng ở Huế đến ngày rời bến Nhà Rồng năm 1911. Qua từng trang sách giàu cảm xúc, học sinh cảm nhận được tình yêu gia đình, lòng nhân hậu, ý chí ham học hỏi và khát vọng lớn lao vì nhân dân của Người.',
    highlights: [
      'Bài học về lòng hiếu thảo, sự giản dị và tình yêu quê hương xứ Nghệ.',
      'Tinh thần tự học ngoại ngữ và ham tìm hiểu thế giới từ thuở thiếu thời.',
      'Ý chí kiên định vượt qua mọi thử thách để thực hiện lý tưởng cao đẹp.',
    ],
    cover: {
      gradientFrom: '#991B1B',
      gradientTo: '#5C0F0F',
      spineColor: '#450A0A',
      accentColor: '#FACC15',
      textColor: '#FFFBEB',
      motif: 'lotus',
    },
  },
  {
    id: 'bh-ke-chuyen-bac-ho',
    shelfIds: ['bac-ho'],
    title: 'Kể chuyện Bác Hồ với thiếu nhi',
    author: 'Nhiều tác giả',
    genre: 'Truyện kể lịch sử',
    year: '2019',
    pages: 196,
    ageGroup: 'Tiểu học & THCS',
    shortDesc:
      'Tuyển tập những câu chuyện ngắn cảm động về tình yêu thương bao la của Bác Hồ dành cho các cháu thiếu niên, nhi đồng.',
    fullSummary:
      'Mỗi câu chuyện nhỏ trong cuốn sách như một kỷ niệm ấm áp: từ chiếc vòng bạc Bác tặng em bé ở Pác Bó, những bức thư Trung thu gửi các cháu đến 5 điều Bác Hồ dạy. Lời văn trong sáng, dễ đọc giúp các em học sinh rèn luyện đức tính lễ phép, thật thà và yêu thương bạn bè.',
    highlights: [
      'Ngắn gọn, giàu hình ảnh, rất phù hợp đọc mỗi tối cùng gia đình.',
      'Gợi mở bài học thực hành 5 điều Bác Hồ dạy ngay trong đời sống học đường.',
      'Nuôi dưỡng lòng biết ơn và lối sống khiêm tốn, trung thực.',
    ],
    cover: {
      gradientFrom: '#B45309',
      gradientTo: '#78350F',
      spineColor: '#451A03',
      accentColor: '#FDE047',
      textColor: '#FFFBEB',
      motif: 'lotus',
    },
  },
  {
    id: 'bh-bac-ho-viet-di-chuc',
    shelfIds: ['bac-ho'],
    title: 'Bác Hồ viết Di chúc & 5 điều dạy thiếu niên',
    author: 'Vũ Kỳ',
    genre: 'Hồi ký – Tư liệu',
    year: '2015',
    pages: 212,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Những ghi chép chân thành của người thư ký cận kề về lối sống thanh bạch, tác phong làm việc khoa học và lời căn dặn của Bác.',
    fullSummary:
      'Cuốn sách mở ra những khoảnh khắc đời thường giản dị trong ngôi nhà sàn bên ao cá: cách Bác tự rèn luyện thể dục mỗi sáng, tiết kiệm từng tờ giấy, trân trọng thời gian và gửi gắm niềm tin vào thế hệ trẻ Việt Nam sẽ đưa đất nước sánh vai với các cường quốc năm châu.',
    highlights: [
      'Học cách quản lý thời gian, giữ nếp sống ngăn nắp và kỷ luật tự giác.',
      'Hiểu rõ giá trị của tinh thần tiết kiệm, yêu lao động và bảo vệ thiên nhiên.',
    ],
    cover: {
      gradientFrom: '#881337',
      gradientTo: '#4C0519',
      spineColor: '#3B0714',
      accentColor: '#FBBF24',
      textColor: '#FFFDF5',
      motif: 'lotus',
    },
  },
  {
    id: 'bh-nhat-ky-trong-tu',
    shelfIds: ['bac-ho', 'kinh-dien'],
    title: 'Nhật ký trong tù (Bản chọn lọc cho học sinh)',
    author: 'Hồ Chí Minh',
    genre: 'Thơ ca – Văn học',
    year: '1960',
    pages: 184,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Những vần thơ ngập tràn tinh thần lạc quan, tình yêu thiên nhiên và nghị lực thép vượt qua nghịch cảnh.',
    fullSummary:
      'Được biên soạn kèm phần giải nghĩa sinh động cho lứa tuổi học sinh, cuốn sách giới thiệu những bài thơ tiêu biểu như Ngắm trăng, Chiều tối, Đi đường, Nghe tiếng giã gạo... giúp các em cảm nhận vẻ đẹp của ý chí bền bỉ và tâm hồn nghệ sĩ tinh tế.',
    highlights: [
      'Bài học sâu sắc về tinh thần lạc quan và bản lĩnh trước khó khăn.',
      'Rèn khả năng cảm thụ thơ ca ngắn gọn, hàm súc.',
    ],
    cover: {
      gradientFrom: '#92400E',
      gradientTo: '#572608',
      spineColor: '#3B1805',
      accentColor: '#FDE68A',
      textColor: '#FFFBEB',
      motif: 'lotus',
    },
  },
  {
    id: 'bh-theo-dau-chan-nguoi',
    shelfIds: ['bac-ho', 'to-quoc'],
    title: 'Theo dấu chân Người qua năm châu',
    author: 'NXB Kim Đồng',
    genre: 'Lịch sử – Khám phá',
    year: '2021',
    pages: 168,
    ageGroup: 'Từ 10 tuổi trở lên',
    shortDesc:
      'Hành trình minh họa sống động 30 năm bôn ba qua nhiều quốc gia, mở rộng tầm nhìn văn hóa và tinh thần học hỏi không ngừng.',
    fullSummary:
      'Kết hợp bản đồ hành trình và tư liệu quý, cuốn sách đưa học sinh đi qua những cảng biển, thư viện lớn ở Pháp, Anh, Mỹ... để thấy được cách Bác tự học viết báo, học nhiều ngoại ngữ và kết nối tình hữu nghị với bạn bè quốc tế.',
    highlights: [
      'Khơi dậy tinh thần công dân toàn cầu nhưng luôn hướng về cội nguồn.',
      'Cảm hứng mạnh mẽ về phương pháp tự học ngoại ngữ và đọc sách.',
    ],
    cover: {
      gradientFrom: '#B91C1C',
      gradientTo: '#7C2D12',
      spineColor: '#431407',
      accentColor: '#FDE047',
      textColor: '#FFFBEB',
      motif: 'lotus',
    },
  },

  // TỦ SÁCH 2: TỔ QUỐC TRONG TIM
  {
    id: 'tq-la-co-theu-sau-chu-vang',
    shelfIds: ['to-quoc', 'thieu-nhi'],
    title: 'Lá cờ thêu sáu chữ vàng',
    author: 'Nguyễn Huy Tưởng',
    genre: 'Truyện lịch sử',
    year: '1960',
    pages: 142,
    ageGroup: 'Tiểu học & THCS',
    shortDesc:
      'Câu chuyện hào hùng về người anh hùng thiếu niên Trần Quốc Toản bóp nát quả cam và phất cao lá cờ bảo vệ giang sơn.',
    fullSummary:
      'Lá cờ thêu sáu chữ vàng tái hiện khí thế hào hùng thời nhà Trần qua hình ảnh Hoài Văn Hầu Trần Quốc Toản tuổi còn nhỏ nhưng chí lớn. Tác phẩm rực lửa yêu nước, giàu nhịp điệu anh hùng ca, khơi dậy lòng dũng cảm và trách nhiệm với cộng đồng.',
    highlights: [
      'Tấm gương quả cảm, không ngại tuổi nhỏ mà luôn sẵn sàng cống hiến.',
      'Giúp học sinh yêu thích môn Lịch sử qua những trang văn đầy cảm xúc.',
    ],
    cover: {
      gradientFrom: '#DC2626',
      gradientTo: '#991B1B',
      spineColor: '#7F1D1D',
      accentColor: '#FACC15',
      textColor: '#FFFBEB',
      motif: 'star',
    },
  },
  {
    id: 'tq-to-quoc-noi-dau-song',
    shelfIds: ['to-quoc'],
    title: 'Tổ quốc nơi đầu sóng',
    author: 'Nhiều tác giả',
    genre: 'Biển đảo – Ký sự',
    year: '2020',
    pages: 224,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Những câu chuyện chân thực, xúc động về Trường Sa, Hoàng Sa và hình ảnh người chiến sĩ hải quân canh giữ biển trời.',
    fullSummary:
      'Qua lời kể mộc mạc của các nhà báo và chiến sĩ, cuốn sách mang đến hình ảnh cây bàng vuông nở hoa giữa nắng gió, tiếng chuông chùa trên đảo xa và những bức thư học sinh đất liền gửi ra Trường Sa, giúp thế hệ trẻ thêm yêu từng tấc biển trời Tổ quốc.',
    highlights: [
      'Bồi đắp ý thức bảo vệ chủ quyền biển đảo quê hương Việt Nam.',
      'Nhiều tư liệu gần gũi về đời sống, thiên nhiên và tình quân dân nơi đảo xa.',
    ],
    cover: {
      gradientFrom: '#1D4ED8',
      gradientTo: '#0F3A7A',
      spineColor: '#0A2552',
      accentColor: '#FDE047',
      textColor: '#F0F9FF',
      motif: 'star',
    },
  },
  {
    id: 'tq-viet-nam-su-luoc',
    shelfIds: ['to-quoc', 'kinh-dien'],
    title: 'Lịch sử Việt Nam bằng tranh – Trọn bộ chọn lọc',
    author: 'Trần Bạch Đằng (Chủ biên)',
    genre: 'Lịch sử văn hóa',
    year: '2018',
    pages: 256,
    ageGroup: 'Từ 8 tuổi trở lên',
    shortDesc:
      'Hành trình xuyên suốt từ thời đại Hùng Vương dựng nước, Hai Bà Trưng, Lý – Trần – Lê đến thời đại mới với lối kể trực quan.',
    fullSummary:
      'Mỗi chương mở ra một mốc son lịch sử kèm bối cảnh văn hóa, trang phục, lễ hội và những danh nhân tiêu biểu của đất nước. Cách trình bày mạch lạc giúp học sinh dễ ghi nhớ dòng chảy lịch sử và tự hào về bản sắc Việt.',
    highlights: [
      'Hệ thống hóa các triều đại và anh hùng dân tộc cực kỳ dễ nhớ.',
      'Kết nối giữa lịch sử, địa lý và di sản văn hóa Việt Nam.',
    ],
    cover: {
      gradientFrom: '#B91C1C',
      gradientTo: '#1E3A8A',
      spineColor: '#7F1D1D',
      accentColor: '#FDE047',
      textColor: '#FFFDF5',
      motif: 'star',
    },
  },
  {
    id: 'tq-dat-rung-phuong-nam',
    shelfIds: ['to-quoc', 'kinh-dien'],
    title: 'Đất rừng phương Nam',
    author: 'Đoàn Giỏi',
    genre: 'Tiểu thuyết phiêu lưu',
    year: '1957',
    pages: 304,
    ageGroup: 'Từ 10 tuổi trở lên',
    shortDesc:
      'Bức tranh thiên nhiên Nam Bộ kỳ vĩ và hành trình trưởng thành đầy nghĩa tình của cậu bé An giữa rừng U Minh.',
    fullSummary:
      'Theo chân cậu bé An lưu lạc về miền Tây sông nước, người đọc được khám phá rừng tràm ngát hương, những buổi đi ăn ong cùng tía nuôi, tình bạn hồn nhiên với thằng Cò và tấm lòng hào sảng, yêu nước nồng nàn của người dân phương Nam.',
    highlights: [
      'Miêu tả thiên nhiên Việt Nam sống động như một bộ phim tài liệu giàu chất thơ.',
      'Bài học về lòng nhân nghĩa, tình bạn và sự kiên cường.',
    ],
    cover: {
      gradientFrom: '#0F766E',
      gradientTo: '#134E4A',
      spineColor: '#0D3B38',
      accentColor: '#FBBF24',
      textColor: '#F0FDFA',
      motif: 'star',
    },
  },
  {
    id: 'tq-tuoi-tho-du-doi',
    shelfIds: ['to-quoc', 'tuoi-teen'],
    title: 'Tuổi thơ dữ dội',
    author: 'Phùng Quán',
    genre: 'Tiểu thuyết lịch sử',
    year: '1988',
    pages: 480,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Bản tráng ca cảm động về những chiến sĩ nhỏ tuổi của Đội thiếu niên trinh sát trung đoàn Trần Cao Vân xứ Huế.',
    fullSummary:
      'Mừng, Lượm, Quỳnh sơn ca, Vịnh sưa... những cậu bé mới mười ba, mười bốn tuổi đã sống một tuổi thơ quả cảm phi thường. Cuốn sách mang đến những trang viết vừa hồn nhiên trong trẻo vừa khiến người đọc rưng rưng về lòng yêu nước và tình đồng đội.',
    highlights: [
      'Một trong những tác phẩm hay nhất viết về thiếu niên Việt Nam.',
      'Khơi dậy lòng biết ơn sâu sắc đối với giá trị của hòa bình hôm nay.',
    ],
    cover: {
      gradientFrom: '#991B1B',
      gradientTo: '#450A0A',
      spineColor: '#3B0808',
      accentColor: '#FDE047',
      textColor: '#FFFBEB',
      motif: 'star',
    },
  },

  // TỦ SÁCH 3: TÁC PHẨM DÀNH CHO THIẾU NHI (DANH MỤC 01–10 TỪ TRƯỜNG HỌC + CHỌN LỌC)
  {
    id: 'tn-01-ke-chuyen-ve-tam-guong-dung-cam',
    shelfIds: ['thieu-nhi', 'to-quoc'],
    title: 'Kể chuyện về tấm gương dũng cảm',
    author: 'An Nam tuyển chọn',
    publisher: 'NXB Hồng Đức',
    genre: 'Truyện lịch sử – Gương sáng',
    year: '2023',
    pages: 167,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Tập hợp những câu chuyện về các tấm gương dũng cảm trong lịch sử Việt Nam, từ Thánh Gióng, Lê Chân, Mai Hắc Đế đến Trần Quốc Toản và nhiều nhân vật khác.',
    fullSummary:
      'Tập hợp những câu chuyện về các tấm gương dũng cảm trong lịch sử Việt Nam, từ Thánh Gióng, Lê Chân, Mai Hắc Đế đến Trần Quốc Toản và nhiều nhân vật khác. Sách giúp bạn đọc nhỏ tuổi hiểu thêm về lòng can đảm, tinh thần bảo vệ quê hương và ý chí vượt qua thử thách.',
    highlights: [
      'Khơi dậy lòng tự hào dân tộc qua các tấm gương anh hùng lịch sử Việt Nam.',
      'Nuôi dưỡng lòng can đảm, tinh thần bảo vệ quê hương và ý chí vượt khó.',
    ],
    cover: {
      gradientFrom: '#B91C1C',
      gradientTo: '#7F1D1D',
      spineColor: '#450A0A',
      accentColor: '#FDE047',
      textColor: '#FFFBEB',
      motif: 'castle',
    },
  },
  {
    id: 'tn-02-nhung-cau-chuyen-ve-tinh-ban',
    shelfIds: ['thieu-nhi'],
    title: 'Những câu chuyện về tình bạn',
    author: 'Nhiều tác giả',
    publisher: 'NXB Trẻ',
    genre: 'Kỹ năng sống – Tình bạn',
    year: '2022',
    pages: 84,
    pagesLabel: '84*',
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Tuyển tập những câu chuyện ngắn xoay quanh tình bạn và cách ứng xử giữa người với người, nhấn mạnh sự chân thành, lòng nhân ái và tinh thần trách nhiệm.',
    fullSummary:
      'Tuyển tập những câu chuyện ngắn xoay quanh tình bạn và cách ứng xử giữa người với người. Các câu chuyện trong dòng sách này nhấn mạnh những giá trị như sự chân thành, lòng nhân ái, trung thực, dũng cảm và tinh thần trách nhiệm.',
    highlights: [
      'Bài học gần gũi về sự chân thành, trung thực và cách giữ gìn tình bạn đẹp.',
      'Truyện ngắn súc tích, dễ đọc và giàu ý nghĩa ứng xử hằng ngày.',
    ],
    cover: {
      gradientFrom: '#65A30D',
      gradientTo: '#3F6212',
      spineColor: '#365314',
      accentColor: '#FEF08A',
      textColor: '#FFFBEB',
      motif: 'castle',
    },
  },
  {
    id: 'tn-03-de-men-phieu-luu-ky',
    shelfIds: ['thieu-nhi', 'kinh-dien'],
    title: 'Dế Mèn phiêu lưu ký',
    author: 'Tô Hoài',
    publisher: 'NXB Kim Đồng',
    genre: 'Phiêu lưu thiếu nhi',
    year: '2020',
    pages: 192,
    pagesLabel: '192*',
    ageGroup: 'Từ 7 tuổi trở lên',
    shortDesc:
      'Tác phẩm kể về hành trình phiêu lưu của Dế Mèn qua nhiều miền đất và cuộc gặp gỡ với các loài vật, dần trưởng thành và hướng tới tình đoàn kết, lẽ phải.',
    fullSummary:
      'Tác phẩm kể về hành trình phiêu lưu của Dế Mèn qua nhiều miền đất và cuộc gặp gỡ với các loài vật. Từ những va vấp ban đầu, Dế Mèn dần trưởng thành, biết suy nghĩ cho người khác và hướng tới tình đoàn kết, lẽ phải.',
    highlights: [
      'Bài học quý giá về việc biết nhận lỗi, sửa sai và sống có trách nhiệm.',
      'Ngôn từ tiếng Việt giàu nhạc điệu, sinh động và hài hước.',
    ],
    cover: {
      gradientFrom: '#16A34A',
      gradientTo: '#166534',
      spineColor: '#14532D',
      accentColor: '#FDE047',
      textColor: '#F0FDF4',
      motif: 'castle',
    },
  },
  {
    id: 'tn-04-con-se-khong-dua-dam',
    shelfIds: ['thieu-nhi'],
    title: 'Con sẽ không dựa dẫm',
    author: 'Yunan',
    publisher: 'NXB Kim Đồng',
    genre: 'Truyện truyền cảm hứng',
    year: '2021',
    pages: 220,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Tập truyện thuộc bộ “Những câu chuyện truyền cảm hứng”, tập trung vào hành trình rèn luyện tính tự lập, tự nhận thức và chủ động vượt khó.',
    fullSummary:
      'Một tập truyện thuộc bộ “Những câu chuyện truyền cảm hứng”, tập trung vào hành trình rèn luyện tính tự lập. Các nhân vật trải qua những tình huống học tập và cuộc sống, từ đó học cách tự nhận thức, đặt mục tiêu, tin vào bản thân và chủ động vượt khó.',
    highlights: [
      'Giúp các bạn nhỏ rèn tính tự lập, biết tự giác trong học tập và sinh hoạt.',
      'Khuyến khích đặt mục tiêu rõ ràng và tin tưởng vào năng lực bản thân.',
    ],
    cover: {
      gradientFrom: '#E11D48',
      gradientTo: '#9F1239',
      spineColor: '#881337',
      accentColor: '#FDE68A',
      textColor: '#FFF1F2',
      motif: 'castle',
    },
  },
  {
    id: 'tn-05-dung-cam-thu-lai-lan-nua',
    shelfIds: ['thieu-nhi'],
    title: 'Dũng cảm thử lại lần nữa',
    author: 'Yunan',
    publisher: 'NXB Kim Đồng',
    genre: 'Truyện truyền cảm hứng',
    year: '2021',
    pages: 236,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Cuốn sách thuộc bộ “Những câu chuyện truyền cảm hứng”, nhấn mạnh việc nhận ra mục tiêu, nuôi dưỡng sự tự tin và kiên trì sau những lần chưa thành công.',
    fullSummary:
      'Cuốn sách thuộc bộ “Những câu chuyện truyền cảm hứng”, kể các câu chuyện về quá trình học tập và trưởng thành của nhiều nhân vật. Nội dung nhấn mạnh việc nhận ra mục tiêu, nuôi dưỡng sự tự tin, dám đối diện thử thách và kiên trì sau những lần chưa thành công.',
    highlights: [
      'Bồi dưỡng sự kiên trì, không nản lòng trước thất bại hay điểm số chưa như ý.',
      'Truyền cảm hứng dám thử thách bản thân và trưởng thành mỗi ngày.',
    ],
    cover: {
      gradientFrom: '#EA580C',
      gradientTo: '#B45309',
      spineColor: '#7C2D12',
      accentColor: '#FEF08A',
      textColor: '#FFF7ED',
      motif: 'castle',
    },
  },
  {
    id: 'tn-06-khoan-tiet-kiem-cua-me',
    shelfIds: ['thieu-nhi'],
    title: 'Khoản tiết kiệm của mẹ',
    author: 'Yunan',
    publisher: 'NXB Kim Đồng',
    genre: 'Truyện truyền cảm hứng',
    year: '2021',
    pages: 224,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Tập truyện truyền cảm hứng dành cho thiếu nhi, khai thác những câu chuyện về học tập, nỗ lực và cách nhìn nhận giá trị của sự tiết kiệm.',
    fullSummary:
      'Một tập truyện truyền cảm hứng dành cho thiếu nhi, khai thác những câu chuyện về học tập, nỗ lực và cách nhìn nhận giá trị của sự tiết kiệm. Các nhân vật được khích lệ tự nhận thức, kiên trì theo đuổi mục tiêu và phát triển bản thân.',
    highlights: [
      'Giúp học sinh hiểu giá trị của lao động, sự tiết kiệm và lập kế hoạch.',
      'Nuôi dưỡng thói quen trân trọng từng điều nhỏ bé trong gia đình.',
    ],
    cover: {
      gradientFrom: '#059669',
      gradientTo: '#0F766E',
      spineColor: '#115E59',
      accentColor: '#FEF08A',
      textColor: '#ECFDF5',
      motif: 'castle',
    },
  },
  {
    id: 'tn-07-con-cam-on-me',
    shelfIds: ['thieu-nhi'],
    title: 'Con cảm ơn mẹ',
    author: 'Yunan',
    publisher: 'NXB Kim Đồng',
    genre: 'Gia đình – Lòng biết ơn',
    year: '2021',
    pages: 220,
    pagesLabel: '220*',
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Những câu chuyện gần gũi khơi gợi lòng biết ơn, giúp bạn đọc nhỏ tuổi nhận ra tình yêu thương và sự hi sinh của mẹ qua những hành động quan tâm hằng ngày.',
    fullSummary:
      'Cuốn sách hướng người đọc đến việc nhận ra tình yêu thương và sự hi sinh của mẹ. Những câu chuyện gần gũi khơi gợi lòng biết ơn, nhắc mỗi bạn nhỏ thể hiện tình cảm với mẹ bằng lời nói chân thành và những hành động quan tâm hằng ngày.',
    highlights: [
      'Ấm áp, xúc động về tình mẫu tử và lòng hiếu thảo trong gia đình.',
      'Nhắc nhở các em biết nói lời cảm ơn và quan tâm đến người thân mỗi ngày.',
    ],
    cover: {
      gradientFrom: '#DB2777',
      gradientTo: '#9D174D',
      spineColor: '#831843',
      accentColor: '#FDE68A',
      textColor: '#FDF2F8',
      motif: 'castle',
    },
  },
  {
    id: 'tn-08-nguon-nang-luong-tich-cuc',
    shelfIds: ['thieu-nhi'],
    title: 'Nguồn năng lượng tích cực',
    author: 'Yunan',
    publisher: 'NXB Kim Đồng',
    genre: 'Truyện truyền cảm hứng',
    year: '2021',
    pages: 220,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Khuyến khích người đọc nhận diện cảm xúc, xác định điều mình mong muốn, bồi đắp sự tự tin và hướng tới cách nhìn tích cực trước khó khăn.',
    fullSummary:
      'Tập hợp những câu chuyện về quá trình học tập và trưởng thành, khuyến khích người đọc nhận diện cảm xúc, xác định điều mình mong muốn, bồi đắp sự tự tin và kiên trì phát huy năng lực. Sách hướng tới cách nhìn tích cực trước khó khăn.',
    highlights: [
      'Học cách quản lý cảm xúc và giữ tinh thần lạc quan khi gặp thử thách.',
      'Lan tỏa năng lượng tích cực tới bạn bè, thầy cô và gia đình.',
    ],
    cover: {
      gradientFrom: '#7C3AED',
      gradientTo: '#5B21B6',
      spineColor: '#4C1D95',
      accentColor: '#FDE047',
      textColor: '#F5F3FF',
      motif: 'castle',
    },
  },
  {
    id: 'tn-09-charlie-va-nha-may-socola',
    shelfIds: ['thieu-nhi', 'kinh-dien'],
    title: 'Charlie và nhà máy sôcôla',
    author: 'Roald Dahl',
    publisher: 'NXB Kim Đồng',
    genre: 'Phiêu lưu – Giả tưởng',
    year: '2021',
    pages: 223,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Charlie Bucket may mắn tìm được Vé Vàng bước vào nhà máy sôcôla kỳ thú của Willy Wonka, chứng kiến nhiều bài học về lòng tốt và sự khiêm tốn.',
    fullSummary:
      'Charlie Bucket là cậu bé sống trong một gia đình nghèo nhưng luôn yêu thích nhà máy sôcôla bí ẩn của Willy Wonka. Khi may mắn tìm được Vé Vàng, Charlie bước vào chuyến tham quan kỳ thú với nhiều bất ngờ, đồng thời chứng kiến những bài học về lòng tốt, sự khiêm tốn và cách ứng xử.',
    highlights: [
      'Trí tưởng tượng diệu kỳ, cuốn hút với thế giới kẹo ngọt kỳ ảo của Willy Wonka.',
      'Đề cao lòng tốt, sự khiêm tốn, trung thực và tình yêu thương gia đình.',
    ],
    cover: {
      gradientFrom: '#CA8A04',
      gradientTo: '#0369A1',
      spineColor: '#854D0E',
      accentColor: '#FEF08A',
      textColor: '#FFFBEB',
      motif: 'castle',
    },
  },
  {
    id: 'tn-10-o-noi-xa-tit-mu-khoi',
    shelfIds: ['thieu-nhi'],
    title: 'Ở nơi xa tít mù khơi',
    author: 'Toon Tellegen',
    publisher: 'NXB Kim Đồng',
    genre: 'Ngụ ngôn hiện đại',
    year: '2025',
    pages: 156,
    ageGroup: 'Thiếu nhi',
    shortDesc:
      'Những câu chuyện ngụ ngôn hiện đại đưa người đọc vào thế giới loài vật giàu trí tưởng tượng, nơi các con vật trò chuyện và khám phá điều bất ngờ.',
    fullSummary:
      'Những câu chuyện ngụ ngôn hiện đại đưa người đọc vào thế giới loài vật giàu trí tưởng tượng. Một lá thư từ nơi xa mở ra những cuộc gặp gỡ và tình huống kỳ lạ, nơi các con vật trò chuyện, gửi gắm lời chúc và khám phá những điều bất ngờ trong cuộc sống.',
    highlights: [
      'Thế giới loài vật tinh tế, giàu chất thơ và mở rộng trí tưởng tượng.',
      'Những lá thư ấm áp gợi suy ngẫm nhẹ nhàng về tình bạn và cuộc sống.',
    ],
    cover: {
      gradientFrom: '#D97706',
      gradientTo: '#9A3412',
      spineColor: '#7C2D12',
      accentColor: '#FEF3C7',
      textColor: '#FFFBEB',
      motif: 'castle',
    },
  },
  {
    id: 'tn-con-meo-day-hai-au-bay',
    shelfIds: ['thieu-nhi'],
    title: 'Chuyện con mèo dạy hải âu bay',
    author: 'Luis Sepúlveda',
    publisher: 'NXB Hội Nhà Văn',
    genre: 'Truyện đồng thoại',
    year: '1996',
    pages: 144,
    ageGroup: 'Từ 7 tuổi trở lên',
    shortDesc:
      'Hành trình ấm áp của chú mèo mập Zorba giữ trọn ba lời hứa thiêng liêng để dạy cô hải âu nhỏ Lucky tung cánh.',
    fullSummary:
      'Khi cô hải âu Kengah gặp nạn vì váng dầu ngoài cảng Hamburg, chú mèo Zorba đã hứa sẽ không ăn quả trứng, chăm sóc cho đến khi nở và dạy chú chim nhỏ tập bay. Câu chuyện tràn ngập tiếng cười, sự đoàn kết của bầy mèo cảng và bài học yêu thương sự khác biệt.',
    highlights: [
      'Thông điệp bất hủ: “Chỉ có kẻ nào dám bay thì mới có thể bay được.”',
      'Giáo dục tình yêu thiên nhiên, bảo vệ môi trường biển và chữ tín.',
    ],
    cover: {
      gradientFrom: '#0284C7',
      gradientTo: '#0369A1',
      spineColor: '#0C4A6E',
      accentColor: '#FEF08A',
      textColor: '#F0F9FF',
      motif: 'castle',
    },
  },
  {
    id: 'tn-totto-chan',
    shelfIds: ['thieu-nhi'],
    title: 'Totto-chan bên cửa sổ',
    author: 'Kuroyanagi Tetsuko',
    publisher: 'NXB Hội Nhà Văn',
    genre: 'Truyện thiếu nhi – Giáo dục',
    year: '1981',
    pages: 332,
    ageGroup: 'Từ 8 tuổi trở lên',
    shortDesc:
      'Ngôi trường toa tàu Tomoe kỳ diệu và thầy hiệu trưởng Kobayashi luôn lắng nghe, tôn trọng cá tính của mọi em nhỏ.',
    fullSummary:
      'Cô bé Totto-chan hiếu động tưởng chừng bị hiểu lầm ở trường cũ đã tìm thấy thiên đường học tập tại trường Tomoe. Ở đó, học sinh được học trong những toa tàu cũ, tự chọn môn mình thích trước và cùng nhau đi cắm trại, bơi lội, trưởng thành trong tình yêu thương.',
    highlights: [
      'Khuyến khích sự tò mò, sáng tạo và lòng nhân ái với mọi bạn bè.',
      'Cuốn sách bán chạy bậc nhất mọi thời đại về tuổi thơ học đường.',
    ],
    cover: {
      gradientFrom: '#EAB308',
      gradientTo: '#B45309',
      spineColor: '#92400E',
      accentColor: '#FFFBEB',
      textColor: '#422006',
      motif: 'castle',
    },
  },
  {
    id: 'tn-cho-toi-xin-mot-ve-di-tuoi-tho',
    shelfIds: ['thieu-nhi', 'tuoi-teen'],
    title: 'Cho tôi xin một vé đi tuổi thơ',
    author: 'Nguyễn Nhật Ánh',
    publisher: 'NXB Trẻ',
    genre: 'Văn học thiếu nhi',
    year: '2008',
    pages: 208,
    ageGroup: 'Từ 8 tuổi trở lên',
    shortDesc:
      'Thế giới trò chơi tinh nghịch, trí tưởng tượng bay bổng của cu Mùi cùng Tủn, Tí sún và Hải cò.',
    fullSummary:
      'Với giọng kể hóm hỉnh và trong trẻo, nhà văn Nguyễn Nhật Ánh đưa người đọc trở về những ngày hè rộn rã tiếng cười, nơi mỗi món đồ nhỏ đều hóa thành bảo bối và mọi thắc mắc ngây thơ đều mở ra một góc nhìn thật đáng yêu về cuộc sống.',
    highlights: [
      'Đoạt giải thưởng Văn học ASEAN, giàu tính nhân văn và tiếng cười sảng khoái.',
      'Giúp học sinh thêm yêu tuổi thơ, gia đình và những người bạn quanh mình.',
    ],
    cover: {
      gradientFrom: '#0D9488',
      gradientTo: '#0F766E',
      spineColor: '#115E59',
      accentColor: '#FDE047',
      textColor: '#F0FDFA',
      motif: 'castle',
    },
  },

  // TỦ SÁCH 4: TUỔI TEEN
  {
    id: 'teen-toi-tai-gioi-ban-cung-the',
    shelfIds: ['tuoi-teen'],
    title: 'Tôi tài giỏi, bạn cũng thế!',
    author: 'Adam Khoo',
    genre: 'Kỹ năng học tập',
    year: '2009',
    pages: 296,
    ageGroup: 'Từ 11 tuổi trở lên',
    shortDesc:
      'Cẩm nang phương pháp học tập thông minh, sơ đồ tư duy Mind Map, quản lý thời gian và xây dựng sự tự tin cho học sinh.',
    fullSummary:
      'Từ một cậu học sinh từng bị đánh giá kém, Adam Khoo chia sẻ những bí quyết thực tế giúp thay đổi tư duy, rèn trí nhớ siêu đẳng, lập mục tiêu rõ ràng và vượt qua áp lực thi cử để khám phá tiềm năng của chính mình.',
    highlights: [
      'Hướng dẫn chi tiết cách vẽ sơ đồ tư duy và ghi nhớ bài học nhanh.',
      'Khơi dậy tinh thần chủ động, không bỏ cuộc trước môn học khó.',
    ],
    cover: {
      gradientFrom: '#312E81',
      gradientTo: '#1E1B4B',
      spineColor: '#17153B',
      accentColor: '#5EEAD4',
      textColor: '#EEF2FF',
      motif: 'compass',
    },
  },
  {
    id: 'teen-7-thoi-quen-ban-tre-thanh-dat',
    shelfIds: ['tuoi-teen'],
    title: '7 thói quen của bạn trẻ thành đạt',
    author: 'Sean Covey',
    genre: 'Phát triển bản thân',
    year: '2014',
    pages: 280,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Bảy nguyên tắc vàng giúp tuổi teen làm chủ cảm xúc, xây dựng tình bạn đẹp, cân bằng học tập và định hướng tương lai.',
    fullSummary:
      'Bằng những tình huống thực tế gần gũi ở trường học và gia đình, cuốn sách chỉ ra cách sống chủ động, ưu tiên việc quan trọng, tư duy cùng thắng và biết lắng nghe thấu cảm để mỗi ngày đều tiến bộ hơn.',
    highlights: [
      'Thực hành ngay vào lịch học hằng tuần và cách giao tiếp cùng bạn bè.',
      'Giọng văn trẻ trung, hài hước, hoàn toàn không khô khan giáo điều.',
    ],
    cover: {
      gradientFrom: '#4F46E5',
      gradientTo: '#312E81',
      spineColor: '#1E1B4B',
      accentColor: '#A7F3D0',
      textColor: '#FFFFFF',
      motif: 'compass',
    },
  },
  {
    id: 'teen-toi-thay-hoa-vang-tren-co-xanh',
    shelfIds: ['tuoi-teen', 'thieu-nhi'],
    title: 'Tôi thấy hoa vàng trên cỏ xanh',
    author: 'Nguyễn Nhật Ánh',
    genre: 'Truyện tuổi học trò',
    year: '2010',
    pages: 376,
    ageGroup: 'Từ 10 tuổi trở lên',
    shortDesc:
      'Những trang nhật ký rung động về tình anh em giữa Thiều và Tường cùng những cảm xúc trong trẻo đầu đời nơi làng quê.',
    fullSummary:
      'Câu chuyện chạm đến trái tim người đọc bởi sự chân thật của những cảm xúc tuổi mới lớn: chút ghen tị trẻ con, nỗi ân hận khi trót làm tổn thương em trai và tình yêu thương gia đình ấm áp luôn nâng đỡ ta lớn khôn.',
    highlights: [
      'Giúp tuổi teen học cách thấu hiểu cảm xúc của bản thân và người thân.',
      'Lối viết tinh tế, giàu hình ảnh đẹp về thiên nhiên và tình người.',
    ],
    cover: {
      gradientFrom: '#0F766E',
      gradientTo: '#1E3A8A',
      spineColor: '#0F294A',
      accentColor: '#FDE047',
      textColor: '#F0FDFA',
      motif: 'compass',
    },
  },
  {
    id: 'teen-tuoi-tre-dang-gia-bao-nhieu',
    shelfIds: ['tuoi-teen'],
    title: 'Tuổi trẻ đáng giá bao nhiêu?',
    author: 'Rosie Nguyễn',
    genre: 'Kỹ năng sống – Định hướng',
    year: '2016',
    pages: 285,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Lời nhắn nhủ dịu dàng về giá trị của việc đọc sách, tự học, khám phá đam mê và bước ra khỏi vùng an toàn.',
    fullSummary:
      'Chia thành các phần Học – Làm – Đi đầy cảm hứng, cuốn sách khuyến khích các bạn trẻ xây dựng thói quen đọc sách bền vững, học ngoại ngữ, ghi nhật ký hành trình và kiên trì nuôi dưỡng ước mơ của riêng mình.',
    highlights: [
      'Truyền động lực mạnh mẽ cho hành trình tự học và định hướng nghề nghiệp.',
      'Nhiều gợi ý sách hay và phương pháp đọc hiệu quả cho tuổi trẻ.',
    ],
    cover: {
      gradientFrom: '#6D28D9',
      gradientTo: '#3B0764',
      spineColor: '#2E1065',
      accentColor: '#6EE7B7',
      textColor: '#F5F3FF',
      motif: 'compass',
    },
  },
  {
    id: 'teen-vu-tru-trong-vo-hat-de',
    shelfIds: ['tuoi-teen'],
    title: 'Vũ trụ trong vỏ hạt dẻ',
    author: 'Stephen Hawking',
    genre: 'Khoa học – Thiên văn',
    year: '2001',
    pages: 224,
    ageGroup: 'Từ 11 tuổi trở lên',
    shortDesc:
      'Chuyến du hành trí tuệ vào bí ẩn của thời gian, hố đen, các vì sao và khát vọng chinh phục vũ trụ của loài người.',
    fullSummary:
      'Nhà vật lý thiên tài Stephen Hawking mở cánh cửa khoa học hiện đại bằng ngôn ngữ giàu trí tưởng tượng, truyền cảm hứng để các bạn trẻ luôn ngước nhìn lên bầu trời đầy sao và dám đặt ra những câu hỏi lớn.',
    highlights: [
      'Mở rộng tầm nhìn khoa học vũ trụ đầy kỳ diệu.',
      'Tấm gương nghị lực phi thường vượt lên giới hạn bản thân.',
    ],
    cover: {
      gradientFrom: '#1E293B',
      gradientTo: '#0F172A',
      spineColor: '#020617',
      accentColor: '#38BDF8',
      textColor: '#F8FAFC',
      motif: 'compass',
    },
  },

  // TỦ SÁCH 5: KINH ĐIỂN
  {
    id: 'kd-hoang-tu-be',
    shelfIds: ['kinh-dien', 'thieu-nhi'],
    title: 'Hoàng tử bé',
    author: 'Antoine de Saint-Exupéry',
    genre: 'Văn học kinh điển thế giới',
    year: '1943',
    pages: 112,
    ageGroup: 'Mọi lứa tuổi',
    shortDesc:
      'Cuộc gặp gỡ kỳ diệu giữa phi công và chàng hoàng tử nhỏ từ tiểu tinh cầu B-612 với triết lý sâu sắc về tình bạn và trái tim.',
    fullSummary:
      'Được dịch ra hàng trăm thứ tiếng, Hoàng tử bé là cuốn sách mà mỗi độ tuổi đọc lại đều thấy một ý nghĩa mới. Cuộc trò chuyện giữa Hoàng tử bé với bông hồng và chú Cáo nhắc nhở chúng ta: “Người ta chỉ nhìn thấy rõ bằng trái tim.”',
    highlights: [
      'Kiệt tác giàu chất thơ về trách nhiệm, tình bạn và sự trong sáng.',
      'Ngắn gọn nhưng đọng lại vô vàn trích dẫn đẹp vượt thời gian.',
    ],
    cover: {
      gradientFrom: '#78350F',
      gradientTo: '#451A03',
      spineColor: '#290F02',
      accentColor: '#FACC15',
      textColor: '#FEF3C7',
      motif: 'classic',
    },
  },
  {
    id: 'kd-khong-gia-dinh',
    shelfIds: ['kinh-dien'],
    title: 'Không gia đình',
    author: 'Hector Malot',
    genre: 'Tiểu thuyết kinh điển Pháp',
    year: '1878',
    pages: 520,
    ageGroup: 'Từ 10 tuổi trở lên',
    shortDesc:
      'Hành trình phiêu bạt đầy nghị lực của cậu bé Rémi cùng cụ Vitalis và gánh xiếc thú nhỏ đi khắp nước Pháp.',
    fullSummary:
      'Dù trải qua bao gian nan, mất mát, cậu bé Rémi vẫn giữ vẹn nguyên trái tim nhân hậu, lòng tự trọng và ý chí tự lập đáng khâm phục. Tình thầy trò giữa cụ Vitalis và Rémi là một trong những hình ảnh đẹp nhất của văn học thế giới.',
    highlights: [
      'Ca ngợi lòng nhân ái, nghị lực vượt khó và tình cảm gia đình thiêng liêng.',
      'Gieo mầm sự đồng cảm và tinh thần biết tự đứng trên đôi chân mình.',
    ],
    cover: {
      gradientFrom: '#5C3A21',
      gradientTo: '#331E0E',
      spineColor: '#1F1107',
      accentColor: '#EAB308',
      textColor: '#FFFBEB',
      motif: 'classic',
    },
  },
  {
    id: 'kd-hai-van-dam-duoi-day-bien',
    shelfIds: ['kinh-dien', 'tuoi-teen'],
    title: 'Hai vạn dặm dưới đáy biển',
    author: 'Jules Verne',
    genre: 'Khoa học viễn tưởng kinh điển',
    year: '1870',
    pages: 432,
    ageGroup: 'Từ 10 tuổi trở lên',
    shortDesc:
      'Chuyến hải hành ngoạn mục dưới lòng đại dương trên con tàu ngầm huyền thoại Nautilus cùng thuyền trưởng Nemo.',
    fullSummary:
      'Jules Verne đã đi trước thời đại cả trăm năm khi phác họa con tàu ngầm hiện đại cùng những rặng san hô kỳ ảo, thành phố Atlantis chìm sâu và những trận chiến nghẹt thở với sinh vật biển khổng lồ.',
    highlights: [
      'Khơi dậy trí tưởng tượng khoa học và niềm say mê khám phá đại dương.',
      'Nhịp truyện kịch tính, cuốn hút từ chương đầu đến trang cuối.',
    ],
    cover: {
      gradientFrom: '#1E3A5F',
      gradientTo: '#0F223D',
      spineColor: '#091526',
      accentColor: '#F59E0B',
      textColor: '#F8FAFC',
      motif: 'classic',
    },
  },
  {
    id: 'kd-nha-gia-kim',
    shelfIds: ['kinh-dien', 'tuoi-teen'],
    title: 'Nhà giả kim',
    author: 'Paulo Coelho',
    genre: 'Tiểu thuyết triết lý',
    year: '1988',
    pages: 228,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Chuyến phiêu lưu băng qua sa mạc của chàng chăn cừu Santiago đi tìm kho báu và lắng nghe tiếng gọi của ước mơ.',
    fullSummary:
      'Cuốn tiểu thuyết trong trẻo như một câu chuyện cổ tích hiện đại về lòng can đảm theo đuổi “vận mệnh cá nhân”. Trên đường đi, Santiago nhận ra kho báu thực sự không chỉ nằm ở đích đến mà còn trong từng bài học trưởng thành suốt hành trình.',
    highlights: [
      'Câu nói kinh điển: “Khi bạn khao khát điều gì, cả vũ trụ sẽ hợp lực giúp bạn.”',
      'Khích lệ học sinh kiên trì với ước mơ và biết trân trọng hiện tại.',
    ],
    cover: {
      gradientFrom: '#92400E',
      gradientTo: '#522106',
      spineColor: '#361403',
      accentColor: '#FDE047',
      textColor: '#FFFBEB',
      motif: 'classic',
    },
  },
  {
    id: 'kd-ong-gia-va-bien-ca',
    shelfIds: ['kinh-dien'],
    title: 'Ông già và biển cả',
    author: 'Ernest Hemingway',
    genre: 'Tiểu thuyết kinh điển Mỹ',
    year: '1952',
    pages: 148,
    ageGroup: 'THCS & THPT',
    shortDesc:
      'Cuộc đối đầu kiên cường suốt ba ngày đêm giữa lão ngư Santiago và con cá kiếm khổng lồ giữa đại dương bao la.',
    fullSummary:
      'Tác phẩm đoạt giải Pulitzer và góp phần mang về giải Nobel Văn học cho Hemingway. Bằng lối viết cô đọng đầy sức mạnh, câu chuyện tôn vinh bản lĩnh phi thường, niềm kiêu hãnh và ý chí không chịu khuất phục của con người.',
    highlights: [
      'Bài học sâu sắc về sự bền bỉ, lòng dũng cảm và tình bạn đẹp giữa các thế hệ.',
      'Kiệt tác ngắn gọn, dễ đọc nhưng giàu dư âm nghệ thuật.',
    ],
    cover: {
      gradientFrom: '#3F2E21',
      gradientTo: '#1F160F',
      spineColor: '#120C08',
      accentColor: '#FBBF24',
      textColor: '#FEF3C7',
      motif: 'classic',
    },
  },
];

const STORAGE_KEY_FAVORITES = 'hcds_book_world_favorites_v1';
const STORAGE_KEY_INSPIRE_POSTS = 'hcds_inspire_posts_v1';

function buildSeedInspirePosts(): InspirePost[] {
  const now = Date.now();
  const days = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();
  return [
    {
      id: 'insp-1',
      authorId: 'FSC2026-5A1',
      authorName: 'Lê Khánh Nhã Thy',
      authorClass: '5A1',
      category: 'reflection',
      bookTitle: 'Hoàng tử bé',
      bookAuthor: 'Antoine de Saint-Exupéry',
      quote: 'Người ta chỉ nhìn thấy rõ bằng trái tim. Điều cốt yếu thì mắt thường không thấy được.',
      content:
        'Mình đọc lại Hoàng tử bé lần thứ hai và vẫn thấy đoạn chú Cáo giải thích về chữ "cảm hóa" thật ấm áp. Cuốn sách giúp mình biết trân quý thời gian bên bạn bè và gia đình mỗi ngày!',
      createdAt: days(1),
      likedBy: ['FHU20204', 'FSC2026-4A2', 'FSC2026-6A1'],
    },
    {
      id: 'insp-2',
      authorId: 'FSC2026-4A2',
      authorName: 'Nguyễn Minh Khôi',
      authorClass: '4A2',
      category: 'recommend',
      bookTitle: 'Hai vạn dặm dưới đáy biển',
      bookAuthor: 'Jules Verne',
      quote: 'Đại dương ẩn chứa vô vàn kỳ quan đang chờ con người khám phá.',
      content:
        'Bạn nào thích khoa học và phiêu lưu nhất định phải thử cuốn này trong Tủ sách Kinh Điển nhé! Tàu ngầm Nautilus của thuyền trưởng Nemo siêu ngầu, đọc một mạch không muốn dừng luôn.',
      createdAt: days(3),
      likedBy: ['FSC2026-5A1', 'FHU20204'],
    },
    {
      id: 'insp-3',
      authorId: 'FSC2026-6A1',
      authorName: 'Trần Gia Hân',
      authorClass: '6A1',
      category: 'inspire',
      bookTitle: 'Búp sen xanh',
      bookAuthor: 'Sơn Tùng',
      quote: 'Mỗi trang sách mở ra một bài học sống giản dị và sâu sắc.',
      content:
        'Mình đặt mục tiêu đọc 15 phút mỗi tối trước khi đi ngủ và ghi lại 1 câu nói hay nhất vào sổ tay. Nhờ vậy chỉ sau một tháng mình đã hoàn thành trọn vẹn 3 cuốn sách và thấy viết văn mượt mà hơn hẳn!',
      createdAt: days(5),
      likedBy: ['FSC2026-5A1', 'FSC2026-4A2', 'FSC2026-3A3'],
    },
  ];
}

export function getBooksForShelf(shelfId: BookShelfId): LibraryBookItem[] {
  return LIBRARY_BOOKS.filter((book) => book.shelfIds.includes(shelfId));
}

export function getFavoriteBookIds(citizenId: string): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_FAVORITES);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, string[]>;
    const key = citizenId.trim().toUpperCase();
    return Array.isArray(map[key]) ? map[key] : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteBook(citizenId: string, bookId: string): string[] {
  const key = citizenId.trim().toUpperCase();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_FAVORITES);
    const map: Record<string, string[]> = raw ? JSON.parse(raw) : {};
    const cur = Array.isArray(map[key]) ? map[key] : [];
    const next = cur.includes(bookId) ? cur.filter((id) => id !== bookId) : [bookId, ...cur];
    map[key] = next;
    window.localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(map));
    return next;
  } catch {
    return [];
  }
}

export function getInspirePosts(): InspirePost[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_INSPIRE_POSTS);
    if (!raw) {
      const seeded = buildSeedInspirePosts();
      window.localStorage.setItem(STORAGE_KEY_INSPIRE_POSTS, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InspirePost[]) : buildSeedInspirePosts();
  } catch {
    return buildSeedInspirePosts();
  }
}

export function addInspirePost(input: {
  authorId: string;
  authorName: string;
  authorClass: string;
  category: InspirePostCategory;
  bookTitle: string;
  bookAuthor: string;
  quote?: string;
  content: string;
}): InspirePost[] {
  const posts = getInspirePosts();
  const nextPost: InspirePost = {
    id: `insp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    authorId: input.authorId.trim().toUpperCase(),
    authorName: input.authorName.trim(),
    authorClass: input.authorClass.trim(),
    category: input.category,
    bookTitle: input.bookTitle.trim(),
    bookAuthor: input.bookAuthor.trim() || 'Nhiều tác giả',
    quote: input.quote?.trim() || undefined,
    content: input.content.trim(),
    createdAt: new Date().toISOString(),
    likedBy: [],
  };
  const next = [nextPost, ...posts];
  try {
    window.localStorage.setItem(STORAGE_KEY_INSPIRE_POSTS, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function toggleLikeInspirePost(postId: string, citizenId: string): InspirePost[] {
  const key = citizenId.trim().toUpperCase();
  const posts = getInspirePosts().map((post) => {
    if (post.id !== postId) return post;
    const liked = post.likedBy.includes(key);
    return {
      ...post,
      likedBy: liked ? post.likedBy.filter((id) => id !== key) : [...post.likedBy, key],
    };
  });
  try {
    window.localStorage.setItem(STORAGE_KEY_INSPIRE_POSTS, JSON.stringify(posts));
  } catch {
    // ignore
  }
  return posts;
}
