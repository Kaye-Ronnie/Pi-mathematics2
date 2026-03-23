import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ug.ac.pimathematics.app',
  appName: 'Pi-Mathematics CBC Academy',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    allowNavigation: [
      'api.anthropic.com',
      '*.supabase.co',
      'youtube.com',
      '*.youtube.com',
      'vimeo.com',
      '*.vimeo.com',
    ],
  },
  android: {
    buildOptions: {
      keystorePath: 'pi-math-release.keystore',
      keystoreAlias: 'pi-math',
    },
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#0a5c3a',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0d1f17',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    Camera: {
      permissions: ['camera', 'photos'],
    },
  },
};

export default config;
