# Benchmark

Generated at: 2026-12-05T10:23:29.655Z

Iterations per case: 2000
Concurrency per case: 16

Services:

- Redis and PostgreSQL run on the same GitHub Actions runner in the benchmark workflow.
- The benchmark workflow runs PostgreSQL 18 with asynchronous I/O enabled via `io_method=worker`.
- The workflow gives both service containers `--cpus 2 --memory 2g`.
- Node.js tests run with `node`; Bun.js tests run with `bun`.
- Node.js PostgreSQL uses a connection pool sized to the benchmark concurrency.
- The recommended cache replacement path is L1 in-process memory backed by PostgreSQL L2 storage. L1 rows show that path; L2 rows show the direct PostgreSQL fallback/backend path.
- The 99%, 95%, and 90% L1 rows intentionally mix local hits with PostgreSQL misses to model realistic cache-aside workloads.
- PostgreSQL tables created by pgredis are `UNLOGGED` by default for cache-like workloads, and the workflow sets `synchronous_commit=off` for the benchmark database. Both choices trade crash-time recency guarantees for cache throughput.

## Application Cache Path

Ops/sec is higher-is-better. This table follows the recommended Redis replacement shape: KV reads use L1 when a matching L1 scenario exists; writes and non-cache primitives use the PostgreSQL backend path.

| Operation | Redis | Redis p50 ms | Node PG | Node PG p50 ms | Node PG/Redis | Bun PG | Bun PG p50 ms | Bun PG/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | 27,661.73 | 0.504 | 6,356.55 | 1.89 | 0.23x | 17,860.3 | 0.738 | 0.65x |
| KV write (batch) | 131,723.43 | 1.48 | 41,293.46 | 5.67 | 0.31x | 69,677.66 | 3.47 | 0.53x |
| KV read | 38,409.53 | 0.402 | 8,034 | 1.64 | 0.21x | 24,603.78 | 0.575 | 0.64x |
| KV read (batch) | 258,154.19 | 0.738 | 97,062.56 | 2.12 | 0.38x | 148,979.6 | 1.35 | 0.58x |
| KV read (hot cache) L1 | 37,250.28 | 0.414 | 1,292,311.91 | 0.011 | 34.69x | 1,098,841.93 | 0.010 | 29.5x |
| KV read (99% L1) L1 | 40,947.13 | 0.361 | 585,895.85 | 0.003 | 14.31x | 732,660.04 | 0.003 | 17.89x |
| KV read (95% L1) L1 | 40,328.24 | 0.389 | 209,440.31 | 0.001 | 5.19x | 364,703.69 | 0.001 | 9.04x |
| KV read (90% L1) L1 | 36,674.16 | 0.372 | 179,709.31 | 0.001 | 4.9x | 268,416.82 | 0.001 | 7.32x |
| Counter increment | 40,088.11 | 0.386 | 8,039.72 | 1.80 | 0.2x | 15,197.95 | 0.848 | 0.38x |
| Set add | 43,658.88 | 0.341 | 4,010.77 | 2.36 | 0.09x | 6,452.11 | 1.48 | 0.15x |
| Pub/Sub publish | 52,223.18 | 0.302 | 12,873.21 | 1.09 | 0.25x | 20,351.22 | 0.745 | 0.39x |

## L1 Read Cache

These rows isolate pgredis local memory cache behavior. Mixed hit-rate rows include PostgreSQL misses and are closer to real cache-aside usage than the 100% hot-cache row.

| Operation | Redis | Redis p50 ms | Node PG L1 | Node PG L1 p50 ms | Node PG L1/Redis | Bun PG L1 | Bun PG L1 p50 ms | Bun PG L1/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV read (hot cache) | 37,250.28 | 0.414 | 1,292,311.91 | 0.011 | 34.69x | 1,098,841.93 | 0.010 | 29.5x |
| KV read (99% L1) | 40,947.13 | 0.361 | 585,895.85 | 0.003 | 14.31x | 732,660.04 | 0.003 | 17.89x |
| KV read (95% L1) | 40,328.24 | 0.389 | 209,440.31 | 0.001 | 5.19x | 364,703.69 | 0.001 | 9.04x |
| KV read (90% L1) | 36,674.16 | 0.372 | 179,709.31 | 0.001 | 4.9x | 268,416.82 | 0.001 | 7.32x |

## L2 Backend Path

These rows disable pgredis L1 and measure direct PostgreSQL access. They are useful for fallback sizing and regression tracking, not as the main cache-hit comparison.

