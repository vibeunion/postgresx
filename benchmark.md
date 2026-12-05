# Benchmark

Generated at: 2026-12-05T10:25:09.890Z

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
| KV write | 29,596.12 | 0.471 | 6,399.97 | 1.96 | 0.22x | 17,199.32 | 0.782 | 0.58x |
| KV write (batch) | 112,815.36 | 1.92 | 43,276.44 | 5.06 | 0.38x | 65,988.33 | 3.39 | 0.58x |
| KV read | 34,537.14 | 0.408 | 8,111.93 | 1.74 | 0.23x | 24,512.33 | 0.595 | 0.71x |
| KV read (batch) | 291,195.08 | 0.715 | 102,311.07 | 2.15 | 0.35x | 154,340.63 | 1.41 | 0.53x |
| KV read (hot cache) L1 | 40,042.32 | 0.369 | 1,125,902.97 | 0.011 | 28.12x | 1,164,622.27 | 0.008 | 29.08x |
| KV read (99% L1) L1 | 41,794.96 | 0.356 | 566,692.48 | 0.003 | 13.56x | 818,449.15 | 0.003 | 19.58x |
| KV read (95% L1) L1 | 38,444.69 | 0.414 | 210,038.67 | 0.001 | 5.46x | 379,686.54 | 0.001 | 9.88x |
| KV read (90% L1) L1 | 34,286.7 | 0.396 | 174,471.61 | 0.001 | 5.09x | 267,624.19 | 0.001 | 7.81x |
| Counter increment | 41,818.47 | 0.363 | 8,047.94 | 1.80 | 0.19x | 15,709.73 | 0.833 | 0.38x |
| Set add | 45,668.97 | 0.333 | 4,308 | 2.23 | 0.09x | 6,925.27 | 1.54 | 0.15x |
| Pub/Sub publish | 48,296.02 | 0.329 | 12,674.82 | 1.11 | 0.26x | 19,901.88 | 0.753 | 0.41x |

## L1 Read Cache

These rows isolate pgredis local memory cache behavior. Mixed hit-rate rows include PostgreSQL misses and are closer to real cache-aside usage than the 100% hot-cache row.

| Operation | Redis | Redis p50 ms | Node PG L1 | Node PG L1 p50 ms | Node PG L1/Redis | Bun PG L1 | Bun PG L1 p50 ms | Bun PG L1/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV read (hot cache) | 40,042.32 | 0.369 | 1,125,902.97 | 0.011 | 28.12x | 1,164,622.27 | 0.008 | 29.08x |
| KV read (99% L1) | 41,794.96 | 0.356 | 566,692.48 | 0.003 | 13.56x | 818,449.15 | 0.003 | 19.58x |
| KV read (95% L1) | 38,444.69 | 0.414 | 210,038.67 | 0.001 | 5.46x | 379,686.54 | 0.001 | 9.88x |
| KV read (90% L1) | 34,286.7 | 0.396 | 174,471.61 | 0.001 | 5.09x | 267,624.19 | 0.001 | 7.81x |

## L2 Backend Path

These rows disable pgredis L1 and measure direct PostgreSQL access. They are useful for fallback sizing and regression tracking, not as the main cache-hit comparison.

| Operation | Redis | Redis p50 ms | Node PG L2 | Node PG L2 p50 ms | Node PG L2/Redis | Bun PG L2 | Bun PG L2 p50 ms | Bun PG L2/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | 29,596.12 | 0.471 | 6,399.97 | 1.96 | 0.22x | 17,199.32 | 0.782 | 0.58x |
| KV write (batch) | 112,815.36 | 1.92 | 43,276.44 | 5.06 | 0.38x | 65,988.33 | 3.39 | 0.58x |
| KV read | 34,537.14 | 0.408 | 8,111.93 | 1.74 | 0.23x | 24,512.33 | 0.595 | 0.71x |
| KV read (batch) | 291,195.08 | 0.715 | 102,311.07 | 2.15 | 0.35x | 154,340.63 | 1.41 | 0.53x |
| KV read (hot cache) | 40,042.32 | 0.369 | 15,492.27 | 0.948 | 0.39x | 37,230.27 | 0.404 | 0.93x |
| KV read (99% L1) | 41,794.96 | 0.356 | 17,722.17 | 0.852 | 0.42x | 37,592.49 | 0.392 | 0.9x |
| KV read (95% L1) | 38,444.69 | 0.414 | 15,208.52 | 0.985 | 0.4x | 34,000.78 | 0.443 | 0.88x |
| KV read (90% L1) | 34,286.7 | 0.396 | 14,401.86 | 1.04 | 0.42x | 30,200.87 | 0.489 | 0.88x |
| Counter increment | 41,818.47 | 0.363 | 8,047.94 | 1.80 | 0.19x | 15,709.73 | 0.833 | 0.38x |
| Set add | 45,668.97 | 0.333 | 4,308 | 2.23 | 0.09x | 6,925.27 | 1.54 | 0.15x |
| Pub/Sub publish | 48,296.02 | 0.329 | 12,674.82 | 1.11 | 0.26x | 19,901.88 | 0.753 | 0.41x |

## Details

