import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { AppInput } from '@/src/components/ui/app-input';
import { MetalButton } from '@/src/components/ui/metal-button';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { CheckoutRequest } from '@/src/types/order';

interface OrderConfirmSheetProps {
  visible: boolean;
  loading: boolean;
  initialValues: CheckoutRequest;
  onClose: () => void;
  onConfirm: (payload: CheckoutRequest) => void;
}

function normalizeValue(value: string | undefined): string {
  return (value ?? '').trim();
}

export function OrderConfirmSheet({
  visible,
  loading,
  initialValues,
  onClose,
  onConfirm,
}: OrderConfirmSheetProps) {
  const { height } = useWindowDimensions();
  const { t } = useTranslation();
  const hiddenOffset = Math.max(height, 540);
  const translateY = useRef(new Animated.Value(hiddenOffset)).current;
  const isClosingRef = useRef(false);
  const [form, setForm] = useState<CheckoutRequest>({
    name: '',
    phone: '',
    whatsapp: '',
    email: '',
    city: '',
    address: '',
    shippingAddress: '',
    billingAddress: '',
    notes: '',
  });

  useEffect(() => {
    if (!visible) {
      return;
    }

    isClosingRef.current = false;
    setForm({
      name: initialValues.name ?? '',
      phone: initialValues.phone ?? '',
      whatsapp: initialValues.whatsapp ?? '',
      email: initialValues.email ?? '',
      city: initialValues.city ?? '',
      address: initialValues.address ?? '',
      shippingAddress: initialValues.shippingAddress ?? initialValues.address ?? '',
      billingAddress: initialValues.billingAddress ?? initialValues.address ?? '',
      notes: initialValues.notes ?? '',
      billingPaymentMethod: initialValues.billingPaymentMethod ?? 'cash',
    });
    translateY.setValue(hiddenOffset);
    Animated.spring(translateY, {
      toValue: 0,
      damping: 18,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [hiddenOffset, initialValues, translateY, visible]);

  const backdropOpacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, hiddenOffset],
        outputRange: [0.54, 0],
        extrapolate: 'clamp',
      }),
    [hiddenOffset, translateY],
  );

  const closeSheet = () => {
    if (isClosingRef.current) {
      return;
    }

    isClosingRef.current = true;
    Keyboard.dismiss();
    Animated.timing(translateY, {
      toValue: hiddenOffset,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onClose();
      }
      isClosingRef.current = false;
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        gestureState.dy > 8 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderMove: (_, gestureState) => {
        translateY.setValue(Math.max(0, gestureState.dy));
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120 || gestureState.vy > 1.05) {
          closeSheet();
          return;
        }

        Animated.spring(translateY, {
          toValue: 0,
          damping: 20,
          stiffness: 260,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          damping: 20,
          stiffness: 260,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  const canConfirm = useMemo(() => {
    const phone = normalizeValue(form.phone);
    const whatsapp = normalizeValue(form.whatsapp);
    const shippingAddress = normalizeValue(form.shippingAddress || form.address);
    return phone.length >= 6 && whatsapp.length >= 6 && shippingAddress.length >= 5;
  }, [form.address, form.phone, form.shippingAddress, form.whatsapp]);

  const submit = () => {
    if (!canConfirm || loading) {
      return;
    }

    onConfirm({
      name: normalizeValue(form.name) || undefined,
      phone: normalizeValue(form.phone) || undefined,
      whatsapp: normalizeValue(form.whatsapp) || undefined,
      email: normalizeValue(form.email) || undefined,
      city: normalizeValue(form.city) || undefined,
      address: normalizeValue(form.address || form.shippingAddress) || undefined,
      shippingAddress: normalizeValue(form.shippingAddress || form.address) || undefined,
      billingAddress: normalizeValue(form.billingAddress || form.shippingAddress || form.address) || undefined,
      notes: normalizeValue(form.notes) || undefined,
      billingPaymentMethod: normalizeValue(form.billingPaymentMethod) || 'cash',
    });
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={closeSheet} statusBarTranslucent>
      <View style={styles.container}>
        <Pressable style={styles.backdropTouch} onPress={closeSheet}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </Pressable>

        <KeyboardAvoidingView
          style={styles.keyboardWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 16 : 0}>
          <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
            <View style={styles.dragArea} {...panResponder.panHandlers}>
              <View style={styles.dragHandle} />
              <Text style={styles.swipeHint}>{t('checkoutConfirm.swipeHint')}</Text>
            </View>

            <Text style={styles.title}>{t('checkoutConfirm.title')}</Text>
            <Text style={styles.subtitle}>{t('checkoutConfirm.subtitle')}</Text>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <AppInput
                label={t('checkoutConfirm.name')}
                value={form.name}
                onChangeText={(value) => setForm((prev) => ({ ...prev, name: value }))}
                placeholder={t('checkoutConfirm.namePlaceholder')}
              />
              <AppInput
                label={t('checkoutConfirm.phone')}
                value={form.phone}
                onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))}
                placeholder={t('checkoutConfirm.phonePlaceholder')}
                keyboardType="phone-pad"
              />
              <AppInput
                label={t('checkoutConfirm.whatsapp')}
                value={form.whatsapp}
                onChangeText={(value) => setForm((prev) => ({ ...prev, whatsapp: value }))}
                placeholder={t('checkoutConfirm.whatsappPlaceholder')}
                keyboardType="phone-pad"
              />
              <AppInput
                label={t('checkoutConfirm.email')}
                value={form.email}
                onChangeText={(value) => setForm((prev) => ({ ...prev, email: value }))}
                placeholder={t('checkoutConfirm.emailPlaceholder')}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <AppInput
                label={t('checkoutConfirm.city')}
                value={form.city}
                onChangeText={(value) => setForm((prev) => ({ ...prev, city: value }))}
                placeholder={t('checkoutConfirm.cityPlaceholder')}
              />
              <AppInput
                label={t('checkoutConfirm.shippingAddress')}
                value={form.shippingAddress}
                onChangeText={(value) => setForm((prev) => ({ ...prev, shippingAddress: value }))}
                placeholder={t('checkoutConfirm.shippingAddressPlaceholder')}
                multiline
                numberOfLines={3}
              />
              <AppInput
                label={t('checkoutConfirm.billingAddress')}
                value={form.billingAddress}
                onChangeText={(value) => setForm((prev) => ({ ...prev, billingAddress: value }))}
                placeholder={t('checkoutConfirm.billingAddressPlaceholder')}
                multiline
                numberOfLines={3}
              />
              <AppInput
                label={t('checkoutConfirm.notes')}
                value={form.notes}
                onChangeText={(value) => setForm((prev) => ({ ...prev, notes: value }))}
                placeholder={t('checkoutConfirm.notesPlaceholder')}
                multiline
                numberOfLines={3}
              />
            </ScrollView>

            <View style={styles.actionsRow}>
              <MetalButton
                style={styles.secondaryAction}
                variant="ghost"
                label={t('checkoutConfirm.cancel')}
                onPress={closeSheet}
                disabled={loading}
              />
              <MetalButton
                style={styles.primaryAction}
                label={t('checkoutConfirm.confirm')}
                onPress={submit}
                loading={loading}
                disabled={!canConfirm}
              />
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#020916',
  },
  keyboardWrap: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(126, 184, 255, 0.3)',
    backgroundColor: 'rgba(8, 24, 46, 0.98)',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.lg,
    ...theme.shadow.strong,
  },
  dragArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  dragHandle: {
    width: 54,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(194, 222, 255, 0.42)',
  },
  swipeHint: {
    marginTop: 6,
    color: '#93AED4',
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodySm,
  },
  title: {
    ...theme.text.sectionTitle,
    marginTop: theme.spacing.xs,
  },
  subtitle: {
    ...theme.text.muted,
    marginTop: 4,
    marginBottom: theme.spacing.md,
  },
  formScroll: {
    maxHeight: 420,
  },
  formContent: {
    paddingBottom: theme.spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  secondaryAction: {
    flex: 1,
  },
  primaryAction: {
    flex: 1.2,
  },
});

