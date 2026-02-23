import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Card } from '@/src/components/Card';
import { AppScreen } from '@/src/components/layout/app-screen';
import { LogoMark } from '@/src/components/ui/logo-mark';
import { MetalButton } from '@/src/components/ui/metal-button';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useRealtimeRefresh } from '@/src/hooks/use-realtime-refresh';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useOrdersStore } from '@/src/store/orders.store';
import { formatCurrency } from '@/src/utils/format';

export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const logout = useAuthStore((state) => state.logout);
  const cartItemsCount = useCartStore((state) => state.items.length);
  const orders = useOrdersStore((state) => state.orders);
  const loadOrders = useOrdersStore((state) => state.loadOrders);
  const { canViewPrices } = useApproval();
  const { language, setLanguage, t } = useTranslation();

  useRealtimeRefresh(() => loadOrders({ silent: true }), {
    enabled: Boolean(isHydrated && token),
  });

  const ordersCount = orders.length;
  const debtSnapshot = useMemo(() => {
    const totalDebt = orders.reduce((sum, order) => sum + Math.max(0, Number(order.invoice.dueAmount) || 0), 0);
    return {
      totalDebt,
      currency: orders[0]?.currency || 'EGP',
    };
  }, [orders]);

  return (
    <AppScreen scroll>
      <ScreenTitle
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        rightNode={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.editAction')}
            onPress={() => router.push('/profile/edit')}
            style={({ pressed }) => [styles.editButton, pressed ? styles.editButtonPressed : undefined]}>
            <MaterialCommunityIcons name="pencil-outline" size={20} color={theme.colors.textPrimary} />
          </Pressable>
        }
      />

      <Card style={styles.heroCard}>
        <LogoMark compact />
        <View style={styles.userMeta}>
          <Text style={styles.name}>{user?.name ?? t('profile.defaultUser')}</Text>
          <Text style={styles.company}>{user?.business_name ?? t('profile.defaultCompany')}</Text>
          <Text selectable style={styles.info}>{t('profile.email')}: {user?.email ?? '-'}</Text>
          <Text style={styles.info}>{t('profile.phone')}: {user?.phone ?? '-'}</Text>
          <Text style={styles.info}>{t('profile.whatsapp')}: {user?.whatsapp ?? '-'}</Text>
          <Text style={styles.info}>{t('profile.city')}: {user?.city ?? '-'}</Text>
          <Text style={styles.info}>{t('profile.address')}: {user?.address ?? '-'}</Text>
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{t('profile.accountSnapshot')}</Text>
        <Row label={t('profile.openCartSkus')} value={`${cartItemsCount}`} />
        <Row label={t('profile.totalOrders')} value={`${ordersCount}`} />
        <Row
          label={t('profile.totalDebt')}
          value={canViewPrices ? formatCurrency(debtSnapshot.totalDebt, debtSnapshot.currency) : t('orderCard.hiddenAmount')}
        />
        {/* <Row
          label={t('profile.pushToken')}
          value={pushToken ? formatCompactToken(pushToken) : t('profile.notRegistered')}
          mono
        /> */}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{t('profile.languageTitle')}</Text>
        <Text style={styles.helper}>{t('profile.languageSubtitle')}</Text>
        <View style={styles.languageRow}>
          <Pressable
            onPress={() => setLanguage('ar')}
            style={[styles.languageButton, language === 'ar' ? styles.languageButtonActive : undefined]}>
            <Text style={[styles.languageLabel, language === 'ar' ? styles.languageLabelActive : undefined]}>
              {t('profile.languageArabic')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setLanguage('en')}
            style={[styles.languageButton, language === 'en' ? styles.languageButtonActive : undefined]}>
            <Text style={[styles.languageLabel, language === 'en' ? styles.languageLabelActive : undefined]}>
              {t('profile.languageEnglish')}
            </Text>
          </Pressable>
        </View>
      </Card>

      <MetalButton
        label={t('profile.signOut')}
        variant="ghost"
        onPress={async () => {
          await logout();
          router.replace('/auth/login');
        }}
      />
    </AppScreen>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text numberOfLines={1} ellipsizeMode="middle" style={[styles.rowValue, mono ? styles.rowValueMono : undefined]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  editButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(10, 24, 45, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButtonPressed: {
    opacity: 0.8,
  },
  heroCard: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  userMeta: {
    gap: 2,
  },
  name: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodyLg,
    color: theme.colors.textPrimary,
    marginTop: 4,
  },
  company: {
    ...theme.text.body,
  },
  info: {
    ...theme.text.muted,
  },
  card: {
    marginBottom: theme.spacing.md,
  },
  cardTitle: {
    ...theme.text.sectionTitle,
    fontSize: theme.typography.bodyLg,
    marginBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: theme.spacing.sm,
  },
  rowLabel: {
    ...theme.text.muted,
    color: '#D8E5F5',
  },
  rowValue: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyMd,
    flexShrink: 1,
    maxWidth: '56%',
    textAlign: 'right',
  },
  rowValueMono: {
    fontFamily: theme.typography.mono,
    fontSize: theme.typography.bodySm,
  },
  helper: {
    ...theme.text.muted,
    lineHeight: 20,
    marginBottom: theme.spacing.sm,
  },
  languageRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  languageButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(14, 40, 69, 0.74)',
  },
  languageButtonActive: {
    borderColor: theme.colors.accent,
    backgroundColor: 'rgba(245, 180, 0, 0.14)',
  },
  languageLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.bodySm,
  },
  languageLabelActive: {
    fontFamily: theme.typography.heading,
    color: theme.colors.accent,
  },
});
