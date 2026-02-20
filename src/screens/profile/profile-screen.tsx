import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

import { Card } from '@/src/components/Card';
import { AppScreen } from '@/src/components/layout/app-screen';
import { LogoMark } from '@/src/components/ui/logo-mark';
import { MetalButton } from '@/src/components/ui/metal-button';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { uploadVerificationDocument } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useOrdersStore } from '@/src/store/orders.store';
import { useToastStore } from '@/src/store/toastStore';
import { formatCompactToken } from '@/src/utils/format';

export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const pushToken = useAuthStore((state) => state.pushToken);
  const logout = useAuthStore((state) => state.logout);
  const cartItemsCount = useCartStore((state) => state.items.length);
  const ordersCount = useOrdersStore((state) => state.orders.length);
  const showToast = useToastStore((state) => state.showToast);
  const { language, setLanguage, t } = useTranslation();
  const [documentUri, setDocumentUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function pickFromGallery() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast({
        tone: 'error',
        title: t('profile.permissionNeededTitle'),
        message: t('profile.galleryPermissionMessage'),
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setDocumentUri(result.assets[0].uri);
    }
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showToast({
        tone: 'error',
        title: t('profile.permissionNeededTitle'),
        message: t('profile.cameraPermissionMessage'),
      });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setDocumentUri(result.assets[0].uri);
    }
  }

  async function uploadDocument() {
    if (!documentUri) {
      return;
    }

    setIsUploading(true);
    const response = await uploadVerificationDocument({
      uri: documentUri,
      mimeType: 'image/jpeg',
      fileName: `verification_${Date.now()}.jpg`,
    });
    setIsUploading(false);

    showToast({
      tone: 'success',
      title: t('profile.uploadComplete'),
      message: t('profile.documentReference', { uploadId: response.data.uploadId }),
      durationMs: 2200,
    });
  }

  return (
    <AppScreen scroll>
      <ScreenTitle title={t('profile.title')} subtitle={t('profile.subtitle')} />

      <Card style={styles.heroCard}>
        <LogoMark compact />
        <View style={styles.userMeta}>
          <Text style={styles.name}>{user?.name ?? t('profile.defaultUser')}</Text>
          <Text style={styles.company}>{user?.business_name ?? t('profile.defaultCompany')}</Text>
          <Text style={styles.info}>{t('profile.phone')}: {user?.phone ?? '-'}</Text>
          <Text style={styles.info}>{t('profile.whatsapp')}: {user?.whatsapp ?? '-'}</Text>
          <Text style={styles.info}>{t('profile.city')}: {user?.city ?? '-'}</Text>
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{t('profile.accountSnapshot')}</Text>
        <Row label={t('profile.openCartSkus')} value={`${cartItemsCount}`} />
        <Row label={t('profile.totalOrders')} value={`${ordersCount}`} />
        {/* <Row label={t('profile.authToken')} value={token ? formatCompactToken(token) : t('profile.unavailable')} mono /> */}
        <Row
          label={t('profile.pushToken')}
          value={pushToken ? formatCompactToken(pushToken) : t('profile.notRegistered')}
          mono
        />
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

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{t('profile.documentUploadTitle')}</Text>
        <Text style={styles.helper}>{t('profile.documentUploadHelper')}</Text>
        <View style={styles.uploadActions}>
          <Pressable onPress={pickFromGallery} style={styles.actionButton}>
            <Text style={styles.actionLabel}>{t('profile.pickFromGallery')}</Text>
            
          </Pressable>
          <Pressable onPress={takePhoto} style={styles.actionButton}>
            <Text style={styles.actionLabel}>{t('profile.takePhoto')}</Text>
          </Pressable>
        </View>
        {documentUri ? (
          <Image source={{ uri: documentUri }} style={styles.previewImage} contentFit="cover" transition={120} />
        ) : null}
        <MetalButton
          style={styles.uploadButton}
          variant="accent"
          label={documentUri ? t('profile.uploadDocument') : t('profile.selectDocumentFirst')}
          onPress={uploadDocument}
          disabled={!documentUri}
          loading={isUploading}
        />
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
  uploadActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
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
  actionButton: {
    flex: 1,
    minWidth: 132,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: 'rgba(14, 40, 69, 0.74)',
    alignItems: 'center',
  },
  actionLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.primaryLight,
    fontSize: theme.typography.bodySm,
  },
  previewImage: {
    marginTop: theme.spacing.md,
    width: '100%',
    height: 180,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  uploadButton: {
    marginTop: theme.spacing.md,
  },
});
