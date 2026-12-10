import { appConfig } from "./src/config/appConfig";

/**
 * Capacitor Configuration (Ready for Android .apk/.aab & iOS builds)
 * Run `npx cap init` / `npx cap add android` when ready to package native binaries.
 */
const config = {
  appId: "com.easely.shop",
  appName: appConfig.appName,
  webDir: "out",
  server: {
    url: "https://easely-app.vercel.app",
    androidScheme: "https",
    cleartext: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: appConfig.theme.primaryColor,
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: appConfig.theme.surfaceColor,
    },
  },
};

export default config;
