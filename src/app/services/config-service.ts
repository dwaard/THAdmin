import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { getDeviceUrl } from '../config/runtime-config';
import {
    catchError,
    Observable,
    tap,
    throwError
} from 'rxjs';
import { Config } from '../models/config';

@Injectable({
    providedIn: 'root',
})
export class ConfigService {

    /**
     * HttpClient is used to make HTTP requests to the backend API. It is injected
     * using Angular's dependency injection system. This allows the service to perform 
     * CRUD operations by sending requests to the appropriate API endpoints.
     */
    protected http = inject(HttpClient);

    /**
     * MessageService is used to display error messages to the user. It is injected using
     * Angular's dependency injection system. Whenever an error occurs during a CRUD 
     * operation, the service can use the MessageService to show a user-friendly error 
     * message in the UI. This helps improve the user experience by providing feedback 
     * on what went wrong and how to fix it.
     */
    protected messageService = inject(MessageService);

    /**
     * Full API URL for the service, used to make all the HTTP requests.
     * The base URL is taken from the environment and the URL prefix is provided by the
     * implementing service through the constructor. For example, if the URL prefix is
     * 'configuration/users', the full API URL will be `environment.deviceURL + 'configuration/users'`.
     * Implementing services MUST provide the URL prefix for their API endpoints. The base URL, 
     * taken from the environment, will be prepended automatically.
     * This URL is ensured to have a trailing slash
     */
    protected apiUrl = getDeviceUrl() + '/config';

    //===========================================================================
    // The following attributes are internal signals to hold state. They are made 
    // protected so extending services can access them for modification if needed. 
    // Components should always use the public readonly versions. These are 
    // provided as getters that follow the convention of ending with a '$' to 
    // indicate that they are reactive.
    //===========================================================================

    /**
     * Signal holding the config.
     */
    protected _config = signal<Config>({} as Config);
    /**
     * Readonly signal for the config.
     */
    public get config$() {
        return this._config.asReadonly();
    }

    /**
     * Loading state signal. This is `true` when the list of items is being loaded
     * from the backend.
     */
    protected _loading = signal(false);
    /**
     * Readonly signal for the loading state. This is `true` when the list of items 
     * is being loaded from the backend.
     */
    public get loading$() {
        return this._loading.asReadonly();
    }

    /**
     * Updating state signal. This is `true` when an item is being stored, updated
     * or deleted.
     */
    protected _updating = signal(false);
    /**
     * Readonly signal for the updating state. This is `true` when an item is being
     * stored, updated or deleted.
     */
    public get updating$() {
        return this._updating.asReadonly();
    }

    /**
     * Error state signal. This contains the error message if an error occurred
     * during the last operation, or `null` if there was no error.
     */
    protected _error = signal<string | null>(null);
    /**
     * Readonly signal for the error state. This contains the error message if an
     * error occurred during the last operation, or `null` if there was no error.
     */
    public get error$() {
        return this._error.asReadonly();
    }

    get(): void {
        this.getAndChain().subscribe();
    }

    set(payload: Config): void {
        this.setAndChain(payload).subscribe();
    }

    getAndChain(): Observable<Config> {
        this._loading.set(true);
        const options = {};
        return this.http.get<Config>(this.apiUrl, options).pipe(
            tap((receivedConfig) => {
                this._config.set(receivedConfig);
                this.handleResponse(null, false);
            }),
            catchError((error) => {
                this.handleResponse(error, false);
                return throwError(() => error);
            })
        );
    }

    setAndChain(payload: Config): Observable<Config> {
        // Prevent multiple simultaneous operations
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }

        const body = { ...payload }; // Create the request body

        this._config.set({ ...this._config(), ...payload, isUpdating: true }); // Optimistically update the config
        this._updating.set(true);

        return this.http.patch<Config>(this.apiUrl, body).pipe(
            tap((receivedItem) => {
                this._config.set(receivedItem); // Update the config with the response from the server
                this.handleResponse(null, true);
            }),
            catchError((error) => {
                this._config.set( // Revert the optimistic update
                    { ...this._config(), isUpdating: false } as Config
                );
                this.handleResponse(error, true);
                return throwError(() => error);
            })
        );
    }

    /**
     * Handle the response of an operation. If an error
     * is provided, it sets the error state to the error message. Otherwise, it clears
     * the error state. In both cases, it sets the updating state to `false` to 
     * indicate that the update operation has finished.
     * Generally, this method can be used as follows:
     * ```typescript
     * this.http.someMethod(some_url).subscribe({
     *       next: () => {
     *         // Handle successful response
     *         this.handleResponse(null, true);
     *       },
     *       error: (error) => {
     *          // Optionally, perform additional error handling specific to this operation, 
     *          // such as reverting optimistic UI updates
     *          this.handleResponse(error, true);
     *       }
     * });
     * ```
     */
    protected handleResponse(error: any = null, onUpdate: boolean = true) {
        let summary = (error ? 'Error' : 'Success') + (environment.production ? '' : ' (development mode)');
        if (error) {
            let detail = environment.production
                ? 'An error occurred while updating the data. Please try again later.' 
                : error.message;
            this.messageService.add({ severity: 'error', summary: summary, detail: detail });
        } else if (onUpdate) {
            this.messageService.add({ severity: 'success', summary: summary, detail: 'Data updated successfully.' });
        }
        this._error.set(error);
        if (onUpdate) {
            this._updating.set(false);
        } else {
            this._loading.set(false);
        }
    }
}
