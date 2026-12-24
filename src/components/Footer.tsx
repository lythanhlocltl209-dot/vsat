import { Keyboard, Shield, Trash2 } from 'lucide-react';

interface FooterProps {
  brandSub: string;
  isAdmin: boolean;
  onNavigate: (route: string) => void;
  onOpenShortcuts: () => void;
  onClearLocalData: () => void;
}

export function Footer({
  brandSub,
  isAdmin,
  onNavigate,
  onOpenShortcuts,
  onClearLocalData,
}: FooterProps) {
  return (
    <footer className="footer no-print">
      <div className="footer-inner">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="ltl-seal">{brandSub}</span>
          <span aria-hidden="true">·</span>
          <span>Toán Đạo Cổ Sư · V-SAT 2027 · KaTeX &amp; PWA Offline</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[0.78rem] font-semibold bg-transparent border-0 cursor-pointer p-1 rounded-md hover:underline"
            style={{ color: 'var(--mu)' }}
            onClick={onOpenShortcuts}
          >
            <Keyboard size={13} aria-hidden="true" />
            Phím tắt (?)
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1 text-[0.78rem] font-semibold bg-transparent border-0 cursor-pointer p-1 rounded-md hover:underline"
            style={{ color: 'var(--mu)' }}
            onClick={onClearLocalData}
            title="Xóa toàn bộ điển tịch và dữ liệu lưu trên trình duyệt này"
          >
            <Trash2 size={13} aria-hidden="true" />
            Xóa dữ liệu máy này
          </button>

          <span className="footer-right-tag">Toán Đạo Cổ Sư · V-SAT 2027</span>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold bg-transparent border-0 cursor-pointer p-1 rounded-md hover:underline"
            style={{ color: isAdmin ? 'var(--warn)' : 'var(--mu)' }}
            onClick={() => onNavigate('/admin')}
          >
            <Shield size={13} aria-hidden="true" />
            {isAdmin ? 'Trưởng Lão (Admin)' : 'Trưởng Lão'}
          </button>
        </div>
      </div>
    </footer>
  );
}
