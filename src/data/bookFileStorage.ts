import type { BookShelfId, LibraryBookItem } from './bookWorldData';

export interface UploadedBookMeta extends LibraryBookItem {
  isUploaded: true;
  hasAttachedFile?: boolean;
  fileBlobKey?: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  coverImageUrl?: string;
  /** IndexedDB key for an embedded/uploaded cover image blob */
  coverBlobKey?: string;
  /** True when summary text came verbatim from the uploaded file */
  hasCustomSummary?: boolean;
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

const coverBlobUrlCache = new Map<string, string>();

export async function saveCoverImageBlob(blob: Blob): Promise<string> {
  const key = `cov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await saveBookFileBlob(key, blob);
  return key;
}

export async function loadCoverBlobObjectUrl(coverBlobKey: string): Promise<string | null> {
  if (!coverBlobKey) return null;
  const cached = coverBlobUrlCache.get(coverBlobKey);
  if (cached) return cached;
  const blob = await getBookFileBlob(coverBlobKey);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  coverBlobUrlCache.set(coverBlobKey, url);
  return url;
}

export function revokeCachedCoverUrl(coverBlobKey?: string): void {
  if (!coverBlobKey) return;
  const cached = coverBlobUrlCache.get(coverBlobKey);
  if (cached) {
    URL.revokeObjectURL(cached);
    coverBlobUrlCache.delete(coverBlobKey);
  }
}

export async function updateUploadedBookCover(
  bookId: string,
  coverFile: File
): Promise<UploadedBookMeta[]> {
  const current = getUploadedBooks();
  const idx = current.findIndex((b) => b.id === bookId);
  if (idx === -1) return current;

  const newKey = await saveCoverImageBlob(coverFile);
  const oldKey = current[idx].coverBlobKey;
  if (oldKey) {
    revokeCachedCoverUrl(oldKey);
    await deleteBookFileBlob(oldKey);
  }

  const next = [...current];
  next[idx] = {
    ...next[idx],
    coverBlobKey: newKey,
    coverImageUrl: undefined,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy, hãy xóa bớt mục cũ trước khi cập nhật.');
  }
  return next;
}

export function updateUploadedBookShelf(
  bookId: string,
  shelfId: BookShelfId
): UploadedBookMeta[] {
  const current = getUploadedBooks();
  const idx = current.findIndex((b) => b.id === bookId);
  if (idx === -1) return current;

  const next = [...current];
  next[idx] = {
    ...next[idx],
    shelfIds: [shelfId],
    cover: SHELF_COVER_PRESETS[shelfId],
  };
  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    throw new Error('Không thể lưu thay đổi danh mục sách vào bộ nhớ trình duyệt.');
  }
  return next;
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
    hasCustomSummary: input.shortDesc.trim().length > 0,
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

export interface ExcelCatalogBookInput {
  title: string;
  author: string;
  publisher?: string;
  year?: string;
  pages?: string;
  genre?: string;
  summary?: string;
  shelfId?: BookShelfId;
  coverImageUrl?: string;
  coverImageBlob?: Blob;
}

export async function importCatalogBooksFromExcel(input: {
  items: ExcelCatalogBookInput[];
  defaultShelfId: BookShelfId;
  fileName: string;
  uploadedBy: string;
  overwriteExisting?: boolean;
  overrideShelf?: boolean;
}): Promise<{
  added: number;
  updated: number;
  skippedDuplicates: number;
  coversImported: number;
  books: UploadedBookMeta[];
}> {
  const { overwriteExisting = true, overrideShelf = true } = input;
  const existing = [...getUploadedBooks()];
  const existingIndexByKey = new Map<string, number>();
  const existingIndexByTitle = new Map<string, number>();

  existing.forEach((b, idx) => {
    const tKey = b.title.trim().toLowerCase();
    const fullKey = `${tKey}::${b.author.trim().toLowerCase()}`;
    existingIndexByKey.set(fullKey, idx);
    if (!existingIndexByTitle.has(tKey)) {
      existingIndexByTitle.set(tKey, idx);
    }
  });

  const baseTime = Date.now();
  const newEntries: UploadedBookMeta[] = [];
  const seenInBatch = new Set<string>();
  let updated = 0;
  let skippedDuplicates = 0;
  let coversImported = 0;

  for (let idx = 0; idx < input.items.length; idx += 1) {
    const item = input.items[idx];
    const title = item.title.trim();
    if (!title) continue;
    const author = item.author.trim() || 'Nhiều tác giả';
    const titleKey = title.toLowerCase();
    const dedupKey = `${titleKey}::${author.toLowerCase()}`;
    if (seenInBatch.has(dedupKey)) {
      skippedDuplicates += 1;
      continue;
    }
    seenInBatch.add(dedupKey);

    const shelfId = overrideShelf ? input.defaultShelfId : (item.shelfId ?? input.defaultShelfId);
    const publisher = item.publisher?.trim() || undefined;
    const year = item.year?.trim() || String(new Date().getFullYear());
    const pagesRaw = item.pages?.trim() || '';
    const parsedPages = parseInt(pagesRaw, 10);
    const pages = Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 160;
    const genre = item.genre?.trim() || 'Danh mục Excel';
    const rawSummary = item.summary?.trim() || '';
    const hasCustomSummary = rawSummary.length > 0;
    const summary =
      rawSummary ||
      `Đầu sách "${title}" của tác giả ${author}${publisher ? ` (${publisher})` : ''}.`;

    const existingIdx =
      existingIndexByKey.get(dedupKey) ??
      (overwriteExisting ? existingIndexByTitle.get(titleKey) : undefined);

    if (existingIdx !== undefined) {
      if (!overwriteExisting) {
        skippedDuplicates += 1;
        continue;
      }

      const prev = existing[existingIdx];
      let nextCoverBlobKey = prev.coverBlobKey;
      let nextCoverImageUrl = prev.coverImageUrl;

      if (item.coverImageBlob) {
        const savedKey = await saveCoverImageBlob(item.coverImageBlob);
        if (prev.coverBlobKey) {
          revokeCachedCoverUrl(prev.coverBlobKey);
          await deleteBookFileBlob(prev.coverBlobKey);
        }
        nextCoverBlobKey = savedKey;
        nextCoverImageUrl = undefined;
        coversImported += 1;
      } else if (item.coverImageUrl) {
        if (prev.coverBlobKey) {
          revokeCachedCoverUrl(prev.coverBlobKey);
          await deleteBookFileBlob(prev.coverBlobKey);
          nextCoverBlobKey = undefined;
        }
        nextCoverImageUrl = item.coverImageUrl;
        coversImported += 1;
      }

      existing[existingIdx] = {
        ...prev,
        shelfIds: [shelfId],
        title,
        author: item.author.trim() || prev.author,
        publisher: publisher ?? prev.publisher,
        genre: item.genre?.trim() || prev.genre,
        year: item.year?.trim() || prev.year,
        pages: pagesRaw ? pages : prev.pages,
        pagesLabel: pagesRaw || prev.pagesLabel,
        shortDesc: hasCustomSummary ? rawSummary : prev.shortDesc,
        fullSummary: hasCustomSummary ? rawSummary : prev.fullSummary,
        hasCustomSummary: hasCustomSummary || prev.hasCustomSummary,
        coverBlobKey: nextCoverBlobKey,
        coverImageUrl: nextCoverImageUrl,
        fileName: input.fileName,
        uploadedBy: input.uploadedBy,
        uploadedAt: new Date().toISOString(),
      };
      updated += 1;
      continue;
    }

    let coverBlobKey: string | undefined;
    let coverImageUrl: string | undefined;
    if (item.coverImageBlob) {
      coverBlobKey = await saveCoverImageBlob(item.coverImageBlob);
      coversImported += 1;
    } else if (item.coverImageUrl) {
      coverImageUrl = item.coverImageUrl;
      coversImported += 1;
    }

    newEntries.push({
      id: `xls-book-${baseTime}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      isUploaded: true,
      hasAttachedFile: false,
      shelfIds: [shelfId],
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
      hasCustomSummary,
      highlights: [
        ...(publisher ? [`Nhà xuất bản: ${publisher} (${year})`] : [`Năm xuất bản: ${year}`]),
        `Số trang: ${pagesRaw || pages} trang`,
        `Nguồn tệp Excel: ${input.fileName}`,
      ],
      cover: SHELF_COVER_PRESETS[shelfId],
      coverBlobKey,
      coverImageUrl,
      fileName: input.fileName,
      fileType: 'catalog/excel',
      fileSize: 0,
      uploadedBy: input.uploadedBy,
      uploadedAt: new Date().toISOString(),
    });
  }

  if (newEntries.length === 0 && updated === 0) {
    if (skippedDuplicates > 0) {
      return { added: 0, updated: 0, skippedDuplicates, coversImported, books: existing };
    }
    throw new Error('Không tìm thấy đầu sách hợp lệ nào trong tệp Excel.');
  }

  const next = [...newEntries, ...existing];
  try {
    window.localStorage.setItem(STORAGE_KEY_UPLOADED_BOOKS, JSON.stringify(next));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy, hãy xóa bớt mục cũ trước khi nhập thêm.');
  }
  return { added: newEntries.length, updated, skippedDuplicates, coversImported, books: next };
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
    if (target.coverBlobKey) {
      const coverStillReferenced = next.some((b) => b.coverBlobKey === target.coverBlobKey);
      if (!coverStillReferenced) {
        revokeCachedCoverUrl(target.coverBlobKey);
        await deleteBookFileBlob(target.coverBlobKey);
      }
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
