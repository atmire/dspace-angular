import { AsyncPipe } from '@angular/common';
import {
  Component,
  ElementRef,
  OnInit,
} from '@angular/core';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';

import {
  ColorSchemePreference,
  colorSchemePreferences,
} from '../../accessibility/accessibility-settings.service';
import { ColorSchemeService } from '../../accessibility/color-scheme.service';

@Component({
  selector: 'ds-dark-mode-toggle',
  templateUrl: './dark-mode-toggle.component.html',
  styleUrl: './dark-mode-toggle.component.scss',
  imports: [
    AsyncPipe,
    NgbDropdownModule,
    TranslateModule,
  ],
})
export class DarkModeToggleComponent implements OnInit {

  /**
   * Available preferences including empty ("no preference").
   */
  readonly options: ColorSchemePreference[] = [...colorSchemePreferences];

  preference$: Observable<ColorSchemePreference>;
  isDark$: Observable<boolean>;
  enabled: boolean;

  constructor(
    protected el: ElementRef,
    protected colorSchemeService: ColorSchemeService,
  ) {
  }

  ngOnInit(): void {
    this.enabled = this.colorSchemeService.isFeatureEnabled();
    if (!this.enabled) {
      this.el.nativeElement.parentElement?.classList.add('d-none');
      return;
    }

    this.preference$ = this.colorSchemeService.getPreference$();
    this.isDark$ = this.colorSchemeService.isDark$();
  }

  /**
   * Label key for a preference value.
   */
  optionLabelKey(option: ColorSchemePreference): string {
    if (option === 'light') {
      return 'nav.color-scheme.light';
    }
    if (option === 'dark') {
      return 'nav.color-scheme.dark';
    }
    return 'nav.color-scheme.no-preference';
  }

  /**
   * Persist and apply the selected color scheme preference.
   */
  usePreference(preference: ColorSchemePreference): void {
    this.colorSchemeService.setPreference(preference).pipe(take(1)).subscribe();
  }
}
