import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_ADMIN_PIN, getAdminLockoutRemainingSec } from '../utils/adminAuth';

interface AdminLoginGateProps {
  isDefaultPin: boolean;
  onUnlock: (pin: string, remember: boolean) => Promise<boolean>;
  onBack: () => void;
}

export function AdminLoginGate({
  isDefaultPin,
  onUnlock,
  onBack,
}: AdminLoginGateProps) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lockSec, setLockSec] = useState(() => getAdminLockoutRemainingSec());

  useEffect(() => {
    if (lockSec <= 0) return;
    const id = window.setInterval(() => {
      const rem = getAdminLockoutRemainingSec();
      setLockSec(rem);
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockSec]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const rem = getAdminLockoutRemainingSec();
    if (rem > 0) {
      setLockSec(rem);
      setError(`Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${rem} giây.`);
      return;
    }
    if (!pin.trim()) {
      setError('Vui lòng nhập mã PIN quản trị.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const ok = await onUnlock(pin, remember);
      if (!ok) {
        const nextLock = getAdminLockoutRemainingSec();
        setLockSec(nextLock);
        setError(
          nextLock > 0
            ? `Nhập sai quá 5 lần. Tạm khóa trong ${nextLock} giây.`
            : 'Mã PIN chưa chính xác. Vui lòng thử lại.'
        );
      } else {
        setPin('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="container flex items-center justify-center py-8 sm:py-14">
      <section className="settings-card w-full max-w-[460px] !p-7 sm:!p-8" aria-labelledby="admin-login-title">
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className="w-14 h-14 rounded-2xl inline-flex items-center justify-center mb-4"
            style={{
              background: 'var(--butter)',
              color: 'var(--pri-light)',
              border: '1.5px solid var(--ltl-bd)',
              boxShadow: '0 8px 20px -8px rgba(0, 61, 142, 0.28)',
            }}
          >
            <LockKeyhole size={26} aria-hidden="true" />
          </div>
          <h1 id="admin-login-title" className="m-0 text-[22px] font-extrabold" style={{ color: 'var(--tx)' }}>
            Mở khóa Quản trị viên
          </h1>
          <p className="m-0 mt-1.5 text-[13.5px]" style={{ color: 'var(--mu)' }}>
            Nhập mã PIN để quản lý kho đề, xem đáp án, thống kê bài làm và cấu hình hệ thống.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-pin-input" className="field-label">
              Mã PIN quản trị
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                className="input pr-11 tracking-widest font-bold"
                placeholder="Nhập mã PIN..."
                autoComplete="current-password"
                autoFocus
                disabled={lockSec > 0}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
              />
              <button
                type="button"
                className="icon-btn icon-btn-sm absolute right-1.5 border-0 bg-transparent"
                onClick={() => setShowPin((s) => !s)}
                aria-label={showPin ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
              >
                {showPin ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-[13px] font-medium cursor-pointer" style={{ color: 'var(--tx-2)' }}>
            <input
              type="checkbox"
              className="w-4 h-4 rounded"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Ghi nhớ phiên quản trị (tự hết hạn sau 7 ngày; nếu bỏ chọn sẽ hết hạn sau 30 phút)</span>
          </label>

          {error && (
            <div className="alert-box error" role="alert">
              <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {isDefaultPin && (
            <div className="alert-box warn">
              <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Mã PIN mặc định lần đầu là <strong>{DEFAULT_ADMIN_PIN}</strong>. Bạn nên đổi mã PIN ngay trong mục{' '}
                <strong>Cài đặt</strong> sau khi mở khóa.
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || lockSec > 0}
            className="btn btn-primary w-full min-h-[44px]"
          >
            <ShieldCheck size={16} aria-hidden="true" />
            {lockSec > 0
              ? `Tạm khóa (${lockSec}s)`
              : submitting
                ? 'Đang kiểm tra…'
                : 'Đăng nhập Quản trị'}
          </button>

          <button
            type="button"
            className="btn btn-secondary w-full min-h-[42px]"
            onClick={onBack}
          >
            <ArrowLeft size={15} aria-hidden="true" /> Quay lại kho đề
          </button>
        </form>

        <div className="mt-5 pt-4 text-[12px] leading-relaxed" style={{ borderTop: '1px solid var(--bd)', color: 'var(--mu)' }}>
          <strong>Lưu ý:</strong> Mã PIN được băm bằng <strong>PBKDF2 (100.000 vòng)</strong> và tự khóa 30 giây nếu nhập sai quá 5 lần.
        </div>
      </section>
    </main>
  );
}
