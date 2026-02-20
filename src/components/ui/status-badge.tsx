import { StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { AccountStatus } from '@/src/types/auth';
import { OrderStatus } from '@/src/types/order';

type SupportedStatus = OrderStatus | AccountStatus;

interface StatusBadgeProps {
  status: SupportedStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const { t } = useTranslation();
  const statusMeta: Record<SupportedStatus, { label: string; color: string; bg: string }> = {
    pending: { label: t('status.pending'), color: '#FACC15', bg: 'rgba(250, 204, 21, 0.16)' },
    approved: { label: t('status.approved'), color: '#4FA3F7', bg: 'rgba(79, 163, 247, 0.16)' },
    shipped: { label: t('status.shipped'), color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.16)' },
    completed: { label: t('status.completed'), color: '#22C55E', bg: 'rgba(34, 197, 94, 0.16)' },
    cancelled: { label: t('status.cancelled'), color: '#EF4444', bg: 'rgba(239, 68, 68, 0.16)' },
    rejected: { label: t('status.rejected'), color: '#EF4444', bg: 'rgba(239, 68, 68, 0.16)' },
  };
  const meta = statusMeta[status];
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg, borderColor: meta.color }]}>
      <Text style={[styles.label, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  label: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodySm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
