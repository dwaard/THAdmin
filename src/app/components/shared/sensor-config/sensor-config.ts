import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfigSensorService } from '../../../services/config-sensor-service';
import { SensorConfig } from '../../../models/sensor-config';
import { Dialog } from 'primeng/dialog';
import { Button } from 'primeng/button';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';

@Component({
    selector: 'app-sensor-config',
    imports: [ReactiveFormsModule, Dialog, Button, ToggleSwitch, InputNumber, InputText, Select],
    templateUrl: './sensor-config.html',
    styleUrl: './sensor-config.css',
})
export class SensorConfigComponent implements OnChanges {
    @Input({ required: true }) configId!: number;
    @Input() visible = false;
    @Output() closed = new EventEmitter<void>();
    @Output() saved = new EventEmitter<void>();

    isSaving = false;
    errorMessage = '';

    configSensorService = inject(ConfigSensorService);

    item: SensorConfig | undefined;

    private fb = inject(FormBuilder);
    form = this.fb.group({
        deviceIDHex: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/^[0-9a-fA-F]+$/)]),
        code: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(4)]),
        name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(15)]),
        hasHumidity: this.fb.nonNullable.control(false),
        channel: this.fb.nonNullable.control(0),
        correction: this.fb.nonNullable.control(0),
        maxValidDelta: this.fb.nonNullable.control(0),
        maxValidInterval: this.fb.nonNullable.control(0),
    });

    constructor() {
        this.configSensorService.init();
        effect(() => {
            this.item = this.configSensorService.getById(this.configId)();

            if (this.item) {
                this.form.patchValue({
                    ...this.item,
                });
                this.form.get('deviceIDHex')?.setValue(this.item.deviceID.toString(16).toUpperCase().padStart(2, '0'));
                console.log("Form is patched", this.item);
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ((changes['visible'] || changes['configId']) && this.visible) {
            this.loadConfig();
        }
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.visible) this.closeDialog();
    }

    closeDialog(): void {
        this.closed.emit();
    }

    save(): void {
        if (this.form.invalid || this.isSaving) {
            this.form.markAllAsTouched();
            return;
        }

        if (!this.item) {
            this.errorMessage = this.getNotFoundMessage();
            return;
        }

        this.errorMessage = '';
        this.isSaving = true;

        const value = this.form.getRawValue();
        const payload: SensorConfig = {
            ...this.item,
            deviceID: parseInt(value.deviceIDHex, 16),
            name: value.name.trim(),
            code: value.code.trim(),
            hasHumidity: value.hasHumidity,
            channel: Number(value.channel),
            correction: Number(value.correction),
            maxValidDelta: Number(value.maxValidDelta),
            maxValidInterval: Number(value.maxValidInterval),
        };

        this.configSensorService.updateAndChain(payload).subscribe({
            next: () => {
                this.isSaving = false;
                this.saved.emit();
            },
            error: (error) => {
                this.isSaving = false;
                this.errorMessage = error?.message ?? 'Failed to save sensor config';
            },
        });
    }

    private loadConfig(): void {
        this.configSensorService.init();
        this.item = this.configSensorService.getById(this.configId)();
    }


    private getNotFoundMessage(): string {
        return `No sensor config found for id ${this.configId}`;
    }
}
