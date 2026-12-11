import type { BookShelfId, LibraryBookItem } from './bookWorldData';

export interface UploadedBookMeta extends LibraryBookItem {
  isUploaded: true;
  hasAttachedFile?: boolean;
  fileBlobKey?: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  coverImageUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface ExtractedPdfBookInput {
  title: string;
  author: string;
  publisher?: string;
  year?: string;
  pages?: string;
  genre?: string;
  summary?: string;
}

const STORAGE_KEY_UPLOADED_BOOKS = 'hcds_uploaded_library_books_v1';
const DB_NAME = 'hcds_book_world_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'book_files';

function openFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('Trình duyệt không hỗ trợ lưu tệp cục bộ (IndexedDB).'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Không thể mở kho lưu trữ tệp sách.'));
  });
}

export async function saveBookFileBlob(bookId: string, file: Blob): Promise<void> {
  const db = await openFilesDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(file, bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Không thể lưu tệp sách.'));
  });
  db.close();
}

export async function getBookFileBlob(bookId: string): Promise<Blob | null> {
  try {
    const db = await openFilesDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(bookId);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return blob;
  } catch {
    return null;
  }
}

export async function deleteBookFileBlob(bookId: string): Promise<void> {
  try {
    const db = await openFilesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(bookId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore cleanup errors
  }
}

export function getUploadedBooks(): UploadedBookMeta[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_UPLOADED_BOOKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UploadedBookMeta[]) : [];
  } catch {
    return [];
  }
}

const SHELF_COVER_PRESETS: Record<BookShelfId, LibraryBookItem['cover']> = {
  'bac-ho': {
    gradientFrom: '#991B1B',
    gradientTo: '#5C0F0F',
    spineColor: '#450A0A',
    accentColor: '#FACC15',
    textColor: '#FFFBEB',
    motif: 'lotus',
  },
  'to-quoc': {
    gradientFrom: '#DC2626',
    gradientTo: '#1D4ED8',
    spineColor: '#7F1D1D',
    accentColor: '#FDE047',
    textColor: '#FFFBEB',
    motif: 'star',
  },
  'thieu-nhi': {
    gradientFrom: '#16A34A',
    gradientTo: '#0D9488',
    spineColor: '#14532D',
    accentColor: '#FEF08A',
    textColor: '#F0FDF4',
    motif: 'castle',
  },
  'tuoi-teen': {
    gradientFrom: '#3730A3',
    gradientTo: '#1E1B4B',
    spineColor: '#17153B',
    accentColor: '#5EEAD4',
    textColor: '#EEF2FF',
    motif: 'compass',
  },
  'kinh-dien': {
    gradientFrom: '#78350F',
    gradientTo: '#451A03',
    spineColor: '#290F02',
    accentColor: '#FACC15',
    textColor: '#FEF3C7',
    motif: 'classic',
  },
  'read-share-inspire': {
    gradientFrom: '#0284C7',
    gradientTo: '#0F766E',
    spineColor: '#0C4A6E',
    accentColor: '#FDE047',
    textColor: '#F0F9FF',
    motif: 'spark',
  },
};