| Operation | Redis | Redis p50 ms | Node PG L2 | Node PG L2 p50 ms | Node PG L2/Redis | Bun PG L2 | Bun PG L2 p50 ms | Bun PG L2/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | 27,661.73 | 0.504 | 6,356.55 | 1.89 | 0.23x | 17,860.3 | 0.738 | 0.65x |
| KV write (batch) | 131,723.43 | 1.48 | 41,293.46 | 5.67 | 0.31x | 69,677.66 | 3.47 | 0.53x |
| KV read | 38,409.53 | 0.402 | 8,034 | 1.64 | 0.21x | 24,603.78 | 0.575 | 0.64x |
| KV read (batch) | 258,154.19 | 0.738 | 97,062.56 | 2.12 | 0.38x | 148,979.6 | 1.35 | 0.58x |
| KV read (hot cache) | 37,250.28 | 0.414 | 15,954.61 | 0.922 | 0.43x | 38,223.14 | 0.400 | 1.03x |
| KV read (99% L1) | 40,947.13 | 0.361 | 15,855.04 | 0.947 | 0.39x | 38,194.39 | 0.407 | 0.93x |
| KV read (95% L1) | 40,328.24 | 0.389 | 15,468.13 | 0.979 | 0.38x | 33,345.57 | 0.444 | 0.83x |
| KV read (90% L1) | 36,674.16 | 0.372 | 14,073.66 | 1.09 | 0.38x | 32,520.98 | 0.465 | 0.89x |
| Counter increment | 40,088.11 | 0.386 | 8,039.72 | 1.80 | 0.2x | 15,197.95 | 0.848 | 0.38x |
| Set add | 43,658.88 | 0.341 | 4,010.77 | 2.36 | 0.09x | 6,452.11 | 1.48 | 0.15x |
| Pub/Sub publish | 52,223.18 | 0.302 | 12,873.21 | 1.09 | 0.25x | 20,351.22 | 0.745 | 0.39x |

## Details

