import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';

import { ColorSchemeService } from '../../accessibility/color-scheme.service';
import { DarkModeToggleComponent } from './dark-mode-toggle.component';

describe('DarkModeToggleComponent', () => {
  let component: DarkModeToggleComponent;
  let fixture: ComponentFixture<DarkModeToggleComponent>;
  let colorSchemeService: jasmine.SpyObj<ColorSchemeService>;

  beforeEach(async () => {
    colorSchemeService = jasmine.createSpyObj('ColorSchemeService', [
      'isFeatureEnabled',
      'getPreference$',
      'isDark$',
      'setPreference',
    ]);
    colorSchemeService.isFeatureEnabled.and.returnValue(true);
    colorSchemeService.getPreference$.and.returnValue(of(''));
    colorSchemeService.isDark$.and.returnValue(of(false));
    colorSchemeService.setPreference.and.returnValue(of('cookie'));

    await TestBed.configureTestingModule({
      imports: [
        DarkModeToggleComponent,
        TranslateModule.forRoot(),
      ],
      providers: [
        { provide: ColorSchemeService, useValue: colorSchemeService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DarkModeToggleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should apply the selected preference', () => {
    component.usePreference('dark');
    expect(colorSchemeService.setPreference).toHaveBeenCalledWith('dark');
  });
});
