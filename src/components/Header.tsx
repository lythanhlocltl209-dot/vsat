import { BookOpen, History, Moon, Search, Shield, ShieldCheck, Sun, Type } from 'lucide-react';
import { WM_EMBLEM_URL } from '../data/watermarks';
import type { FontScale, ThemeMode } from '../types/vsat';

interface HeaderProps {
  route: string;
  brandTitle: string;
  brandSub: string;
  totalExams: number;
  totalAttempts: number;
  isAdmin: boolean;
  theme: ThemeMode;
  fontScale: FontScale;
  onNavigate: (route: string) => void;
  onToggleTheme: () => void;
  onCycleFontScale: () => void;
  onOpenCommandPalette: () => void;
}

const FONT_SCALE_LABELS: Record<FontScale, string> = {
  sm: 'Nhỏ',
  md: 'Vừa',
  lg: 'Lớn',
  xl: 'Rất lớn',
};

export function Header({
  route,
  brandTitle,
  brandSub,
  totalExams,
  totalAttempts,
  isAdmin,
  theme,
  fontScale,
  onNavigate,
  onToggleTheme,
  onCycleFontScale,
  onOpenCommandPalette,
}: HeaderProps) {
  const isExams = route === '/exams' || route === '/';
  const isHist = route === '/history';
  const isAdminRoute = route === '/admin';

  const systemPrefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const renderedDark = theme === 'dark' || (theme === 'system' && systemPrefersDark);

  return (
    <header className="topbar no-print">
      <div className="topbar-inner">
        <a
          className="brand"
          href="#/exams"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/exams');
          }}
        >
          <span className="brand-mark">
            <img src={WM_EMBLEM_URL} alt="Biểu tượng Song Ngư LTL" width={36} height={36} />
          </span>
          <span className="brand-text">
            <span className="brand-title">
              <span className="brand-title-glyph" aria-hidden="true">▸</span>
              <span>{brandTitle}</span>
            </span>
            <span className="brand-sub">{brandSub}</span>
          </span>
        </a>

        <div className="header-right">
          <nav className="nav-group" aria-label="Điều hướng chính">
            <button
              type="button"
              className="nav-btn"
              aria-current={isExams ? 'page' : undefined}
              onClick={() => onNavigate('/exams')}
              aria-label="Kho đề"
            >
              <BookOpen size={15} aria-hidden="true" />
              <span className="nav-label">Kho đề</span>
              <span className="badge-count">{totalExams}</span>
            </button>

            <button
              type="button"
              className="nav-btn"
              aria-current={isHist ? 'page' : undefined}
              onClick={() => onNavigate('/history')}
              aria-label="Lịch sử làm bài"
            >
              <History size={15} aria-hidden="true" />
              <span className="nav-label">Lịch sử</span>
              <span className="badge-count">{totalAttempts}</span>
            </button>

            <button
              type="button"
              className={`nav-btn ${isAdmin ? 'nav-btn-admin-on' : ''}`}
              aria-current={isAdminRoute ? 'page' : undefined}
              onClick={() => onNavigate('/admin')}
              aria-label={isAdmin ? 'Trang quản trị (đã mở khóa)' : 'Đăng nhập quản trị'}
              title={isAdmin ? 'Bảng quản trị Admin' : 'Quyền quản trị viên'}
            >
              {isAdmin ? (
                <ShieldCheck size={15} aria-hidden="true" />
              ) : (
                <Shield size={15} aria-hidden="true" />
              )}
              <span className="nav-label">Quản trị</span>
              {isAdmin && <span className="badge-admin">Admin</span>}
            </button>
          </nav>

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenCommandPalette}
            aria-label="Tìm nhanh đề thi (Ctrl+K)"
            title="Tìm nhanh (Ctrl+K)"
          >
            <Search size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onCycleFontScale}
            aria-label={`Đổi cỡ chữ đề bài (hiện tại: ${FONT_SCALE_LABELS[fontScale]})`}
            title={`Cỡ chữ: ${FONT_SCALE_LABELS[fontScale]} (bấm để đổi)`}
          >
            <Type size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={renderedDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={renderedDark ? 'Giao diện sáng (Butter Light)' : 'Giao diện tối (Butter Dark)'}
          >
            {renderedDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
