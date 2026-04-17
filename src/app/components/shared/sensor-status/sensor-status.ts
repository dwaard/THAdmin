import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { SensorStatus } from '../../../models/sensor-status';
import { AgoPipe } from '../../../pipes/ago.pipe';
import { OneDecimalPipe } from '../../../pipes/one-decimal.pipe';
import { SensorConfigComponent } from '../sensor-config/sensor-config';

@Component({
  selector: 'app-sensor-status',
  imports: [AgoPipe, OneDecimalPipe, SensorConfigComponent],
  templateUrl: './sensor-status.html',
  styleUrl: './sensor-status.css',
})
export class SensorStatusComponent implements OnChanges {
  readonly defaultStationLabel = 'Kantoor';
  isEditingStationLabel = false;
  isConfigDialogOpen = false;
  stationLabel = this.defaultStationLabel;
  private stationLabelBeforeEdit = this.defaultStationLabel;

  @Input() sensor!: SensorStatus;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['sensor']) {
      this.stationLabel = this.getStoredStationLabel();
      this.isEditingStationLabel = false;
    }
  }

  startStationLabelEdit(): void {
    this.stationLabelBeforeEdit = this.stationLabel;
    this.isEditingStationLabel = true;
  }

  saveStationLabel(value: string): void {
    const normalized = value.trim() || this.defaultStationLabel;
    this.stationLabel = normalized;

    if (this.sensor?.name) {
      localStorage.setItem(this.sensor.name, normalized);
    }
  }

  stopStationLabelEdit(): void {
    this.isEditingStationLabel = false;
  }

  cancelStationLabelEdit(): void {
    this.stationLabel = this.stationLabelBeforeEdit;
    this.isEditingStationLabel = false;
  }

  openConfigDialog(): void {
    this.isConfigDialogOpen = true;
  }

  closeConfigDialog(): void {
    this.isConfigDialogOpen = false;
  }

  private getStoredStationLabel(): string {
    if (!this.sensor?.name) {
      return this.defaultStationLabel;
    }

    const stored = localStorage.getItem(this.sensor.name);
    return stored && stored.trim().length > 0 ? stored : this.defaultStationLabel;
  }
}
