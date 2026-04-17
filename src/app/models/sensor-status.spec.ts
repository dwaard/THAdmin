import { TestBed } from '@angular/core/testing';

import { SensorStatus } from './sensor-status';

describe('SensorStatus', () => {
  let service: SensorStatus;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SensorStatus);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