| Operation | Backend | Iterations | Concurrency | Duration ms | Ops/sec | Avg ms | p50 ms | p99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | Node.js + Redis | 2000 | 16 | 72.3 | 27,661.73 | 0.570 | 0.504 | 1.81 |
| KV write (batch) | Node.js + Redis | 2000 | 16 | 15.18 | 131,723.43 | 1.80 | 1.48 | 4.34 |
| KV read | Node.js + Redis | 2000 | 16 | 52.07 | 38,409.53 | 0.414 | 0.402 | 0.692 |
| KV read (batch) | Node.js + Redis | 2000 | 16 | 7.75 | 258,154.19 | 0.923 | 0.738 | 2.37 |
| KV read (hot cache) | Node.js + Redis | 2000 | 16 | 53.69 | 37,250.28 | 0.427 | 0.414 | 0.794 |
| KV read (99% L1) | Node.js + Redis | 2000 | 16 | 48.84 | 40,947.13 | 0.388 | 0.361 | 0.618 |
| KV read (95% L1) | Node.js + Redis | 2000 | 16 | 49.59 | 40,328.24 | 0.394 | 0.389 | 0.594 |
| KV read (90% L1) | Node.js + Redis | 2000 | 16 | 54.53 | 36,674.16 | 0.434 | 0.372 | 1.24 |
| Counter increment | Node.js + Redis | 2000 | 16 | 49.89 | 40,088.11 | 0.394 | 0.386 | 0.757 |
| Set add | Node.js + Redis | 2000 | 16 | 45.81 | 43,658.88 | 0.364 | 0.341 | 0.610 |
| Pub/Sub publish | Node.js + Redis | 2000 | 16 | 38.3 | 52,223.18 | 0.303 | 0.302 | 0.485 |
| KV write | Node.js + PostgreSQL | 2000 | 16 | 314.64 | 6,356.55 | 2.51 | 1.89 | 7.18 |
| KV write (batch) | Node.js + PostgreSQL | 2000 | 16 | 48.43 | 41,293.46 | 5.94 | 5.67 | 13.91 |
| KV read | Node.js + PostgreSQL | 2000 | 16 | 248.94 | 8,034 | 1.99 | 1.64 | 5.15 |
| KV read (batch) | Node.js + PostgreSQL | 2000 | 16 | 20.61 | 97,062.56 | 2.54 | 2.12 | 6.47 |
| KV read (hot cache) | Node.js + PostgreSQL | 2000 | 16 | 125.36 | 15,954.61 | 0.999 | 0.922 | 2.76 |
| KV read (99% L1) | Node.js + PostgreSQL | 2000 | 16 | 126.14 | 15,855.04 | 1.01 | 0.947 | 2.45 |
| KV read (95% L1) | Node.js + PostgreSQL | 2000 | 16 | 129.3 | 15,468.13 | 1.03 | 0.979 | 2.56 |
| KV read (90% L1) | Node.js + PostgreSQL | 2000 | 16 | 142.11 | 14,073.66 | 1.13 | 1.09 | 2.81 |
| Counter increment | Node.js + PostgreSQL | 2000 | 16 | 248.76 | 8,039.72 | 1.99 | 1.80 | 5.06 |
| Set add | Node.js + PostgreSQL | 2000 | 16 | 498.66 | 4,010.77 | 3.76 | 2.36 | 37.88 |
| Pub/Sub publish | Node.js + PostgreSQL | 2000 | 16 | 155.36 | 12,873.21 | 1.24 | 1.09 | 2.43 |
| KV read (hot cache) | Node.js + PostgreSQL (L1) | 2000 | 16 | 1.55 | 1,292,311.91 | 0.012 | 0.011 | 0.037 |
| KV read (99% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 3.41 | 585,895.85 | 0.023 | 0.003 | 0.510 |
| KV read (95% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 9.55 | 209,440.31 | 0.075 | 0.001 | 2.41 |
| KV read (90% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 11.13 | 179,709.31 | 0.088 | 0.001 | 2.44 |
| KV write | Bun.js + PostgreSQL | 2000 | 16 | 111.98 | 17,860.3 | 0.888 | 0.738 | 3.26 |
| KV write (batch) | Bun.js + PostgreSQL | 2000 | 16 | 28.7 | 69,677.66 | 3.42 | 3.47 | 8.32 |
| KV read | Bun.js + PostgreSQL | 2000 | 16 | 81.29 | 24,603.78 | 0.644 | 0.575 | 2.24 |
| KV read (batch) | Bun.js + PostgreSQL | 2000 | 16 | 13.42 | 148,979.6 | 1.59 | 1.35 | 4.62 |
| KV read (hot cache) | Bun.js + PostgreSQL | 2000 | 16 | 52.32 | 38,223.14 | 0.417 | 0.400 | 1.16 |
| KV read (99% L1) | Bun.js + PostgreSQL | 2000 | 16 | 52.36 | 38,194.39 | 0.416 | 0.407 | 1.14 |
| KV read (95% L1) | Bun.js + PostgreSQL | 2000 | 16 | 59.98 | 33,345.57 | 0.477 | 0.444 | 1.71 |
| KV read (90% L1) | Bun.js + PostgreSQL | 2000 | 16 | 61.5 | 32,520.98 | 0.489 | 0.465 | 1.53 |
| Counter increment | Bun.js + PostgreSQL | 2000 | 16 | 131.6 | 15,197.95 | 1.05 | 0.848 | 4.15 |
| Set add | Bun.js + PostgreSQL | 2000 | 16 | 309.98 | 6,452.11 | 2.47 | 1.48 | 37.35 |
| Pub/Sub publish | Bun.js + PostgreSQL | 2000 | 16 | 98.27 | 20,351.22 | 0.783 | 0.745 | 1.48 |
| KV read (hot cache) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 1.82 | 1,098,841.93 | 0.014 | 0.010 | 0.041 |
| KV read (99% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 2.73 | 732,660.04 | 0.019 | 0.003 | 0.272 |
| KV read (95% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 5.48 | 364,703.69 | 0.043 | 0.001 | 1.13 |
| KV read (90% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 7.45 | 268,416.82 | 0.059 | 0.001 | 1.51 |

Notes:

- Redis tests use key prefixes and do not flush the whole database.
- PostgreSQL tests create temporary benchmark tables and drop them at the end.
- L1 applies only to KV reads. Counter, set, and pub/sub rows are functional replacement paths over PostgreSQL, not local-cache shortcuts.
- Numbers are intended for regression tracking, not universal database sizing.

References behind benchmark design:

- PostgreSQL `UNLOGGED` tables reduce WAL work for cache-like data, with crash-safety and replication trade-offs: https://www.postgresql.org/docs/current/sql-createtable.html
- `synchronous_commit=off` can improve throughput for noncritical transactions while risking loss of recent acknowledged commits after a crash: https://www.postgresql.org/docs/current/runtime-config-wal.html
- PostgreSQL pipeline mode reduces client/server round trips by sending multiple queries before reading prior results: https://www.postgresql.org/docs/current/libpq-pipeline-mode.html
- PostgreSQL bulk-loading guidance favors batching, transactions, prepared statements, and COPY over many independent INSERTs: https://www.postgresql.org/docs/current/populate.html
