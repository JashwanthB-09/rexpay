// Large, high-contrast palette for elderly users.
export const colors = {
  bg: '#F6F7FB',
  card: '#FFFFFF',
  primary: '#1F4FD8',
  text: '#101828',
  muted: '#667085',
  border: '#E4E7EC',
  danger: '#C62828',
  dangerBg: '#FDECEA',
  warn: '#B45309',
  warnBg: '#FEF3C7',
  ok: '#177245',
  okBg: '#E3F6EC',
};

export const levelColor = {
  LOW: { fg: colors.ok, bg: colors.okBg },
  MEDIUM: { fg: colors.warn, bg: colors.warnBg },
  HIGH: { fg: colors.danger, bg: colors.dangerBg },
  CRITICAL: { fg: '#fff', bg: colors.danger },
};

export const statusLabel = {
  COMPLETED: 'Paid',
  NEEDS_CONFIRMATION: 'Needs your confirmation',
  HELD_AWAITING_GUARDIAN: 'On hold, waiting for guardian',
  BLOCKED: 'Blocked for your safety',
  CANCELLED: 'Cancelled',
};

export function formatCountdown(ms) {
  if (ms <= 0) return '0:00';
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
