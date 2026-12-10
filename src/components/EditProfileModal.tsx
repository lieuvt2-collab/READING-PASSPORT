import { useEffect, useState, type FormEvent } from 'react';
import { Save, X } from 'lucide-react';
import type { CitizenProfile } from '../types/passport';
import { getCurrentSchoolYear } from '../data/passportStore';

interface EditProfileModalProps {
  open: boolean;
  citizen: CitizenProfile;
  allowFullNameEdit?: boolean;
  onClose: () => void;
  onSave: (patch: {
    fullName?: string;
    className: string;
    schoolYear: string;
    nickname: string;
    favoriteGenre: string;
  }) => void;
}

export function EditProfileModal({
  open,
  citizen,
  allowFullNameEdit = false,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const [fullName, setFullName] = useState(citizen.fullName);
  const [className, setClassName] = useState(citizen.className);
  const [schoolYear, setSchoolYear] = useState(citizen.schoolYear);
  const [nickname, setNickname] = useState(citizen.nickname);
  const [favoriteGenre, setFavoriteGenre] = useState(citizen.favoriteGenre);

  useEffect(() => {
    if (open) {
      setFullName(citizen.fullName);
      setClassName(citizen.className);
      setSchoolYear(citizen.schoolYear);
      setNickname(citizen.nickname);
      setFavoriteGenre(citizen.favoriteGenre);
    }
  }, [open, citizen]);

  if (!open) return null;

  const yearPresets = ['2025-2026', '2026-2027', '2027-2028'];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      fullName: allowFullNameEdit ? fullName.trim() : undefined,
      className: className.trim(),
      schoolYear: schoolYear.trim() || getCurrentSchoolYear(),
      nickname: nickname.trim(),
      favoriteGenre: favoriteGenre.trim(),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chỉnh sửa thông tin Hộ chiếu"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="passport-paper w-full max-w-lg rounded-xl border border-[#D4CBB8] shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E3DCCD] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E3A8A]">
              Chỉnh sửa thông tin Hộ chiếu
            </h2>
            <p className="font-mono text-xs text-slate-500">ID: {citizen.citizenId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại chỉnh sửa thông tin"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-[#EAE3D3]/60 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {allowFullNameEdit && (
            <div>
              <label
                htmlFor="edit-full-name"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Họ và tên <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="edit-class-name"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Lớp học
              </label>
              <input
                id="edit-class-name"
                type="text"
                maxLength={30}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Ví dụ: 5A1"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-school-year"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Năm học <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-school-year"
                type="text"
                required
                maxLength={30}
                value={schoolYear}
                onChange={(e) => setSchoolYear(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {yearPresets.map((preset) => {
              const active = schoolYear.trim() === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSchoolYear(preset)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-white text-slate-700 border-[#D8D0C0] hover:bg-[#F3EFE4]'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="edit-nickname"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Biệt danh đọc sách <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-nickname"
                type="text"
                required
                maxLength={50}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-favorite-genre"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Thể loại yêu thích <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-favorite-genre"
                type="text"
                required
                maxLength={60}
                value={favoriteGenre}
                onChange={(e) => setFavoriteGenre(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CFC6B4] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Mọi thay đổi sẽ tự động đồng bộ vào Hộ chiếu, Danh sách trường và Bảng xếp hạng Top 5 (giữ nguyên toàn bộ sách đã đọc và điểm số).
          </p>

          <div className="pt-3 border-t border-[#E3DCCD] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#1E3A8A] text-white text-xs sm:text-sm font-semibold hover:bg-[#172E6E] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
