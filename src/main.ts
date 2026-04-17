import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { loadRuntimeConfig } from './app/config/runtime-config';

async function bootstrap() {
  await loadRuntimeConfig();
  await bootstrapApplication(App, appConfig);
}

bootstrap().catch((err) => console.error(err));
