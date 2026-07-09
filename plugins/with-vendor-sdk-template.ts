/**
 * TEMPLATE config plugin for integrating a closed vendor native SDK
 * (eKYC, SmartOTP, digital signature) under CNG. NOT registered in
 * app.config.ts — copy, rename (e.g. with-vnpt-ekyc.ts) and adapt.
 *
 * Every mutation a vendor integration guide asks you to do by hand in
 * android/ or ios/ has a config-plugin counterpart demonstrated below.
 * Docs: https://docs.expo.dev/config-plugins/plugins-and-mods/
 * Companion walkthrough: docs/native-integration-guide.md
 */
import {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withInfoPlist,
  withProjectBuildGradle,
  type ConfigPlugin,
  AndroidConfig,
} from 'expo/config-plugins';
import * as fs from 'node:fs';
import * as path from 'node:path';

interface VendorSdkOptions {
  /** Folder under <repo>/vendor/ holding the .aar / .xcframework binaries. */
  vendorDirName: string;
  /** Extra Android permissions the SDK demands (e.g. CAMERA for eKYC). */
  androidPermissions?: string[];
  /** Info.plist usage strings the SDK demands. */
  iosUsageDescriptions?: Record<string, string>;
}

/** 1) Android: register a flatDir repo so gradle can see local .aar files. */
const withVendorAarRepository: ConfigPlugin<VendorSdkOptions> = (config, { vendorDirName }) =>
  withProjectBuildGradle(config, (gradleConfig) => {
    const flatDir = `
    allprojects {
      repositories {
        flatDir { dirs "${'$'}{rootDir}/../vendor/${vendorDirName}" }
      }
    }
  `;
    if (!gradleConfig.modResults.contents.includes(vendorDirName)) {
      gradleConfig.modResults.contents += `\n${flatDir}\n`;
    }
    return gradleConfig;
  });

/** 2) Android: add the SDK dependency + any proguard keep rules. */
const withVendorAndroidDependency: ConfigPlugin<VendorSdkOptions> = (config, { vendorDirName }) =>
  withAppBuildGradle(config, (gradleConfig) => {
    const dependency = `
    dependencies {
      implementation(name: "${vendorDirName}-sdk", ext: "aar")
    }
  `;
    if (!gradleConfig.modResults.contents.includes(`${vendorDirName}-sdk`)) {
      gradleConfig.modResults.contents += `\n${dependency}\n`;
    }
    return gradleConfig;
  });

/** 3) Android: permissions in the manifest. */
const withVendorAndroidPermissions: ConfigPlugin<VendorSdkOptions> = (
  config,
  { androidPermissions = [] },
) =>
  withAndroidManifest(config, (manifestConfig) => {
    for (const permission of androidPermissions) {
      AndroidConfig.Permissions.addPermission(manifestConfig.modResults, permission);
    }
    return manifestConfig;
  });

/** 4) iOS: usage-description strings in Info.plist. */
const withVendorInfoPlist: ConfigPlugin<VendorSdkOptions> = (
  config,
  { iosUsageDescriptions = {} },
) =>
  withInfoPlist(config, (plistConfig) => {
    for (const [key, value] of Object.entries(iosUsageDescriptions)) {
      plistConfig.modResults[key] = value;
    }
    return plistConfig;
  });

/**
 * 5) iOS: copy .xcframework into the generated project. withDangerousMod is
 * the escape hatch for steps with no dedicated mod — keep them idempotent.
 * (Embedding into the Xcode project itself is usually done via the local
 * Expo Module's podspec `vendored_frameworks` — see the guide.)
 */
const withVendorXcframework: ConfigPlugin<VendorSdkOptions> = (config, { vendorDirName }) =>
  withDangerousMod(config, [
    'ios',
    (dangerousConfig) => {
      const source = path.join(
        dangerousConfig.modRequest.projectRoot,
        'vendor',
        vendorDirName,
        `${vendorDirName}.xcframework`,
      );
      const destination = path.join(
        dangerousConfig.modRequest.platformProjectRoot,
        'Vendor',
        `${vendorDirName}.xcframework`,
      );
      if (fs.existsSync(source) && !fs.existsSync(destination)) {
        fs.mkdirSync(path.dirname(destination), { recursive: true });
        fs.cpSync(source, destination, { recursive: true });
      }
      return dangerousConfig;
    },
  ]);

/** Composed plugin — the shape app.config.ts would consume. */
const withVendorSdk: ConfigPlugin<VendorSdkOptions> = (config, options) => {
  config = withVendorAarRepository(config, options);
  config = withVendorAndroidDependency(config, options);
  config = withVendorAndroidPermissions(config, options);
  config = withVendorInfoPlist(config, options);
  config = withVendorXcframework(config, options);
  return config;
};

export default withVendorSdk;
