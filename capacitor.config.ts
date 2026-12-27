import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.rupeeraiser.web',
  appName: 'Rupee Riser',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
}

export default config
