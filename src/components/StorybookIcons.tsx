// Colorful storybook SVG icons tailored to the Reading Passport FPT Schools UI

export function HouseStoryIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M5 17 L18 6 L31 17" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="16" width="20" height="14" rx="2.5" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
      <rect x="15" y="21" width="6" height="9" rx="1.5" fill="#F97316" stroke="#C2410C" strokeWidth="1.4" />
      <rect x="10.5" y="19" width="3.5" height="3.5" rx="0.8" fill="#60A5FA" />
      <rect x="22" y="19" width="3.5" height="3.5" rx="0.8" fill="#60A5FA" />
    </svg>
  );
}

export function PassportBookIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect x="8" y="5" width="20" height="26" rx="3.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
      <rect x="8" y="5" width="5" height="26" rx="2" fill="#0284C7" />
      <circle cx="20" cy="16" r="4.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
      <path d="M15 24 H25" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HistoryCalendarIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect x="6" y="8" width="24" height="22" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
      <path d="M6 12 C6 9.8 7.8 8 10 8 H26 C28.2 8 30 9.8 30 12 V15 H6 Z" fill="#EF4444" />
      <rect x="11" y="5" width="3" height="6" rx="1.5" fill="#F87171" />
      <rect x="22" y="5" width="3" height="6" rx="1.5" fill="#F87171" />
      <path d="M13 22 L16.8 25.5 L23.5 18.5" fill="none" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LibraryStackIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect x="6" y="22" width="24" height="7" rx="2.5" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.6" />
      <rect x="8" y="15" width="21" height="7" rx="2.5" fill="#F43F5E" stroke="#BE123C" strokeWidth="1.6" />
      <rect x="7" y="8" width="22" height="7" rx="2.5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.6" />
      <line x1="12" y1="11.5" x2="24" y2="11.5" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="18.5" x2="24" y2="18.5" stroke="#FFE4E6" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="25.5" x2="24" y2="25.5" stroke="#DBEAFE" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CheckInPinIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <ellipse cx="18" cy="29" rx="10" ry="3.5" fill="#22C55E" />
      <path
        d="M18 5 C12.5 5 8.5 9.2 8.5 14.5 C8.5 21 18 29 18 29 C18 29 27.5 21 27.5 14.5 C27.5 9.2 23.5 5 18 5 Z"
        fill="#EF4444"
        stroke="#B91C1C"
        strokeWidth="1.8"
      />
      <circle cx="18" cy="14.5" r="4" fill="#FFFFFF" />
    </svg>
  );
}

export function TrophyLaurelIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M9 11 C5 11 5 18 10 19" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M27 11 C31 11 31 18 26 19" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M10 8 H26 L24 19 C23.3 22.8 20.8 24.5 18 24.5 C15.2 24.5 12.7 22.8 12 19 Z" fill="#FACC15" stroke="#B45309" strokeWidth="1.8" />
      <rect x="16" y="24.5" width="4" height="3.5" fill="#F59E0B" />
      <rect x="12" y="28" width="12" height="3.5" rx="1.5" fill="#D97706" />
      <polygon points="18,12 19.3,14.8 22.3,15.2 20,17.2 20.6,20.2 18,18.7 15.4,20.2 16,17.2 13.7,15.2 16.7,14.8" fill="#FEF9C3" />
    </svg>
  );
}

