import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GlobalConfigComponent } from './global-config';

describe('GlobalConfigComponent', () => {
  let component: GlobalConfigComponent;
  let fixture: ComponentFixture<GlobalConfigComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobalConfigComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
