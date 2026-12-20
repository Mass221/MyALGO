import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.myalgo.app',
  appName: 'MyALGO',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
