import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';

interface LogoMarkProps {
  compact?: boolean;
}

export function LogoMark({ compact = false }: LogoMarkProps) {
  const { t, isArabic } = useTranslation();

  return (
    <View style={styles.row}>
      <View style={[styles.iconShell, compact ? styles.iconShellCompact : undefined]}>
        <Image
          source={require('../../../assets/images/icon.png')}
          contentFit="cover"
          style={[styles.logoImage, compact ? styles.logoImageCompact : undefined]}
        />
      </View>
      <View>
        <Text
          style={[
            styles.title,
            compact ? styles.titleCompact : undefined,
            isArabic ? styles.titleArabic : undefined,
          ]}>
          {t('brand.title')}
        </Text>
        <Text
          style={[
            styles.subtitle,
            compact ? styles.subtitleCompact : undefined,
            isArabic ? styles.subtitleArabic : undefined,
          ]}>
          {t('brand.subtitle')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  iconShell: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#0F2E54',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(245, 180, 0, 0.55)',
    overflow: 'hidden',
  },
  iconShellCompact: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  logoImage: {
    width: 50,
    height: 50,
    borderRadius: 12,
  },
  logoImageCompact: {
    width: 38,
    height: 38,
    borderRadius: 9,
  },
  title: {
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.heading,
    fontSize: 24,
    letterSpacing: 0.6,
  },
  titleCompact: {
    fontSize: 18,
  },
  titleArabic: {
    letterSpacing: 0,
  },
  subtitle: {
    color: theme.colors.primaryLight,
    fontFamily: theme.typography.heading,
    fontSize: 13,
    letterSpacing: 2,
    marginTop: -2,
  },
  subtitleCompact: {
    fontSize: 10,
  },
  subtitleArabic: {
    letterSpacing: 0,
  },
});
