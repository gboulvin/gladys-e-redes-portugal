# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- First version of the E-Redes (Portugal) integration: cloud smart meter (one per CPE) with quarter-hour consumption, average power and daily consumption, published with their own timestamps.
- Scene trigger `new_reading`, scene action `refresh_readings`, dashboard widget `consumption`, and a "Test the E-Redes connection" button.
- Manifest texts and documentation in English, French, German and Spanish; declared for Portugal (`PT`), cloud transport.
- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

### Removed

- The template's demo devices, weather driver, demo scene trigger/action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-e-redes-portugal/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-e-redes-portugal/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-e-redes-portugal/releases/tag/v1.1.0
