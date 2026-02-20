import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppScreen } from '@/src/components/layout/app-screen';
import { AppInput } from '@/src/components/ui/app-input';
import { LogoMark } from '@/src/components/ui/logo-mark';
import { MetalButton } from '@/src/components/ui/metal-button';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';

export default function RegisterScreen() {
  const register = useAuthStore((state) => state.register);
  const isRegisterDisabled = useAuthStore((state) => state.isRegisterDisabled);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const errorMessage = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const normalizedEmail = email.trim().toLowerCase();

  const canSubmit = useMemo(
    () =>
      name.trim().length >= 3 &&
      normalizedEmail.includes('@') &&
      businessName.trim().length >= 3 &&
      phone.trim().length >= 8 &&
      whatsapp.trim().length >= 8 &&
      city.trim().length >= 2 &&
      password.trim().length >= 6,
    [businessName, city, name, normalizedEmail, password, phone, whatsapp],
  );

  async function onSubmit() {
    if (!canSubmit || isSubmitting) {
      return;
    }

    await register({
      name: name.trim(),
      email: normalizedEmail,
      business_name: businessName.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      city: city.trim(),
      password,
    });

    const token = useAuthStore.getState().token;
    if (token) {
      router.replace('/(tabs)');
    }
  }

  if (isRegisterDisabled) {
    return (
      <AppScreen scroll keyboardShouldPersistTaps="always">
        <View style={styles.root}>
          <LogoMark />
          <Text style={styles.heading}>{t('register.heading')}</Text>
          <Text style={styles.subheading}>Registration is currently disabled.</Text>
          <View style={styles.form}>
            <MetalButton label={t('login.signIn')} onPress={() => router.replace('/auth/login')} />
          </View>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll keyboardShouldPersistTaps="always">
      <View style={styles.root}>
        <LogoMark />
        <Text style={styles.heading}>{t('register.heading')}</Text>
        <Text style={styles.subheading}>{t('register.subheading')}</Text>

        <View style={styles.form}>
          <AppInput
            label={t('register.contactName')}
            value={name}
            onChangeText={(value) => {
              clearError();
              setName(value);
            }}
            placeholder={t('register.contactNamePlaceholder')}
          />
          <AppInput
            label={t('register.email')}
            value={email}
            onChangeText={(value) => {
              clearError();
              setEmail(value.replace(/\s+/g, ''));
            }}
            placeholder={t('register.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            inputMode="email"
          />
          <AppInput
            label={t('register.companyName')}
            value={businessName}
            onChangeText={(value) => {
              clearError();
              setBusinessName(value);
            }}
            placeholder={t('register.companyNamePlaceholder')}
          />
          <AppInput
            label={t('register.phoneNumber')}
            value={phone}
            onChangeText={(value) => {
              clearError();
              setPhone(value);
            }}
            placeholder={t('register.phonePlaceholder')}
            keyboardType="phone-pad"
          />
          <AppInput
            label={t('register.whatsapp')}
            value={whatsapp}
            onChangeText={(value) => {
              clearError();
              setWhatsapp(value);
            }}
            placeholder={t('register.phonePlaceholder')}
            keyboardType="phone-pad"
          />
          <AppInput
            label={t('register.city')}
            value={city}
            onChangeText={(value) => {
              clearError();
              setCity(value);
            }}
            placeholder={t('register.cityPlaceholder')}
          />
          <AppInput
            label={t('register.password')}
            value={password}
            onChangeText={(value) => {
              clearError();
              setPassword(value);
            }}
            secureTextEntry
            placeholder={t('register.passwordPlaceholder')}
          />
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <MetalButton label={t('register.createAccount')} onPress={onSubmit} loading={isSubmitting} disabled={!canSubmit} />
          <Pressable onPress={() => router.replace('/auth/login')} style={styles.loginLink}>
            <Text style={styles.loginLabel}>{t('register.alreadyRegistered')}</Text>
          </Pressable>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  root: {
    marginTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  heading: {
    ...theme.text.sectionTitle,
    marginTop: theme.spacing.lg,
  },
  subheading: {
    ...theme.text.muted,
    marginTop: 4,
    marginBottom: theme.spacing.lg,
    lineHeight: 20,
  },
  form: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    backgroundColor: 'rgba(16, 42, 72, 0.74)',
    ...theme.shadow.medium,
  },
  error: {
    fontFamily: theme.typography.body,
    color: '#FCA5A5',
    marginBottom: theme.spacing.sm,
  },
  loginLink: {
    marginTop: theme.spacing.md,
    alignSelf: 'center',
  },
  loginLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.primaryLight,
    fontSize: theme.typography.bodyMd,
  },
});
