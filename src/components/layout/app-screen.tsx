import { ReactElement, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControlProps,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GradientBackground } from '@/src/components/layout/gradient-background';
import { theme } from '@/src/constants/theme';

interface AppScreenProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
}

export function AppScreen({
  children,
  style,
  contentContainerStyle,
  scroll = false,
  refreshControl,
  keyboardShouldPersistTaps = 'handled',
}: AppScreenProps) {
  const keyboardBehavior = Platform.select<'padding' | 'height' | undefined>({
    ios: 'padding',
    android: 'padding',
    default: undefined,
  });
  const keyboardVerticalOffset = Platform.select({
    ios: 0,
    android: 16,
    default: 0,
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <GradientBackground />
      {scroll ? (
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={keyboardBehavior}
          keyboardVerticalOffset={keyboardVerticalOffset}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
            refreshControl={refreshControl}
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}>
            <View style={[styles.scrollInner, style]}>{children}</View>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[styles.content, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 220,
  },
  scrollInner: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
});
