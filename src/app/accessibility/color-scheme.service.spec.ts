import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@dspace/config/app-config.interface';
import { of } from 'rxjs';

import { AccessibilitySettingsService } from './accessibility-settings.service';
import { ColorSchemeService } from './color-scheme.service';

describe('ColorSchemeService', () => {
  let service: ColorSchemeService;
  let accessibilitySettings: jasmine.SpyObj<AccessibilitySettingsService>;
  let documentMock: Document;
  let html: HTMLElement;

  function createService(enablePrefersColorScheme: boolean): ColorSchemeService {
    TestBed.resetTestingModule();
    accessibilitySettings = jasmine.createSpyObj('AccessibilitySettingsService', [
      'get',
      'set',
      'normalizeColorScheme',
    ]);
    accessibilitySettings.get.and.returnValue(of(''));
    accessibilitySettings.set.and.returnValue(of('cookie'));
    accessibilitySettings.normalizeColorScheme.and.callFake((value: string) => {
      if (value === 'light' || value === 'dark') {
        return value;
      }
      return '';
    });

    html = document.createElement('html');
    documentMock = {
      documentElement: html,
      defaultView: window,
    } as unknown as Document;

    TestBed.configureTestingModule({
      providers: [
        ColorSchemeService,
        { provide: AccessibilitySettingsService, useValue: accessibilitySettings },
        { provide: DOCUMENT, useValue: documentMock },
        {
          provide: APP_CONFIG,
          useValue: { accessibility: { enablePrefersColorScheme, cookieExpirationDuration: 7 } },
        },
      ],
    });

    return TestBed.inject(ColorSchemeService);
  }

  describe('when the feature is disabled', () => {
    beforeEach(() => {
      service = createService(false);
    });

    it('should report the feature as disabled', () => {
      expect(service.isFeatureEnabled()).toBeFalse();
    });

    it('should remove scheme classes on init', () => {
      html.classList.add(service.DS_ENABLE_PREFERS_COLOR_SCHEME_CLASS);
      html.classList.add(service.DS_DARK_CLASS);
      service.init();
      expect(html.classList.contains(service.DS_ENABLE_PREFERS_COLOR_SCHEME_CLASS)).toBeFalse();
      expect(html.classList.contains(service.DS_DARK_CLASS)).toBeFalse();
    });
  });

  describe('when the feature is enabled', () => {
    beforeEach(() => {
      service = createService(true);
    });

    it('should add the enable class on init', () => {
      service.init();
      expect(html.classList.contains(service.DS_ENABLE_PREFERS_COLOR_SCHEME_CLASS)).toBeTrue();
    });

    it('should force dark when preference is dark', (done) => {
      service.init();
      service.setPreference('dark').subscribe(() => {
        expect(html.classList.contains(service.DS_DARK_CLASS)).toBeTrue();
        done();
      });
    });

    it('should force light when preference is light', (done) => {
      service.init();
      html.classList.add(service.DS_DARK_CLASS);
      service.setPreference('light').subscribe(() => {
        expect(html.classList.contains(service.DS_DARK_CLASS)).toBeFalse();
        done();
      });
    });

    it('should persist the preference through accessibility settings', () => {
      service.setPreference('dark').subscribe();
      expect(accessibilitySettings.set).toHaveBeenCalledWith('colorScheme', 'dark');
    });
  });
});
