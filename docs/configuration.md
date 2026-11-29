# Configuration

`xlint-deps` reads configuration from the current working directory. Config files are optional; without one, the defaults below apply.

## Config file

The first config file found in this order is used. Values are not merged across files.

1. `.xlintdepsrc.yml`
2. `.xlintdepsrc.yaml`
3. `.xlintdepsrc.json`
4. `.xlintdepsrc` (JSON or YAML)

Example:

```yaml
# .xlintdepsrc.yml
level: moderate

ignore:
   modules:
      - lodash
      - minimatch@^4.0.0
   dependenciesOf:
      - webpack
   devDependencies: false
   optionalDependencies: false

output:
   mode: tui
   columns:
      - url
      - module
      - title
      - severity
      - expected
```

### Top-level settings

| Setting                       | Accepted values                               | Default   | Description                                                                                                                                                                |
| ----------------------------- | --------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ignore.devDependencies`      | `true` or `false`                             | `false`   | Exclude development dependencies when `true`.                                                                                                                              |
| `ignore.dependenciesOf`       | List of module patterns                       | `[]`      | Ignore vulnerabilities when the affected module is reachable only through dependencies matching these patterns. Patterns use the same syntax as `ignore.modules`.          |
| `ignore.modules`              | List of module patterns                       | `[]`      | Ignore vulnerabilities in matching modules. Patterns may use `*` as a wildcard and may include a `@` followed by a semantic-version range, for example `minimatch@^4.0.0`. |
| `ignore.optionalDependencies` | `true` or `false`                             | `false`   | Exclude optional dependencies when `true`.                                                                                                                                 |
| `level`                       | `critical`, `high`, `moderate`, `low`, `info` | `info`    | Minimum severity that counts toward the audit result.                                                                                                                      |
| `output`                      | `json`, or an output object                   | TUI table | Select the report format and, for TUI output, its columns and display threshold.                                                                                           |

### Output

`output` controls how the audit report is displayed. It defaults to TUI output. Use `--json` on the command line to override the configured format and emit JSON.

#### JSON

Set `output` to `json`, or use an object with a `mode` of `json` or `tui`:

```yaml
output: json
```

#### TUI

For TUI output, `level` sets the minimum severity displayed and `columns` selects the fields in the table:
```yaml
output:
   mode: tui
   level: high
   columns:
      - url
      - module
      - title
      - paths
      - severity
      - expected
```

The supported TUI columns are:

| Column     | Table heading | Description                                                                                       |
| ---------- | ------------- | ------------------------------------------------------------------------------------------------- |
| `expected` | Ex.           | Whether the vulnerability is expected: `yes` or `no`.                                             |
| `fix`      | Fix           | Whether a fix is available: `yes`, `no`, or `major` when the fix requires a major version update. |
| `module`   | Module        | Affected package name.                                                                            |
| `paths`    | Paths         | Installed dependency paths.                                                                       |
| `scope`    | Scope         | Dependency scope: `prod` or `dev` when available.                                                 |
| `severity` | Severity      | Vulnerability severity.                                                                           |
| `title`    | Title         | Advisory title.                                                                                   |
| `url`      | URL           | Advisory URL.                                                                                     |

Column names are lowercase and case-sensitive. The default columns are `url`, `module`, `title`, `paths`, `severity`, and `expected`. Unrecognized names are discarded; if no recognized names remain, the defaults are used.

### Modules matching

`ignore.modules` and `ignore.dependenciesOf` accept module name patterns.

Use an exact name to match one module:

```yaml
ignore:
   modules:
      - lodash
      - '@scope/package'
```

Use `*` as a wildcard:

```yaml
ignore:
   modules:
      - '@scope/*'
      - '*webpack*'
```

Append a semantic-version range after `@` to match only installations that satisfy the range:

```yaml
ignore:
   modules:
      - minimatch@^4.0.0
      - '@scope/package@>=2.0.0 <3.0.0'
```

For versioned patterns, every installed version of the module must satisfy the range. A module without a version range matches regardless of its installed version.

## Expected vulnerabilities

Use the ignore file to mark known vulnerabilities as expected. The file must contain a list of entries. Each entry requires an advisory `url` and an `expiresAt` date:

### Ignore file

The first ignore file found in this order is used. Values are not merged across files.

1. `.xlintdepsignore.yml`
2. `.xlintdepsignore.yaml`
3. `.xlintdepsignore.json`
4. `.xlintdepsignore` (JSON or YAML)

```yaml
# .xlintdepsignore.yml
-  url: https://github.com/advisories/GHSA-xxxx-yyyy
   expiresAt: 2027-06-30
   reason: Waiting for an upstream fix
   acceptedAt: 2026-11-28
   acceptedBy: security-team
```

### Expiration

An entry suppresses the matching advisory until its expiration date. By default, expiration dates may be no more than one year ahead. Set `require.expiresAt` to `unrestricted` in `.xlintdepsrc` to allow longer dates:

```yaml
require:
    expiresAt: unrestricted
```

### Required metadata

The optional `reason`, `acceptedAt`, and `acceptedBy` fields record why and when the exception was accepted and by whom. They can be made mandatory with the following config:

```yaml
require:
   reason: true
   acceptedAt: true
   acceptedBy: true
```

When a field is required, entries missing it are skipped and do not suppress the vulnerability. `acceptedAt` cannot be a future date.
