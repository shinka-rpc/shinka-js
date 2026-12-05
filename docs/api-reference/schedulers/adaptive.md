# Adaptive Schedulers

`adaptive()` is a building block for implementing schedulers that prioritize available connections according to dynamically updated metadata.

Unlike queue-based schedulers, adaptive schedulers maintain entries in a sorted collection. Their selection order is determined by a comparator, while metadata is updated whenever a connection is acquired or released.

## Usage

```typescript
import { FIFO } from "@shinka-rpc/collections";
import { adaptive, comparatorAsc } from "@shinka-rpc/schedulers";

const scheduler = adaptive(
  comparatorAsc,
  FIFO,
  [
    (meta) => {
      meta[0] += 1;
    },
    (meta) => {
      meta[1] = 1;
    },
  ],
);
```

The example implements a scheduler that prioritizes connections with the lowest acquisition count.

The `adaptive()` function accepts three arguments:

- **`comparator`** — determines the relative priority of two entries based on their metadata.
- **`waiters`** — a collection used by the underlying asynchronous queue to manage pending acquisition requests.
- **`api`** — callbacks that update entry metadata on acquisition and release.

## Metadata

Each entry has an associated `AdaptiveMeta` tuple:

```typescript
type AdaptiveMeta = [
  accumulator: number,
  pending: number | null,
];
```

- **`accumulator`** stores the accumulated metric used for prioritization.
- **`pending`** stores the acquisition marker. It is `null` while the entry is available and contains a value while the entry is acquired.

The metadata is maintained internally by `adaptive()` and passed to the supplied callbacks and comparator.

## Comparator

A `Comparator` receives the metadata of two entries:

```typescript
type Comparator = (
  a: AdaptiveMeta,
  b: AdaptiveMeta,
) => number;
```

The underlying sorted collection determines the selection order. The entry with the greatest sort key is selected first.

Two predefined comparators are provided:

- **`comparatorAsc`** — ascending order by accumulated metric.
- **`comparatorDesc`** — descending order by accumulated metric.

The comparator can also implement custom prioritization logic using the available metadata.

When two entries have equal priority, their insertion order is used as a tie-breaker.

## Adaptive API

`AdaptiveAPI` defines two callbacks:

```typescript
type AdaptiveOn = (meta: AdaptiveMeta) => void;

type AdaptiveAPI = [
  onAcquire: AdaptiveOn,
  onRelease: AdaptiveOn,
];
```

Both callbacks receive mutable metadata and can update it in place.

- **`onAcquire`** is called when an entry is acquired through `get()`. It can record the beginning of a usage period or update acquisition-related state.
- **`onRelease`** is called when an acquired entry is returned through `add()`. It can accumulate usage statistics or update other prioritization metrics.

The `pending` field can be used to store information needed to calculate the metric between acquisition and release.

## Lifecycle management

`adaptive()` manages the relationship between entry availability and its position in the sorted collection.

- **`new`** registers a new entry and subscribes to its `Bus` lifecycle events.
- **`get`** extracts the highest-priority available entry, invokes `onAcquire`, and returns it.
- **`add`** invokes `onRelease` and re-enqueues the entry if it was acquired and its `Bus` is still alive.
- **`kill`** extracts an entry and removes its lifecycle listeners and associated metadata.

Entries are removed from the sorted collection when their `Bus` starts connecting or begins disconnecting. Their metadata is reset, and they become eligible for scheduling again after the `connected` event.

Unlike queue-based schedulers, this approach removes unavailable entries directly rather than leaving them in the collection until they are extracted.

## Built-in implementations

The package uses `adaptive()` to implement two ready-to-use scheduling policies:

- **`leastUsed`** — accumulates the number of acquisitions and prioritizes the lowest count.
- **`leastTimeWorked`** — accumulates the duration of usage periods and prioritizes the lowest total time.

See [Scheduling Algorithms](./algorithms.md) for details.
