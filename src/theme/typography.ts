import { Platform } from 'react-native';

export const fonts = {
  heading:
    Platform.select({
      ios: 'AvenirNext-Heavy',
      android: 'sans-serif-condensed',
      default: '"Franklin Gothic Medium", "Arial Narrow", sans-serif',
    }) ?? 'System',
  body:
    Platform.select({
      ios: 'AvenirNext-Medium',
      android: 'sans-serif',
      default: '"Trebuchet MS", sans-serif',
    }) ?? 'System',
  mono:
    Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: '"Courier New", monospace',
    }) ?? 'monospace',
} as const;

export const fontSize = {
  title: 30,
  h1: 24,
  h2: 20,
  bodyLg: 16,
  bodyMd: 14,
  bodySm: 12,
} as const;
