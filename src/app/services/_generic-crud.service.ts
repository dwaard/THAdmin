import { environment } from '../../environments/environment';
import { computed, inject, Signal, signal } from '@angular/core';
import { GenericModel } from '../models/_generic-model';
import { HttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { getDeviceUrl } from '../config/runtime-config';
import {
    catchError,
    Observable,
    of,
    tap,
    throwError
} from 'rxjs';

/**
 * This abstract service implements the recommended Angular 16+ pattern for combining 
 * HTTP (RxJS) with Signals.
 *
 * Core idea:
 * - RxJS is used for asynchronous operations such as HTTP requests.
 * - Signals are used to hold and expose application state to the UI.
 *
 * How it works:
 * 1. The service performs HTTP calls using HttpClient (which returns Observables).
 * 2. When HTTP results arrive, the service updates internal signals (e.g. list, 
 *    loading, error).
 * 3. Components read these signals synchronously and reactively.
 * 4. Any signal update automatically triggers UI updates in all consuming components.
 *
 * Responsibilities:
 * - Acts as the single source of truth for \<T\>-items state.
 * - Converts async backend data into synchronous, reactive UI state.
 * - Ensures multiple components stay in sync without direct communication.
 *
 * Benefits:
 * - Subscriptions in components are optional. Use the ...AndChain() methods if 
 *   you need to chain other actions.
 * - Clear separation between async logic (RxJS) and UI state (Signals).
 * - Simple, predictable change propagation.
 * - Scales well from small to medium-sized applications.
 *
 * This pattern is ideal for shared UI state backed by HTTP APIs, while still allowing 
 * RxJS to be used where streams and async flows are required.
 * 
 * This class implements generic CRUD operations for items of type T. Each item 
 * is expected to extend the `GenericModel` interface. This ensures that each item 
 * has at least the `id` and optional `isUpdating` property.
 * 
 * Implementing services MUST provide the URL prefix for their API endpoints. The
 * base URL, taken from the environment, will be prepended automatically.
 * 
 * Implementing services can also optionally specify which CRUD operations are 
 * allowed for this service by passing an `allowedTo` object to the constructor. 
 * By default, all operations are allowed. If an operation is not allowed, the 
 * corresponding method will throw an error when called. This can be used to create 
 * read-only services (e.g. for recent messages) or services that only allow certain 
 * operations. It is also possible to specify a permission string instead of a 
 * boolean for each operation. In this case, the method will check if the user 
 * has the required permission before allowing the operation. If the user does not 
 * have the required permission, an error will be thrown. This provides a flexible 
 * way to control access to CRUD operations based on user permissions.
 * 
 * When implementing classes extend this service, they can use the `waitUntilReady` 
 * method to ensure that their CRUD operations are executed only when no other 
 * loading or updating operations are in progress. This prevents race conditions.
 * @see waitUntilReady
 * 
 * @template T Type of the items managed by this service. Must extend `GenericModel`.
 */
export abstract class GenericCrudService<T extends GenericModel> {

    /*
     * Default TTL for the recent messages list, after which it will be considered 
     * expired and will be reloaded from the server on the next request. This is
     * used as a default value for the `ttl_ms` property, but it can be overridden 
     * by passing a different value to the constructor of the implementing service. 
     * 
     * If `ttl_ms` is set to a negative value, the list will never expire and will 
     * not be reloaded from the server after the initial load.
     * 
     * If `ttl_ms` is set to zero, the list will be considered expired immediately after
     * loading, and will be reloaded from the server on every request. This is not 
     * recommended as it can cause excessive server load and slow down the UI, but 
     * it can be useful for testing purposes.
     */
    public static readonly DEFAULT_TTL_MS = 15 * 60 * 1000;

    // Timestamp (in milliseconds) of when the items list expires. After this time, 
    // the list will be reloaded from the server on the next request. 
    private expiry: number = 0;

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
     * Flag to indicate whether the items have been loaded at least once. This is used in 
     * the `index()` method to determine whether to reload the items from the server based 
     * on the TTL. If the items have never been loaded, they will be loaded regardless of 
     * the TTL. Once the items have been loaded at least once, the TTL will be used to 
     * determine when to reload them from the server. This ensures that the service always 
     * provides data, while also avoiding unnecessary 
     * server requests when the data is still valid.
     */
    protected loaded: boolean = false;

    /**
     * Full API URL for the service, used to make all the HTTP requests.
     * The base URL is taken from the environment and the URL prefix is provided by the
     * implementing service through the constructor. For example, if the URL prefix is
     * 'configuration/users', the full API URL will be `environment.deviceURL + 'configuration/users'`.
     * Implementing services MUST provide the URL prefix for their API endpoints. The base URL, 
     * taken from the environment, will be prepended automatically.
     * This URL is ensured to have a trailing slash
     */
    protected apiUrl = '/';

    protected allowedTo = {
        index: true,
        store: true,
        storeMultiple: true,
        update: true,
        updateMultiple: true,
        delete: true
    };

    //===========================================================================
    // The following attributes are internal signals to hold state. They are made 
    // protected so extending services can access them for modification if needed. 
    // Components should always use the public readonly versions. These are 
    // provided as getters that follow the convention of ending with a '$' to 
    // indicate that they are reactive.
    //===========================================================================

    /**
     * Signal holding the list of items.
     */
    protected _list = signal<T[]>([]);
    /**
     * Readonly signal for the list of items.
     */
    public get list$() {
        return this._list.asReadonly();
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

    //===========================================================================
    // Initialization and utility methods
    //===========================================================================

    /**
     * Constructor. IMPORTANT: Each implementing service MUST pass the URL prefix
     * for its API endpoints. The base URL, taken from the environment, will be 
     * prepended automatically.
     * 
     * Implementing classes can also optionally pass an allowedTo object to specify 
     * which CRUD operations are allowed for this service. By default, all operations 
     * are allowed. If an operation is not allowed, the corresponding method will 
     * throw an error when called. This can be used to create read-only services 
     * (e.g. for recent messages) or services that only allow certain operations.
     * It is also possible to specify a permission string instead of a boolean for 
     * each operation. In this case, the method will check if the user has the 
     * required permission before allowing the operation. If the user does not have 
     * the required permission, an error will be thrown. This provides a flexible way 
     * to control access to CRUD operations based on user permissions.
     * 
     * @param urlPrefix 
     * @param ttl_ms Optional TTL for the items list, after which it will be 
     *  considered expired and reloaded from the server on the next request. If not 
     *  provided, the default TTL_MS will be used.
     * @param allowedTo Optional object to specify which CRUD operations are allowed for
     *  this service. By default, all operations are allowed. It is sufficient to only
     *  pass the operations that not supposed to be `true`, e.g. `{ update: false, delete: 
     *  false }` to create a service that only allows index and store operations. It is 
     *  also possible to specify a permission string instead of a boolean for each 
     *  operation, e.g. `{ update: 'edit-items', delete: 'delete-items' }`. In this case, 
     *  the method will check if the user has the required permission before allowing the 
     *  operation.
     */
    constructor(
        urlPrefix: string,
        allowedTo = {},
        protected ttl_ms = GenericCrudService.DEFAULT_TTL_MS,
    ) {
        // Ensure the slash is added to the URL prefix
        if (!urlPrefix.startsWith('/')) {
            urlPrefix = '/' + urlPrefix;
        }
        if (urlPrefix.endsWith('/')) {
            urlPrefix = urlPrefix.slice(0, -1);
        }
        this.apiUrl = getDeviceUrl() + urlPrefix;
        this.allowedTo = { ...this.allowedTo, ...allowedTo };
    }

    /**
     * Helper to determine if the items list needs to be loaded from the server. 
     */
    protected get requiresLoading() {
        return !this.loaded || this.ttl_ms < 0 || Date.now() >= this.expiry
    }

    /**
     * Initialize the service. It causes the items to be loaded if not already 
     * ready. This is mostly used only by the `StoreService` to initialize all 
     * the services it holds, but it can be called from components as well if 
     * needed to force reloading of the items.
     * 
     * @param force Whether to force reloading of the items
     */
    init(force = false): void {
        if (!this._loading() && this.requiresLoading || force) {
            // Wait until the current loading operation is finished before forcing 
            // the reload, to avoid race conditions and ensure the state is 
            // consistent.
            const checkLoading = () => {
                if (!this._loading()) {
                    this._loading.set(false);
                    this.loaded = false;
                    this.index();
                } else {
                    setTimeout(checkLoading, 100); // Check again after 100ms
                }
            };
            checkLoading();
        }
    }

    //===========================================================================
    // Conventient computed signals
    //===========================================================================

    /**
     * Returns a computed Signal which derives a reactive value from the topics
     * belonging to the given category.
     * 
     * This means that whenever the underlying list of items changes, the computed
     * Signal will automatically update, and any UI components depending on it.
     * 
     * @param id The ID of the item to search for
     * @returns A computed Signal containing the value of the first element in the 
     *  list where the id matches the specified id, and `undefined` otherwise.
     */
    getById(id: number): Signal<T | undefined> {
        return computed(() => this._list().find(i => i.id === id));
    }

    /**
     * Returns a computed Signal which derives a reactive value from the items 
     * with the given IDs.
     * 
     * This means that whenever the underlying list of items changes, the computed
     * Signal will automatically update, and any UI components depending on it.
     * 
     * @param ids an array of IDs of the items to search for
     * @returns A computed Signal containing the values of the elements in the 
     *  list where the id matches one of the specified ids, and `undefined` if no 
     *  matches are found.
     */
    getMultipleById(ids: number[]): Signal<T[] | undefined> {
        return computed(() => this._list().filter(i => ids.includes(i.id)));
    }

    //===========================================================================
    // CRUD Methods
    //===========================================================================

    /**
     * Load the list of items from the backend. 
     * 
     * If the list is currently loading or still valid (not expired), this method 
     * will do nothing. Otherwise, it will set the loading state to `true`, make 
     * an HTTP GET request to the API, and update the list, error and loading 
     * states based on the response.
     */
    index(): void {
        this.indexAndChain().subscribe();
    }

    /**
     * Store a new item. 
     * 
     * Before storing, the the item will be optimistically appended to the list. 
     * The item will be visible immediately in the UI. To enable the UI to reflect 
     * the updating state, the 'isUpdating' property will be set to `true`.
     * 
     * @param payload item data
     */
    store(payload: T): void {
        this.waitUntilReady(() => {
            this.storeAndChain(payload).subscribe();
        });
    }

    /**
     * Store multiple new items at once.
     * 
     * Before storing, the items will be optimistically appended to the list. The 
     * items will be visible immediately in the UI. To enable the UI to reflect 
     * the updating state, the 'isUpdating' property will be set to `true` for 
     * each item.
     */
    storeMultiple(payload: T[]): void {
        this.waitUntilReady(() => {
            this.storeMultipleAndChain(payload).subscribe();
        });
    }

    /**
     * Update an existing item.
     * 
     * Before updating, the 'isUpdating' property will be set to `true` to enable
     * the UI to reflect the updating state.
     * 
     * @param payload item data
     */
    update(payload: T): void {
        this.waitUntilReady(() => {
            this.updateAndChain(payload).subscribe();
        });
    }

    /**
     * Update multiple items at once.
     * 
     * Before updating, the 'isUpdating' property of each item will NOT be set to
     * the value of `willUpdateUI` to enable the UI to reflect the updating state.
     * 
     * @param payload array of items to update
     * @param willUpdateUI whether the UI will be updated optimistically
     */
    updateMultiple(payload: T[], willUpdateUI = false): void {
        this.waitUntilReady(() => {
            this.updateMultipleAndChain(payload, willUpdateUI).subscribe();
        });
    }

    /**
     * Delete an item.
     * 
     * Before deleting, the 'isUpdating' property will be set to `true` to enable
     * the UI to reflect the updating state.
     * 
     * @param payload The item to delete
     */
    delete(payload: T): void {
        this.waitUntilReady(() => {
            this.deleteAndChain(payload).subscribe();
        });
    }

    /**
     * Delete multiple items at once.
     * 
     * Before deleting, the 'isUpdating' property will be set to `true` to enable
     * the UI to reflect the updating state.
     * 
     * @param payload The item to delete
     */
    deleteMultiple(payload: T[]): void {
        this.waitUntilReady(() => {
            this.deleteMultipleAndChain(payload).subscribe();
        });
    }

    //===========================================================================
    // Chainable CRUD Methods
    //===========================================================================

    /**
     * Load the list of items from the backend and returns an Observable to chain 
     * dependent actions. 
     * 
     * If the list is currently loading or still valid (not expired), this method 
     * will return an Observable that emits the existing list. Otherwise, it will 
     * set the loading state to `true`, make an HTTP GET request to the API, and 
     * update the list, error and loading states based on the response.
     * 
     * @returns Observable<T> - Emits the fetched items on success, or an error on failure.
     */
    indexAndChain(): Observable<T[]> {
        if (!this.allowedTo.index) {
            return throwError(() => new Error('Index operation is not allowed for this service'));
        }
        // if this.ttl_ms is negative, the list never expires and will not be 
        // reloaded from the server
        if (this._loading() || !this.requiresLoading) {
            return of(this._list()); // Data is loading or still valid, no need to reload
        }
        this._loading.set(true);
        const options = {};
        return this.http.get<T[]>(this.apiUrl, options).pipe(
            tap((receivedItems) => {
                this._list.set(receivedItems);
                this.handleReadResponse();
            }),
            catchError((error) => {
                this.handleReadResponse(error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Stores an item and returns an Observable to chain dependent actions.
     * 
     * Before storing, the item will be optimistically appended to the list. The 
     * item will be visible immediately in the UI. To enable the UI to reflect 
     * the updating state, the 'isUpdating' property will be set to `true`.
     *
     * @param payload Item data to store.
     * @returns Observable<T> - Emits the saved item on success, or an error on failure.
     */
    storeAndChain(payload: T): Observable<T> {
        if (!this.allowedTo.store) {
            return throwError(() => new Error('Store operation is not allowed for this service'));
        }
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }

        const body = { ...payload }; // Create the request body
        
        payload.id = Date.now(); // Temporary ID for optimistic updates
        this.performOptimisticUpdate(payload, true);
        this._updating.set(true);

        return this.http.post<T>(this.apiUrl, body).pipe(
            tap((receivedItem) => {
                this._list.set( // Replace the temporary item with the item returned from the server
                    this._list().map(t => (t.id === payload.id ? receivedItem : t))
                );
                this.handleUpdateResponse();
            }),
            catchError((error) => {
                this._list.set( // Revert the optimistic update by removing the item from the list
                    this._list().filter(t => t.id !== payload.id)
                );
                this.handleUpdateResponse(error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Stores multiple items at once and returns an Observable to chain dependent 
     * actions.
     * 
     * Before storing, the items will be optimistically appended to the list. The 
     * items will be visible immediately in the UI. To enable the UI to reflect 
     * the updating state, the 'isUpdating' property will be set to `true` for each 
     * item.
     * 
     * @param payload Items data to store.
     * @returns Observable<T[]> - Emits the saved items on success, or an error on failure.
     */
    storeMultipleAndChain(payload: T[]): Observable<T[]> {
        if (!this.allowedTo.storeMultiple) {
            return throwError(() => new Error('Store operation is not allowed for this service'));
        }
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }

        const body = [...payload]; // Create the request body

        // Temporary ID for optimistic updates
        const timestamp = Date.now();
        payload.forEach((user, index) => {
            user.id = timestamp + index;
        });
        this.performOptimisticUpdate(payload, true);
        this._updating.set(true);
        return this.http.post<T[]>(this.apiUrl + '/mass-create', body).pipe(
            tap((receivedItems) => {
                this._list.set( // Replace the temporary items with the items returned from the server
                    this._list().filter(c => !payload.some(p => p.id === c.id)).concat(receivedItems)
                );
                this.handleUpdateResponse();
            }),
            catchError((error) => {
                this._list.set( // Revert the optimistic update by removing the item from the list
                    this._list().filter(c => !payload.some(p => p.id === c.id))
                );
                this.handleUpdateResponse(error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Update an existing item item and returns an Observable to chain dependent actions.
     * 
     * Before updating, the 'isUpdating' property will be set to `true` to enable
     * the UI to reflect the updating state.
     * 
     * @param payload item data
     * @returns Observable<T> - Emits the updated item on success, or an error on failure.
     */
    updateAndChain(payload: T): Observable<T> {
        if (!this.allowedTo.update) {
            return throwError(() => new Error('Update operation is not allowed for this service'));
        }
        // Prevent multiple simultaneous operations
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }

        const originalItem = this._list().find(t => t.id === payload.id);
        if (!originalItem) {
            return throwError(() => new Error('Item to update not found in the list'));
        }

        const body = { ...payload }; // Create the request body

        this.performOptimisticUpdate(payload, true);
        this._updating.set(true);

        return this.http.patch<T>(this.apiUrl + '/' + body.id, body).pipe(
            tap((receivedItem) => {
                this._list.set( // Replace the item in the list with the received item
                    this._list().map(t => (t.id === payload.id ? receivedItem : t))
                );
                this.handleUpdateResponse();
            }),
            catchError((error) => {
                this._list.set( // Revert the optimistic update
                    this._list().map(t => (t.id === payload.id ? originalItem : t))
                );
                this.handleUpdateResponse(error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Update multiple items at once item and returns an Observable to chain dependent 
     * actions.
     * 
     * Before updating, the 'isUpdating' property of each item will NOT be set to
     * the value of `willUpdateUI` to enable the UI to reflect the updating state.
     * 
     * @param payload array of items to update
     * @param willUpdateUI whether the UI will be updated optimistically
     * @returns Observable<T[]> - Emits the updated items on success, or an error on failure.
     */
    updateMultipleAndChain(payload: T[], willUpdateUI = false): Observable<T[]> {
        if (!this.allowedTo.update) {
            return throwError(() => new Error('Update operation is not allowed for this service'));
        }
        // Prevent multiple simultaneous operations
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }

        const originalItems = this._list().filter(t => payload.some(p => p.id === t.id));
        if (originalItems.length !== payload.length) {
            return throwError(() => new Error('Not all items to update are found in the list'));
        }

        const body = payload.map(item => ({ ...item })); // Create the request body

        this.performOptimisticUpdate(payload, willUpdateUI);
        this._updating.set(true);

        return this.http.patch<T[]>(this.apiUrl, body).pipe(
            tap((receivedItems) => {
                this._list.set( // Update the list with the received items
                    this._list().map(c => receivedItems.find(r => r.id === c.id) ?? c
                    ));
                this.handleUpdateResponse();
            }),
            catchError((error) => {
                this._list.set( // Revert the optimistic update
                    this._list().map(c => originalItems.find(o => o.id === c.id) ?? c
                    ));
                this.handleUpdateResponse(error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Delete an item.
     * 
     * Before deleting, the 'isUpdating' property will be set to `true` to enable
     * the UI to reflect the updating state.
     * 
     * @param payload The item to delete
     * @returns Observable<T> - Emits the deleted item on success, or an error on failure.
     */
    deleteAndChain(payload: T): Observable<T> {
        if (!this.allowedTo.delete) {
            return throwError(() => new Error('Delete operation is not allowed for this service'));
        }
        // Prevent multiple simultaneous operations
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }

        const originalItem = this._list().find(t => t.id === payload.id);
        if (!originalItem) {
            return throwError(() => new Error('Item to delete not found in the list'));
        }

        this.performOptimisticUpdate(payload, true);
        this._updating.set(true);

        return this.http.delete<T>(this.apiUrl + '/' + payload.id).pipe(
            tap(() => {
                this._list.set( // Remove from the list
                    this._list().filter(t => t.id !== payload.id)
                );
                this.handleUpdateResponse();
            }),
            catchError((error) => {
                this._list.set( // Revert the optimistic update
                    this._list().map(t => (t.id === payload.id ? originalItem : t))
                );
                this.handleUpdateResponse(error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Delete multiple items at once item and returns an Observable to chain dependent 
     * actions.
     * 
     * Before updating, the 'isUpdating' property of each item will NOT be set to
     * the value of `willUpdateUI` to enable the UI to reflect the updating state.
     * 
     * @param payload array of items to update
     * @param willUpdateUI whether the UI will be updated optimistically
     * @returns Observable<T[]> - Emits the updated items on success, or an error on failure.
     */
    deleteMultipleAndChain(payload: T[], willUpdateUI = true): Observable<T[]> {
        if (!this.allowedTo.delete) {
            return throwError(() => new Error('Delete operation is not allowed for this service'));
        }
        // Prevent multiple simultaneous operations
        if (this._loading() || this._updating()) {
            return throwError(() => new Error('Another operation is already in progress'));
        }
        const originalItems = this._list().filter(t => payload.some(p => p.id === t.id));
        if (originalItems.length !== payload.length) {
            return throwError(() => new Error('Not all items to delete are found in the list'));
        }
        const body = payload.map(item => (item.id));
        this.performOptimisticUpdate(originalItems, willUpdateUI);
        this._updating.set(true);
        return this.http.delete<T[]>(this.apiUrl + '/mass-delete', { body }).pipe(
            tap(() => {
                this._list.set(this._list().filter(c =>
                    !payload.find(p => p.id === c.id)
                ));
                this._error.set(null);
                this._updating.set(false);
            }),
            catchError((error) => {
                this._list.set(this._list().map(c =>
                    originalItems.find(o => o.id === c.id) ?? c
                ));
                this._error.set(error.message);
                this._updating.set(false);
                return throwError(() => error);
            })
        );
    }

    /**
     * This method ensures that a given action is executed only when no other 
     * loading or updating operations are in progress. If an operation is active, 
     * it will wait and re-check every 100ms until it's clear to proceed. This 
     * prevents race conditions and ensures that CRUD operations are performed 
     * sequentially. Generally, this method can be used as follows:
     * ```typescript
     * this.waitUntilReady(() => {
     *     // Prepare the item for whatever you want to do (store, update, delete)
     * 
     *     // Send the request and handle the response
     *     this.http.someMethod(some_url).subscribe({
     *         next: (response) => {
     *             // Handle successful response, e.g. update the list signal
     * 
     *         },
     *         error: (error) => {
     *             this.handleError(error);
     *             // Optionally, perform additional error handling specific to this operation, 
     *             // such as reverting optimistic UI updates
     *         }
     * });
     * ```
     * @param action The function to execute when loading and updating are false.
     */
    protected waitUntilReady(action: () => void): void {
        const check = () => {
            if (!this._loading() && !this._updating()) {
                action();
            } else {
                setTimeout(check, 100); // Check again after 100ms
            }
        };
        check();
    }

    /**
     * Update the list signal with the given payload. If `willUpdateUI` is `true`, 
     * the `isUpdating` property of each item in the payload will be set to `true` 
     * to enable the UI to reflect the updating state.
     * 
     * @param payload The item or items to update in the list signal
     * @param willUpdateUI Whether to set the `isUpdating` property of each item 
     *  in the payload to `true`
     */
    protected performOptimisticUpdate(payload: T | T[], willUpdateUI: boolean = false) {
        if (!Array.isArray(payload)) {
            payload = [payload];
        }
        const enhancedPayload = payload.map(p =>
            willUpdateUI ? { ...p, isUpdating: true } : p
        );
        // If each item in the payload is not found in the list, append it
        const itemsToAdd = enhancedPayload.filter(p => !this._list().some(c => c.id === p.id));
        if (itemsToAdd.length > 0) {
            this._list.set([...this._list(), ...itemsToAdd]);
        } else {
            this._list.set(this._list().map(c =>
                enhancedPayload.find(p => p.id === c.id) ?? c
            ));
        }
    }

    /**
     * Handle the response of a read operation. If an error is provided, it sets 
     * the error state to the error message. Otherwise, it clears the error state. 
     * In both cases, it sets the loading state to `false` to indicate that the loading
     * operation has finished.
     * Generally, this method can be used as follows:
     * ```typescript
     * this.http.someMethod(some_url).subscribe({
     *       next: () => {
     *         // Handle successful response
     *         this.handleReadResponse();
     *       },
     *       error: (error) => {
     *          // Optionally, perform additional error handling specific to this operation, 
     *          // such as reverting optimistic UI updates
     *          this.handleReadResponse(error);
     *       }
     * });
     * ```
     */
    protected handleReadResponse(error: any = undefined) {
        if (error) {
            this._error.set(error.message);
            // If environment is development, also show the error message in a toast for better visibility
            if (!environment.production) {
                this.messageService.add({ severity: 'error', summary: 'Error (development mode)', detail: error.message });
            } else {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'An error occurred while loading the data. Please try again later.' });
            }
        } else {
            this._error.set(null);
            this.loaded = true;
            this.expiry = Date.now() + this.ttl_ms;
        }
        this._loading.set(false);
    }

    /**
     * Handle the response of an update operation (store, update or delete). If an error
     * is provided, it sets the error state to the error message. Otherwise, it clears
     * the error state. In both cases, it sets the updating state to `false` to 
     * indicate that the update operation has finished.
     * Generally, this method can be used as follows:
     * ```typescript
     * this.http.someMethod(some_url).subscribe({
     *       next: () => {
     *         // Handle successful response
     *         this.handleUpdateResponse();
     *       },
     *       error: (error) => {
     *          // Optionally, perform additional error handling specific to this operation, 
     *          // such as reverting optimistic UI updates
     *          this.handleUpdateResponse(error);
     *       }
     * });
     * ```
     */
    protected handleUpdateResponse(error: any = undefined) {
        if (error) {
            this._error.set(error.message);
            // If environment is development, also show the error message in a toast for better visibility
            if (!environment.production) {
                this.messageService.add({ severity: 'error', summary: 'Error (development mode)', detail: error.message });
            } else {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'An error occurred while updating the data. Please try again later.' });
            }
        } else {
            this._error.set(null);
            // If environment is development, also show the error message in a toast for better visibility
            if (!environment.production) {
                this.messageService.add({ severity: 'success', summary: 'Success (development mode)', detail: 'Data updated successfully.' });
            } else {
                this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Data updated successfully.' });
            }
        }
        this._updating.set(false);
    }
}