export async function uploadBookToLibrary(input: {
  file: File;
  shelfId: BookShelfId;
  title: string;
  author: string;
  publisher?: string;
  year?: string;
  pages?: string;
  genre: string;
  shortDesc: string;
  coverImageUrl?: string;
  uploadedBy: string;
}): Promise<UploadedBookMeta[]> {
  const id = `upl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await saveBookFileBlob(id, input.file);

  const parsedPages = parseInt(input.pages || '', 10);
  const pagesCount =
    Number.isFinite(parsedPages) && parsedPages > 0
      ? parsedPages
      : Math.max(12, Math.round(input.file.size / 4500));

  const meta: UploadedBookMeta = {
    id,
    isUploaded: true,
    hasAttachedFile: true,
    shelfIds: [input.shelfId],
    title: input.title.trim(),
    author: input.author.trim() || 'Đang cập nhật',
    publisher: input.publisher?.trim() || undefined,
    genre: input.genre.trim() || 'Tài liệu đọc sách',
    year: input.year?.trim() || String(new Date().getFullYear()),
    pages: pagesCount,
    pagesLabel: input.pages?.trim() || undefined,
    ageGroup: 'Dành cho học sinh',
    shortDesc:
      input.shortDesc.trim() ||
      `Tệp sách ${input.file.name} được tải lên Thư viện Book World.`,
    fullSummary:
      input.shortDesc.trim() ||
      `Tệp sách "${input.title.trim()}" (${input.file.name}) đã được lưu trữ trực tiếp trong Thư viện Book World. Học sinh có thể mở đọc trực tiếp hoặc tải về máy để nghiên cứu và Check-in AI Reading Passport - Hộ chiếu sách thông minh.`,
    highlights: [
      `Định dạng tệp gốc: ${input.file.name}`,
      ...(input.publisher?.trim() ? [`Nhà xuất bản: ${input.publisher.trim()}`] : []),
      `Người tải lên: ${input.uploadedBy}`,
      'Có thể mở đọc trực tiếp hoặc tải xuống thiết bị bất cứ lúc nào.',
    ],
    cover: SHELF_COVER_PRESETS[input.shelfId],
    fileName: input.file.name,
    fileType: input.file.type || 'application/octet-stream',
    fileSize: input.file.size,
    coverImageUrl: input.coverImageUrl,
    uploadedBy: input.uploadedBy,
    uploadedAt: new Date().toISOString(),
  };

  const next = [meta, ...getUploadedBooks()];
  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy, hãy chọn ảnh bìa nhỏ hơn hoặc xóa bớt sách cũ.');
  }
  return next;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function importCatalogBooksFromCsv(input: {
  csvText: string;
  shelfId: BookShelfId;
  uploadedBy: string;
}): { added: number; books: UploadedBookMeta[] } {
  const lines = input.csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error('Tệp danh mục trống. Hãy kiểm tra lại dữ liệu trong tệp CSV.');
  }

  const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const looksLikeHeader =
    firstCols.some((c) => c.includes('tên sách') || c.includes('title') || c.includes('tác giả'));
  const dataLines = looksLikeHeader ? lines.slice(1) : lines;

  const newEntries: UploadedBookMeta[] = [];
  const baseTime = Date.now();

  dataLines.forEach((line, idx) => {
    const cols = parseCsvLine(line);
    // Format: Tên sách, Tác giả, Nhà xuất bản, Năm XB, Số trang, Thể loại, Tóm tắt
    const title = (cols[0] ?? '').replace(/^\d+\.\s*/, '').trim();
    if (!title) return;
    const author = (cols[1] ?? '').trim() || 'Nhiều tác giả';
    const publisher = (cols[2] ?? '').trim() || undefined;
    const year = (cols[3] ?? '').trim() || String(new Date().getFullYear());
    const pagesRaw = (cols[4] ?? '').trim();
    const parsedPages = parseInt(pagesRaw, 10);
    const pages = Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 160;
    const genre = (cols[5] ?? '').trim() || 'Danh mục thư viện';
    const summary =
      (cols[6] ?? '').trim() ||
      `Đầu sách "${title}" của tác giả ${author}${publisher ? ` (${publisher})` : ''} trong danh mục Thư viện Book World.`;

    newEntries.push({
      id: `cat-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      isUploaded: true,
      hasAttachedFile: false,
      shelfIds: [input.shelfId],
      title,
      author,
      publisher,
      genre,
      year,
      pages,
      pagesLabel: pagesRaw || undefined,
      ageGroup: 'Dành cho học sinh',
      shortDesc: summary,
      fullSummary: summary,
      highlights: [
        ...(publisher ? [`Nhà xuất bản: ${publisher} (${year})`] : [`Năm xuất bản: ${year}`]),
        `Số trang: ${pagesRaw || pages} trang`,
        `Được nhập vào danh mục bởi ${input.uploadedBy}`,
      ],
      cover: SHELF_COVER_PRESETS[input.shelfId],
      fileName: '',
      fileType: 'catalog/entry',
      fileSize: 0,
      uploadedBy: input.uploadedBy,
      uploadedAt: new Date().toISOString(),
    });
  });

  if (newEntries.length === 0) {
    throw new Error('Không đọc được dòng sách hợp lệ nào. Cột đầu tiên phải là Tên sách.');
  }

  const next = [...newEntries, ...getUploadedBooks()];
  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy, hãy xóa bớt mục cũ trước khi nhập thêm.');
  }
  return { added: newEntries.length, books: next };
}

