import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SensorStatus } from './sensor-status';

describe('SensorStatus', () => {
  let component: SensorStatus;
  let fixture: ComponentFixture<SensorStatus>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SensorStatus]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SensorStatus);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
