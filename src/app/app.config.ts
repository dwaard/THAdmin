import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { providePrimeNG } from 'primeng/config';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { routes } from './app.routes';
import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';

const AppTheme = definePreset(Aura, {
    semantic: {
        primary: {
            50:  '#e6f3fb',
            100: '#c2e0f4',
            200: '#95cbec',
            300: '#62b3e3',
            400: '#3a9fd9',
            500: '#1f8fcc',
            600: '#1974a8',
            700: '#145982',
            800: '#0e3f5c',
            900: '#0a2e43',
            950: '#061d2b',
        },
        colorScheme: {
            light: {
                formField: {
                    background: 'rgba(255,255,255,0.08)',
                    borderColor: 'rgba(255,255,255,0.2)',
                    color: '#f4fbff',
                    placeholderColor: '#b8d2e7',
                    focusBorderColor: '{primary.400}',
                    hoverBorderColor: 'rgba(255,255,255,0.35)',
                },
                surface: {
                    0: '#0f2b41',
                    50: '#1a3a52',
                    100: '#2a4a66',
                    200: '#3a5a7a',
                    300: '#4a6a8e',
                    400: '#5a7aa2',
                    500: '#6a8ab6',
                    600: '#7a9aca',
                    700: '#8aaade',
                    800: '#9abae8',
                    900: '#aacaf2',
                    950: '#badadd',
                }
            },
            dark: {
                formField: {
                    background: 'rgba(255,255,255,0.08)',
                    borderColor: 'rgba(255,255,255,0.2)',
                    color: '#f4fbff',
                    placeholderColor: '#b8d2e7',
                    focusBorderColor: '{primary.400}',
                    hoverBorderColor: 'rgba(255,255,255,0.35)',
                },
                surface: {
                    0: '#0f2b41',
                    50: '#1a3a52',
                    100: '#2a4a66',
                    200: '#3a5a7a',
                    300: '#4a6a8e',
                    400: '#5a7aa2',
                    500: '#6a8ab6',
                    600: '#7a9aca',
                    700: '#8aaade',
                    800: '#9abae8',
                    900: '#aacaf2',
                    950: '#badadd',
                }
            }
        }
    }
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    MessageService,
    providePrimeNG({
        theme: {
            preset: AppTheme
        }
    })
  ]
};
