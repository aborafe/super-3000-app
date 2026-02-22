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
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const errorMessage = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedWhatsapp = whatsapp.trim();

  const validationMessage = useMemo(() => {
    if (name.trim().length < 3) {
      return t('register.validationName');
    }
    if (!normalizedEmail.includes('@') || normalizedEmail.length < 5) {
      return t('register.validationEmail');
    }
    if (phone.trim().length < 8) {
      return t('register.validationPhone');
    }
    if (city.trim().length < 2) {
      return t('register.validationCity');
    }
    if (address.trim().length < 8) {
      return t('register.validationAddress');
    }
    if (password.trim().length < 8) {
      return t('register.validationPassword');
    }
    if (passwordConfirmation !== password) {
      return t('register.validationPasswordMatch');
    }
    return null;
  }, [address, city, name, normalizedEmail, password, passwordConfirmation, phone, t]);

  const canSubmit = !validationMessage;

  async function onSubmit() {
    setAttemptedSubmit(true);
    if (!canSubmit || isSubmitting) {
      return;
    }

    const isRegistered = await register({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      whatsapp: normalizedWhatsapp || phone.trim(),
      city: city.trim(),
      address: address.trim(),
      password,
      password_confirmation: passwordConfirmation,
    });

    if (isRegistered) {
      router.replace('/auth/login');
    }
  }

  return (
    <AppScreen scroll keyboardShouldPersistTaps="always">
      <View style={styles.root}>
        <LogoMark />
        <Text style={styles.heading}>{t('register.heading')}</Text>
        <Text style={styles.subheading}>{t('register.subheading')}</Text>
        <Text style={styles.requiredHint}>{t('register.requiredHint')}</Text>

        <View style={styles.form}>
          <Text style={styles.sectionTitle}>{t('register.sectionIdentity')}</Text>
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
          <Text style={styles.fieldHint}>{t('register.whatsappHint')}</Text>

          <Text style={styles.sectionTitle}>{t('register.sectionLocation')}</Text>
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
            label={t('register.address')}
            value={address}
            onChangeText={(value) => {
              clearError();
              setAddress(value);
            }}
            placeholder={t('register.addressPlaceholder')}
            multiline
          />

          <Text style={styles.sectionTitle}>{t('register.sectionSecurity')}</Text>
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
          <AppInput
            label={t('register.passwordConfirm')}
            value={passwordConfirmation}
            onChangeText={(value) => {
              clearError();
              setPasswordConfirmation(value);
            }}
            secureTextEntry
            placeholder={t('register.passwordConfirmPlaceholder')}
          />

          {attemptedSubmit && validationMessage && !errorMessage ? <Text style={styles.error}>{validationMessage}</Text> : null}
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <Text style={styles.submitHint}>{t('register.submitHint')}</Text>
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
    marginBottom: theme.spacing.sm,
    lineHeight: 20,
  },
  requiredHint: {
    ...theme.text.muted,
    marginBottom: theme.spacing.lg,
    color: '#9EC2EF',
  },
  form: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    backgroundColor: 'rgba(16, 42, 72, 0.74)',
    ...theme.shadow.medium,
  },
  sectionTitle: {
    fontFamily: theme.typography.heading,
    color: '#D9E8FF',
    fontSize: theme.typography.bodyMd,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.xs,
    letterSpacing: 0.3,
  },
  fieldHint: {
    ...theme.text.muted,
    color: '#8FB3DF',
    marginTop: -theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  error: {
    fontFamily: theme.typography.body,
    color: '#FCA5A5',
    marginBottom: theme.spacing.sm,
  },
  submitHint: {
    ...theme.text.muted,
    color: '#8FB3DF',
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
