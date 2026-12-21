import { BookOpen, History } from 'lucide-react';
import { PiscesIcon } from './PiscesIcon';

interface HeaderProps {
  route: string;
  totalExams: number;
  totalAttempts: number;
  onNavigate: (route: string) => void;
}

export function Header({ route, totalExams, totalAttempts, onNavigate }: HeaderProps) {
  const isExams = route === '/exams' || route === '/';
  const isHist = route === '/history';
  const navCls = (active: boolean) =>
    `inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[10px] border text-[13.5px] font-semibold cursor-pointer whitespace-nowrap transition ${
      active
        ? 'bg-[var(--pri-soft)] text-[var(--pri)] border-[var(--ltl-bd)]'
        : 'bg-transparent text-[var(--tx-2)] border-transparent hover:bg-slate-100 hover:text-[var(--pri)]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-[var(--bd)] no-print">
      <div className="max-w-[1200px] mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        <a
          href="#/exams"
          className="inline-flex items-center gap-2.5 no-underline shrink-0"
          onClick={(e) => { e.preventDefault(); onNavigate('/exams'); }}
        >
          <span className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#003d8e] to-[#0079bc] text-white inline-flex items-center justify-center shadow-sm">
            <PiscesIcon size={20} />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-extrabold text-[15px] text-[var(--pri)] whitespace-nowrap">V-SAT 2027 Toán</span>
            <span className="text-[11px] font-semibold text-[var(--brand)] whitespace-nowrap">Lý Vân Phong – LTL</span>
          </span>
        </a>

        <nav className="flex items-center gap-1.5" aria-label="Điều hướng chính">
          <button type="button" className={navCls(isExams)} onClick={() => onNavigate('/exams')} aria-label="Kho đề">
            <BookOpen size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Kho đề</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${isExams ? 'bg-[var(--pri)] text-white' : 'bg-slate-200 text-slate-700'}`}>
              {totalExams}
            </span>
          </button>
          <button type="button" className={navCls(isHist)} onClick={() => onNavigate('/history')} aria-label="Lịch sử">
            <History size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Lịch sử</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${isHist ? 'bg-[var(--pri)] text-white' : 'bg-slate-200 text-slate-700'}`}>
              {totalAttempts}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
