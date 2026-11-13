# SQLx SQLite driver dependency backport

The driver source and licenses come from the [sqlx-sqlite 0.8.6 crate](https://crates.io/crates/sqlx-sqlite/0.8.6). The crate archive's SHA-256 is `c2d12fe70b2c1b4401038055f90f151b78208de1f9f89a7dbfd41587a10c3eea`.

The sole manifest edit raises `libsqlite3-sys` to 0.39.1, which bundles SQLite 3.54.1 and addresses [RUSTSEC-2026-0459](https://rustsec.org/advisories/RUSTSEC-2026-0459.html). [SQLx #4502](https://github.com/transact-rs/sqlx/pull/4502) permits this SQLite binding series upstream. The workspace retains SQLx 0.8.6 and its existing query and migration code.

Remove the workspace patch once a published SQLx driver can use a patched SQLite version and passes the workspace and installed-history tests.
