import { TestBed } from '@angular/core/testing';

import { SensorConfig } from './sensor-config';

describe('SensorConfig', () => {
  let service: SensorConfig;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SensorConfig);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
