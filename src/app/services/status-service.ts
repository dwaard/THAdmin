import { Injectable } from '@angular/core';
import { GenericCrudService } from './_generic-crud.service';
import { SensorStatus } from '../models/sensor-status';

@Injectable({
    providedIn: 'root',
})
export class StatusService extends GenericCrudService<SensorStatus> {

    /**
     * Constructs the Service by calling the parent `GenericCrudService`
     * constructor with the appropriate parameters.
     */
    constructor() {
        super('', {
            index: true,
            store: false,
            storeMultiple: false,
            update: false,
            updateMultiple: false,
            delete: false
        }, 10); // 10 seconds TTL for sensor status
    }
}
