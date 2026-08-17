/**
 * Sets the Android launcher label (strings.xml `app_name`) independently of
 * `expo.name`. Needed because `expo.name` must stay constant across
 * environments — prebuild derives the native project/scheme name from it and
 * fastlane hardcodes that scheme — while side-by-side dev/staging/prod
 * installs still need distinguishable labels.
 */
import { AndroidConfig, withStringsXml, type ConfigPlugin } from 'expo/config-plugins';

const withAndroidAppLabel: ConfigPlugin<{ label: string }> = (config, { label }) =>
  withStringsXml(config, (stringsConfig) => {
    stringsConfig.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: 'app_name' }, _: label }],
      stringsConfig.modResults,
    );
    return stringsConfig;
  });

export default withAndroidAppLabel;
