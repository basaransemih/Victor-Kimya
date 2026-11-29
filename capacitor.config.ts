import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.victorkimya.app',
  appName: 'Victor Kimya',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com'],
    },
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#0F2942',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0F2942',
    },
  },
};

export default config;
