import { BookOpen, X } from 'lucide-react';
import { MathText } from './MathText';
import { ModalDialog } from './ModalDialog';

interface FormulaDrawerProps {
  open: boolean;
  onClose: () => void;
}

const FORMULA_GROUPS: { title: string; items: string[] }[] = [
  {
    title: 'Đạo hàm & Cực trị',
    items: [
      '$(u^n)\' = n u^{n-1} u\'$, $(\\ln u)\' = \\frac{u\'}{u}$, $(e^u)\' = u\' e^u$, $(a^u)\' = u\' a^u \\ln a$',
      'Đồ thị $y = \\frac{ax+b}{cx+d}$ có tiệm cận đứng $x = -\\frac{d}{c}$, tiệm cận ngang $y = \\frac{a}{c}$',
      'Tiếp tuyến tại $M(x_0; y_0)$: $y = f\'(x_0)(x - x_0) + y_0$',
    ],
  },
  {
    title: 'Nguyên hàm & Tích phân',
    items: [
      '$\\int x^\\alpha\\,dx = \\frac{x^{\\alpha+1}}{\\alpha+1} + C\\;(\\alpha \\ne -1)$, $\\int \\frac{dx}{x} = \\ln|x| + C$',
      'Diện tích hình phẳng: $S = \\int_a^b |f(x) - g(x)|\\,dx$',
      'Thể tích khối tròn xoay quanh $Ox$: $V = \\pi \\int_a^b [f(x)]^2\\,dx$',
    ],
  },
  {
    title: 'Hình học Oxyz',
    items: [
      'Khoảng cách từ $M(x_0;y_0;z_0)$ đến $(P): Ax+By+Cz+D=0$: $d = \\frac{|Ax_0+By_0+Cz_0+D|}{\\sqrt{A^2+B^2+C^2}}$',
      'Tích có hướng: $[\\vec{u},\\vec{v}] \\perp \\vec{u}, \\vec{v}$; diện tích $\\Delta ABC$: $S = \\frac{1}{2}|[\\overrightarrow{AB},\\overrightarrow{AC}]|$',
      'Góc giữa đường thẳng $d$ và mặt phẳng $(P)$: $\\sin\\varphi = \\frac{|\\vec{u}_d \\cdot \\vec{n}_P|}{|\\vec{u}_d|\\cdot|\\vec{n}_P|}$',
    ],
  },
  {
    title: 'Xác suất & Thống kê',
    items: [
      'Xác suất có điều kiện: $P(A|B) = \\frac{P(A \\cap B)}{P(B)}$; Công thức Bayes: $P(A|B) = \\frac{P(A)P(B|A)}{P(B)}$',
      'Phân phối nhị thức: $P(X=k) = C_n^k p^k (1-p)^{n-k}$, kỳ vọng $E(X)=np$',
      'Phương sai mẫu ghép nhóm: $s^2 = \\frac{1}{n}\\sum n_i (x_i - \\bar{x})^2$, độ lệch chuẩn $s = \\sqrt{s^2}$',
    ],
  },
];

export function FormulaDrawer({ open, onClose }: FormulaDrawerProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      variant="lg"
      ariaLabelledBy="formula-drawer-title"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 id="formula-drawer-title" className="dialog-title !m-0 inline-flex items-center gap-2">
          <BookOpen size={18} aria-hidden="true" />
          Bảng công thức Toán V-SAT nhanh
        </h2>
        <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Đóng bảng công thức">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        {FORMULA_GROUPS.map((g) => (
          <section key={g.title} className="p-3.5 rounded-xl" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
            <h3 className="m-0 mb-2 text-[14px] font-bold" style={{ color: 'var(--brand)' }}>
              {g.title}
            </h3>
            <ul className="m-0 pl-4 space-y-2 text-[13.5px]" style={{ color: 'var(--tx)' }}>
              {g.items.map((item, idx) => (
                <li key={idx}>
                  <MathText text={item} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </ModalDialog>
  );
}
