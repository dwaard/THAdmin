# THAdmin

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.0.3.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Production API Routing (No CORS)

In production, keep the frontend API base path as `/device-api` in `public/app-config.json`.
Do not set a full `http://...` URL there, because that triggers browser cross-origin requests.

Use a reverse proxy on the same origin instead:

1. Build and deploy the app from `dist/THAdmin/browser`.
2. Use the example config in `deploy/nginx.conf.example`.
3. Change only the `set $device_upstream ...;` value when the device IP changes.
4. Reload Nginx.

Example commands:

```bash
sudo cp deploy/nginx.conf.example /etc/nginx/conf.d/thadmin.conf
sudo nginx -t
sudo systemctl reload nginx
```

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
