import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Library,
  Link2,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { LibraryLinks } from '../types/passport';
import {
  addSchoolRosterStudent,
  buildCsvReport,
  computeCitizenStats,
  deleteCitizenAccount,
  getAllBooks,
  getAllCitizens,
  getCurrentSchoolYear,
  getMonthWindow,
  getSchoolRoster,
  getYearWindow,
  purgeLegacyClientAdminStorage,
  removeSchoolRosterStudent,
  saveLibraryLinks,
} from '../data/passportStore';
import { AvatarStamp } from './AvatarStamp';
import { BOOK_SHELVES, type BookShelfId } from '../data/bookWorldData';
import {
  formatFileSize,
  getFileExtensionBadge,
  getUploadedBooks,
  importCatalogBooksFromPdf,
  removeUploadedBook,
  uploadBookToLibrary,
  type ExtractedPdfBookInput,
  type UploadedBookMeta,
} from '../data/bookFileStorage';

interface AdminModalProps {
  open: boolean;
  libraryLinks: LibraryLinks;
  onClose: () => void;
  onInspectCitizen: (citizenId: string) => void;
  onDataUpdated: () => void;
  onLibraryLinksUpdated: (links: LibraryLinks) => void;
}

type AdminTab = 'stats' | 'users' | 'roster' | 'library' | 'admins' | 'viewers';
type RankSortMode = 'full' | 'monthly' | 'yearly' | 'allTime';

