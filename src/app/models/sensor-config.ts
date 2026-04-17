import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SensorConfig {
  id = 0;
  deviceID = 0;
  displayID = 0;
  code = '';
  name = '';
  hasHumidity = false;
  channel = 0;
  correction = 0;
  maxValidDelta = 0;
  maxValidInterval = 0;
}
