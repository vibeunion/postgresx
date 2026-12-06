# Benchmark

Generated at: 2026-12-06T08:00:31.723Z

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
| KV write | 44,691.66 | 0.298 | 7,775.15 | 1.56 | 0.17x | 19,979.49 | 0.665 | 0.45x |
| KV write (batch) | 160,807.17 | 0.793 | 51,885.86 | 3.62 | 0.32x | 75,221.75 | 2.80 | 0.47x |
| KV read | 61,285.19 | 0.241 | 11,017.26 | 1.30 | 0.18x | 28,006.47 | 0.484 | 0.46x |
| KV read (batch) | 322,526.13 | 0.565 | 127,910.12 | 1.61 | 0.4x | 169,000.25 | 0.980 | 0.52x |
| KV read (hot cache) L1 | 61,751.57 | 0.237 | 1,423,733.78 | 0.009 | 23.06x | 928,913.07 | 0.011 | 15.04x |
| KV read (99% L1) L1 | 66,657.39 | 0.217 | 546,211.25 | 0.004 | 8.19x | 590,654.72 | 0.004 | 8.86x |
| KV read (95% L1) L1 | 48,585.44 | 0.273 | 256,951.07 | 0.001 | 5.29x | 410,558.33 | 0.001 | 8.45x |
| KV read (90% L1) L1 | 50,706.72 | 0.242 | 211,106.3 | 0.001 | 4.16x | 312,916.96 | 0.001 | 6.17x |
| Counter increment | 58,450.9 | 0.252 | 11,371.52 | 1.21 | 0.19x | 22,067.28 | 0.615 | 0.38x |
| Set add | 71,209.45 | 0.196 | 5,523.67 | 1.81 | 0.08x | 9,508.08 | 1.22 | 0.13x |
| Pub/Sub publish | 82,572.99 | 0.188 | 16,708.92 | 0.907 | 0.2x | 25,511.3 | 0.594 | 0.31x |

## L1 Read Cache

These rows isolate pgredis local memory cache behavior. Mixed hit-rate rows include PostgreSQL misses and are closer to real cache-aside usage than the 100% hot-cache row.

| Operation | Redis | Redis p50 ms | Node PG L1 | Node PG L1 p50 ms | Node PG L1/Redis | Bun PG L1 | Bun PG L1 p50 ms | Bun PG L1/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV read (hot cache) | 61,751.57 | 0.237 | 1,423,733.78 | 0.009 | 23.06x | 928,913.07 | 0.011 | 15.04x |
| KV read (99% L1) | 66,657.39 | 0.217 | 546,211.25 | 0.004 | 8.19x | 590,654.72 | 0.004 | 8.86x |
| KV read (95% L1) | 48,585.44 | 0.273 | 256,951.07 | 0.001 | 5.29x | 410,558.33 | 0.001 | 8.45x |
| KV read (90% L1) | 50,706.72 | 0.242 | 211,106.3 | 0.001 | 4.16x | 312,916.96 | 0.001 | 6.17x |

## L2 Backend Path

These rows disable pgredis L1 and measure direct PostgreSQL access. They are useful for fallback sizing and regression tracking, not as the main cache-hit comparison.

| Operation | Redis | Redis p50 ms | Node PG L2 | Node PG L2 p50 ms | Node PG L2/Redis | Bun PG L2 | Bun PG L2 p50 ms | Bun PG L2/Redis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | 44,691.66 | 0.298 | 7,775.15 | 1.56 | 0.17x | 19,979.49 | 0.665 | 0.45x |
| KV write (batch) | 160,807.17 | 0.793 | 51,885.86 | 3.62 | 0.32x | 75,221.75 | 2.80 | 0.47x |
| KV read | 61,285.19 | 0.241 | 11,017.26 | 1.30 | 0.18x | 28,006.47 | 0.484 | 0.46x |
| KV read (batch) | 322,526.13 | 0.565 | 127,910.12 | 1.61 | 0.4x | 169,000.25 | 0.980 | 0.52x |
| KV read (hot cache) | 61,751.57 | 0.237 | 23,194.24 | 0.630 | 0.38x | 43,371.75 | 0.326 | 0.7x |
| KV read (99% L1) | 66,657.39 | 0.217 | 21,938.01 | 0.679 | 0.33x | 41,097.7 | 0.357 | 0.62x |
| KV read (95% L1) | 48,585.44 | 0.273 | 23,418.99 | 0.655 | 0.48x | 37,945.14 | 0.354 | 0.78x |
| KV read (90% L1) | 50,706.72 | 0.242 | 21,739.08 | 0.695 | 0.43x | 28,312.41 | 0.510 | 0.56x |
| Counter increment | 58,450.9 | 0.252 | 11,371.52 | 1.21 | 0.19x | 22,067.28 | 0.615 | 0.38x |
| Set add | 71,209.45 | 0.196 | 5,523.67 | 1.81 | 0.08x | 9,508.08 | 1.22 | 0.13x |
| Pub/Sub publish | 82,572.99 | 0.188 | 16,708.92 | 0.907 | 0.2x | 25,511.3 | 0.594 | 0.31x |

## Details

