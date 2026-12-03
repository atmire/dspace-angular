import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  Inject,
  Injectable,
  OnDestroy,
  PLATFORM_ID,
} from '@angular/core';
import {
  APP_CONFIG,
  AppConfig,
} from '@dspace/config/app-config.interface';
import {
  BehaviorSubject,
  combineLatest,
  Observable,
  of,
  Subscription,
} from 'rxjs';
import {
  distinctUntilChanged,
  map,
  take,
  tap,
} from 'rxjs/operators';

import {
  AccessibilitySettingsService,
  ColorSchemePreference,
} from './accessibility-settings.service';

/**
 * Resolves and applies the active color scheme.
 *
 * When {@link AccessibilitySettingsConfig#enablePrefersColorScheme} is true:
 * - Stored preference `dark` / `light` forces that mode
 * - Empty / no preference follows the OS `prefers-color-scheme`
 *
 * Priority for the stored preference is handled by {@link AccessibilitySettingsService#getAll}
 * (user metadata > cookie > unset → OS default).
 */
@Injectable({
  providedIn: 'root',
})
export class ColorSchemeService implements OnDestroy {

  readonly DS_ENABLE_PREFERS_COLOR_SCHEME_CLASS = 'ds-enable-prefers-color-scheme';
  readonly DS_DARK_CLASS = 'ds-dark';

  /**
   * Current stored / session color scheme preference.
   */
  private readonly preference$ = new BehaviorSubject<ColorSchemePreference>('');

  private applySubscription: Subscription;

  constructor(
    @Inject(DOCUMENT) protected document: Document,
    @Inject(APP_CONFIG) protected appConfig: AppConfig,
    @Inject(PLATFORM_ID) protected platformId: object,
    protected accessibilitySettings: AccessibilitySettingsService,
  ) {
  }

  ngOnDestroy(): void {
    this.applySubscription?.unsubscribe();
  }

  /**
   * Whether the feature is enabled in app config.
   */
  isFeatureEnabled(): boolean {
    return this.appConfig.accessibility?.enablePrefersColorScheme === true;
  }

  /**
   * Add or remove the feature opt-in class and start applying the effective
   * dark/light class on `<html>` from preference + OS media query.
   */
  init(): void {
    const html = this.document.documentElement;
    if (!this.isFeatureEnabled()) {
      html.classList.remove(this.DS_ENABLE_PREFERS_COLOR_SCHEME_CLASS);
      html.classList.remove(this.DS_DARK_CLASS);
      return;
    }

    html.classList.add(this.DS_ENABLE_PREFERS_COLOR_SCHEME_CLASS);

    this.refreshPreference();

    this.applySubscription?.unsubscribe();
    this.applySubscription = this.isDark$().subscribe((isDark) => {
      this.applyDarkClass(isDark);
    });
  }

  /**
   * Re-read the preference from accessibility settings (metadata / cookie).
   */
  refreshPreference(): void {
    if (!this.isFeatureEnabled()) {
      this.preference$.next('');
      return;
    }

    this.accessibilitySettings.get('colorScheme', '').pipe(
      take(1),
      map((value) => this.accessibilitySettings.normalizeColorScheme(value)),
    ).subscribe((preference) => {
      this.preference$.next(preference);
    });
  }

  /**
   * Observable of the current color scheme preference ('' | 'light' | 'dark').
   */
  getPreference$(): Observable<ColorSchemePreference> {
    return this.preference$.asObservable().pipe(distinctUntilChanged());
  }

  /**
   * Observable of whether dark mode is currently effective.
   */
  isDark$(): Observable<boolean> {
    if (!this.isFeatureEnabled()) {
      return of(false);
    }

    return combineLatest([
      this.getPreference$(),
      this.systemPrefersDark$(),
    ]).pipe(
      map(([preference, systemDark]) => {
        if (preference === 'dark') {
          return true;
        }
        if (preference === 'light') {
          return false;
        }
        return systemDark;
      }),
      distinctUntilChanged(),
    );
  }

  /**
   * Set and persist the color scheme preference, applying it immediately.
   * Returns the same save-location observable as {@link AccessibilitySettingsService#set}.
   */
  setPreference(preference: ColorSchemePreference): Observable<'metadata' | 'cookie' | 'failed'> {
    const normalized = this.accessibilitySettings.normalizeColorScheme(preference);
    this.preference$.next(normalized);

    if (!this.isFeatureEnabled()) {
      return of('failed');
    }

    return this.accessibilitySettings.set('colorScheme', normalized).pipe(
      tap(() => this.preference$.next(normalized)),
    );
  }

  /**
   * OS / browser prefers-color-scheme: dark as an observable.
   * Emits false during SSR or when matchMedia is unavailable.
   */
  protected systemPrefersDark$(): Observable<boolean> {
    if (!isPlatformBrowser(this.platformId)) {
      return of(false);
    }

    const view = this.document.defaultView;
    if (!view?.matchMedia) {
      return of(false);
    }

    const mq = view.matchMedia('(prefers-color-scheme: dark)');
    return new Observable<boolean>((subscriber) => {
      const listener = (event: MediaQueryListEvent) => subscriber.next(event.matches);
      mq.addEventListener('change', listener);
      subscriber.next(mq.matches);
      return () => mq.removeEventListener('change', listener);
    }).pipe(
      distinctUntilChanged(),
    );
  }

  /**
   * Toggle `ds-dark` on `<html>` to drive the theme CSS.
   */
  protected applyDarkClass(isDark: boolean): void {
    const html = this.document.documentElement;
    if (isDark) {
      html.classList.add(this.DS_DARK_CLASS);
    } else {
      html.classList.remove(this.DS_DARK_CLASS);
    }
  }
}
