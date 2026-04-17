import { Injectable } from '@angular/core';
import { GenericModel } from './_generic-model';

@Injectable({
  providedIn: 'root',
})
export class SensorStatus implements GenericModel {
  id: number = 0;
  state: number = 0;
  deviceID = 0;
  channel: number = 0;
  displayID = 0;
  code = '';
  name = '';
  temperature = 0;
  humidity = 0;
  batteryState = false;
  age: string = '0'; // age in seconds

  get localName(): string {
    const preferences = localStorage.getItem(`sensor_${this.id}_localName`);
    return preferences ? JSON.parse(preferences) : this.name;
  }

  set localName(value: string) {
    localStorage.setItem(`sensor_${this.id}_localName`, JSON.stringify(value));
  }

  get readableAge(): string {
    const ageNr = parseInt(this.age);
    console.log('Age', ageNr);
    
    if (ageNr < 60) {
      return `${ageNr} seconds ago`;
    } else if (ageNr < 3600) {
      const minutes = Math.floor(ageNr / 60);
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (ageNr < 86400) {
      const hours = Math.floor(ageNr / 3600);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(ageNr / 86400);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    }
  }
}
