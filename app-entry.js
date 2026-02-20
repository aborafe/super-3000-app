import '@expo/metro-runtime';

if (__DEV__) {
  try {
    const React = require('react');
    const KeepAwake = require('expo-keep-awake');
    const { useEffect, useId } = React;

    KeepAwake.useKeepAwake = function safeUseKeepAwake(tag, options) {
      const defaultTag = useId();
      const tagOrDefault = tag ?? defaultTag;

      useEffect(() => {
        let isMounted = true;

        KeepAwake.activateKeepAwakeAsync(tagOrDefault)
          .then(() => {
            if (isMounted && KeepAwake.addListener && options?.listener) {
              try {
                KeepAwake.addListener(tagOrDefault, options.listener);
              } catch {
                // Listener support is optional across runtimes.
              }
            }
          })
          .catch(() => {
            // Avoid crashing startup if keep-awake cannot be activated in dev runtime.
          });

        return () => {
          isMounted = false;
          KeepAwake.deactivateKeepAwake(tagOrDefault).catch(() => {
            // Ignore deactivation failures.
          });
        };
      }, [tagOrDefault]);
    };
  } catch {
    // If patching fails, continue with default runtime behavior.
  }
}

import 'expo-router/entry';