export function StatBookBadge({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#D9ECFF" />
      <path d="M11 31 Q17.5 27 24 30 Q30.5 27 37 31 V16 Q30.5 13 24 16 Q17.5 13 11 16 Z" fill="#FBBF24" stroke="#D97706" strokeWidth="2" strokeLinejoin="round" />
      <path d="M13.5 28.5 Q18.5 25.5 24 28 Q29.5 25.5 34.5 28.5 V17.5 Q29.5 15 24 17.5 Q18.5 15 13.5 17.5 Z" fill="#FEF3C7" />
      <line x1="24" y1="17.5" x2="24" y2="29" stroke="#D97706" strokeWidth="1.8" />
      <path d="M11 33 Q17.5 29.5 24 32.5 Q30.5 29.5 37 33" fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function StatPodiumBadge({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#FDECC8" />
      <rect x="9" y="27" width="9" height="9" rx="1.8" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
      <rect x="19" y="21" width="10" height="15" rx="1.8" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
      <rect x="30" y="29" width="9" height="7" rx="1.8" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
      <polygon points="24,8 26.2,13 31.5,13.6 27.5,17 28.6,22 24,19.3 19.4,22 20.5,17 16.5,13.6 21.8,13" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
    </svg>
  );
}

export function StatCalendarBadge({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#E6DDFD" />
      <rect x="11" y="14" width="26" height="22" rx="4" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="1.8" />
      <path d="M11 18 C11 15.8 12.8 14 15 14 H33 C35.2 14 37 15.8 37 18 V20.5 H11 Z" fill="#EC4899" />
      <rect x="16" y="10.5" width="3" height="6" rx="1.5" fill="#A855F7" />
      <rect x="29" y="10.5" width="3" height="6" rx="1.5" fill="#A855F7" />
      <polygon points="31,24 32.5,27.2 36,27.6 33.4,29.8 34,33.2 31,31.5 28,33.2 28.6,29.8 26,27.6 29.5,27.2" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.2" />
      <rect x="15" y="24" width="4" height="3.5" rx="0.8" fill="#C4B5FD" />
      <rect x="21" y="24" width="4" height="3.5" rx="0.8" fill="#C4B5FD" />
      <rect x="15" y="29.5" width="4" height="3.5" rx="0.8" fill="#C4B5FD" />
    </svg>
  );
}

export function OpenBookClockIcon({ className = 'w-14 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 52" className={className} aria-hidden="true">
      {/* Book covers */}
      <path d="M5 42 Q19 36 32 41 Q45 36 59 42 L56 46 Q44 41 32 45 Q20 41 8 46 Z" fill="#EA580C" />
      {/* Open pages */}
      <path d="M8 40 Q20 34 32 39 Q44 34 56 40 L52 24 Q42 20 32 24 Q22 20 12 24 Z" fill="#FFFDF5" stroke="#F59E0B" strokeWidth="2" strokeLinejoin="round" />
      <line x1="32" y1="24" x2="32" y2="39" stroke="#F59E0B" strokeWidth="1.8" />
      <path d="M16 28 Q22 26 28 28 M15 33 Q22 31 28 33 M36 28 Q42 26 48 28 M36 33 Q42 31 49 33" stroke="#E2C89D" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* Golden clock rising above open book */}
      <circle cx="32" cy="17" r="11.5" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3" />
      <circle cx="32" cy="17" r="8.5" fill="#FFFFFF" />
      <path d="M32 11.5 V17 L36 19.5" fill="none" stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BookStackLargeIcon({ className = 'w-14 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 52" className={className} aria-hidden="true">
      {/* Bottom Blue Book */}
      <path d="M10 34 L36 27 L54 34 L54 42 L28 49 L10 42 Z" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M28 41 L52 34.5 V40.5 L28 47 Z" fill="#FEF9C3" />
      {/* Middle Pink/Red Book */}
      <path d="M11 23 L37 16 L53 23 L53 31 L27 38 L11 31 Z" fill="#EC4899" stroke="#BE185D" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M27 30 L51 23.5 V29.5 L27 36 Z" fill="#FFFBEB" />
      {/* Top Green Book */}
      <path d="M12 12 L38 5 L52 12 L52 20 L26 27 L12 20 Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M26 19 L50 12.5 V18.5 L26 25 Z" fill="#FFFDF5" />
    </svg>
  );
}

export function CheckInCalendarLargeIcon({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
      <rect x="7" y="11" width="38" height="33" rx="7" fill="#FFFFFF" stroke="#E0EAFF" strokeWidth="2" />
      <path d="M7 18 C7 14.1 10.1 11 14 11 H38 C41.9 11 45 14.1 45 18 V22 H7 Z" fill="#FB7185" />
      <rect x="15" y="6.5" width="4.5" height="9" rx="2.2" fill="#FDA4AF" stroke="#E11D48" strokeWidth="1.2" />
      <rect x="32.5" y="6.5" width="4.5" height="9" rx="2.2" fill="#FDA4AF" stroke="#E11D48" strokeWidth="1.2" />
      <path d="M17 33 L23.5 39 L36 26.5" fill="none" stroke="#F97316" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MapMiniBookIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 24" className={className} aria-hidden="true">
      <path d="M3 19 Q8.5 16 14 18.5 Q19.5 16 25 19 V6 Q19.5 3.5 14 6 Q8.5 3.5 3 6 Z" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="1.8" strokeLinejoin="round" />
      <line x1="14" y1="6" x2="14" y2="18.5" stroke="#1D4ED8" strokeWidth="1.6" />
    </svg>
  );
}

export function OrangeFlagIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <line x1="5" y1="3" x2="5" y2="21" stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6 4 H19 L16 9 L19 14 H6 Z" fill="#F97316" stroke="#EA580C" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
