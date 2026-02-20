import { StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/src/components/ui/status-badge';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { AccountStatus } from '@/src/types/auth';

interface ApprovalBannerProps {
  status: AccountStatus;
}

export function ApprovalBanner({ status }: ApprovalBannerProps) {
  const { t } = useTranslation();

  if (status === 'approved') {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Text style={styles.title}>{t('approval.pendingTitle')}</Text>
        <StatusBadge status={status} />
      </View>
      <Text style={styles.message}>{t('approval.pendingMessage')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: 'rgba(245, 180, 0, 0.45)',
    backgroundColor: 'rgba(245, 180, 0, 0.08)',
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
    gap: 6,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: theme.typography.heading,
    color: theme.colors.accent,
    fontSize: theme.typography.bodyMd,
  },
  message: {
    ...theme.text.muted,
    color: '#EFCF7D',
  },
});
