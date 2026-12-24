import type { CSSProperties } from 'react';
import { BookOpen, History, Moon, Search, Shield, ShieldCheck, Sun, Type } from 'lucide-react';
import { WM_EMBLEM_URL } from '../data/watermarks';
import type { FontScale, ThemeMode } from '../types/vsat';
import type { RankInfo } from '../utils/rank';

interface HeaderProps {
  route: string;
  brandTitle: string;
  brandSub: string;
  totalExams: number;
  totalAttempts: number;
  isAdmin: boolean;
  theme: ThemeMode;
  fontScale: FontScale;
  rankInfo: RankInfo;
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
  rankInfo,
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

  const badgeStyle = { '--tier-color': rankInfo.tier.color } as CSSProperties;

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
              <span className="truncate max-w-[132px] sm:max-w-[220px]">{brandTitle}</span>
            </span>
            <span className="ltl-seal hidden min-[420px]:inline-flex !text-[0.65rem] !py-[1px] !px-[6px] mt-0.5 self-start">
              {brandSub}
            </span>
          </span>
        </a>

        <div className="header-right">
          <nav className="nav-group" aria-label="Điều hướng chính">
            <button
              type="button"
              className="nav-btn"
              aria-current={isExams ? 'page' : undefined}
              onClick={() => onNavigate('/exams')}
              aria-label="Phúc Địa Truyền Thừa"
              title="Phúc Địa Truyền Thừa"
            >
              <BookOpen size={15} aria-hidden="true" />
              <span className="nav-label">Phúc Địa Truyền Thừa</span>
              <span className="badge-count">{totalExams}</span>
            </button>

            <button
              type="button"
              className="nav-btn"
              aria-current={isHist ? 'page' : undefined}
              onClick={() => onNavigate('/history')}
              aria-label="Điển Tịch"
              title="Điển Tịch Tu Luyện"
            >
              <History size={15} aria-hidden="true" />
              <span className="nav-label">Điển Tịch</span>
              <span className="badge-count">{totalAttempts}</span>
            </button>

            <button
              type="button"
              className={`nav-btn ${isAdmin ? 'nav-btn-admin-on' : ''}`}
              aria-current={isAdminRoute ? 'page' : undefined}
              onClick={() => onNavigate('/admin')}
              aria-label={isAdmin ? 'Trưởng Lão (đã mở khóa)' : 'Trưởng Lão'}
              title={isAdmin ? 'Động Phủ Trưởng Lão (Admin)' : 'Quyền Trưởng Lão'}
            >
              {isAdmin ? (
                <ShieldCheck size={15} aria-hidden="true" />
              ) : (
                <Shield size={15} aria-hidden="true" />
              )}
              <span className="nav-label">Trưởng Lão</span>
              {isAdmin && <span className="badge-admin">Admin</span>}
            </button>
          </nav>

          <button
            type="button"
            className="hidden sm:inline-flex rank-badge-header max-w-[205px]"
            style={badgeStyle}
            onClick={() => onNavigate('/history')}
            title={`Cảnh giới hiện tại: ${rankInfo.fullLabel} (${rankInfo.tuVi} ${rankInfo.energyName})`}
            aria-label={`Cảnh giới ${rankInfo.fullLabel}, mở Điển Tịch`}
          >
            <span aria-hidden="true">{rankInfo.tier.icon}</span>
            <span className="truncate">{rankInfo.fullLabel}</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenCommandPalette}
            aria-label="Truy Sát Bí Cảnh (Ctrl+K)"
            title="Truy Sát Bí Cảnh (Ctrl+K)"
          >
            <Search size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="hidden sm:inline-flex icon-btn"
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
            title={renderedDark ? 'Giao diện sáng (Giấy Tuyên Thành)' : 'Giao diện tối (Huyền Lam)'}
          >
            {renderedDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
