# Queue-based Schedulers

`queueBased()` is a building block for implementing schedulers around asynchronous queues. It combines an `Asynq` instance with the lifecycle management required by the `IScheduler` interface.

The selection policy is determined by the queue supplied to `Asynq`. This makes it possible to implement different scheduling strategies without reimplementing the scheduler lifecycle logic.

## Usage

```typescript
import { FIFO } from "@shinka-rpc/collections";
import { Asynq } from "@shinka-rpc/concurrency";
import { queueBased } from "@shinka-rpc/schedulers";

const scheduler = queueBased(new Asynq({ items: FIFO, waiters: FIFO }));
```

The example above creates a FIFO-based scheduler.

Replacing `FIFO` with `LIFO` changes the selection order:

```typescript
import { LIFO } from "@shinka-rpc/collections";

const scheduler = queueBased(new Asynq({ items: LIFO, waiters: FIFO }));
```

The `waiters` collection controls the order in which pending acquisition requests are fulfilled, independently of the order in which available connections are selected.

## Lifecycle management

`queueBased()` handles the integration between queued entries and their associated `Bus` instances.

- **`new`** registers a connection and subscribes to its `connected` event.
- **`add`** returns an available entry to the queue. Duplicate enqueuing is prevented.
- **`get`** waits for an entry and returns it only if its `Bus` is alive. Entries associated with terminated connections are discarded.
- **`kill`** removes an entry from the queue and unregisters its lifecycle listener, returning it to `Pool` for disposal.

The underlying queue does not need to support arbitrary removal. Consequently, unavailable entries may remain queued until they are extracted by `get()` or `kill()`.

## Custom queues

Any collection compatible with the `IQueue` interface can be used as the `items` collection of `Asynq`, provided it satisfies the queue's operational requirements.

This allows custom scheduling policies to be implemented by supplying a different collection, while keeping lifecycle management unchanged.