| Operation | Backend | Iterations | Concurrency | Duration ms | Ops/sec | Avg ms | p50 ms | p99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | Node.js + Redis | 2000 | 16 | 67.58 | 29,596.12 | 0.532 | 0.471 | 1.58 |
| KV write (batch) | Node.js + Redis | 2000 | 16 | 17.73 | 112,815.36 | 1.89 | 1.92 | 2.98 |
| KV read | Node.js + Redis | 2000 | 16 | 57.91 | 34,537.14 | 0.460 | 0.408 | 1.36 |
| KV read (batch) | Node.js + Redis | 2000 | 16 | 6.87 | 291,195.08 | 0.808 | 0.715 | 1.79 |
| KV read (hot cache) | Node.js + Redis | 2000 | 16 | 49.95 | 40,042.32 | 0.397 | 0.369 | 0.875 |
| KV read (99% L1) | Node.js + Redis | 2000 | 16 | 47.85 | 41,794.96 | 0.380 | 0.356 | 1.19 |
| KV read (95% L1) | Node.js + Redis | 2000 | 16 | 52.02 | 38,444.69 | 0.414 | 0.414 | 0.772 |
| KV read (90% L1) | Node.js + Redis | 2000 | 16 | 58.33 | 34,286.7 | 0.464 | 0.396 | 2.69 |
| Counter increment | Node.js + Redis | 2000 | 16 | 47.83 | 41,818.47 | 0.378 | 0.363 | 0.623 |
| Set add | Node.js + Redis | 2000 | 16 | 43.79 | 45,668.97 | 0.348 | 0.333 | 0.531 |
| Pub/Sub publish | Node.js + Redis | 2000 | 16 | 41.41 | 48,296.02 | 0.328 | 0.329 | 0.441 |
| KV write | Node.js + PostgreSQL | 2000 | 16 | 312.5 | 6,399.97 | 2.49 | 1.96 | 6.35 |
| KV write (batch) | Node.js + PostgreSQL | 2000 | 16 | 46.21 | 43,276.44 | 5.64 | 5.06 | 15.13 |
| KV read | Node.js + PostgreSQL | 2000 | 16 | 246.55 | 8,111.93 | 1.97 | 1.74 | 4.67 |
| KV read (batch) | Node.js + PostgreSQL | 2000 | 16 | 19.55 | 102,311.07 | 2.42 | 2.15 | 5.73 |
| KV read (hot cache) | Node.js + PostgreSQL | 2000 | 16 | 129.1 | 15,492.27 | 1.03 | 0.948 | 3.12 |
| KV read (99% L1) | Node.js + PostgreSQL | 2000 | 16 | 112.85 | 17,722.17 | 0.900 | 0.852 | 2.29 |
| KV read (95% L1) | Node.js + PostgreSQL | 2000 | 16 | 131.51 | 15,208.52 | 1.05 | 0.985 | 2.65 |
| KV read (90% L1) | Node.js + PostgreSQL | 2000 | 16 | 138.87 | 14,401.86 | 1.11 | 1.04 | 2.90 |
| Counter increment | Node.js + PostgreSQL | 2000 | 16 | 248.51 | 8,047.94 | 1.99 | 1.80 | 5.37 |
| Set add | Node.js + PostgreSQL | 2000 | 16 | 464.25 | 4,308 | 3.70 | 2.23 | 37.79 |
| Pub/Sub publish | Node.js + PostgreSQL | 2000 | 16 | 157.79 | 12,674.82 | 1.26 | 1.11 | 2.72 |
| KV read (hot cache) | Node.js + PostgreSQL (L1) | 2000 | 16 | 1.78 | 1,125,902.97 | 0.013 | 0.011 | 0.051 |
| KV read (99% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 3.53 | 566,692.48 | 0.026 | 0.003 | 0.879 |
| KV read (95% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 9.52 | 210,038.67 | 0.075 | 0.001 | 2.20 |
| KV read (90% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 11.46 | 174,471.61 | 0.090 | 0.001 | 2.55 |
| KV write | Bun.js + PostgreSQL | 2000 | 16 | 116.28 | 17,199.32 | 0.922 | 0.782 | 3.00 |
| KV write (batch) | Bun.js + PostgreSQL | 2000 | 16 | 30.31 | 65,988.33 | 3.64 | 3.39 | 9.14 |
| KV read | Bun.js + PostgreSQL | 2000 | 16 | 81.59 | 24,512.33 | 0.648 | 0.595 | 1.67 |
| KV read (batch) | Bun.js + PostgreSQL | 2000 | 16 | 12.96 | 154,340.63 | 1.56 | 1.41 | 3.97 |
| KV read (hot cache) | Bun.js + PostgreSQL | 2000 | 16 | 53.72 | 37,230.27 | 0.427 | 0.404 | 1.28 |
| KV read (99% L1) | Bun.js + PostgreSQL | 2000 | 16 | 53.2 | 37,592.49 | 0.422 | 0.392 | 1.45 |
| KV read (95% L1) | Bun.js + PostgreSQL | 2000 | 16 | 58.82 | 34,000.78 | 0.468 | 0.443 | 1.40 |
| KV read (90% L1) | Bun.js + PostgreSQL | 2000 | 16 | 66.22 | 30,200.87 | 0.528 | 0.489 | 1.81 |
| Counter increment | Bun.js + PostgreSQL | 2000 | 16 | 127.31 | 15,709.73 | 1.01 | 0.833 | 3.29 |
| Set add | Bun.js + PostgreSQL | 2000 | 16 | 288.8 | 6,925.27 | 2.30 | 1.54 | 33.99 |
| Pub/Sub publish | Bun.js + PostgreSQL | 2000 | 16 | 100.49 | 19,901.88 | 0.800 | 0.753 | 1.91 |
| KV read (hot cache) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 1.72 | 1,164,622.27 | 0.013 | 0.008 | 0.043 |
| KV read (99% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 2.44 | 818,449.15 | 0.018 | 0.003 | 0.395 |
| KV read (95% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 5.27 | 379,686.54 | 0.040 | 0.001 | 1.23 |
| KV read (90% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 7.47 | 267,624.19 | 0.059 | 0.001 | 1.61 |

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
