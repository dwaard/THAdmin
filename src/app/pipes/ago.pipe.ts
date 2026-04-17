import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'ago',
  standalone: true,
})
export class AgoPipe implements PipeTransform {
  transform(value: string | number | null | undefined): string {
    const ageSeconds = Number(value);

    if (!Number.isFinite(ageSeconds) || ageSeconds < 0) {
      return 'Unknown';
    }

    const rounded = Math.floor(ageSeconds);

    if (rounded < 60) {
      return `Less than a minute ago`;
    }

    if (rounded < 3600) {
      const minutes = Math.floor(rounded / 60);
      return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
    }

    if (rounded < 86400) {
      const hours = Math.floor(rounded / 3600);
      return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    }

    const days = Math.floor(rounded / 86400);
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }
}
