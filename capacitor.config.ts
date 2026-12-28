import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.rupeeraiser.web',
  appName: 'Rupee Raiser',
  webDir: 'dist',
  loggingBehavior: 'none',
  android: { webContentsDebuggingEnabled: false, allowMixedContent: false },
  server: {
    androidScheme: 'https'
  }
}

export default config