export async function importCatalogBooksFromPdf(input: {
  file: File;
  shelfId: BookShelfId;
  extractedBooks: ExtractedPdfBookInput[];
  uploadedBy: string;
}): Promise<{ added: number; books: UploadedBookMeta[] }> {
  const baseTime = Date.now();
  const sharedBlobKey = `pdf-cat-${baseTime}-${Math.random().toString(36).slice(2, 6)}`;
  await saveBookFileBlob(sharedBlobKey, input.file);

  const paletteCycle: LibraryBookItem['cover'][] = [
    SHELF_COVER_PRESETS[input.shelfId],
    {
      gradientFrom: '#0284C7',
      gradientTo: '#1E3A8A',
      spineColor: '#0C4A6E',
      accentColor: '#FDE047',
      textColor: '#F0F9FF',
      motif: SHELF_COVER_PRESETS[input.shelfId].motif,
    },
    {
      gradientFrom: '#059669',
      gradientTo: '#0F766E',
      spineColor: '#115E59',
      accentColor: '#FEF08A',
      textColor: '#ECFDF5',
      motif: SHELF_COVER_PRESETS[input.shelfId].motif,
    },
    {
      gradientFrom: '#D97706',
      gradientTo: '#9A3412',
      spineColor: '#7C2D12',
      accentColor: '#FEF3C7',
      textColor: '#FFFBEB',
      motif: SHELF_COVER_PRESETS[input.shelfId].motif,
    },
    {
      gradientFrom: '#7C3AED',
      gradientTo: '#4C1D95',
      spineColor: '#3B0764',
      accentColor: '#FDE047',
      textColor: '#F5F3FF',
      motif: SHELF_COVER_PRESETS[input.shelfId].motif,
    },
  ];

  const newEntries: UploadedBookMeta[] = input.extractedBooks
    .filter((item) => item.title.trim().length > 0)
    .map((item, idx) => {
      const parsedPages = parseInt(item.pages || '', 10);
      const pages = Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 160;
      const summary =
        item.summary?.trim() ||
        `Đầu sách "${item.title.trim()}" trích xuất từ tệp PDF ${input.file.name}.`;

      return {
        id: `pdf-book-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        isUploaded: true,
        hasAttachedFile: true,
        fileBlobKey: sharedBlobKey,
        shelfIds: [input.shelfId],
        title: item.title.trim(),
        author: item.author.trim() || 'Đang cập nhật',
        publisher: item.publisher?.trim() || undefined,
        genre: item.genre?.trim() || 'Danh mục PDF',
        year: item.year?.trim() || String(new Date().getFullYear()),
        pages,
        pagesLabel: item.pages?.trim() || undefined,
        ageGroup: 'Dành cho học sinh',
        shortDesc: summary,
        fullSummary: summary,
        highlights: [
          ...(item.publisher?.trim()
            ? [`Nhà xuất bản: ${item.publisher.trim()} (${item.year?.trim() || ''})`]
            : []),
          `Nguồn tệp PDF: ${input.file.name}`,
          `Tải lên bởi: ${input.uploadedBy}`,
        ],
        cover: paletteCycle[idx % paletteCycle.length],
        fileName: input.file.name,
        fileType: input.file.type || 'application/pdf',
        fileSize: input.file.size,
        uploadedBy: input.uploadedBy,
        uploadedAt: new Date().toISOString(),
      };
    });

  const next = [...newEntries, ...getUploadedBooks()];
  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy, hãy xóa bớt mục cũ trước khi tải thêm.');
  }
  return { added: newEntries.length, books: next };
}

export async function removeUploadedBook(bookId: string): Promise<UploadedBookMeta[]> {
  const current = getUploadedBooks();
  const target = current.find((b) => b.id === bookId);
  const next = current.filter((b) => b.id !== bookId);

  if (target) {
    const blobKey = target.fileBlobKey || target.id;
    const stillReferenced = next.some((b) => (b.fileBlobKey || b.id) === blobKey);
    if (!stillReferenced) {
      await deleteBookFileBlob(blobKey);
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileExtensionBadge(fileName: string): string {
  const ext = fileName.split('.').pop()?.toUpperCase() ?? 'FILE';
  return ext.slice(0, 5);
}
