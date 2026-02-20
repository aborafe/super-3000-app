import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppScreen } from '@/src/components/layout/app-screen';
import { AppInput } from '@/src/components/ui/app-input';
import { LogoMark } from '@/src/components/ui/logo-mark';
import { MetalButton } from '@/src/components/ui/metal-button';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const isRegisterDisabled = useAuthStore((state) => state.isRegisterDisabled);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const errorMessage = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = email.trim().includes('@') && password.trim().length >= 8;

  async function onSubmit() {
    if (!canSubmit || isSubmitting) {
      return;
    }

    await login({
      email: email.trim().toLowerCase(),
      password,
    });

    const token = useAuthStore.getState().token;
    if (token) {
      router.replace('/(tabs)');
    }
  }

  return (
    <AppScreen scroll keyboardShouldPersistTaps="always">
      <View style={styles.root}>
        <LogoMark />
        <Text style={styles.heading}>{t('login.heading')}</Text>
        <Text style={styles.subheading}>{t('login.subheading')}</Text>
        <View style={styles.form}>
          <AppInput
            label={t('login.identifierLabel')}
            value={email}
            onChangeText={(value) => {
              clearError();
              setEmail(value);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder={t('login.identifierPlaceholder')}
          />
          <AppInput
            label={t('login.passwordLabel')}
            value={password}
            onChangeText={(value) => {
              clearError();
              setPassword(value);
            }}
            secureTextEntry
            placeholder={t('login.passwordPlaceholder')}
          />
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <MetalButton label={t('login.signIn')} onPress={onSubmit} loading={isSubmitting} disabled={!canSubmit} />
          {!isRegisterDisabled ? (
            <Pressable onPress={() => router.push('/auth/register')} style={styles.registerLink}>
              <Text style={styles.registerLabel}>{t('login.noAccount')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <Text style={styles.footer}>{t('login.footer', { year: new Date().getFullYear(), appName: APP_CONFIG.appName })}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  root: {
    marginTop: theme.spacing.xl,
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
  registerLink: {
    marginTop: theme.spacing.md,
    alignSelf: 'center',
  },
  registerLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.primaryLight,
    fontSize: theme.typography.bodyMd,
  },
  footer: {
    marginTop: theme.spacing.xl,
    textAlign: 'center',
    ...theme.text.muted,
    color: '#7E95BB',
  },
});
