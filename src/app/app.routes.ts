import { Routes } from '@angular/router';
import { Index } from './components/pages/index/index';
import { Config } from './components/pages/config/config';
export const routes: Routes = [
    {
        path: '',
        component: Index,
    },
    {
        path: 'config',
        component: Config,
    },
];
