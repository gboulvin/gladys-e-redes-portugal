# E-Redes (Portugal)

Quarter-hour consumption of Portuguese smart meters.

Cloud integration: reads the quarter-hour consumption of a Portuguese E-Redes smart meter (Balcão Digital account + CPE). The E-Redes client lives in `src/eredes.js`.

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: in development. The E-Redes endpoints in `src/eredes.js` still have to be checked against a real account. Follow the progress in the [issues](https://github.com/gboulvin/gladys-e-redes-portugal/issues).

## Install

From Gladys: **Integrations** → external integrations store → **E-Redes (Portugal)** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-e-redes-portugal · Open in a codespace: https://codespaces.new/gboulvin/gladys-e-redes-portugal

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-e-redes-portugal:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
