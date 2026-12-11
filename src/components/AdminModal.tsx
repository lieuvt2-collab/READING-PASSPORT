import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  Library,
  Link2,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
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
  getSchoolRoster,
  importSchoolStudentsBulk,
  normalizeCitizenId,
  purgeLegacyClientAdminStorage,
  removeSchoolRosterStudent,
  saveLibraryLinks,
} from '../data/passportStore';
import { AvatarStamp } from './AvatarStamp';
import { AdminExcelUploadPanel, type ExcelUploadTarget } from './AdminExcelUploadPanel';
import { BOOK_SHELVES, type BookShelfId } from '../data/bookWorldData';
import {
  fetchLibraryBooksFromServer,
  formatFileSize,
  getFileExtensionBadge,
  getUploadedBooks,
  importCatalogBooksFromPdf,
  loadCoverBlobObjectUrl,
  removeUploadedBook,
  syncLocalBooksToServer,
  updateUploadedBookCover,
  updateUploadedBookShelf,
  uploadBookToLibrary,
  type ExtractedPdfBookInput,
  type UploadedBookMeta,
} from '../data/bookFileStorage';
import {
  downloadRankingReportXlsx,
  downloadStudentsTemplateXlsx,
  extractStudentsFromRows,
  parseSpreadsheetFile,
} from '../utils/excelHelper';

interface AdminModalProps {
  open: boolean;
  libraryLinks: LibraryLinks;
  onClose: () => void;
  onInspectCitizen: (citizenId: string) => void;
  onDataUpdated: () => void;
  onLibraryLinksUpdated: (links: LibraryLinks) => void;
}

type AdminTab = 'stats' | 'users' | 'roster' | 'library' | 'admins' | 'viewers';

function AdminBookThumb({ book }: { book: UploadedBookMeta }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!book.coverBlobKey) {
      setBlobUrl(null);
      return;
    }
    void loadCoverBlobObjectUrl(book.coverBlobKey).then((url) => {
      if (active) setBlobUrl(url);
    });
    return () => {
      active = false;
    };
  }, [book.coverBlobKey, book.coverImageUrl]);

  const src = blobUrl || book.coverImageUrl;
  if (src) {
    return (
      <img
        src={src}
        alt={`Bìa ${book.title}`}
        referrerPolicy="no-referrer"
        className="w-9 h-12 rounded border border-slate-200 bg-white object-contain shrink-0"
      />
    );
  }
  return (
    <div
      style={{
        background: `linear-gradient(145deg, ${book.cover.gradientFrom}, ${book.cover.gradientTo})`,
      }}
      className="w-9 h-12 rounded border border-slate-200 flex items-center justify-center text-white/80 shrink-0"
      aria-hidden="true"
    >
      <ImageIcon className="w-3.5 h-3.5" />
    </div>
  );
}

