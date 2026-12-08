# @shinka-rpc/schedulers

![minzip](https://badgen.net/bundlejs/minzip/@shinka-rpc%2Fschedulers)

Schedulers define how a [`Pool`](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/core/pool.html) selects available connections when serving acquisition requests.

A scheduler implements the `IScheduler` interface from `@shinka-rpc/core`. It maintains a collection of `PoolEntry` objects and determines the order in which they are returned to the pool's consumers.

Schedulers do not create, start, stop, or dispose connections themselves. These responsibilities belong to `Pool`. A scheduler only controls the selection and recycling of available entries.

## Scheduling algorithms

The package provides several ready-to-use scheduling policies:

- **Round Robin** — selects connections in FIFO order, distributing acquisitions sequentially.
- **Least Used** — prefers connections with the lowest number of previous acquisitions.
- **Least Time Worked** — prefers connections with the lowest accumulated usage time.

See [Algorithms](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/schedulers/algorithms.html) for details.

## Building custom schedulers

The package also provides two building blocks for implementing custom scheduling policies:

- **`queueBased`** — builds a scheduler around an asynchronous queue, allowing the underlying collection to determine the selection order.
- **`adaptive`** — builds a scheduler around a sorted asynchronous queue, allowing entries to be dynamically prioritized using custom metadata and comparison logic.

See [Queue-based schedulers](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/schedulers/queue-based.html)
and [Adaptive schedulers](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/schedulers/adaptive.html) for details.
