import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: 'app.pixelverse.arcade',
  appName: 'PixelVerse',
  webDir: 'public',
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: serverUrl.startsWith('http://'),
        },
      }
    : {}),
  android: {
    backgroundColor: '#07080F',
    allowMixedContent: false,
  },
  ios: {
    backgroundColor: '#07080F',
    contentInset: 'automatic',
  },
};

export default config;
