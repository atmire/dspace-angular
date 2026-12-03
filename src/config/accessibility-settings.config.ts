import { Config } from './config.interface';

/**
 * Configuration interface used by the AccessibilitySettingsService
 */
export class AccessibilitySettingsConfig implements Config {
  /**
   * The duration in days after which the accessibility settings cookie expires
   */
  cookieExpirationDuration: number;

  /**
   * When true, enable light/dark color scheme support in the active theme.
   * Defaults to the OS preference when the user has no stored preference;
   * users can override via the header control or Accessibility settings
   * (no preference / light / dark). Off by default so deployers can opt in.
   */
  enablePrefersColorScheme?: boolean;
}
