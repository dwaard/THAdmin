import { TestBed } from '@angular/core/testing';

import { ConfigSensorService } from './config-sensor-service';

describe('ConfigSensorService', () => {
  let service: ConfigSensorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfigSensorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