export function AdminModal({
  open,
  libraryLinks,
  onClose,
  onInspectCitizen,
  onDataUpdated,
  onLibraryLinksUpdated,
}: AdminModalProps) {
  const [tab, setTab] = useState<AdminTab>('stats');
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
  const [adminUploadShelf, setAdminUploadShelf] = useState<BookShelfId | ''>('');
  const [shelfPromptAction, setShelfPromptAction] = useState<
    'excel-books' | 'pdf-catalog' | 'pdf-single' | null
  >(null);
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
  const pendingPdfCatalogShelfRef = useRef<BookShelfId | null>(null);
  const replaceBookCoverRef = useRef<HTMLInputElement>(null);
  const [replaceCoverBookId, setReplaceCoverBookId] = useState<string | null>(null);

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

  // Forgot & Reset Password mode on login screen
  const [authViewMode, setAuthViewMode] = useState<'login' | 'forgot'>('login');
  const [emailDeliveryConfigured, setEmailDeliveryConfigured] = useState(false);
  const [resetEmailInput, setResetEmailInput] = useState('');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [resetNewPwInput, setResetNewPwInput] = useState('');
  const [resetConfirmPwInput, setResetConfirmPwInput] = useState('');
  const [resetShowPw, setResetShowPw] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [resetSuccessInfo, setResetSuccessInfo] = useState<{
    email: string;
    newRecoveryCode: string;
    emailedConfirmation?: boolean;
  } | null>(null);

  // One-time backup recovery code banner (in React memory only)
  const [freshRecoveryCode, setFreshRecoveryCode] = useState<string | null>(null);
  const [copiedRecoveryCode, setCopiedRecoveryCode] = useState(false);

  // Regenerate recovery code drawer inside authenticated dashboard
  const [showRecoveryDrawer, setShowRecoveryDrawer] = useState(false);
  const [recoveryPwInput, setRecoveryPwInput] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryErr, setRecoveryErr] = useState<string | null>(null);

  // Change Password inline drawer state
  const [showChangePw, setShowChangePw] = useState(false);
  const [curPwInput, setCurPwInput] = useState('');
  const [newPwInput, setNewPwInput] = useState('');
  const [confirmNewPwInput, setConfirmNewPwInput] = useState('');
  const [changePwBusy, setChangePwBusy] = useState(false);
  const [changePwErr, setChangePwErr] = useState<string | null>(null);

  // Excel upload drawer state
  const [showExcelUploader, setShowExcelUploader] = useState(false);
  const [excelUploaderTarget, setExcelUploaderTarget] = useState<ExcelUploadTarget>('students');
  const adminScrollRef = useRef<HTMLDivElement>(null);

  const openExcelUploader = (targetMode: ExcelUploadTarget) => {
    setExcelUploaderTarget(targetMode);
    setShowExcelUploader(true);
    setShowChangePw(false);
    setShowRecoveryDrawer(false);
    window.requestAnimationFrame(() => {
      adminScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  // Role management forms (backed by server)
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [viewerEmailInput, setViewerEmailInput] = useState('');
  const [adminEmails, setAdminEmails] = useState<string[]>([]);
  const [viewerEmails, setViewerEmails] = useState<string[]>([]);

  // Purge any legacy client-side admin storage keys once
  useEffect(() => {
    purgeLegacyClientAdminStorage();
  }, []);

  const adminTokenRef = useRef<string | null>(null);
  adminTokenRef.current = adminToken;

  // Refresh auth status and server library books whenever the Admin modal opens
  useEffect(() => {
    if (!open) {
      setFreshRecoveryCode(null);
      setResetSuccessInfo(null);
      setShowExcelUploader(false);
      setShelfPromptAction(null);
      return;
    }
    let cancelled = false;

    void fetchLibraryBooksFromServer().then((serverBooks) => {
      if (!cancelled) setUploadedLibraryBooks(serverBooks);
    });

    const loadStatus = async () => {
      setAuthStatusLoading(true);
      try {
        const currentToken = adminTokenRef.current;
        if (currentToken) {
          const meRes = await fetch('/api/admin/auth/me', {
            headers: { Authorization: `Bearer ${currentToken}` },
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
          // Only clear session on explicit 401 Unauthorized; preserve session on transient network/5xx errors
          if (!cancelled && meRes.status === 401) {
            setAdminToken(null);
            setSessionEmail(null);
          } else if (!cancelled && currentToken) {
            return;
          }
        }

        const statusRes = await fetch('/api/admin/auth/status');
        if (!cancelled && statusRes.ok) {
          const st = await statusRes.json();
          setIsFirstAdminSetup(Boolean(st.isFirstSetup));
          setConfiguredViaEnv(Boolean(st.configuredViaEnv));
          setEmailDeliveryConfigured(Boolean(st.emailDeliveryConfigured));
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
  }, [open]);

  // Once an Admin is authenticated, automatically sync any legacy browser-local books up to the server
  useEffect(() => {
    if (!open || !adminToken || activeRole !== 'admin') return;
    let cancelled = false;
    void syncLocalBooksToServer(adminToken).then((syncedBooks) => {
      if (!cancelled) {
        setUploadedLibraryBooks(syncedBooks);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, adminToken, activeRole]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((sec) => (sec <= 1 ? 0 : sec - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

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
      setAuthViewMode('login');
      setResetSuccessInfo(null);
      setFreshRecoveryCode(typeof data.recoveryCode === 'string' ? data.recoveryCode : null);
      setCopiedRecoveryCode(false);
      setTab('stats');

      if (data.isFirstClaim) {
        setActionBanner(
          `Đã thiết lập "${data.email}" làm Email Quản trị viên gốc kèm mật khẩu và mã khôi phục bảo vệ trên máy chủ!`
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

  const handleRequestEmailOtp = async () => {
    const cleanEmail = resetEmailInput.trim();
    setResetError(null);
    setOtpNotice(null);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setResetError('Vui lòng nhập Email quản trị viên hợp lệ trước khi gửi mã.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch('/api/admin/auth/request-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.emailDeliveryConfigured === false) {
        setEmailDeliveryConfigured(false);
      }
      if (!res.ok) {
        if (typeof data.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
          setOtpCooldown(data.retryAfterSeconds);
        }
        throw new Error(data.error || 'Không thể gửi mã xác nhận qua email.');
      }
      setOtpNotice(
        typeof data.message === 'string'
          ? data.message
          : 'Mã xác nhận 6 số đã được gửi về email quản trị (có hiệu lực 10 phút).'
      );
      setOtpCooldown(typeof data.cooldownSeconds === 'number' ? data.cooldownSeconds : 60);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Không thể gửi mã xác nhận qua email.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetBusy(true);
    try {
      const res = await fetch('/api/admin/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmailInput.trim(),
          recoveryCode: resetCodeInput.trim(),
          newPassword: resetNewPwInput,
          confirmNewPassword: resetConfirmPwInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Không thể cài lại mật khẩu quản trị.');
      }
      setResetSuccessInfo({
        email: String(data.email || resetEmailInput.trim().toLowerCase()),
        newRecoveryCode: String(data.newRecoveryCode || ''),
        emailedConfirmation: Boolean(data.emailedConfirmation),
      });
      setCopiedRecoveryCode(false);
      setOtpNotice(null);
      setResetCodeInput('');
      setResetNewPwInput('');
      setResetConfirmPwInput('');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Không thể cài lại mật khẩu.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedRecoveryCode(true);
      window.setTimeout(() => setCopiedRecoveryCode(false), 2500);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const handleRegenerateRecoveryCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !sessionEmail) return;
    setRecoveryErr(null);
    setRecoveryBusy(true);
    try {
      const res = await fetch('/api/admin/auth/regenerate-recovery-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ currentPassword: recoveryPwInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tạo mã khôi phục mới.');
      }
      setFreshRecoveryCode(String(data.recoveryCode || ''));
      setCopiedRecoveryCode(false);
      setRecoveryPwInput('');
      setShowRecoveryDrawer(false);
      flashBanner('Đã tạo Mã khôi phục mật khẩu mới — hãy lưu lại cẩn thận nhé!');
    } catch (err) {
      setRecoveryErr(err instanceof Error ? err.message : 'Không thể tạo mã khôi phục.');
    } finally {
      setRecoveryBusy(false);
    }
  };

  const handleResetMemberPassword = async (targetEmail: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/auth/reset-member-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ targetEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flashBanner(data.error || 'Không thể đặt lại mật khẩu cho tài khoản này.');
        return;
      }
      flashBanner(
        `Đã đặt lại mật khẩu cho ${targetEmail}. Ở lần đăng nhập tới, người dùng này sẽ được tạo mật khẩu mới.`
      );
    } catch {
      flashBanner('Không thể kết nối máy chủ để đặt lại mật khẩu.');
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
    setShowRecoveryDrawer(false);
    setShowExcelUploader(false);
    setFreshRecoveryCode(null);
    setAuthViewMode('login');
    setResetSuccessInfo(null);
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
      if (typeof data.token === 'string' && data.token) {
        setAdminToken(data.token);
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

  const sortedStatsRows = [...enrichedRows].sort(
    (a, b) => a.stats.overallRank - b.stats.overallRank
  );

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
    flashBanner('Đã đồng bộ Bảng Xếp Hạng Top 5 theo tổng số sách đã đọc!');
  };

  const handleDownloadXlsx = async () => {
    try {
      const exportRows = sortedStatsRows.map(({ citizen: c, stats: st }) => {
        const citizenBooks = books
          .filter((b) => normalizeCitizenId(b.citizenId) === normalizeCitizenId(c.citizenId))
          .map((b) => b.title)
          .join(' | ');
        const status =
          st.totalBooks === 0
            ? 'Chưa có sách'
            : (st.daysSinceLastRead ?? 99) <= 14
              ? 'Hoạt động tốt'
              : 'Cần nhắc đọc';
        return {
          rank: st.overallRank,
          citizenId: c.citizenId,
          fullName: c.fullName,
          className: c.className,
          nickname: c.nickname,
          schoolYear: c.schoolYear,
          totalBooks: st.totalBooks,
          avgQuizScore: st.avgQuizScore,
          avgBookRating: st.avgBookRating,
          status,
          bookTitles: citizenBooks,
        };
      });
      await downloadRankingReportXlsx(exportRows);
      flashBanner('Đã xuất tệp Excel (.xlsx) thống kê xếp hạng thành công!');
    } catch {
      flashBanner('Không thể xuất tệp .xlsx — bạn có thể dùng nút Xuất .csv bên cạnh.');
    }
  };

  const handleDownloadCsv = () => {
    const csv = buildCsvReport('allTime');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ho-chieu-doc-sach-xep-hang-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashBanner('Đã xuất tệp CSV chuẩn UTF-8 tiếng Việt thành công!');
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
      const parsed = await parseSpreadsheetFile(file);
      const firstSheet = parsed.sheets[0];
      if (!firstSheet) {
        throw new Error('Tệp bảng tính không có dữ liệu hợp lệ.');
      }
      const { students } = extractStudentsFromRows(firstSheet.rows);
      if (students.length === 0) {
        throw new Error(
          'Không tìm thấy dòng học sinh hợp lệ (cần ít nhất cột Mã HS và Họ và tên).'
        );
      }
      const result = importSchoolStudentsBulk(students, {
        activatePassports: true,
        overwriteExisting: false,
      });
      setRefreshTick((t) => t + 1);
      onDataUpdated();
      if (result.addedRoster > 0 || result.createdPassports > 0) {
        const msg = `Đã nhập từ ${file.name}: thêm ${result.addedRoster} HS vào DS Trường và tạo sẵn ${result.createdPassports} Hộ chiếu đọc sách.`;
        setRosterMessage(msg);
        flashBanner(msg);
      } else {
        setRosterMessage(
          `Không có học sinh mới nào được thêm (${result.skippedRoster} mã HS đã tồn tại trong danh sách).`
        );
      }
    } catch (err) {
      setRosterError(err instanceof Error ? err.message : 'Không thể đọc tệp Excel/CSV tải lên.');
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

  const executeSinglePdfUpload = async (targetShelf: BookShelfId) => {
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
        shelfId: targetShelf,
        title: adminBookTitle,
        author: adminBookAuthor,
        publisher: adminBookPublisher,
        year: adminBookYear,
        pages: adminBookPages,
        genre: adminBookGenre || 'Tài liệu PDF',
        shortDesc: adminBookDesc,
        coverImageUrl: adminBookCover,
        uploadedBy: `Admin (${sessionEmail || 'Quản trị viên'})`,
        adminToken,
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
      const shelfName = BOOK_SHELVES.find((s) => s.id === targetShelf)?.shortTitle ?? 'Thư viện';
      setAdminUploadMsg(`Đã tải tệp sách PDF vào danh mục "${shelfName}" thành công!`);
    } catch (err) {
      setAdminUploadErr(err instanceof Error ? err.message : 'Không thể tải tệp sách PDF.');
    } finally {
      setAdminUploadBusy(false);
    }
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
    if (!adminUploadShelf) {
      setShelfPromptAction('pdf-single');
      return;
    }
    await executeSinglePdfUpload(adminUploadShelf);
  };

  const handleAdminImportPdfCatalog = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetShelf = pendingPdfCatalogShelfRef.current || adminUploadShelf;
    pendingPdfCatalogShelfRef.current = null;
    if (!file) return;
    setAdminUploadErr(null);
    setAdminUploadMsg(null);
    if (!targetShelf) {
      setAdminUploadErr('Vui lòng chọn danh mục (tủ sách) trước khi tải PDF danh mục.');
      if (adminPdfCatalogRef.current) adminPdfCatalogRef.current.value = '';
      return;
    }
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

      const shelfTitle = BOOK_SHELVES.find((s) => s.id === targetShelf)?.title ?? 'Thư viện';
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
        shelfId: targetShelf,
        extractedBooks: data.books as ExtractedPdfBookInput[],
        uploadedBy: `Admin (${sessionEmail || 'Quản trị viên'})`,
        adminToken,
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

  const handlePickShelfForUpload = (chosenShelf: BookShelfId) => {
    const action = shelfPromptAction;
    setAdminUploadShelf(chosenShelf);
    setShelfPromptAction(null);
    setAdminUploadErr(null);

    if (action === 'excel-books') {
      openExcelUploader('books');
      return;
    }
    if (action === 'pdf-catalog') {
      pendingPdfCatalogShelfRef.current = chosenShelf;
      adminPdfCatalogRef.current?.click();
      return;
    }
    if (action === 'pdf-single') {
      void executeSinglePdfUpload(chosenShelf);
    }
  };

  const handleChangeUploadedBookShelf = async (bookId: string, nextShelf: BookShelfId) => {
    try {
      const next = await updateUploadedBookShelf(bookId, nextShelf, adminToken);
      setUploadedLibraryBooks(next);
      window.dispatchEvent(new Event('hcds-library-updated'));
      const shelfName = BOOK_SHELVES.find((s) => s.id === nextShelf)?.shortTitle ?? 'Thư viện';
      flashBanner(`Đã chuyển sách sang danh mục "${shelfName}".`);
    } catch (err) {
      setAdminUploadErr(err instanceof Error ? err.message : 'Không thể đổi danh mục sách.');
    }
  };

  const handleAdminRemoveUploadedBook = async (bookId: string) => {
    try {
      const next = await removeUploadedBook(bookId, adminToken);
      setUploadedLibraryBooks(next);
      window.dispatchEvent(new Event('hcds-library-updated'));
      flashBanner('Đã gỡ đầu sách tải lên khỏi Thư viện Book World.');
    } catch (err) {
      setAdminUploadErr(err instanceof Error ? err.message : 'Không thể gỡ đầu sách.');
    }
  };

  const handleReplaceBookCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replaceCoverBookId;
    if (replaceBookCoverRef.current) replaceBookCoverRef.current.value = '';
    setReplaceCoverBookId(null);
    if (!file || !targetId) return;
    if (!file.type.startsWith('image/')) {
      setAdminUploadErr('Ảnh bìa phải là tệp hình ảnh (.jpg, .png, .webp).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAdminUploadErr('Ảnh bìa nên nhỏ hơn 5MB.');
      return;
    }
    try {
      const next = await updateUploadedBookCover(targetId, file, adminToken);
      setUploadedLibraryBooks(next);
      window.dispatchEvent(new Event('hcds-library-updated'));
      flashBanner('Đã cập nhật ảnh bìa sách mới thành công!');
    } catch (err) {
      setAdminUploadErr(err instanceof Error ? err.message : 'Không thể cập nhật ảnh bìa.');
    }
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
            {authViewMode === 'forgot' ? (
              <div className="w-full max-w-md bg-white rounded-[26px] border-2 border-[#BFDBFE] shadow-[0_18px_42px_rgba(11,45,115,0.14)] p-6 sm:p-8 space-y-4">
                <div className="space-y-1.5 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#08307E] to-[#1D4ED8] text-[#FFE57F] shadow-md flex items-center justify-center mx-auto">
                    <RotateCcw className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2D73]">
                    Quên &amp; Cài lại Mật khẩu
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Nhận mã xác nhận 6 số qua Email quản trị (hoặc dùng Mã khôi phục dự phòng) để cài lại mật khẩu mới.
                  </p>
                </div>

                {resetSuccessInfo ? (
                  <div className="space-y-4">
                    <div
                      role="status"
                      className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs sm:text-sm text-emerald-900"
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>Đã cài lại mật khẩu thành công!</span>
                      </p>
                      <p className="text-xs text-emerald-800 leading-relaxed">
                        Tài khoản <strong>{resetSuccessInfo.email}</strong> đã được cập nhật mật khẩu mới và tự động đăng xuất khỏi các phiên cũ.
                        {resetSuccessInfo.emailedConfirmation && (
                          <> Email xác nhận kèm mã dự phòng mới cũng đã được gửi về hộp thư của bạn.</>
                        )}
                      </p>
                    </div>

                    {resetSuccessInfo.newRecoveryCode && (
                      <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 space-y-2">
                        <p className="text-xs font-extrabold text-amber-900">
                          Mã khôi phục dự phòng mới (chỉ hiển thị 1 lần — hãy lưu lại):
                        </p>
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-amber-200 px-3 py-2">
                          <code className="font-mono text-sm font-extrabold text-[#0B2D73] tracking-wider select-all">
                            {resetSuccessInfo.newRecoveryCode}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopyCode(resetSuccessInfo.newRecoveryCode)}
                            className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{copiedRecoveryCode ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setLoginEmailInput(resetSuccessInfo.email);
                        setLoginPasswordInput('');
                        setLoginError(null);
                        setResetSuccessInfo(null);
                        setAuthViewMode('login');
                      }}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-full bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] hover:brightness-105 text-[#0B224C] border border-[#D97706]/40 shadow-[0_8px_18px_rgba(245,158,11,0.34)] font-display text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Đăng nhập bằng mật khẩu mới</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
                    {!emailDeliveryConfigured && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/85 px-3.5 py-2.5 text-[11.5px] text-amber-950 leading-relaxed space-y-1">
                        <p>
                          <strong>Để gửi mã trực tiếp về Gmail:</strong> thêm <code className="font-mono font-bold">SMTP_USER</code> (email Gmail) và <code className="font-mono font-bold">SMTP_PASS</code> (Mật khẩu ứng dụng 16 ký tự) — hoặc <code className="font-mono font-bold">RESEND_API_KEY</code> — tại <strong>Settings → Secrets</strong>.
                        </p>
                        <p className="text-amber-900/85">
                          Nếu chưa cài đặt gửi mail, bạn vẫn có thể cài lại ngay bằng Mã khôi phục dự phòng (<code className="font-mono font-bold">RP-...</code>).
                        </p>
                      </div>
                    )}

                    {otpNotice && (
                      <div
                        role="status"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2"
                      >
                        <Check className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>{otpNotice}</span>
                      </div>
                    )}

                    {resetError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{resetError}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="admin-reset-email" className="block text-xs font-bold text-[#0B2D73]">
                        Email quản trị viên
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                          id="admin-reset-email"
                          type="email"
                          required
                          autoFocus
                          value={resetEmailInput}
                          onChange={(e) => setResetEmailInput(e.target.value)}
                          placeholder="Ví dụ: quantri@truonghoc.edu.vn"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#2563EB]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={otpSending || otpCooldown > 0}
                        onClick={() => void handleRequestEmailOtp()}
                        className="w-full px-3.5 py-2 rounded-xl border border-[#1D4ED8]/35 bg-[#EFF6FF] hover:bg-[#DBEAFE] disabled:opacity-60 text-[#0B2D73] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        <span>
                          {otpSending
                            ? 'Đang gửi mã xác nhận về Email...'
                            : otpCooldown > 0
                              ? `Gửi lại mã sau ${otpCooldown}s`
                              : 'Gửi mã xác nhận 6 số về Email'}
                        </span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="admin-reset-code" className="block text-xs font-bold text-[#0B2D73]">
                        Mã xác nhận 6 số từ Email (hoặc Mã khôi phục)
                      </label>
                      <div className="relative">
                        <ShieldCheck className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                          id="admin-reset-code"
                          type="text"
                          required
                          autoComplete="one-time-code"
                          value={resetCodeInput}
                          onChange={(e) => setResetCodeInput(e.target.value)}
                          placeholder="Nhập 6 số từ Email hoặc RP-XXXX-XXXX-XXXX"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white font-mono text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#2563EB]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="admin-reset-new-pw" className="block text-xs font-bold text-[#0B2D73]">
                        Mật khẩu mới (tối thiểu 6 ký tự)
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-[#1D4ED8]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                          id="admin-reset-new-pw"
                          type={resetShowPw ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={resetNewPwInput}
                          onChange={(e) => setResetNewPwInput(e.target.value)}
                          placeholder="Nhập mật khẩu mới..."
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#2563EB]"
                        />
                        <button
                          type="button"
                          onClick={() => setResetShowPw((s) => !s)}
                          aria-label={resetShowPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0B2D73] cursor-pointer"
                        >
                          {resetShowPw ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="admin-reset-confirm-pw" className="block text-xs font-bold text-[#0B2D73]">
                        Xác nhận mật khẩu mới
                      </label>
                      <input
                        id="admin-reset-confirm-pw"
                        type={resetShowPw ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={resetConfirmPwInput}
                        onChange={(e) => setResetConfirmPwInput(e.target.value)}
                        placeholder="Nhập lại mật khẩu mới..."
                        className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#D4E6FA] bg-[#F8FBFF] focus:bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={resetBusy}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-full bg-gradient-to-b from-[#FFF199] via-[#FDBB2D] to-[#F59E0B] hover:brightness-105 disabled:opacity-60 text-[#0B224C] border border-[#D97706]/40 shadow-[0_8px_18px_rgba(245,158,11,0.34)] font-display text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{resetBusy ? 'Đang cài lại mật khẩu...' : 'Xác nhận cài lại mật khẩu'}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthViewMode('login');
                        setResetError(null);
                      }}
                      className="w-full py-2 text-xs font-bold text-[#1D4ED8] hover:underline inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Quay lại đăng nhập</span>
                    </button>
                  </form>
                )}
              </div>
            ) : (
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
                  <strong>Thiết lập lần đầu:</strong> Tài khoản đầu tiên sẽ trở thành Quản trị viên gốc và được cấp kèm <strong>Mã khôi phục dự phòng</strong> phòng khi quên mật khẩu.
                </div>
              )}

              {needsInvitedPasswordSetup && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
                  Tài khoản <strong>{loginEmailInput.trim().toLowerCase()}</strong> lần đầu đăng nhập hoặc vừa được đặt lại mật khẩu. Vui lòng nhập thêm ô <strong>Xác nhận mật khẩu</strong> bên dưới để lưu mật khẩu mới.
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
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="admin-login-password" className="block text-xs font-bold text-[#0B2D73]">
                    {needsPasswordCreation ? 'Tạo mật khẩu quản trị (tối thiểu 6 ký tự)' : 'Mật khẩu'}
                  </label>
                  {!isFirstAdminSetup && !needsInvitedPasswordSetup && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmailInput(loginEmailInput.trim());
                        setResetError(null);
                        setResetSuccessInfo(null);
                        setAuthViewMode('forgot');
                      }}
                      className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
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
                disabled={loginBusy}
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

              {!isFirstAdminSetup && !needsInvitedPasswordSetup && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmailInput(loginEmailInput.trim());
                      setResetError(null);
                      setResetSuccessInfo(null);
                      setAuthViewMode('forgot');
                    }}
                    className="text-xs font-semibold text-slate-600 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                  >
                    Quên mật khẩu quản trị? <span className="font-bold text-[#1D4ED8] underline">Cài lại ngay</span>
                  </button>
                </div>
              )}
            </form>
            )}
          </div>
        ) : (
        <div ref={adminScrollRef} className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5">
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
                  Tổng sách đã đọc:{' '}
                  <strong className="font-mono text-[#1D3E8A]">{books.length} cuốn</strong>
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

              {activeRole === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setExcelUploaderTarget(tab === 'library' ? 'books' : 'students');
                    setShowExcelUploader((s) => !s);
                    setShowChangePw(false);
                    setShowRecoveryDrawer(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1D3E8A] hover:bg-[#152F6E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Đẩy file Excel lên</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleDownloadXlsx()}
                className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>Xuất Excel (.xlsx)</span>
              </button>

              {!(configuredViaEnv && isPrimaryAdmin) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowChangePw((s) => !s);
                      setShowRecoveryDrawer(false);
                      setShowExcelUploader(false);
                      setChangePwErr(null);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    <span>Đổi mật khẩu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowRecoveryDrawer((s) => !s);
                      setShowChangePw(false);
                      setShowExcelUploader(false);
                      setRecoveryErr(null);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs sm:text-sm font-semibold text-amber-900 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span>Mã khôi phục</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => void handleAdminLogout()}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>

            {showExcelUploader && activeRole === 'admin' && (
              <AdminExcelUploadPanel
                key={excelUploaderTarget}
                initialTarget={excelUploaderTarget}
                defaultShelfId={adminUploadShelf}
                uploadedBy={`Admin (${sessionEmail || 'Quản trị viên'})`}
                adminToken={adminToken}
                onClose={() => setShowExcelUploader(false)}
                onStudentsImported={(summaryMsg) => {
                  setRefreshTick((t) => t + 1);
                  onDataUpdated();
                  flashBanner(summaryMsg);
                }}
                onBooksImported={(nextBooks, summaryMsg) => {
                  setUploadedLibraryBooks(nextBooks);
                  window.dispatchEvent(new Event('hcds-library-updated'));
                  flashBanner(summaryMsg);
                }}
              />
            )}

            {freshRecoveryCode && (
              <div className="rounded-xl border-2 border-amber-300 bg-amber-50/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-extrabold text-amber-950">
                    Mã khôi phục mật khẩu dự phòng (chỉ hiển thị 1 lần — hãy sao chép &amp; lưu lại để dùng khi quên mật khẩu):
                  </p>
                  <code className="inline-block px-3 py-1 rounded-lg bg-white border border-amber-200 font-mono text-sm font-extrabold text-[#0B2D73] tracking-wider select-all">
                    {freshRecoveryCode}
                  </code>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(freshRecoveryCode)}
                    className="px-3 py-1.5 rounded-lg bg-[#1D3E8A] hover:bg-[#152F6E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedRecoveryCode ? 'Đã sao chép' : 'Sao chép mã'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFreshRecoveryCode(null)}
                    className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-900 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                  >
                    Đã lưu
                  </button>
                </div>
              </div>
            )}

            {showRecoveryDrawer && (
              <form
                onSubmit={handleRegenerateRecoveryCode}
                className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3"
              >
                <p className="text-xs font-bold text-[#0F244D]">
                  Tạo Mã khôi phục mật khẩu mới cho {sessionEmail} (mã cũ nếu có sẽ bị hủy)
                </p>
                {recoveryErr && (
                  <p className="text-xs text-rose-700 font-semibold">{recoveryErr}</p>
                )}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="password"
                    required
                    value={recoveryPwInput}
                    onChange={(e) => setRecoveryPwInput(e.target.value)}
                    placeholder="Nhập mật khẩu hiện tại để xác nhận..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={recoveryBusy}
                      className="px-3.5 py-2 rounded-lg bg-[#1D3E8A] hover:bg-[#152F6E] disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      {recoveryBusy ? 'Đang tạo...' : 'Tạo mã mới'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRecoveryDrawer(false)}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-600 text-xs font-semibold cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              </form>
            )}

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
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-[#0F244D]">
                    Bảng Xếp Hạng Reader FSC Theo Số Sách Đã Đọc
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tính thứ hạng theo tổng số sách học sinh đã đọc (nhiều sách hơn xếp trên) và xuất file Excel (.xlsx / .csv).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadXlsx()}
                    className="px-3.5 py-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Xuất Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Xuất .csv</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F8FAFC] text-slate-500 border-b border-slate-200 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4 font-bold">Hạng</th>
                      <th className="py-3 px-3 font-bold">ID</th>
                      <th className="py-3 px-3 font-bold">Họ và tên</th>
                      <th className="py-3 px-3 font-bold">Lớp</th>
                      <th className="py-3 px-3 font-bold">Năm học</th>
                      <th className="py-3 px-3 font-bold text-right">Số sách đã đọc</th>
                      <th className="py-3 px-3 font-bold text-right">Điểm AI TB</th>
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
                            <span className="font-bold text-[#1D3E8A]">{st.totalBooks} cuốn</span>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 font-semibold">
                            {st.avgQuizScore}%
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

                <div className="lg:col-span-4 rounded-xl border border-dashed border-[#93C5FD] bg-[#F8FBFF] p-4 flex flex-col justify-between gap-2.5">
                  <div>
                    <p className="text-xs font-bold text-[#0F244D] flex items-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Đẩy file Excel (.xlsx / .csv)</span>
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                      Tự nhận diện cột: Mã HS, Họ và tên, Lớp, Năm học, Giới tính.
                    </p>
                  </div>
                  <input
                    ref={csvFileRef}
                    type="file"
                    accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                    onChange={handleImportCsvRoster}
                    className="hidden"
                  />
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => csvFileRef.current?.click()}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#1D3E8A] text-white hover:bg-[#152F6E] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Chọn file Excel (.xlsx / .csv)</span>
                    </button>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void downloadStudentsTemplateXlsx(getCurrentSchoolYear())}
                        className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>Tải file mẫu (.xlsx)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openExcelUploader('students')}
                        className="text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Mở bảng xem trước
                      </button>
                    </div>
                  </div>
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
                    <span>Đẩy sách lên 6 Danh mục (Tủ sách) Book World</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShelfPromptAction('excel-books')}
                      className="px-3 py-1.5 rounded-lg border border-emerald-600/50 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đẩy Excel Danh mục sách (.xlsx)</span>
                    </button>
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
                      onClick={() => setShelfPromptAction('pdf-catalog')}
                      className="px-3 py-1.5 rounded-lg border border-[#1D3E8A] text-[#1D3E8A] bg-white hover:bg-blue-50 disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tải PDF Danh mục (AI tự tách sách)</span>
                    </button>
                  </div>
                </div>

                {/* Explicit Category Prompt Modal when uploading books */}
                {shelfPromptAction && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Chọn danh mục sách muốn đẩy lên"
                    className="fixed inset-0 z-[60] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
                  >
                    <div className="bg-white w-full max-w-xl rounded-2xl border-2 border-[#BFDBFE] shadow-2xl p-5 sm:p-6 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                            CHỌN DANH MỤC THƯ VIỆN
                          </p>
                          <h3 className="font-display text-lg font-extrabold text-[#0F244D] mt-0.5">
                            Bạn muốn đẩy sách vào danh mục nào?
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {shelfPromptAction === 'excel-books'
                              ? 'Chọn 1 trong 6 danh mục bên dưới để mở khung đẩy file Excel vào đúng tủ sách đó.'
                              : shelfPromptAction === 'pdf-catalog'
                                ? 'Chọn 1 trong 6 danh mục bên dưới để chọn file PDF danh mục cho tủ sách đó.'
                                : 'Chọn 1 trong 6 danh mục bên dưới để lưu cuốn sách PDF này vào đúng tủ sách.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShelfPromptAction(null)}
                          aria-label="Đóng hộp thoại chọn danh mục"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {BOOK_SHELVES.map((s) => {
                          const isCurrent = adminUploadShelf === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handlePickShelfForUpload(s.id)}
                              className={`p-3 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                isCurrent
                                  ? 'border-[#1D3E8A] bg-[#EFF6FF]'
                                  : 'border-slate-200 bg-white hover:border-[#2563EB] hover:bg-blue-50/50'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="font-mono text-[10px] font-bold text-[#1D4ED8]">
                                  DANH MỤC 0{s.order}
                                </p>
                                <p className="font-display text-sm font-extrabold text-[#0F244D] truncate">
                                  {s.shortTitle}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">{s.tagline}</p>
                              </div>
                              <ArrowRight className="w-4 h-4 text-[#1D3E8A] shrink-0" aria-hidden="true" />
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setShelfPromptAction(null)}
                          className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleAdminUploadBook} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <select
                      value={adminUploadShelf}
                      onChange={(e) => setAdminUploadShelf(e.target.value as BookShelfId | '')}
                      aria-label="Chọn danh mục (tủ sách)"
                      className={`px-3 py-2 rounded-lg border bg-white text-xs font-semibold ${
                        adminUploadShelf
                          ? 'border-emerald-400 text-[#0F244D]'
                          : 'border-amber-400 text-amber-900 bg-amber-50/40'
                      }`}
                    >
                      <option value="">-- Chọn danh mục (tủ sách) * --</option>
                      {BOOK_SHELVES.map((s) => (
                        <option key={s.id} value={s.id}>
                          0{s.order}. {s.title}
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
                    <input
                      ref={replaceBookCoverRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleReplaceBookCover(e)}
                      className="hidden"
                    />
                    {uploadedLibraryBooks.map((b) => {
                      const currentShelfId = b.shelfIds[0] ?? 'thieu-nhi';
                      return (
                        <div key={b.id} className="px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <AdminBookThumb book={b} />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{b.title}</p>
                              <p className="text-slate-500 truncate">
                                {b.author}
                                {b.publisher ? ` · ${b.publisher}` : ''}
                                {b.fileName ? ` · ${getFileExtensionBadge(b.fileName)}${b.fileSize > 0 ? ` (${formatFileSize(b.fileSize)})` : ''}` : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <select
                              value={currentShelfId}
                              onChange={(e) =>
                                void handleChangeUploadedBookShelf(b.id, e.target.value as BookShelfId)
                              }
                              aria-label={`Đổi danh mục cho ${b.title}`}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-[#93C5FD] text-[11px] font-bold text-[#1D3E8A] cursor-pointer max-w-[165px]"
                            >
                              {BOOK_SHELVES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  0{s.order}. {s.shortTitle}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setReplaceCoverBookId(b.id);
                                replaceBookCoverRef.current?.click();
                              }}
                              title="Chọn ảnh bìa mới cho cuốn sách này"
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-[#93C5FD] text-slate-700 hover:text-[#1D3E8A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Đổi bìa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleAdminRemoveUploadedBook(b.id)}
                              aria-label={`Gỡ sách ${b.title}`}
                              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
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
                      {!isPrimary && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleResetMemberPassword(email)}
                            title="Đặt lại mật khẩu để tài khoản này tạo mật khẩu mới khi đăng nhập"
                            className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Đặt lại MK</span>
                          </button>
                          {adminEmails.length > 1 && (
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleResetMemberPassword(email)}
                          title="Đặt lại mật khẩu để người xem này tạo mật khẩu mới khi đăng nhập"
                          className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Đặt lại MK</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveViewerEmail(email)}
                          aria-label={`Thu hồi quyền Người xem của ${email}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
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
