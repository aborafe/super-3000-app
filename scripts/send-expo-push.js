#!/usr/bin/env node
'use strict';

function readArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return undefined;
  }

  const value = process.argv[index + 1];
  if (!value || value.startsWith('--')) {
    return undefined;
  }

  return value;
}

function printUsage() {
  console.log('Usage: npm run push:test -- --to ExponentPushToken[...] [--title "..."] [--body "..."] [--route "/order/1"] [--order-id "1"]');
}

async function main() {
  const to = readArg('--to') || process.env.EXPO_PUSH_TOKEN;
  const title = readArg('--title') || process.env.EXPO_PUSH_TITLE || 'Super 3000 Trade';
  const body = readArg('--body') || process.env.EXPO_PUSH_BODY || 'Test push notification';
  const route = readArg('--route') || process.env.EXPO_PUSH_ROUTE || '/(tabs)/orders';
  const orderId = readArg('--order-id') || process.env.EXPO_PUSH_ORDER_ID;
  const accessToken = readArg('--access-token') || process.env.EXPO_ACCESS_TOKEN;

  if (!to) {
    console.error('Missing Expo push token. Pass --to or EXPO_PUSH_TOKEN.');
    printUsage();
    process.exit(1);
  }

  const payload = {
    to,
    title,
    body,
    sound: 'default',
    data: {
      route,
      ...(orderId ? { order_id: orderId } : {}),
    },
  };

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const responseBody = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('Expo Push API request failed.');
    console.error(JSON.stringify(responseBody, null, 2));
    process.exit(1);
  }

  console.log('Expo Push API response:');
  console.log(JSON.stringify(responseBody, null, 2));
}

main().catch((error) => {
  console.error('Failed to send push notification.');
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
