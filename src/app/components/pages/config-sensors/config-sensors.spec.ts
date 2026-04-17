import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfigSensors } from './config-sensors';

describe('ConfigSensors', () => {
  let component: ConfigSensors;
  let fixture: ComponentFixture<ConfigSensors>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfigSensors]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConfigSensors);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
