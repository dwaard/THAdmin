import { Injectable } from '@angular/core';
import { GenericModel } from './_generic-model';

@Injectable({
  providedIn: 'root',
})
export class Config implements GenericModel {
  id: number = 0;
  telnetLogLevel = 0;
  thingSpeakLogLevel = 0;
  version = 0;
  isUpdating?: boolean;
}
