import { Component, EventEmitter, Input, OnChanges, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfigService } from '../../../services/config-service';
import { Dialog } from 'primeng/dialog';
import { Button } from 'primeng/button';
import { InputNumber } from 'primeng/inputnumber';
import { Select } from 'primeng/select';
import { Config } from '../../../models/config';

type LogLevelOption = {
    label: string;
    value: number;
    icon: string;
    tone: string;
    hint: string;
};

@Component({
    selector: 'app-global-config',
    imports: [ReactiveFormsModule, Dialog, Button, InputNumber, Select],
    templateUrl: './global-config.html',
    styleUrl: './global-config.css',
})
export class GlobalConfigComponent implements OnInit, OnChanges {
    @Input() visible = false;
    @Output() closed = new EventEmitter<void>();
    
    configService = inject(ConfigService);
    fb = inject(FormBuilder);

    form = this.fb.group({
        telnetLogLevel: this.fb.nonNullable.control(0, [Validators.required]),
        thingSpeakLogLevel: this.fb.nonNullable.control(0, [Validators.required]),
        version: this.fb.nonNullable.control({ value: 0, disabled: true }),
    });

    logLevelOptions: LogLevelOption[] = [
        { label: 'NONE', value: 0, icon: '○', tone: 'tone-none', hint: 'No log output' },
        { label: 'TRACE', value: 5, icon: '⌁', tone: 'tone-trace', hint: 'Very detailed flow' },
        { label: 'DEBUG', value: 10, icon: '<>', tone: 'tone-debug', hint: 'Developer diagnostics' },
        { label: 'INFO', value: 20, icon: 'i', tone: 'tone-info', hint: 'Normal runtime events' },
        { label: 'WARNING', value: 30, icon: '!', tone: 'tone-warning', hint: 'Potential issues' },
        { label: 'ERROR', value: 40, icon: 'x', tone: 'tone-error', hint: 'Operation failures' },
        { label: 'CRITICAL', value: 50, icon: '!!', tone: 'tone-critical', hint: 'System-level failures' },
    ];
    private logLevelByValue = new Map<number, LogLevelOption>(
        this.logLevelOptions.map((option) => [option.value, option])
    );

    isSaving = false;
    errorMessage = '';

    ngOnInit(): void {
        this.configService.getAndChain().subscribe({
            next: (config) => this.loadConfig(config),
        });
    }

    closeDialog(): void {
        this.visible = false;
        this.closed.emit();
    }

    ngOnChanges(): void {
        if (this.visible) {
            this.loadConfig(this.configService.config$());
        }
    }

    private loadConfig(currentConfig: Config): void {
        if (currentConfig) {
            this.form.patchValue({
                telnetLogLevel: currentConfig.telnetLogLevel,
                thingSpeakLogLevel: currentConfig.thingSpeakLogLevel,
                version: currentConfig.version,
            });
        }
    }

    getLogLevelOption(valueOrOption: unknown): LogLevelOption | null {
        if (typeof valueOrOption === 'number') {
            return this.logLevelByValue.get(valueOrOption) ?? null;
        }

        if (valueOrOption && typeof valueOrOption === 'object' && 'value' in valueOrOption) {
            const option = valueOrOption as LogLevelOption;
            return this.logLevelByValue.get(option.value) ?? option;
        }

        return null;
    }

    save(): void {
        if (this.form.invalid || this.isSaving) {
            this.form.markAllAsTouched();
            return;
        }

        this.errorMessage = '';
        this.isSaving = true;

        const currentConfig = this.configService.config$();
        const formValue = this.form.getRawValue();

        const payload = {
            ...currentConfig,
            telnetLogLevel: formValue.telnetLogLevel,
            thingSpeakLogLevel: formValue.thingSpeakLogLevel,
        };

        this.configService.setAndChain(payload).subscribe({
            next: () => {
                this.isSaving = false;
                this.closeDialog();
            },
            error: (error) => {
                this.isSaving = false;
                this.errorMessage = error?.message ?? 'Failed to save config';
            },
        });
    }
}
