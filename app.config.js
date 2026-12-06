/* eslint-disable security/detect-non-literal-fs-filename -- Build-time config paths are supplied by the developer, never by app users. */
const fs = require('node:fs');
module.exports = ({ config }) => {
  const androidFile = process.env.FIREBASE_ANDROID_CONFIG_PATH;
  const iosFile = process.env.FIREBASE_IOS_CONFIG_PATH;
  const hasAndroid = !!androidFile && fs.existsSync(androidFile);
  const hasIos = !!iosFile && fs.existsSync(iosFile);
  if (androidFile && !hasAndroid) throw new Error('FIREBASE_ANDROID_CONFIG_PATH does not exist.');
  if (iosFile && !hasIos) throw new Error('FIREBASE_IOS_CONFIG_PATH does not exist.');
  return {
    ...config,
    android: { ...config.android, ...(hasAndroid ? { googleServicesFile: androidFile } : {}) },
    ios: { ...config.ios, ...(hasIos ? { googleServicesFile: iosFile } : {}) },
    plugins: [
      ...(config.plugins ?? []),
      ...(hasAndroid || hasIos ? ['@react-native-firebase/app', '@react-native-firebase/auth', 'react-native-nitro-google-signin'] : []),
    ],
  };
};
