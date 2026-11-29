[@zokugun/xlint-deps](https://github.com/zokugun/xlint-deps)
============================================================

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![NPM Version](https://img.shields.io/npm/v/@zokugun/xlint-deps?color=brightgreen)](https://www.npmjs.com/package/@zokugun/xlint-deps)
[![NodeJS Version](https://img.shields.io/badge/node.js-%3E%3D%2018.20-green)](#requirements)
[![Modules](https://img.shields.io/badge/modules-ESM-green)](#requirements)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-f87171?logo=kofi&logoColor=white)](https://ko-fi.com/daiyam)
[![Liberapay](https://img.shields.io/badge/Liberapay-facc15?logo=liberapay&logoColor=black)](https://liberapay.com/daiyam/donate)
[![PayPal](https://img.shields.io/badge/PayPal-5277C3?logo=paypal&logoColor=white)](https://paypal.me/daiyam99)

> This tool runs `npm audit` to find security issues in your dependencies. It formats results as a table or JSON and lets you ignore expected vulnerabilities with expiry dates.

Features
--------

- **Audit Execution**: Runs `npm audit` with JSON output to capture raw vulnerability data.
- **Severity Filtering**: Set a minimum severity level to focus on critical or high risks.
- **Custom Configuration**: Use `.xlintdepsrc` files to define project-wide auditing rules.
- **Ignore Rules**: Skip specific modules or dependencies of modules using pattern matching.
- **Expected Vulnerabilities**: Use `.xlintdepsignore` to mark known vulnerabilities as expected to reduce noise in reports.
- **Expiration Tracking**: Set expiry dates for accepted vulnerabilities to ensure periodic review.
- **Multiple Output Formats**: Choose between a clean terminal table or structured JSON data.

Installation
------------

```bash
npm add @zokugun/xlint-deps
```

Requirements
------------

- **Node.js**: `v18.20` or higher
- **Modules**: ECMAScript Modules (`ESM`)

Quick Start
-----------

### 1. CLI usage with severity level and JSON output

Run a basic audit that only reports high or critical issues:

```bash
xlint-deps audit --level high
```

Output results as JSON for use in scripts:

```bash
xlint-deps audit --json
```

Combine both options to check CI builds:

```bash
xlint-deps audit --ci --level critical --json
```

### 2. Configuration via `.xlintdepsrc`

Create a config file to set defaults and ignore specific modules:

```yaml
# .xlintdepsrc.yml
level: moderate
ignore:
   modules:
      - lodash
      - minimatch@^4.0.0
   dependenciesOf:
      - webpack
output:
   mode: tui
   columns:
      - url
      - module
      - title
      - severity
      - expected
```

This config sets the minimum severity to moderate, ignores `lodash` and `minimatch`, hides vulnerabilities only under webpack, and changes the table columns.

### 3. Ignoring specific vulnerabilities with expiration in `.xlintdepsignore`

Create an ignore file to accept known issues temporarily:

```yaml
# .xlintdepsignore.yml
-  url: 'https://github.com/advisories/GHSA-xxxx-yyyy'
   expiresAt: '2024-12-31'
   reason: 'Fix blocks our build'
-  url: 'https://github.com/advisories/GHSA-abcd-efgh'
   expiresAt: '2024-06-30'
```

Each entry marks a vulnerability as expected until the expiration date. The tool will not fail on these issues before that date.

CLI Commands
------------

Only one command is available: `audit`.

### `audit`

Check dependencies for vulnerabilities.

```bash
npx xlint-deps audit [options]
```

**Options:**

| Flag                  | Description                                                                |
| --------------------- | -------------------------------------------------------------------------- |
| `--ci`                | Enable CI mode (auto-detected in CI).                                      |
| `-j, --json`          | Output JSON.                                                               |
| `-l, --level <level>` | Minimum severity to report: `critical`, `high`, `info`, `low`, `moderate`. |
| `-p, --production`    | Skip dev dependencies.                                                     |
| `--skip-optional`     | Skip optional dependencies.                                                |

Configuration
-------------

See [Configuration](./docs/configuration.md) for supported config files, options, defaults, and examples.

Contributions
-------------

Contributions are most welcome. Please:

- Open issues and feature requests under the repository discussions.
- Follow the [`CONTRIBUTING.md`](./CONTRIBUTING.md).

Donations
---------

Support this project by becoming a financial contributor.

<table>
   <tr>
      <td><img src="https://raw.githubusercontent.com/daiyam/assets/master/icons/256/funding_kofi.png" alt="Ko-fi" width="80px" height="80px"></td>
      <td><a href="https://ko-fi.com/daiyam" target="_blank">ko-fi.com/daiyam</a></td>
   </tr>
   <tr>
      <td><img src="https://raw.githubusercontent.com/daiyam/assets/master/icons/256/funding_liberapay.png" alt="Liberapay" width="80px" height="80px"></td>
      <td><a href="https://liberapay.com/daiyam/donate" target="_blank">liberapay.com/daiyam/donate</a></td>
   </tr>
   <tr>
      <td><img src="https://raw.githubusercontent.com/daiyam/assets/master/icons/256/funding_paypal.png" alt="PayPal" width="80px" height="80px"></td>
      <td><a href="https://paypal.me/daiyam99" target="_blank">paypal.me/daiyam99</a></td>
   </tr>
</table>

License
-------

Copyright &copy; 2026-present Baptiste Augrain

Licensed under the [MIT license](https://opensource.org/licenses/MIT).