export function AdminModal({
  open,
  libraryLinks,
  onClose,
  onInspectCitizen,
  onDataUpdated,
  onLibraryLinksUpdated,
}: AdminModalProps) {
  const [tab, setTab] = useState<AdminTab>('stats');
  const [sortMode, setSortMode] = useState<RankSortMode>('full');
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [refreshTick, setRefreshTick] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  // Roster form & CSV upload
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('');
  const [rosterMessage, setRosterMessage] = useState<string | null>(null);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const csvFileRef = useRef<HTMLInputElement>(null);

  // Library links & uploaded book files form
  const [litLink, setLitLink] = useState(libraryLinks.literature);
  const [sciLink, setSciLink] = useState(libraryLinks.science);
  const [lifeLink, setLifeLink] = useState(libraryLinks.lifeSkills);
  const [libSavedMsg, setLibSavedMsg] = useState<string | null>(null);
  const [uploadedLibraryBooks, setUploadedLibraryBooks] = useState<UploadedBookMeta[]>(() =>
    getUploadedBooks()
  );
  const [adminUploadShelf, setAdminUploadShelf] = useState<BookShelfId>('thieu-nhi');
  const [adminBookTitle, setAdminBookTitle] = useState('');
  const [adminBookAuthor, setAdminBookAuthor] = useState('');
  const [adminBookPublisher, setAdminBookPublisher] = useState('');
  const [adminBookYear, setAdminBookYear] = useState(String(new Date().getFullYear()));
  const [adminBookPages, setAdminBookPages] = useState('');
  const [adminBookGenre, setAdminBookGenre] = useState('');
  const [adminBookDesc, setAdminBookDesc] = useState('');
  const [adminBookCover, setAdminBookCover] = useState<string | undefined>(undefined);
  const [adminBookFile, setAdminBookFile] = useState<File | null>(null);
  const [adminUploadBusy, setAdminUploadBusy] = useState(false);
  const [adminUploadMsg, setAdminUploadMsg] = useState<string | null>(null);
  const [adminUploadErr, setAdminUploadErr] = useState<string | null>(null);
  const adminBookFileRef = useRef<HTMLInputElement>(null);
  const adminBookCoverRef = useRef<HTMLInputElement>(null);
  const adminPdfCatalogRef = useRef<HTMLInputElement>(null);

  // Server-verified Admin Bearer session (held strictly in React memory, never in browser storage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<'admin' | 'viewer'>('admin');
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [configuredViaEnv, setConfiguredViaEnv] = useState(false);
  const [isFirstAdminSetup, setIsFirstAdminSetup] = useState(false);
  const [needsInvitedPasswordSetup, setNeedsInvitedPasswordSetup] = useState(false);
  const [authStatusLoading, setAuthStatusLoading] = useState(false);

  const [loginEmailInput, setLoginEmailInput] = useState('');
  const [loginPasswordInput, setLoginPasswordInput] = useState('');
  const [loginConfirmPassword, setLoginConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Change Password inline drawer state
  const [showChangePw, setShowChangePw] = useState(false);
  const [curPwInput, setCurPwInput] = useState('');
  const [newPwInput, setNewPwInput] = useState('');
  const [confirmNewPwInput, setConfirmNewPwInput] = useState('');
  const [changePwBusy, setChangePwBusy] = useState(false);
  const [changePwErr, setChangePwErr] = useState<string | null>(null);

  // Role management forms (backed by server)
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [viewerEmailInput, setViewerEmailInput] = useState('');
  const [adminEmails, setAdminEmails] = useState<string[]>([]);
  const [viewerEmails, setViewerEmails] = useState<string[]>([]);

  // Purge any legacy client-side admin storage keys once
  useEffect(() => {
    purgeLegacyClientAdminStorage();
  }, []);

  // Refresh auth status from server whenever the Admin modal opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const loadStatus = async () => {
      setAuthStatusLoading(true);
      try {
        if (adminToken) {
          const meRes = await fetch('/api/admin/auth/me', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (!cancelled && meRes.ok) {
            const data = await meRes.json();
            setSessionEmail(data.email ?? null);
            setActiveRole(data.role === 'viewer' ? 'viewer' : 'admin');
            setIsPrimaryAdmin(Boolean(data.isPrimary));
            setConfiguredViaEnv(Boolean(data.configuredViaEnv));
            setAdminEmails(Array.isArray(data.adminEmails) ? data.adminEmails : []);
            setViewerEmails(Array.isArray(data.viewerEmails) ? data.viewerEmails : []);
            return;
          }
          if (!cancelled) {
            setAdminToken(null);
            setSessionEmail(null);
          }
        }

        const statusRes = await fetch('/api/admin/auth/status');
        if (!cancelled && statusRes.ok) {
          const st = await statusRes.json();
          setIsFirstAdminSetup(Boolean(st.isFirstSetup));
          setConfiguredViaEnv(Boolean(st.configuredViaEnv));
        }
      } catch {
        // Keep current state on transient error
      } finally {
        if (!cancelled) setAuthStatusLoading(false);
      }
    };

    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, [open, adminToken]);

  const citizens = useMemo(() => {
    void refreshTick;
    return getAllCitizens();
  }, [refreshTick, open]);

  const books = useMemo(() => {
    void refreshTick;
    return getAllBooks();
  }, [refreshTick, open]);

  const roster = useMemo(() => {
    void refreshTick;
    return getSchoolRoster();
  }, [refreshTick, open]);

  if (!open) return null;

  const isAuthenticated = Boolean(adminToken && sessionEmail);
  const needsPasswordCreation = isFirstAdminSetup || needsInvitedPasswordSetup;

  const handleAdminEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const payload: Record<string, string> = {
        email: loginEmailInput.trim(),
        password: loginPasswordInput,
      };
      if (needsPasswordCreation) {
        payload.confirmPassword = loginConfirmPassword;
      }

      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.needsPasswordSetup) {
          setNeedsInvitedPasswordSetup(true);
        }
        throw new Error(data.error || 'Email hoặc mật khẩu quản trị chưa chính xác.');
      }

      setAdminToken(data.token);
      setSessionEmail(data.email);
      setActiveRole(data.role === 'viewer' ? 'viewer' : 'admin');
      setIsPrimaryAdmin(Boolean(data.isPrimary));
      setConfiguredViaEnv(Boolean(data.configuredViaEnv));
      setIsFirstAdminSetup(false);
      setNeedsInvitedPasswordSetup(false);
      setAdminEmails(Array.isArray(data.adminEmails) ? data.adminEmails : []);
      setViewerEmails(Array.isArray(data.viewerEmails) ? data.viewerEmails : []);
      setLoginEmailInput('');
      setLoginPasswordInput('');
      setLoginConfirmPassword('');
      setShowPassword(false);
      setTab('stats');

      if (data.isFirstClaim) {
        setActionBanner(
          `Đã thiết lập "${data.email}" làm Email Quản trị viên gốc kèm mật khẩu bảo vệ trên máy chủ!`
        );
      } else if (data.passwordCreated) {
        setActionBanner(`Đã tạo mật khẩu và đăng nhập thành công (${data.email}).`);
      } else {
        setActionBanner(
          data.role === 'admin'
            ? `Đăng nhập Quản trị viên thành công (${data.email}).`
            : `Đăng nhập chế độ Người xem báo cáo (${data.email}).`
        );
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Không thể đăng nhập trang quản trị.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    const tokenToRevoke = adminToken;
    setAdminToken(null);
    setSessionEmail(null);
    setIsPrimaryAdmin(false);
    setNeedsInvitedPasswordSetup(false);
    setLoginPasswordInput('');
    setLoginConfirmPassword('');
    setShowChangePw(false);
    setLoginError(null);
    setActionBanner(null);

    if (tokenToRevoke) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Non-fatal
      }
    }
  };

  const handleSubmitChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !sessionEmail) return;
    setChangePwErr(null);
    setChangePwBusy(true);
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          currentPassword: curPwInput,
          newPassword: newPwInput,
          confirmNewPassword: confirmNewPwInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Không thể đổi mật khẩu quản trị.');
      }
      setCurPwInput('');
      setNewPwInput('');
      setConfirmNewPwInput('');
      setShowChangePw(false);
      flashBanner('Đã cập nhật mật khẩu Quản trị viên thành công!');
    } catch (err) {
      setChangePwErr(err instanceof Error ? err.message : 'Không thể đổi mật khẩu.');
    } finally {
      setChangePwBusy(false);
    }
  };

  const monthWin = getMonthWindow();
  const yearWin = getYearWindow();

  const monthlyBookTotal = books.filter((b) => {
    const t = new Date(b.completedAt).getTime();
    return t >= monthWin.start.getTime() && t < monthWin.end.getTime();
  }).length;

  const yearlyBookTotal = books.filter((b) => {
    const t = new Date(b.completedAt).getTime();
    return t >= yearWin.start.getTime() && t < yearWin.end.getTime();
  }).length;

  const configuredLibCount = [
    libraryLinks.literature,
    libraryLinks.science,
    libraryLinks.lifeSkills,
  ].filter((v) => v.trim().length > 0).length;

  const uniqueClasses = Array.from(
    new Set(citizens.map((c) => c.className).filter(Boolean))
  ).sort();

  const enrichedRows = citizens.map((c) => ({
    citizen: c,
    stats: computeCitizenStats(c.citizenId, books, citizens),
  }));

  const sortedStatsRows = [...enrichedRows].sort((a, b) => {
    if (sortMode === 'monthly') return a.stats.monthlyRank - b.stats.monthlyRank;
    if (sortMode === 'yearly') return a.stats.yearlyRank - b.stats.yearlyRank;
    return a.stats.overallRank - b.stats.overallRank;
  });

  const filteredCitizens = enrichedRows.filter(({ citizen: c }) => {
    const matchesClass = classFilter === 'ALL' || c.className === classFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.citizenId.toLowerCase().includes(q) ||
      c.nickname.toLowerCase().includes(q) ||
      c.className.toLowerCase().includes(q);
    return matchesClass && matchesSearch;
  });

  const flashBanner = (msg: string) => {
    setActionBanner(msg);
    window.setTimeout(() => {
      setActionBanner((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const handleReload = () => {
    setRefreshTick((t) => t + 1);
    onDataUpdated();
    flashBanner('Đã tải lại toàn bộ dữ liệu Reader FSC và danh sách trường.');
  };

  const handleSyncTop5 = () => {
    setRefreshTick((t) => t + 1);
    onDataUpdated();
    flashBanner('Đã đồng bộ Bảng Xếp Hạng Top 5 theo Tháng, Năm và Toàn thời gian!');
  };

  const handleDownloadCsv = (mode: RankSortMode) => {
    const csv = buildCsvReport(mode);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ho-chieu-doc-sach-${mode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashBanner('Đã xuất tệp Excel/CSV chuẩn UTF-8 tiếng Việt thành công!');
  };

  const handleAddRoster = (e: FormEvent) => {
    e.preventDefault();
    setRosterError(null);
    setRosterMessage(null);
    try {
      addSchoolRosterStudent({
        citizenId: newId,
        fullName: newName,
        className: newClass,
        schoolYear: getCurrentSchoolYear(),
      });
      setNewId('');
      setNewName('');
      setNewClass('');
      setRosterMessage('Đã thêm học sinh mới vào danh sách trường.');
      setRefreshTick((t) => t + 1);
      onDataUpdated();
    } catch (err) {
      setRosterError(err instanceof Error ? err.message : 'Không thể thêm học sinh.');
    }
  };

  const handleImportCsvRoster = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRosterError(null);
    setRosterMessage(null);
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      let added = 0;
      for (const line of lines) {
        const parts = line.split(',').map((p) => p.replace(/^"|"$/g, '').trim());
        if (parts.length < 2) continue;
        const [cid, name, cls] = parts;
        if (!cid || !name || cid.toLowerCase().includes('id') || cid.toLowerCase().includes('mã')) {
          continue;
        }
        try {
          addSchoolRosterStudent({
            citizenId: cid,
            fullName: name,
            className: cls || 'FSC',
            schoolYear: getCurrentSchoolYear(),
          });
          added += 1;
        } catch {
          // skip duplicate IDs
        }
      }
      setRefreshTick((t) => t + 1);
      onDataUpdated();
      setRosterMessage(
        added > 0
          ? `Đã nhập thành công ${added} học sinh từ tệp CSV vào danh sách trường.`
          : 'Không có học sinh mới nào được thêm (có thể mã ID đã tồn tại hoặc định dạng chưa đúng: MãID,HọTên,Lớp).'
      );
    } catch {
      setRosterError('Không thể đọc tệp CSV tải lên.');
    } finally {
      if (csvFileRef.current) csvFileRef.current.value = '';
    }
  };

  const handleRemoveRoster = (id: string) => {
    removeSchoolRosterStudent(id);
    setRefreshTick((t) => t + 1);
  };

  const handleDeleteCitizen = (id: string) => {
    deleteCitizenAccount(id);
    setConfirmDeleteId(null);
    setRefreshTick((t) => t + 1);
    onDataUpdated();
  };

  const handleSaveLinks = (e: FormEvent) => {
    e.preventDefault();
    const saved = saveLibraryLinks({
      literature: litLink,
      science: sciLink,
      lifeSkills: lifeLink,
    });
    onLibraryLinksUpdated(saved);
    setLibSavedMsg('Đã lưu cập nhật đường dẫn 3 thư mục Thư viện sách thành công!');
    window.setTimeout(() => setLibSavedMsg(null), 3500);
  };

  const handleAdminPickCover = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAdminUploadErr('Ảnh bìa phải là tệp hình ảnh (.jpg, .png, .webp).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAdminUploadErr('Ảnh bìa nên nhỏ hơn 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAdminBookCover(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAdminUploadBook = async (e: FormEvent) => {
    e.preventDefault();
    setAdminUploadErr(null);
    setAdminUploadMsg(null);
    if (!adminBookFile) {
      setAdminUploadErr('Vui lòng chọn tệp sách định dạng PDF (.pdf).');
      return;
    }
    if (!adminBookTitle.trim()) {
      setAdminUploadErr('Vui lòng nhập tên cuốn sách.');
      return;
    }
    setAdminUploadBusy(true);
    try {
      const next = await uploadBookToLibrary({
        file: adminBookFile,
        shelfId: adminUploadShelf,
        title: adminBookTitle,
        author: adminBookAuthor,
        publisher: adminBookPublisher,
        year: adminBookYear,
        pages: adminBookPages,
        genre: adminBookGenre || 'Tài liệu PDF',
        shortDesc: adminBookDesc,
        coverImageUrl: adminBookCover,
        uploadedBy: `Admin (${sessionEmail || 'Quản trị viên'})`,
      });
      setUploadedLibraryBooks(next);
      window.dispatchEvent(new Event('hcds-library-updated'));
      setAdminBookTitle('');
      setAdminBookAuthor('');
      setAdminBookPublisher('');
      setAdminBookPages('');
      setAdminBookGenre('');
      setAdminBookDesc('');
      setAdminBookCover(undefined);
      setAdminBookFile(null);
      if (adminBookFileRef.current) adminBookFileRef.current.value = '';
      if (adminBookCoverRef.current) adminBookCoverRef.current.value = '';
      setAdminUploadMsg('Đã tải tệp sách PDF lên Thư viện Book World thành công!');
    } catch (err) {
      setAdminUploadErr(err instanceof Error ? err.message : 'Không thể tải tệp sách PDF.');
    } finally {
      setAdminUploadBusy(false);
    }
  };

  const handleAdminImportPdfCatalog = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdminUploadErr(null);
    setAdminUploadMsg(null);
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setAdminUploadErr('Vui lòng chọn đúng tệp PDF (.pdf).');
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      setAdminUploadErr('Tệp PDF quá lớn (tối đa 18MB để AI tách danh mục tự động).');
      return;
    }
    setAdminUploadBusy(true);
    try {
      const pdfBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Không thể đọc tệp PDF.'));
        reader.onerror = () => reject(new Error('Không thể đọc tệp PDF.'));
        reader.readAsDataURL(file);
      });

      const shelfTitle = BOOK_SHELVES.find((s) => s.id === adminUploadShelf)?.title ?? 'Thư viện';
      const resp = await fetch('/api/ai/parse-book-catalog-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({ pdfBase64, fileName: file.name, shelfTitle }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !Array.isArray(data.books)) {
        throw new Error(
          typeof data.error === 'string' ? data.error : 'Không thể trích xuất danh mục từ tệp PDF.'
        );
      }

      const res = await importCatalogBooksFromPdf({
        file,
        shelfId: adminUploadShelf,
        extractedBooks: data.books as ExtractedPdfBookInput[],
        uploadedBy: `Admin (${sessionEmail || 'Quản trị viên'})`,
      });
      setUploadedLibraryBooks(res.books);
      window.dispatchEvent(new Event('hcds-library-updated'));
      setAdminUploadMsg(`AI đã đọc PDF và thêm ${res.added} đầu sách vào ${shelfTitle}!`);
    } catch (err) {
      setAdminUploadErr(err instanceof Error ? err.message : 'Không thể xử lý tệp PDF danh mục.');
    } finally {
      setAdminUploadBusy(false);
      if (adminPdfCatalogRef.current) adminPdfCatalogRef.current.value = '';
    }
  };

  const handleAdminRemoveUploadedBook = async (bookId: string) => {
    const next = await removeUploadedBook(bookId);
    setUploadedLibraryBooks(next);
    window.dispatchEvent(new Event('hcds-library-updated'));
    flashBanner('Đã gỡ đầu sách tải lên khỏi Thư viện Book World.');
  };

  const persistRolesOnServer = async (nextAdmins: string[], nextViewers: string[], successMsg: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/auth/roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          adminEmails: nextAdmins,
          viewerEmails: nextViewers,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Không thể cập nhật phân quyền trên máy chủ.');
      }
      setAdminEmails(Array.isArray(data.adminEmails) ? data.adminEmails : nextAdmins);
      setViewerEmails(Array.isArray(data.viewerEmails) ? data.viewerEmails : nextViewers);
      flashBanner(successMsg);
    } catch (err) {
      flashBanner(err instanceof Error ? err.message : 'Lỗi cập nhật phân quyền.');
    }
  };

  const handleAddAdminEmail = (e: FormEvent) => {
    e.preventDefault();
    const clean = adminEmailInput.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    setAdminEmailInput('');
    void persistRolesOnServer([...adminEmails, clean], viewerEmails, `Đã cấp quyền Admin cho ${clean}.`);
  };

  const handleRemoveAdminEmail = (email: string) => {
    if (adminEmails.length <= 1 || email === adminEmails[0]) return;
    void persistRolesOnServer(
      adminEmails.filter((e) => e !== email),
      viewerEmails,
      `Đã thu hồi quyền Admin của ${email}.`
    );
  };

  const handleAddViewerEmail = (e: FormEvent) => {
    e.preventDefault();
    const clean = viewerEmailInput.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    setViewerEmailInput('');
    void persistRolesOnServer(adminEmails, [...viewerEmails, clean], `Đã cấp quyền Người xem cho ${clean}.`);
  };

  const handleRemoveViewerEmail = (email: string) => {
    void persistRolesOnServer(
      adminEmails,
      viewerEmails.filter((e) => e !== email),
      `Đã thu hồi quyền Người xem của ${email}.`
    );
  };

  const allTabs: {
    id: AdminTab;
    label: string;
    Icon: typeof FileSpreadsheet;
    adminOnly?: boolean;
  }[] = [
    { id: 'stats', label: 'Thống kê & Xuất Excel', Icon: FileSpreadsheet },
    { id: 'users', label: `Quản lý Người dùng (${citizens.length})`, Icon: UserCog, adminOnly: true },
    { id: 'roster', label: `Tải DS Học sinh (${roster.length})`, Icon: Users, adminOnly: true },
    {
      id: 'library',
      label: `Thư viện sách (${configuredLibCount + uploadedLibraryBooks.length})`,
      Icon: Library,
      adminOnly: true,
    },
    { id: 'admins', label: `Phân quyền Admin (${adminEmails.length})`, Icon: UserPlus, adminOnly: true },
    { id: 'viewers', label: `Phân quyền Người xem (${viewerEmails.length})`, Icon: Eye, adminOnly: true },
  ];
  const tabs = activeRole === 'admin' ? allTabs : allTabs.filter((t) => !t.adminOnly);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giao Diện Quản Trị Admin"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5"
    >
      <div className="bg-white w-full max-w-6xl max-h-[92vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Clean White Header matching reference Admin screenshot */}
        <div className="px-5 sm:px-7 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#1D3E8A] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F244D]">
              Giao Diện Quản Trị Admin
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ quản trị"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        {!isAuthenticated ? (
          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-8 sm:py-10 flex items-center justify-center bg-gradient-to-b from-[#EAF4FF] via-[#F4F9FF] to-[#FFFFFF]">
            <form
              onSubmit={handleAdminEmailLogin}
              className="w-full max-w-md bg-white rounded-[26px] border-2 border-[#BFDBFE] shadow-[0_18px_42px_rgba(11,45,115,0.14)] p-6 sm:p-8 space-y-4"
            >
              <div className="space-y-1.5 text-center">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#08307E] to-[#1D4ED8] text-[#FFE57F] shadow-md flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2D73]">
                  {isFirstAdminSetup
                    ? 'Thiết lập Tài khoản Quản Trị Đầu Tiên'
                    : needsInvitedPasswordSetup
                      ? 'Kích hoạt Mật khẩu Quản Trị'
                      : 'Đăng nhập Trang Quản Trị'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isFirstAdminSetup
                    ? 'Nhập Email và tạo Mật khẩu để thiết lập tài khoản Quản trị viên gốc.'
                    : 'Nhập Email quản trị và Mật khẩu để truy cập bảng điều khiển.'}
                </p>
              </div>

              {isFirstAdminSetup && !authStatusLoading && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/80 px-3.5 py-2.5 text-xs text-[#0B2D73] leading-relaxed">
                  <strong>Thiết lập lần đầu:</strong> Tài khoản đầu tiên sẽ trở thành Quản trị viên gốc và được bảo vệ bằng mật khẩu mã hóa trên máy chủ.
                </div>
              )}

              {needsInvitedPasswordSetup && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
                  Tài khoản <strong>{loginEmailInput.trim().toLowerCase()}</strong> lần đầu đăng nhập. Vui lòng nhập thêm ô <strong>Xác nhận mật khẩu</strong> bên dưới để lưu mật khẩu của bạn.
                </div>
              )}

              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-login-email" className="block text-xs font-bold text-[#0B2D73]">
                  Email quản trị viên
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="admin-login-email"
                    type="email"
                    required
                    autoFocus
                    autoComplete="username"
                    value={loginEmailInput}
                    onChange={(e) => {
                      setLoginEmailInput(e.target.value);
                      if (needsInvitedPasswordSetup) setNeedsInvitedPasswordSetup(false);
                    }}
                    placeholder="Ví dụ: quantri@truonghoc.edu.vn"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#2563EB] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-login-password" className="block text-xs font-bold text-[#0B2D73]">
                  {needsPasswordCreation ? 'Tạo mật khẩu quản trị (tối thiểu 6 ký tự)' : 'Mật khẩu'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={needsPasswordCreation ? 'new-password' : 'current-password'}
                    value={loginPasswordInput}
                    onChange={(e) => setLoginPasswordInput(e.target.value)}
                    placeholder={needsPasswordCreation ? 'Nhập mật khẩu mới (≥ 6 ký tự)...' : 'Nhập mật khẩu quản trị...'}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#2563EB] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0B2D73] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {needsPasswordCreation && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-login-confirm" className="block text-xs font-bold text-[#0B2D73]">
                    Xác nhận mật khẩu
                  </label>
                  <input
                    id="admin-login-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={loginConfirmPassword}
                    onChange={(e) => setLoginConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu để xác nhận..."
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#2563EB] transition-colors"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loginBusy || authStatusLoading}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-full bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] hover:brightness-105 disabled:opacity-60 text-[#0B224C] border border-[#D97706]/40 shadow-[0_8px_18px_rgba(245,158,11,0.34)] font-display text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>
                  {loginBusy
                    ? 'Đang xác thực...'
                    : isFirstAdminSetup
                      ? 'Lưu Admin gốc & Đăng nhập'
                      : needsInvitedPasswordSetup
                        ? 'Lưu mật khẩu & Đăng nhập'
                        : 'Đăng nhập Quản trị'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5">
          {/* Session Info + Live Inline Metrics + Action Buttons */}
          <div className="pb-5 border-b border-slate-200 space-y-3">
            <div className="space-y-1.5 text-xs sm:text-sm">
              <p className="text-slate-600">
                Đang đăng nhập (
                {activeRole === 'viewer'
                  ? 'Người xem'
                  : isPrimaryAdmin
                    ? 'Admin gốc'
                    : 'Admin'}
                ):{' '}
                <strong className="text-slate-900 font-bold">
                  {sessionEmail}
                </strong>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
                <span>
                  DS Trường:{' '}
                  <strong className="font-mono text-[#1D3E8A]">{roster.length} HS</strong>
                </span>
                <span>
                  Reader FSC:{' '}
                  <strong className="font-mono text-slate-900">{citizens.length}</strong>
                </span>
                <span>
                  Tháng ({monthWin.label}):{' '}
                  <strong className="font-mono text-[#1D3E8A]">{monthlyBookTotal}</strong>
                </span>
                <span>
                  Năm ({yearWin.label}):{' '}
                  <strong className="font-mono text-[#1D3E8A]">{yearlyBookTotal}</strong>
                </span>
                <span>
                  Toàn thời gian:{' '}
                  <strong className="font-mono text-slate-900">{books.length}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleReload}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>Tải lại dữ liệu</span>
              </button>

              <button
                type="button"
                onClick={handleSyncTop5}
                className="px-3.5 py-2 rounded-xl border border-[#1D3E8A] bg-white hover:bg-blue-50 text-xs sm:text-sm font-semibold text-[#1D3E8A] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Đồng bộ Top 5</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadCsv('full')}
                className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>Xuất Excel Đầy đủ (3 hạng)</span>
              </button>

              {!(configuredViaEnv && isPrimaryAdmin) && (
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePw((s) => !s);
                    setChangePwErr(null);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span>Đổi mật khẩu</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleAdminLogout()}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>

            {showChangePw && (
              <form
                onSubmit={handleSubmitChangePassword}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <p className="text-xs font-bold text-[#0F244D]">
                  Đổi mật khẩu đăng nhập cho {sessionEmail}
                </p>
                {changePwErr && (
                  <p className="text-xs text-rose-700 font-semibold">{changePwErr}</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="password"
                    required
                    value={curPwInput}
                    onChange={(e) => setCurPwInput(e.target.value)}
                    placeholder="Mật khẩu hiện tại"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPwInput}
                    onChange={(e) => setNewPwInput(e.target.value)}
                    placeholder="Mật khẩu mới (≥ 6 ký tự)"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmNewPwInput}
                    onChange={(e) => setConfirmNewPwInput(e.target.value)}
                    placeholder="Xác nhận mật khẩu mới"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={changePwBusy}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1D3E8A] hover:bg-[#152F6E] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                  >
                    {changePwBusy ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowChangePw(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 text-xs font-semibold cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}

            {actionBanner && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 inline-flex items-center gap-2"
              >
                <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{actionBanner}</span>
              </div>
            )}
          </div>

          {/* 6-Tab Pill Bar matching exact Admin screenshot */}
          <div className="p-1.5 rounded-2xl bg-[#F3F6FA] border border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
            {tabs.map((item) => {
              const Icon = item.Icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 text-center leading-snug transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1D3E8A] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: Thống kê & Xuất Excel */}
          {tab === 'stats' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-[#0F244D]">
                  Bảng Thống Kê Reader FSC Theo 3 Hạng
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn hạng để sắp xếp bảng và xuất file Excel (.csv) gồm đầy đủ bảng xếp hạng, thông tin lớp học theo danh sách trường, hồ sơ người dùng và chi tiết sách đã đọc.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F3F6FA] border border-slate-200/80">
                  {[
                    { id: 'full' as const, label: 'Tổng hợp 3 hạng' },
                    { id: 'monthly' as const, label: 'Theo tháng' },
                    { id: 'yearly' as const, label: 'Theo năm (1/7 - 1/7)' },
                    { id: 'allTime' as const, label: 'Toàn bộ thời gian' },
                  ].map((pill) => {
                    const active = sortMode === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setSortMode(pill.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D3E8A] text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadCsv(sortMode)}
                  className="px-3.5 py-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Xuất theo bộ lọc này</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F8FAFC] text-slate-500 border-b border-slate-200 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4 font-bold">Hạng tổng</th>
                      <th className="py-3 px-3 font-bold">ID</th>
                      <th className="py-3 px-3 font-bold">Họ và tên</th>
                      <th className="py-3 px-3 font-bold">Lớp</th>
                      <th className="py-3 px-3 font-bold">Năm học</th>
                      <th className="py-3 px-3 font-bold text-right">Theo tháng</th>
                      <th className="py-3 px-3 font-bold text-right">Theo năm</th>
                      <th className="py-3 px-3 font-bold text-right">Toàn thời gian</th>
                      <th className="py-3 px-4 font-bold text-right">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedStatsRows.map(({ citizen: c, stats: st }) => {
                      const statusLabel =
                        st.totalBooks === 0
                          ? 'Hoạt động tốt'
                          : (st.daysSinceLastRead ?? 99) <= 14
                            ? 'Hoạt động tốt'
                            : 'Cần nhắc đọc';
                      const isGood = statusLabel === 'Hoạt động tốt';
                      return (
                        <tr
                          key={c.citizenId}
                          onClick={() => onInspectCitizen(c.citizenId)}
                          title="Bấm để xem Hộ chiếu cá nhân của học sinh này"
                          className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                            #{st.overallRank}
                          </td>
                          <td className="py-3.5 px-3 font-mono text-xs font-semibold text-slate-700">
                            {c.citizenId}
                          </td>
                          <td className="py-3.5 px-3">
                            <p className="font-bold text-slate-900 leading-tight">{c.fullName}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{c.nickname}</p>
                          </td>
                          <td className="py-3.5 px-3 text-slate-700 font-medium">{c.className}</td>
                          <td className="py-3.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                            {c.schoolYear}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-bold text-[#1D3E8A]">{st.monthlyBooks}</span>{' '}
                            <span className="text-xs text-slate-400">(#{st.monthlyRank})</span>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-bold text-[#1D3E8A]">{st.yearlyBooks}</span>{' '}
                            <span className="text-xs text-slate-400">(#{st.yearlyRank})</span>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-bold text-slate-900">{st.totalBooks}</span>{' '}
                            <span className="text-xs text-slate-400">(#{st.overallRank})</span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <span
                              className={`text-xs font-bold ${
                                isGood ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Quản lý Người dùng */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm theo họ tên, mã ID, biệt danh hoặc lớp..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D3E8A]"
                  />
                </div>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  aria-label="Lọc theo lớp"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D3E8A]"
                >
                  <option value="ALL">Tất cả các lớp</option>
                  {uniqueClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      Lớp {cls}
                    </option>
                  ))}
                </select>
              </div>

              {filteredCitizens.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Không tìm thấy tài khoản Reader FSC nào khớp với bộ lọc hiện tại.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-slate-500 border-b border-slate-200 text-[11px] uppercase">
                      <tr>
                        <th className="py-3 px-4 font-bold">Học sinh</th>
                        <th className="py-3 px-3 font-bold">Mã ID</th>
                        <th className="py-3 px-3 font-bold">Lớp</th>
                        <th className="py-3 px-3 font-bold text-right">Tổng sách</th>
                        <th className="py-3 px-3 font-bold text-right">Điểm AI TB</th>
                        <th className="py-3 px-4 font-bold text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCitizens.map(({ citizen: c, stats: st }) => {
                        const isConfirming = confirmDeleteId === c.citizenId;
                        return (
                          <tr key={c.citizenId} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <AvatarStamp
                                  stamp={c.avatarStamp}
                                  photoUrl={c.avatarPhoto}
                                  altName={c.fullName}
                                  size="sm"
                                />
                                <div>
                                  <p className="font-bold text-slate-900">{c.fullName}</p>
                                  <p className="text-xs text-slate-500">{c.nickname}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-xs font-semibold text-[#1D3E8A]">
                              {c.citizenId}
                            </td>
                            <td className="py-3 px-3 text-slate-700">{c.className}</td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-[#1D3E8A] tabular-nums">
                              {st.totalBooks}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                              {st.avgQuizScore}%
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => onInspectCitizen(c.citizenId)}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#1D3E8A]/30 text-[#1D3E8A] text-xs font-bold hover:bg-blue-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Xem hộ chiếu</span>
                                </button>
                                {isConfirming ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCitizen(c.citizenId)}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 whitespace-nowrap cursor-pointer"
                                  >
                                    Xác nhận xóa
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(c.citizenId)}
                                    aria-label={`Xóa hộ chiếu ${c.fullName}`}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Tải DS Học sinh */}
          {tab === 'roster' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <form
                  onSubmit={handleAddRoster}
                  className="lg:col-span-8 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F244D]">
                    <UserPlus className="w-4 h-4 text-[#1D3E8A]" aria-hidden="true" />
                    <span>Thêm học sinh vào danh sách trường</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newId}
                      onChange={(e) => setNewId(e.target.value)}
                      placeholder="Mã HS (FHU...)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs uppercase placeholder:normal-case placeholder:font-sans"
                    />
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Họ và tên học sinh"
                      className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={newClass}
                        onChange={(e) => setNewClass(e.target.value)}
                        placeholder="Lớp (6A5)"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 rounded-lg bg-[#1D3E8A] text-white text-xs font-bold hover:bg-[#152F6E] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Thêm</span>
                      </button>
                    </div>
                  </div>
                  {rosterError && <p className="text-xs text-rose-700 font-medium">{rosterError}</p>}
                  {rosterMessage && <p className="text-xs text-emerald-700 font-medium">{rosterMessage}</p>}
                </form>

                <div className="lg:col-span-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0F244D]">Nhập nhanh từ file CSV</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Mỗi dòng gồm: MãID, Họ và tên, Lớp (VD: FHU20209, Trần Minh An, 5A1)
                    </p>
                  </div>
                  <input
                    ref={csvFileRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleImportCsvRoster}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => csvFileRef.current?.click()}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#1D3E8A] text-[#1D3E8A] hover:bg-blue-50 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Chọn tệp DS Học sinh (.csv)</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F8FAFC] text-slate-500 border-b border-slate-200 text-[11px] uppercase">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">Mã học sinh</th>
                      <th className="py-2.5 px-4 font-bold">Họ và tên</th>
                      <th className="py-2.5 px-3 font-bold">Lớp</th>
                      <th className="py-2.5 px-3 font-bold">Năm học</th>
                      <th className="py-2.5 px-4 font-bold text-right">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.map((student) => (
                      <tr key={student.citizenId} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#1D3E8A]">
                          {student.citizenId}
                        </td>
                        <td className="py-2.5 px-4 text-slate-900 font-semibold">
                          {student.fullName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{student.className}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-600">
                          {student.schoolYear}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveRoster(student.citizenId)}
                            aria-label={`Xóa ${student.fullName} khỏi danh sách`}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Thư viện sách */}
          {tab === 'library' && (
            <div className="space-y-5">
              {/* Upload Book PDFs / AI PDF Catalog directly into Book World */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F244D]">
                    <Upload className="w-4 h-4 text-[#1D3E8A]" aria-hidden="true" />
                    <span>Tải file sách PDF vào 6 Tủ sách Book World</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={adminPdfCatalogRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => void handleAdminImportPdfCatalog(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={adminUploadBusy}
                      onClick={() => adminPdfCatalogRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg border border-[#1D3E8A] text-[#1D3E8A] bg-white hover:bg-blue-50 disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tải PDF Danh mục (AI tự tách sách)</span>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAdminUploadBook} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <select
                      value={adminUploadShelf}
                      onChange={(e) => setAdminUploadShelf(e.target.value as BookShelfId)}
                      aria-label="Chọn tủ sách"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                    >
                      {BOOK_SHELVES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={adminBookTitle}
                      onChange={(e) => setAdminBookTitle(e.target.value)}
                      placeholder="Tên sách *"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={adminBookAuthor}
                      onChange={(e) => setAdminBookAuthor(e.target.value)}
                      placeholder="Tác giả"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={adminBookPublisher}
                      onChange={(e) => setAdminBookPublisher(e.target.value)}
                      placeholder="Nhà xuất bản (VD: Kim Đồng)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={adminBookGenre}
                      onChange={(e) => setAdminBookGenre(e.target.value)}
                      placeholder="Thể loại (VD: Truyện thiếu nhi, Lịch sử)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={adminBookYear}
                      onChange={(e) => setAdminBookYear(e.target.value)}
                      placeholder="Năm xuất bản (VD: 2025)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={adminBookPages}
                      onChange={(e) => setAdminBookPages(e.target.value)}
                      placeholder="Số trang (VD: 160)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={adminBookDesc}
                    onChange={(e) => setAdminBookDesc(e.target.value)}
                    placeholder="Tóm tắt ngắn nội dung cuốn sách để hiển thị cho học sinh..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={adminBookFileRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        setAdminBookFile(f);
                        if (f && !adminBookTitle.trim()) {
                          setAdminBookTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim());
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => adminBookFileRef.current?.click()}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {adminBookFile
                          ? `${adminBookFile.name} (${formatFileSize(adminBookFile.size)})`
                          : 'Chọn file sách PDF (.pdf)'}
                      </span>
                    </button>

                    <input
                      ref={adminBookCoverRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAdminPickCover}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => adminBookCoverRef.current?.click()}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {adminBookCover && (
                        <img
                          src={adminBookCover}
                          alt="Xem trước ảnh bìa"
                          className="w-4 h-5 object-cover rounded-xs"
                        />
                      )}
                      <span>{adminBookCover ? 'Đổi ảnh bìa' : 'Ảnh bìa (tùy chọn)'}</span>
                    </button>

                    <button
                      type="submit"
                      disabled={adminUploadBusy}
                      className="px-4 py-2 rounded-lg bg-[#1D3E8A] hover:bg-[#152F6E] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                    >
                      {adminUploadBusy ? 'Đang xử lý PDF...' : 'Đẩy PDF lên Book World'}
                    </button>
                  </div>

                  {adminUploadErr && <p className="text-xs font-semibold text-rose-700">{adminUploadErr}</p>}
                  {adminUploadMsg && <p className="text-xs font-semibold text-emerald-700">{adminUploadMsg}</p>}
                </form>

                {uploadedLibraryBooks.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {uploadedLibraryBooks.map((b) => {
                      const shelfLabel =
                        BOOK_SHELVES.find((s) => s.id === b.shelfIds[0])?.shortTitle ?? 'Book World';
                      return (
                        <div key={b.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{b.title}</p>
                            <p className="text-slate-500 truncate">
                              <span className="font-semibold text-[#1D3E8A]">{shelfLabel}</span>
                              <span aria-hidden="true"> · </span>
                              {b.author}
                              {b.publisher ? ` · ${b.publisher}` : ''}
                              {b.fileName ? ` · ${getFileExtensionBadge(b.fileName)} (${formatFileSize(b.fileSize)})` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleAdminRemoveUploadedBook(b.id)}
                            aria-label={`Gỡ sách ${b.title}`}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3 External School Library Folder Links */}
              <form
                onSubmit={handleSaveLinks}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4 max-w-2xl"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F244D]">
                  <Link2 className="w-4 h-4 text-[#1D3E8A]" aria-hidden="true" />
                  <span>Cấu hình 3 thư mục Thư viện sách số</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Thư mục Văn học & Truyện thiếu nhi
                  </label>
                  <input
                    type="url"
                    value={litLink}
                    onChange={(e) => setLitLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Thư mục Khoa học & Khám phá
                  </label>
                  <input
                    type="url"
                    value={sciLink}
                    onChange={(e) => setSciLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Thư mục Kỹ năng sống & Phát triển bản thân
                  </label>
                  <input
                    type="url"
                    value={lifeLink}
                    onChange={(e) => setLifeLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>

                {libSavedMsg && (
                  <p className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{libSavedMsg}</span>
                  </p>
                )}

                <div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#1D3E8A] text-white text-xs sm:text-sm font-bold hover:bg-[#152F6E] cursor-pointer"
                  >
                    Lưu link thư viện
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: Phân quyền Admin */}
          {tab === 'admins' && (
            <div className="space-y-4 max-w-2xl">
              <form
                onSubmit={handleAddAdminEmail}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
              >
                <p className="text-sm font-bold text-[#0F244D]">
                  Thêm tài khoản quản trị viên (Admin)
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={adminEmailInput}
                    onChange={(e) => setAdminEmailInput(e.target.value)}
                    placeholder="Nhập email giáo viên / quản trị viên..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#1D3E8A] text-white text-xs sm:text-sm font-bold hover:bg-[#152F6E] whitespace-nowrap cursor-pointer"
                  >
                    Thêm Admin
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                {adminEmails.map((email, index) => {
                  const isPrimary = index === 0;
                  return (
                    <div key={email} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {email}
                          {isPrimary && (
                            <span className="ml-2 text-xs font-bold text-[#1D3E8A]">
                              · Admin gốc
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {isPrimary
                            ? 'Tài khoản quản trị gốc được bảo vệ trên máy chủ'
                            : 'Toàn quyền quản trị hệ thống (đăng nhập bằng Email & Mật khẩu)'}
                        </p>
                      </div>
                      {!isPrimary && adminEmails.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAdminEmail(email)}
                          aria-label={`Thu hồi quyền Admin của ${email}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: Phân quyền Người xem */}
          {tab === 'viewers' && (
            <div className="space-y-4 max-w-2xl">
              <form
                onSubmit={handleAddViewerEmail}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
              >
                <p className="text-sm font-bold text-[#0F244D]">
                  Thêm tài khoản Người xem báo cáo (Chỉ xem)
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={viewerEmailInput}
                    onChange={(e) => setViewerEmailInput(e.target.value)}
                    placeholder="Nhập email giáo viên chủ nhiệm / phụ huynh đại diện..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#1D3E8A] text-white text-xs sm:text-sm font-bold hover:bg-[#152F6E] whitespace-nowrap cursor-pointer"
                  >
                    Thêm Người xem
                  </button>
                </div>
              </form>

              {viewerEmails.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs sm:text-sm text-slate-500">
                  Chưa có tài khoản Người xem nào được phân quyền.
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                  {viewerEmails.map((email) => (
                    <div key={email} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{email}</p>
                        <p className="text-xs text-slate-500">Quyền xem thống kê và xuất báo cáo</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveViewerEmail(email)}
                        aria-label={`Thu hồi quyền Người xem của ${email}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
