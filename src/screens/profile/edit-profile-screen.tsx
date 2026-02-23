import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';

import { Card } from '@/src/components/Card';
import { AppScreen } from '@/src/components/layout/app-screen';
import { AppInput } from '@/src/components/ui/app-input';
import { MetalButton } from '@/src/components/ui/metal-button';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';
import { useToastStore } from '@/src/store/toastStore';

export default function EditProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const errorMessage = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const showToast = useToastStore((state) => state.showToast);
  const { t } = useTranslation();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(user?.whatsapp ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [address, setAddress] = useState(user?.address ?? '');

  useEffect(() => {
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
    setPhone(user?.phone ?? '');
    setWhatsapp(user?.whatsapp ?? '');
    setCity(user?.city ?? '');
    setAddress(user?.address ?? '');
  }, [user?.address, user?.city, user?.email, user?.id, user?.name, user?.phone, user?.whatsapp]);

  const validationMessage = useMemo(() => {
    if (name.trim().length < 3) {
      return t('profile.validationName');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.includes('@') || normalizedEmail.length < 5) {
      return t('profile.validationEmail');
    }

    if (phone.trim().length < 8) {
      return t('profile.validationPhone');
    }

    if (city.trim().length < 2) {
      return t('profile.validationCity');
    }

    if (address.trim().length < 6) {
      return t('profile.validationAddress');
    }

    return null;
  }, [address, city, email, name, phone, t]);

  const hasChanges = useMemo(() => {
    if (!user) {
      return false;
    }

    return (
      name.trim() !== (user.name ?? '').trim() ||
      email.trim().toLowerCase() !== (user.email ?? '').trim().toLowerCase() ||
      phone.trim() !== (user.phone ?? '').trim() ||
      whatsapp.trim() !== (user.whatsapp ?? '').trim() ||
      city.trim() !== (user.city ?? '').trim() ||
      address.trim() !== (user.address ?? '').trim()
    );
  }, [address, city, email, name, phone, user, whatsapp]);

  const canSubmitProfile = Boolean(user) && !validationMessage && hasChanges;

  async function onSaveProfile() {
    if (!canSubmitProfile || isSubmitting) {
      return;
    }

    clearError();

    const isUpdated = await updateProfile({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || phone.trim(),
      city: city.trim(),
      address: address.trim(),
    });

    if (!isUpdated) {
      return;
    }

    showToast({
      tone: 'success',
      title: t('profile.updateSuccessTitle'),
      message: t('profile.updateSuccessMessage'),
    });

    router.back();
  }

  return (
    <AppScreen scroll>
      <ScreenTitle
        title={t('profile.editProfileTitle')}
        subtitle={t('profile.editProfileHint')}
        rightNode={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('orderDetails.back')}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed ? styles.backButtonPressed : undefined]}>
            <MaterialCommunityIcons name="arrow-left" size={20} color={theme.colors.textPrimary} />
          </Pressable>
        }
      />

      <Card style={styles.card}>
        <AppInput
          label={t('profile.name')}
          value={name}
          onChangeText={(value) => {
            clearError();
            setName(value);
          }}
          placeholder={t('profile.namePlaceholder')}
        />

        <AppInput
          label={t('profile.email')}
          value={email}
          onChangeText={(value) => {
            clearError();
            setEmail(value.replace(/\s+/g, ''));
          }}
          placeholder={t('profile.emailPlaceholder')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          inputMode="email"
        />

        <AppInput
          label={t('profile.phone')}
          value={phone}
          onChangeText={(value) => {
            clearError();
            setPhone(value);
          }}
          placeholder={t('profile.phonePlaceholder')}
          keyboardType="phone-pad"
        />

        <AppInput
          label={t('profile.whatsapp')}
          value={whatsapp}
          onChangeText={(value) => {
            clearError();
            setWhatsapp(value);
          }}
          placeholder={t('profile.phonePlaceholder')}
          keyboardType="phone-pad"
        />

        <AppInput
          label={t('profile.city')}
          value={city}
          onChangeText={(value) => {
            clearError();
            setCity(value);
          }}
          placeholder={t('profile.cityPlaceholder')}
        />

        <AppInput
          label={t('profile.address')}
          value={address}
          onChangeText={(value) => {
            clearError();
            setAddress(value);
          }}
          placeholder={t('profile.addressPlaceholder')}
          multiline
        />

        {validationMessage ? <Text style={styles.error}>{validationMessage}</Text> : null}
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

        <MetalButton
          label={t('profile.saveProfile')}
          onPress={onSaveProfile}
          loading={isSubmitting}
          disabled={!canSubmitProfile}
        />

        {!hasChanges ? <Text style={styles.saveHint}>{t('profile.noChangesHint')}</Text> : null}
      </Card>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(10, 24, 45, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    opacity: 0.8,
  },
  card: {
    gap: theme.spacing.xs,
  },
  error: {
    fontFamily: theme.typography.body,
    color: '#FCA5A5',
    marginBottom: theme.spacing.sm,
  },
  saveHint: {
    ...theme.text.muted,
    color: '#8FB3DF',
    marginTop: theme.spacing.sm,
  },
});
