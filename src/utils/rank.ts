import type { AttemptRecord, StudyStreak } from '../types/vsat';

export interface RankTier {
  rank: number;
  name: string;
  minTuVi: number;
  icon: string;
  color: string;
  essenceName: string;
}

export type SubRankLabel = 'Sơ Giai' | 'Trung Giai' | 'Cao Giai' | 'Đỉnh Phong';
export type EnergyName = 'Chân Nguyên' | 'Tiên Nguyên';

export interface RankInfo {
  tier: RankTier;
  nextTier: RankTier | null;
  subRank: SubRankLabel | null;
  fullLabel: string;
  energyName: EnergyName;
  tuVi: number;
  progressPct: number;
  tuViToNext: number;
}

export interface AttemptTuViBreakdown {
  tuVi: number;
  reason: 'ok' | 'too_fast' | 'zero_score' | 'daily_cap';
  reasonText: string;
  isFirstTimeExam: boolean;
  isPeakComprehension: boolean;
  dailyOrdinal: number;
}

export const DAILY_EXAM_TUVI_CAP = 2;
export const MIN_VALID_ELAPSED_SEC = 120;

export const RANK_TIERS: readonly RankTier[] = [
  { rank: 0, name: 'Phàm Nhân', minTuVi: 0, icon: '🪵', color: '#64748B', essenceName: 'Phàm Nhân' },
  { rank: 1, name: 'Nhất Chuyển Cổ Sư', minTuVi: 150, icon: '🟢', color: '#0F766E', essenceName: 'Thanh Đồng Chân Nguyên' },
  { rank: 2, name: 'Nhị Chuyển Cổ Sư', minTuVi: 400, icon: '🔴', color: '#B91C1C', essenceName: 'Xích Thiết Chân Nguyên' },
  { rank: 3, name: 'Tam Chuyển Cổ Sư', minTuVi: 800, icon: '⚪', color: '#475569', essenceName: 'Bạch Ngân Chân Nguyên' },
  { rank: 4, name: 'Tứ Chuyển Cổ Sư', minTuVi: 1350, icon: '🟡', color: '#A16207', essenceName: 'Hoàng Kim Chân Nguyên' },
  { rank: 5, name: 'Ngũ Chuyển Cổ Sư', minTuVi: 2050, icon: '🟣', color: '#6D28D9', essenceName: 'Tử Tinh Chân Nguyên' },
  { rank: 6, name: 'Lục Chuyển Cổ Tiên', minTuVi: 2950, icon: '💧', color: '#0284C7', essenceName: 'Thanh Đề Tiên Nguyên' },
  { rank: 7, name: 'Thất Chuyển Cổ Tiên', minTuVi: 4000, icon: '🍎', color: '#DC2626', essenceName: 'Hồng Táo Tiên Nguyên' },
  { rank: 8, name: 'Bát Chuyển Cổ Tiên', minTuVi: 5200, icon: '🍇', color: '#003D8E', essenceName: 'Bạch Lệ Tiên Nguyên' },
  { rank: 9, name: 'Cửu Chuyển Tôn Giả', minTuVi: 6600, icon: '👑', color: '#C89B3C', essenceName: 'Hoàng Hạnh Tiên Nguyên' },
];

export const GU_QUOTES: readonly string[] = [
  '“Thế gian không có tuyệt cảnh, chỉ có đạo tâm chưa đủ kiên định trước đề khó.”',
  '“Mỗi bài giải sai hôm nay đều là một tàn phương dẫn lối đến đỉnh phong ngày mai.”',
  '“Kẻ sợ thất bại mãi dừng ở Phàm Nhân; kẻ kiên trì tái độ kiếp tất sẽ hóa Tiên.”',
  '“Tích tiểu thành đại, từng ý Đúng/Sai vững chắc sẽ ngưng tụ thành Tiên Nguyên vô tận.”',
  '“Đường dài trăm dặm khởi từ bước đầu, đề thi 150 điểm thắng ở từng dòng biến đổi sạch.”',
  '“Tâm tĩnh như nước sâu, gặp bài toán lạ không hoảng, tất tìm ra sơ hở phá trận.”',
  '“Bế quan ngày hôm nay không uổng — mỗi lượt luyện cổ là một lần mài sắc thần thức.”',
  '“Cửu Chuyển không do trời ban, mà do vạn lần suy ngẫm dưới ánh đèn khuya mà thành.”',
];

