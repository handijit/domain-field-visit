# Changelog

All notable changes to this package are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.1] - 2026-12-28

### Fixed

- The print pack gives the customer's telephone the way it is read out (`0532 111 22 33`), not the way it is stored
  (`+905321112233`), on the day list and on the job's form; a number that is not a Turkish one stays as it was typed.

## [1.0.0] - 2026-12-14

First release under the `@handijitcom` scope: previously `@handijit/domain-field-visit` 0.1.1,
unpublished and used by no program, rebuilt against the service engine's `field` module. The
three entries are the same (`@handijitcom/domain-field-visit`, `/sqlite`, `/testing`). The
archive build and this one were run side by side on 11,500 random calls of the pure rules and
the print data and 60 random SQLite scenarios (3,562 operations); with the single object mapped
they differ only in the deliberate changes listed here.

### Changed

- **Renamed** to `@handijitcom/domain-field-visit` on `@handijitcom/data` 2.1, `date` 1 and `tr`
  1.1.
- A field form has one `object` (or null) instead of a list of objects; the list row names the
  object (`objectName`) instead of counting objects.
- The lists of a day come by the resource name's Turkish sort key (`resource_name_sort`,
  `sortKeyTr`), not by its bytes.
- Refusals carry `details.reason` (`FIELD_VISIT_REFUSAL_CODES`, `fieldVisitError`); a stale
  `version` is data's `VERSION_CONFLICT`.
- One schema step (`FIELD_VISIT_SCHEMA_SQL`, `FIELD_VISIT_MODULE`).

### Removed

- The memory barcode reader's dump import, the readings and their tables
  (`fieldvisit_reading_import`, `fieldvisit_reading`), the match of readings to a multi-object
  visit and the visit's bulk "ok" and missing list (service engine Ek A).
- An object's label code and last three results on the field form.
- The service's `timeZone` and `dateOrder` options.

### Fixed

- A job number longer than 300 characters on the print data was refused as empty; it is now
  refused as too long.

[Unreleased]: https://github.com/handijit/domain-field-visit/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/handijit/domain-field-visit/releases/tag/v1.0.0
