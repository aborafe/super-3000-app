import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AppScreen } from '@/src/components/layout/app-screen';
import { MetalButton } from '@/src/components/ui/metal-button';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';

export default function OrderSuccessScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string; orderNumber?: string }>();
  const orderId = typeof params.id === 'string' ? params.id : '';
  const orderNumber = typeof params.orderNumber === 'string' ? params.orderNumber : '';

  return (
    <AppScreen style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="check-bold" size={34} color="#09213F" />
        </View>
        <Text style={styles.title}>{t('orderSuccess.title')}</Text>
        <Text style={styles.message}>
          {t('orderSuccess.message', {
            orderNumber: orderNumber || t('orderSuccess.orderNumberFallback'),
          })}
        </Text>
        {orderNumber ? (
          <View style={styles.orderNumberChip}>
            <Text style={styles.orderNumberText}>{orderNumber}</Text>
          </View>
        ) : null}
        <MetalButton
          style={styles.primaryButton}
          variant="accent"
          label={t('orderSuccess.viewOrder')}
          onPress={() => {
            if (!orderId) {
              router.replace('/(tabs)/orders');
              return;
            }

            router.replace({
              pathname: '/order/[id]',
              params: { id: orderId },
            });
          }}
        />
        <MetalButton
          style={styles.secondaryButton}
          variant="ghost"
          label={t('orderSuccess.backHome')}
          onPress={() => router.replace('/(tabs)')}
        />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(7, 18, 38, 0.92)',
  },
  card: {
    width: '100%',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(152, 199, 255, 0.26)',
    backgroundColor: 'rgba(10, 25, 48, 0.96)',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    alignItems: 'center',
    ...theme.shadow.strong,
  },
  iconWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C7F9CC',
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.text.sectionTitle,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  message: {
    ...theme.text.body,
    color: '#D6E4FA',
    textAlign: 'center',
    lineHeight: 22,
  },
  orderNumberChip: {
    marginTop: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(134, 186, 255, 0.4)',
    backgroundColor: 'rgba(38, 74, 124, 0.36)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  orderNumberText: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyMd,
    letterSpacing: 0.3,
  },
  primaryButton: {
    marginTop: theme.spacing.lg,
    width: '100%',
  },
  secondaryButton: {
    marginTop: theme.spacing.sm,
    width: '100%',
  },
});