export function getEnergyName(rank: number): EnergyName {
  return rank >= 6 ? 'Tiên Nguyên' : 'Chân Nguyên';
}

export function getAttemptTimestamp(attempt: Pick<AttemptRecord, 'submittedTs' | 'submittedAt'>): number {
  if (typeof attempt.submittedTs === 'number' && Number.isFinite(attempt.submittedTs) && attempt.submittedTs > 0) {
    return attempt.submittedTs;
  }
  const raw = String(attempt.submittedAt || '').trim();
  const viMatch = raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (viMatch) {
    const day = Number(viMatch[1]);
    const month = Number(viMatch[2]) - 1;
    const year = Number(viMatch[3]);
    const timeMatch = raw.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
    const d = new Date(
      year,
      month,
      day,
      timeMatch ? Number(timeMatch[1]) : 12,
      timeMatch ? Number(timeMatch[2]) : 0,
      timeMatch && timeMatch[3] ? Number(timeMatch[3]) : 0
    );
    if (!Number.isNaN(d.getTime())) return d.getTime();
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getLocalDateKey(ts: number): string {
  const d = new Date(ts > 0 ? ts : 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calcAttemptTuVi(
  attempt: Pick<AttemptRecord, 'score' | 'maxScore' | 'totalQ' | 'elapsedSec'>,
  isFirstTimeExam: boolean
): number {
  if (!Number.isFinite(attempt.score) || attempt.score <= 0) return 0;
  if (!Number.isFinite(attempt.elapsedSec) || attempt.elapsedSec < MIN_VALID_ELAPSED_SEC) return 0;

  let total = attempt.totalQ < 20 ? 25 : 50;
  total += Math.round(attempt.score);
  if (isFirstTimeExam) total += 30;
  if (attempt.maxScore > 0 && attempt.score / attempt.maxScore >= 0.9) total += 20;
  return total;
}

export function computeSubRank(progressPct: number, rank: number): SubRankLabel | null {
  if (rank <= 0 || rank >= 9) return null;
  if (progressPct < 25) return 'Sơ Giai';
  if (progressPct < 50) return 'Trung Giai';
  if (progressPct < 75) return 'Cao Giai';
  return 'Đỉnh Phong';
}

export function computeAttemptTuViMap(
  attempts: AttemptRecord[]
): { map: Map<string, AttemptTuViBreakdown>; totalFromAttempts: number } {
  const map = new Map<string, AttemptTuViBreakdown>();
  const seenExams = new Set<string>();
  const dailyValidCounts = new Map<string, number>();

  // Scan chronologically oldest -> newest so first-time discovery and daily cap are deterministic
  const chronological = [...attempts].sort((a, b) => {
    const ta = getAttemptTimestamp(a);
    const tb = getAttemptTimestamp(b);
    if (ta !== tb) return ta - tb;
    return a.id.localeCompare(b.id);
  });

  let totalFromAttempts = 0;

  for (const att of chronological) {
    const isZero = !Number.isFinite(att.score) || att.score <= 0;
    const isTooFast = !Number.isFinite(att.elapsedSec) || att.elapsedSec < MIN_VALID_ELAPSED_SEC;
    const isPeak = att.maxScore > 0 && att.score / att.maxScore >= 0.9;

    if (isZero) {
      map.set(att.id, {
        tuVi: 0,
        reason: 'zero_score',
        reasonText: 'Chưa tụ được Chân Nguyên — cần bế quan >= 2 phút và đạt điểm > 0.',
        isFirstTimeExam: false,
        isPeakComprehension: false,
        dailyOrdinal: 0,
      });
      continue;
    }

    if (isTooFast) {
      map.set(att.id, {
        tuVi: 0,
        reason: 'too_fast',
        reasonText: 'Chưa tụ được Chân Nguyên — cần bế quan >= 2 phút và đạt điểm > 0.',
        isFirstTimeExam: false,
        isPeakComprehension: false,
        dailyOrdinal: 0,
      });
      continue;
    }

    const ts = getAttemptTimestamp(att);
    const dayKey = `${att.examId}::${getLocalDateKey(ts)}`;
    const prevCount = dailyValidCounts.get(dayKey) || 0;
    const nextOrdinal = prevCount + 1;
    const isFirstTimeExam = !seenExams.has(att.examId);

    // Always mark exam discovered on first valid attempt
    if (isFirstTimeExam) {
      seenExams.add(att.examId);
    }

    if (prevCount >= DAILY_EXAM_TUVI_CAP) {
      map.set(att.id, {
        tuVi: 0,
        reason: 'daily_cap',
        reasonText: `Đã đạt trần ${DAILY_EXAM_TUVI_CAP} lần nhận Tu Vi hôm nay cho bí cảnh này — quay lại vào ngày mai để tiếp tục ngưng tụ.`,
        isFirstTimeExam: false,
        isPeakComprehension: isPeak,
        dailyOrdinal: nextOrdinal,
      });
      continue;
    }

    dailyValidCounts.set(dayKey, nextOrdinal);
    const earned = calcAttemptTuVi(att, isFirstTimeExam);
    totalFromAttempts += earned;

    map.set(att.id, {
      tuVi: earned,
      reason: 'ok',
      reasonText: '',
      isFirstTimeExam,
      isPeakComprehension: isPeak,
      dailyOrdinal: nextOrdinal,
    });
  }

  return { map, totalFromAttempts };
}

export function computeUserRank(
  attempts: AttemptRecord[],
  streak: Pick<StudyStreak, 'best'>
): RankInfo {
  const { totalFromAttempts } = computeAttemptTuViMap(attempts);
  const streakBonus = Math.max(0, Math.floor(streak?.best || 0)) * 15;
  const tuVi = Math.max(0, totalFromAttempts + streakBonus);

  let tierIdx = 0;
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (tuVi >= RANK_TIERS[i].minTuVi) {
      tierIdx = i;
      break;
    }
  }

  const tier = RANK_TIERS[tierIdx];
  const nextTier = tierIdx < RANK_TIERS.length - 1 ? RANK_TIERS[tierIdx + 1] : null;
  const energyName = getEnergyName(tier.rank);

  if (!nextTier) {
    return {
      tier,
      nextTier: null,
      subRank: null,
      fullLabel: tier.name,
      energyName,
      tuVi,
      progressPct: 100,
      tuViToNext: 0,
    };
  }

  const span = Math.max(1, nextTier.minTuVi - tier.minTuVi);
  const rawPct = Math.floor(((tuVi - tier.minTuVi) / span) * 100);
  const progressPct = Math.max(0, Math.min(99, rawPct));
  const subRank = computeSubRank(progressPct, tier.rank);
  const fullLabel = subRank ? `${tier.name} · ${subRank}` : tier.name;
  const tuViToNext = Math.max(0, nextTier.minTuVi - tuVi);

  return {
    tier,
    nextTier,
    subRank,
    fullLabel,
    energyName,
    tuVi,
    progressPct,
    tuViToNext,
  };
}

export function getDailyGuQuote(seed = 0): string {
  const dayIndex = Math.floor(Date.now() / (24 * 3600 * 1000));
  const idx = Math.abs(dayIndex + seed) % GU_QUOTES.length;
  return GU_QUOTES[idx];
}