| Operation | Backend | Iterations | Concurrency | Duration ms | Ops/sec | Avg ms | p50 ms | p99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| KV write | Node.js + Redis | 2000 | 16 | 44.75 | 44,691.66 | 0.353 | 0.298 | 1.07 |
| KV write (batch) | Node.js + Redis | 2000 | 16 | 12.44 | 160,807.17 | 1.47 | 0.793 | 6.02 |
| KV read | Node.js + Redis | 2000 | 16 | 32.63 | 61,285.19 | 0.259 | 0.241 | 0.653 |
| KV read (batch) | Node.js + Redis | 2000 | 16 | 6.2 | 322,526.13 | 0.747 | 0.565 | 2.46 |
| KV read (hot cache) | Node.js + Redis | 2000 | 16 | 32.39 | 61,751.57 | 0.257 | 0.237 | 0.667 |
| KV read (99% L1) | Node.js + Redis | 2000 | 16 | 30 | 66,657.39 | 0.238 | 0.217 | 0.435 |
| KV read (95% L1) | Node.js + Redis | 2000 | 16 | 41.16 | 48,585.44 | 0.328 | 0.273 | 1.28 |
| KV read (90% L1) | Node.js + Redis | 2000 | 16 | 39.44 | 50,706.72 | 0.314 | 0.242 | 2.48 |
| Counter increment | Node.js + Redis | 2000 | 16 | 34.22 | 58,450.9 | 0.270 | 0.252 | 0.618 |
| Set add | Node.js + Redis | 2000 | 16 | 28.09 | 71,209.45 | 0.223 | 0.196 | 0.664 |
| Pub/Sub publish | Node.js + Redis | 2000 | 16 | 24.22 | 82,572.99 | 0.192 | 0.188 | 0.288 |
| KV write | Node.js + PostgreSQL | 2000 | 16 | 257.23 | 7,775.15 | 2.05 | 1.56 | 6.42 |
| KV write (batch) | Node.js + PostgreSQL | 2000 | 16 | 38.55 | 51,885.86 | 4.76 | 3.62 | 12.43 |
| KV read | Node.js + PostgreSQL | 2000 | 16 | 181.53 | 11,017.26 | 1.45 | 1.30 | 3.36 |
| KV read (batch) | Node.js + PostgreSQL | 2000 | 16 | 15.64 | 127,910.12 | 1.93 | 1.61 | 4.42 |
| KV read (hot cache) | Node.js + PostgreSQL | 2000 | 16 | 86.23 | 23,194.24 | 0.688 | 0.630 | 1.97 |
| KV read (99% L1) | Node.js + PostgreSQL | 2000 | 16 | 91.17 | 21,938.01 | 0.727 | 0.679 | 2.08 |
| KV read (95% L1) | Node.js + PostgreSQL | 2000 | 16 | 85.4 | 23,418.99 | 0.678 | 0.655 | 1.92 |
| KV read (90% L1) | Node.js + PostgreSQL | 2000 | 16 | 92 | 21,739.08 | 0.731 | 0.695 | 1.88 |
| Counter increment | Node.js + PostgreSQL | 2000 | 16 | 175.88 | 11,371.52 | 1.40 | 1.21 | 4.44 |
| Set add | Node.js + PostgreSQL | 2000 | 16 | 362.08 | 5,523.67 | 2.89 | 1.81 | 33.23 |
| Pub/Sub publish | Node.js + PostgreSQL | 2000 | 16 | 119.7 | 16,708.92 | 0.955 | 0.907 | 2.16 |
| KV read (hot cache) | Node.js + PostgreSQL (L1) | 2000 | 16 | 1.4 | 1,423,733.78 | 0.010 | 0.009 | 0.037 |
| KV read (99% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 3.66 | 546,211.25 | 0.023 | 0.004 | 0.381 |
| KV read (95% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 7.78 | 256,951.07 | 0.060 | 0.001 | 1.86 |
| KV read (90% L1) | Node.js + PostgreSQL (L1) | 2000 | 16 | 9.47 | 211,106.3 | 0.074 | 0.001 | 1.84 |
| KV write | Bun.js + PostgreSQL | 2000 | 16 | 100.1 | 19,979.49 | 0.796 | 0.665 | 2.93 |
| KV write (batch) | Bun.js + PostgreSQL | 2000 | 16 | 26.59 | 75,221.75 | 3.21 | 2.80 | 8.17 |
| KV read | Bun.js + PostgreSQL | 2000 | 16 | 71.41 | 28,006.47 | 0.567 | 0.484 | 2.13 |
| KV read (batch) | Bun.js + PostgreSQL | 2000 | 16 | 11.83 | 169,000.25 | 1.41 | 0.980 | 5.77 |
| KV read (hot cache) | Bun.js + PostgreSQL | 2000 | 16 | 46.11 | 43,371.75 | 0.366 | 0.326 | 1.15 |
| KV read (99% L1) | Bun.js + PostgreSQL | 2000 | 16 | 48.66 | 41,097.7 | 0.387 | 0.357 | 1.24 |
| KV read (95% L1) | Bun.js + PostgreSQL | 2000 | 16 | 52.71 | 37,945.14 | 0.420 | 0.354 | 1.89 |
| KV read (90% L1) | Bun.js + PostgreSQL | 2000 | 16 | 70.64 | 28,312.41 | 0.564 | 0.510 | 2.10 |
| Counter increment | Bun.js + PostgreSQL | 2000 | 16 | 90.63 | 22,067.28 | 0.722 | 0.615 | 2.58 |
| Set add | Bun.js + PostgreSQL | 2000 | 16 | 210.35 | 9,508.08 | 1.67 | 1.22 | 8.68 |
| Pub/Sub publish | Bun.js + PostgreSQL | 2000 | 16 | 78.4 | 25,511.3 | 0.625 | 0.594 | 1.54 |
| KV read (hot cache) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 2.15 | 928,913.07 | 0.016 | 0.011 | 0.129 |
| KV read (99% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 3.39 | 590,654.72 | 0.025 | 0.004 | 0.359 |
| KV read (95% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 4.87 | 410,558.33 | 0.036 | 0.001 | 0.946 |
| KV read (90% L1) | Bun.js + PostgreSQL (L1) | 2000 | 16 | 6.39 | 312,916.96 | 0.051 | 0.001 | 1.38 |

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
