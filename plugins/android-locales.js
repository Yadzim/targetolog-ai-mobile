const { withAppBuildGradle } = require("expo/config-plugins");

/* AndroidX and React Native bring their own few words in 80-odd languages; the app speaks three, and the rest is a third
   of a megabyte. expo-localization's `supportedLocales` would drop them too, but it also adds a language picker to the
   phone's settings, which does nothing once a language is chosen in the app (src/i18n keeps that choice). */
const LOCALES = ["uz", "ru", "en"];

module.exports = config =>
  withAppBuildGradle(config, gradle => {
    const block = `android { androidResources { localeFilters += [${LOCALES.map(l => `"${l}"`).join(", ")}] } }`;
    // Prebuild without --clean runs this over a file that already has it.
    if (!gradle.modResults.contents.includes(block)) gradle.modResults.contents += `\n${block}\n`;
    return gradle;
  });
