import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { StatusService } from '../../../services/status-service';
import { SensorStatusComponent } from '../../shared/sensor-status/sensor-status';
import { GlobalConfigComponent } from '../global-config/global-config';

@Component({
  selector: 'app-index',
  imports: [SensorStatusComponent, GlobalConfigComponent],
  templateUrl: './index.html',
  styleUrl: './index.css',
})
export class Index implements OnInit, OnDestroy {
  statusService = inject(StatusService);
  readonly refreshIntervalMs = 10_000;
  private refreshTimer?: ReturnType<typeof setInterval>;
  
  isGlobalConfigDialogOpen = false;

  ngOnInit(): void {
    this.refreshStatusList();
    this.refreshTimer = setInterval(() => {
      this.refreshStatusList();
    }, this.refreshIntervalMs);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }
  }

  private refreshStatusList(): void {
    this.statusService.init(true);
  }

  openGlobalConfigDialog(): void {
    this.isGlobalConfigDialogOpen = true;
  }

  closeGlobalConfigDialog(): void {
    this.isGlobalConfigDialogOpen = false;
  }
}
