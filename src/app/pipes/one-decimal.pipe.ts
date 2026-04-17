import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'roundone',
  standalone: true,
})
export class OneDecimalPipe implements PipeTransform {
  transform(value: number | string | null | undefined): string {
    const parsed = Number(value);

    if (!Number.isFinite(parsed)) {
      return '0.0';
    }

    return parsed.toFixed(1);
  }
}