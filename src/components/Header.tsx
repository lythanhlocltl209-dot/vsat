import { BookOpen, History } from 'lucide-react';
import { PiscesIcon } from './PiscesIcon';

interface HeaderProps {
  route: string;
  totalExams: number;
  totalAttempts: number;
  onNavigate: (route: string) => void;
}

export function Header({
  route,
  totalExams,
  totalAttempts,
  onNavigate,
}: HeaderProps) {
  const isExams = route === '/exams' || route === '/';
  const isHist = route === '/history';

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
            <PiscesIcon size={20} />
          </span>
          <span className="brand-text">
            <span className="brand-title">V-SAT 2027 Toán</span>
            <span className="brand-sub">Lý Vân Phong – LTL</span>
          </span>
        </a>

        <nav className="nav-group" aria-label="Điều hướng chính">
          <button
            type="button"
            className={`nav-btn ${isExams ? 'active' : ''}`}
            onClick={() => onNavigate('/exams')}
            aria-label="Kho đề"
          >
            <BookOpen size={15} aria-hidden="true" />
            <span className="nav-label">Kho đề</span>
            <span className="badge-count">{totalExams}</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${isHist ? 'active' : ''}`}
            onClick={() => onNavigate('/history')}
            aria-label="Lịch sử làm bài"
          >
            <History size={15} aria-hidden="true" />
            <span className="nav-label">Lịch sử</span>
            <span className="badge-count">{totalAttempts}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
