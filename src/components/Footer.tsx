import { Shield } from 'lucide-react';

interface FooterProps {
  brandSub: string;
  isAdmin: boolean;
  onNavigate: (route: string) => void;
}

export function Footer({ brandSub, isAdmin, onNavigate }: FooterProps) {
  return (
    <footer className="footer no-print">
      <div className="footer-inner">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="footer-brand">{brandSub}</span>
          <span aria-hidden="true">·</span>
          <span>Luyện đề V-SAT 2027 Toán · Công thức KaTeX · Xuất phiếu PDF chuẩn LTL</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="footer-right-tag">Astryx Butter × LTL</span>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold bg-transparent border-0 cursor-pointer p-1 rounded-md hover:underline"
            style={{ color: isAdmin ? 'var(--warn)' : 'var(--mu)' }}
            onClick={() => onNavigate('/admin')}
          >
            <Shield size={13} aria-hidden="true" />
            {isAdmin ? 'Bảng quản trị (Admin)' : 'Quản trị viên'}
          </button>
        </div>
      </div>
    </footer>
  );
}
