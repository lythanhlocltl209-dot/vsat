export type GuAnimationId =
  | 'hy_vong'
  | 'nguyet_quang'
  | 'bach_ngoc'
  | 'cu_xi'
  | 'toan_luc'
  | 'lang_hon'
  | 'dinh_tien_du'
  | 'mong_diep'
  | 'chu_van_oa'
  | 'chi_ton'
  | 'vinh_sinh';

export interface GuAnimationMeta {
  id: GuAnimationId;
  order: number;
  /** 1..10 corresponding to cultivation tiers (rank 0..9). Undefined for Vĩnh Sinh Cổ (150/150). */
  tier?: number;
  trigger: 'rank_up' | 'perfect_150';
  name: string;
  calligraphy: string;
  rankLabel: string;
  quote: string;
  subtitle: string;
  accentColor: string;
  durationMs: number;
  unlockHint: string;
  usesCanvas?: boolean;
}

export const GU_DEFAULT_DURATION_MS = 3400;
export const GU_REDUCED_DURATION_MS = 300;

export const GU_REGISTRY: readonly GuAnimationMeta[] = [
  {
    id: 'hy_vong',
    order: 1,
    tier: 1,
    trigger: 'rank_up',
    name: 'Hy Vọng Cổ',
    calligraphy: '希望',
    rankLabel: 'Bậc 1 · Phàm Nhân',
    quote: '“Hy Vọng Là Thế Gian Này Khát Vọng”',
    subtitle: 'Khai mở không khiếu · Khởi đầu hành trình',
    accentColor: '#fde68a',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Mở khóa từ Bậc 1 · Phàm Nhân (khởi đầu hành trình)',
  },
  {
    id: 'nguyet_quang',
    order: 2,
    tier: 2,
    trigger: 'rank_up',
    name: 'Nguyệt Quang Cổ',
    calligraphy: '月光蛊',
    rankLabel: 'Bậc 2 · Nhất Chuyển Cổ Sư',
    quote: '“Nguyệt Nhận Phá Không · Nhất Trảm Thanh Phong”',
    subtitle: 'Bậc 2 · Nhất Chuyển Cổ Sư — Bản Mệnh Cổ Nguyệt Gia Tộc',
    accentColor: '#7dd3fc',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 2 · Nhất Chuyển Cổ Sư (≥ 150 tu vi)',
  },
  {
    id: 'bach_ngoc',
    order: 3,
    tier: 3,
    trigger: 'rank_up',
    name: 'Bạch Ngọc Cổ',
    calligraphy: '白玉蛊',
    rankLabel: 'Bậc 3 · Nhị Chuyển Cổ Sư',
    quote: '“Bạch Ngọc Hộ Thân · Vạn Kiếp Bất Hoại”',
    subtitle: 'Bậc 3 · Nhị Chuyển Cổ Sư — Đá Cuội Bạch Ngọc Hộ Thân',
    accentColor: '#99f6e4',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 3 · Nhị Chuyển Cổ Sư (≥ 400 tu vi)',
  },
  {
    id: 'cu_xi',
    order: 4,
    tier: 4,
    trigger: 'rank_up',
    name: 'Cứ Xỉ Kim Ngô',
    calligraphy: '锯齿金蜈',
    rankLabel: 'Bậc 4 · Tam Chuyển Cổ Sư',
    quote: '“Kim Xỉ Phá Giáp · Xuyên Thạch Đoạn Kim”',
    subtitle: 'Bậc 4 · Tam Chuyển Cổ Sư — Kim Đạo Hoang Cổ Thanh Mao Sơn',
    accentColor: '#fbbf24',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 4 · Tam Chuyển Cổ Sư (≥ 800 tu vi)',
  },
  {
    id: 'toan_luc',
    order: 5,
    tier: 5,
    trigger: 'rank_up',
    name: 'Toàn Lực Dĩ Phó Cổ',
    calligraphy: '全力以赴',
    rankLabel: 'Bậc 5 · Tứ Chuyển Cổ Sư',
    quote: '“Thú Lực Tề Phát · Nhất Quyền Phá Thiên”',
    subtitle: 'Tứ Chuyển Cổ Sư · Hạch Tâm Lực Đạo Thượng Cổ',
    accentColor: '#fdba74',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 5 · Tứ Chuyển Cổ Sư (≥ 1.350 tu vi)',
  },
  {
    id: 'lang_hon',
    order: 6,
    tier: 6,
    trigger: 'rank_up',
    name: 'Lang Hồn Cổ',
    calligraphy: '狼魂蛊',
    rankLabel: 'Bậc 6 · Ngũ Chuyển Cổ Sư',
    quote: '“Bách Lang Khiếu Nguyệt · Nhất Hồn Trấn Sơn Hà”',
    subtitle: 'Bậc 6 · Ngũ Chuyển Cổ Sư — Hồn Đạo Bắc Nguyên Lang Vương',
    accentColor: '#38bdf8',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 6 · Ngũ Chuyển Cổ Sư (≥ 2.000 tu vi)',
  },
  {
    id: 'dinh_tien_du',
    order: 7,
    tier: 7,
    trigger: 'rank_up',
    name: 'Định Tiên Du',
    calligraphy: '定仙游',
    rankLabel: 'Bậc 7 · Lục Chuyển Cổ Tiên',
    quote: '“Một ý niệm vượt thiên sơn · Ba hơi thở qua vạn thủy”',
    subtitle: 'Bậc 7 · Lục Chuyển Cổ Tiên — Vũ Đạo Tiên Cổ',
    accentColor: '#34d399',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 7 · Lục Chuyển Cổ Tiên (≥ 2.800 tu vi)',
    usesCanvas: true,
  },
  {
    id: 'mong_diep',
    order: 8,
    tier: 8,
    trigger: 'rank_up',
    name: 'Mộng Điệp Tiên Cổ',
    calligraphy: '梦蝶仙蛊',
    rankLabel: 'Bậc 8 · Thất Chuyển Cổ Tiên',
    quote: '“Thăm dò mộng cảnh · Biết trước một bước, tránh vạn kiếp bất phục”',
    subtitle: 'Bậc 8 · Thất Chuyển Cổ Tiên — Mộng Đạo Tiên Cổ',
    accentColor: '#d8b4fe',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 8 · Thất Chuyển Cổ Tiên (≥ 3.700 tu vi)',
    usesCanvas: true,
  },
  {
    id: 'chu_van_oa',
    order: 9,
    tier: 9,
    trigger: 'rank_up',
    name: 'Chử Vận Oa',
    calligraphy: '煮运锅',
    rankLabel: 'Bậc 9 · Bát Chuyển Cổ Tiên',
    quote: '“Bát Long Trấn Đỉnh · Nấu Luyện Thăng Hoa Khí Vận”',
    subtitle: 'Bậc 9 · Bát Chuyển Vận Đạo Tiên Cổ Ốc — Cự Dương Chân Truyền',
    accentColor: '#facc15',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 9 · Bát Chuyển Cổ Tiên (≥ 4.650 tu vi)',
  },
  {
    id: 'chi_ton',
    order: 10,
    tier: 10,
    trigger: 'rank_up',
    name: 'Chí Tôn Tiên Thai Cổ',
    calligraphy: '至尊仙胎蛊',
    rankLabel: 'Bậc 10 · Cửu Chuyển Tôn Giả',
    quote: '“Thập Tuyệt quy nhất · Đạo ngân bất bài xích · Chí Tôn Tiên Thể giáng lâm”',
    subtitle: 'Cửu Chuyển Nhân Đạo Tiên Cổ — Đỉnh Cao Tu Vi',
    accentColor: '#fef08a',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt Bậc 10 · Cửu Chuyển Tôn Giả (≥ 5.650 tu vi)',
    usesCanvas: true,
  },
  {
    id: 'vinh_sinh',
    order: 11,
    trigger: 'perfect_150',
    name: 'Vĩnh Sinh Cổ',
    calligraphy: '永生蛊',
    rankLabel: '150 / 150 · Vô Hình Chi Đạo',
    quote: '“Cho dù thiên địa diệt, ta vẫn còn. Cho dù thời gian trôi, ta vẫn còn.”',
    subtitle: 'Thành tựu tuyệt đối · 150 / 150 điểm V-SAT',
    accentColor: '#f4d686',
    durationMs: GU_DEFAULT_DURATION_MS,
    unlockHint: 'Đạt điểm tuyệt đối 150/150 trong một kỳ thi V-SAT',
  },
] as const;

const GU_BY_ID: Record<GuAnimationId, GuAnimationMeta> = Object.fromEntries(
  GU_REGISTRY.map((item) => [item.id, item])
) as Record<GuAnimationId, GuAnimationMeta>;

export function getGuById(id: GuAnimationId): GuAnimationMeta {
  return GU_BY_ID[id];
}

/**
 * Maps a 1-indexed cultivation tier (1..10, i.e. rankInfo.tier.rank + 1)
 * to its corresponding Gu worm metadata.
 */
export function getGuByTier(tier: number): GuAnimationMeta {
  const clamped = Math.max(1, Math.min(10, Math.round(tier)));
  return GU_REGISTRY.find((item) => item.tier === clamped) ?? GU_REGISTRY[0];
}

/**
 * Determines whether a student has unlocked a Gu worm based on their current
 * cultivation tier (1..10) and whether they have ever scored 150/150.
 */
export function isGuUnlocked(
  meta: GuAnimationMeta,
  currentTierNumber: number,
  hasPerfect150: boolean
): boolean {
  if (meta.trigger === 'perfect_150') return hasPerfect150;
  if (meta.tier === undefined) return false;
  return meta.tier <= currentTierNumber;
}
