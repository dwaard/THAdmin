import { Injectable } from '@angular/core';
import { SensorConfig } from '../models/sensor-config';
import { GenericCrudService } from './_generic-crud.service';

@Injectable({
  providedIn: 'root',
})
export class ConfigSensorService extends GenericCrudService<SensorConfig> {

    /**
     * Constructs the Service by calling the parent `GenericCrudService`
     * constructor with the appropriate parameters.
     */
    constructor() {
        super('/config/sensors', {
            index: true,
            store: false,
            storeMultiple: false,
            update: true,
            updateMultiple: false,
            delete: false
        });
    }
  
}
