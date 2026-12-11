# Pool

`Pool` is an advanced connection manager for maintaining a reusable set of one-to-one connections.

Unlike [`Hub`](./hub.md), which exposes and manages individual [`Bus`](./bus.md) instances, `Pool` manages a collection of connections and provides them to consumers on demand.

```mermaid
flowchart LR
    P([Pool]) --- HUB([Hub])

    B1([Bus]) -.- P1([Peer])
    B2([Bus]) -.- P2([Peer])
    B3([Bus]) -.- P3([Peer])

    HUB --- B1
    HUB --- B2
    HUB --- B3
```

A connection acquired from the pool is exclusively owned by the caller until its proxy is disposed. The pool may also invalidate the proxy automatically when the underlying connection starts a lifecycle transition. Once released, the connection can become available for another consumer.

`Pool` is primarily intended for advanced use cases and as a building block for higher-level abstractions such as [`Server`](./server.md). Most applications should not need to use it directly.

## Installation

```bash
npm install @shinka-rpc/core
```

## Creating a Pool

A pool requires an `OutScope`, a transport, and a scheduler.

```ts
import { Pool } from "@shinka-rpc/core";

const pool = new Pool({ outscope, transport, scheduler });
```

See [`@shinka-rpc/outscope`](../outscope.md) for `OutScope`.

See [Transport documentation](../transports/) for transports.

See [Serializer documentation](../serializers/) for serializers.

See [LiMon documentation](../limons/) for liveness monitoring.

See [Exclusive Lock documentation](../exclusive-lock.md) for exclusive locking.

## Pool size

The pool size is controlled through the `size.target` property.

```ts
pool.size.target = 5;
```

This requests a pool containing five connections.

The target can be changed dynamically:

```ts
pool.size.target = 10;
pool.size.target = 3;
```

Increasing the target creates additional connections. Decreasing it stops available connections until the actual pool size approaches the new target.

Changing the target is asynchronous internally, but assigning it does not return a promise. The pool may temporarily contain more or fewer connections than requested while creation and shutdown operations are in progress.

The `size` property exposes four values:

| Property | Description |
| --- | --- |
| `target` | The requested number of connections. Can be assigned to change the pool size. |
| `actual` | The current number of created connections, including connections that are still transitioning. |
| `ready` | The number of connections currently available for acquisition. |
| `acquired` | The number of connections currently acquired by consumers. |

For example:

```ts
pool.size.target = 5;

console.log(pool.size.target);
console.log(pool.size.actual);
console.log(pool.size.ready);
console.log(pool.size.acquired);
```

`actual`, `ready`, and `acquired` are read-only.

A connection that is acquired is not counted as ready. A connection that is not currently started is also excluded from the ready count.

The pool converges toward the requested target as asynchronous operations complete and acquired connections are released.

## Acquiring a connection

Use `acquire()` to obtain an available connection:

```ts
const bus = await pool.acquire();

await bus.request("get-data", {});
```

If all connections are currently in use or unavailable, `acquire()` waits until a connection becomes available.

The returned object is a `BusProxy`, which exposes the same communication API as a `Bus` and additionally implements the disposal protocol.

## Releasing a connection

A connection must be released after use.

The recommended approach is JavaScript's explicit resource management:

```ts
using bus = await pool.acquire();

await bus.request("get-data", {});
```

When the scope ends, the connection is automatically returned to the pool.

The proxy can also be disposed explicitly:

```ts
const bus = await pool.acquire();

try {
  await bus.request("get-data", {});
} finally {
  bus.dispose();
}
```

After `dispose()` has been called, the proxy can no longer be used.

Its methods will throw instead of accessing the underlying connection.

## Scheduler

The pool delegates connection selection and acquisition-request queuing to a scheduler implementing `IScheduler`.

The scheduler is responsible for maintaining its own scheduling structures and tracking which connections are available. The pool does not prescribe a scheduling policy or expose internal queue state.

The scheduler contract is:

```ts
export type AbstractScheduler<T> = {
  new(value: T): void;
  kill(): Promise<T>;
  get(): Promise<T>;
  add(value: T): void;
};

export type IScheduler<SO, TO> =
  AbstractScheduler<PoolEntry<SO, TO>>;
```

The four operations have distinct responsibilities:

| Method | Description |
| --- | --- |
| `new(entry)` | Registers a newly created connection with the scheduler. Called once for each connection. |
| `kill()` | Selects and returns a connection for removal from the pool. It may wait until an entry becomes available. |
| `get()` | Asynchronously returns a working connection for an `acquire()` call. It waits when no connection is available. |
| `add(entry)` | Returns a released connection to the scheduler so it can become available for another acquisition. |

`new()` and `kill()` form the scheduler's connection-lifecycle interface. They allow a scheduler to register and remove any per-connection state or event listeners it needs. `get()` and `add()` form its runtime acquisition interface.

When the pool grows, it creates a `Bus`, creates its `PoolEntry`, and calls `scheduler.new(entry)`. When the pool shrinks, it awaits `scheduler.kill()` and then stops the returned `Bus`. Acquiring a connection calls `scheduler.get()`. Releasing its proxy invokes the entry's disposal callback, which calls `scheduler.add(entry)`.

**`get()` must resolve only with a working connection that is ready for acquisition.** It must not return a candidate that still needs to be checked or whose lifecycle transition has not completed. A transitioning or disconnected `Bus` must never be returned to a consumer. The scheduler is responsible for keeping its own state consistent with the lifecycle events of each `Bus`.

See [Scheduler implementations](../schedulers/) for the schedulers provided by `@shinka-rpc/schedulers` and their individual documentation.

### PoolEntry

The scheduler operates on `PoolEntry` objects:

```ts
export type PoolEntry<SO, TO> = readonly [
  bus: IBus<SO, TO>,
  dispose: () => void,
];
```

The tuple contains:

| Index | Element | Description |
| --- | --- | --- |
| `0` | `bus` | The underlying connection. |
| `1` | `dispose` | Callback that releases the acquired proxy and returns the entry to the scheduler. |

The tuple is read-only. The scheduler can use the `Bus` to observe its lifecycle and can maintain additional metadata in its own data structures, but it must not modify the entry or invoke its `dispose` callback. The callback is used by the pool's `BusProxy` when the consumer releases the proxy.

The scheduler is free to maintain any additional per-entry metadata it needs. Such metadata is an implementation detail of the scheduler and is not part of `PoolEntry` or the pool's public configuration.

## Requests and data events

`Pool` exposes the same user-level request and data-event handlers as `Hub`.

```ts
pool.onRequest("get-data", async (data, bus) => {
  return await getData(data);
});
```

The `bus` argument identifies the connection that received the request.

Data events can be handled in the same way:

```ts
pool.onDataEvent("message", (data, bus) => {
  console.log("Received from:", bus);
  console.log(data);
});
```

Handlers are shared by all connections managed by the pool. They are registered independently of individual connections and are available before the first `Bus` is created.

## Connection events

Connection lifecycle events are also shared across the pool:

```ts
pool.addEventListener("connected", (bus) => {
  console.log("Connected:", bus);
});

pool.addEventListener("disconnected", (bus) => {
  console.log("Disconnected:", bus);
});

pool.addEventListener("error", console.error);
```

These events are delegated to the underlying `Hub`.

The pool manages connection recovery internally. A disconnected connection is not available for acquisition until it has been started again.

## Communication through an acquired connection

An acquired `BusProxy` provides the regular bus communication API:

```ts
using bus = await pool.acquire();

await bus.request("get-data", data);
bus.dataEvent("status", { state: "ready" });

const latency = await bus.ping();
```

The proxy also exposes `start()`, `stop()`, and `restart()`. These methods operate on the underlying `Bus`, but a lifecycle transition invalidates the current proxy. For example, after calling `restart()`, the caller must not use that proxy again, even after the connection has reconnected. A later acquisition returns a new proxy.

The proxy exposes:

- `request()`
- `dataEvent()`
- `start()`
- `stop()`
- `restart()`
- `ping()`
- `exclusiveLock()`
- `addEventListener()`
- `removeEventListener()`
- `extra`
- `dispose()`

The communication methods operate on the specific connection acquired by the caller.

## Bidirectional communication

A pool does not restrict communication to requests initiated by the pool.

Remote peers can send requests and data events to any connection managed by the pool, regardless of whether that connection is currently acquired.

For example:

```ts
pool.onRequest("message", async (data, bus) => {
  console.log("Received from peer:", data);

  bus.dataEvent("ack", { received: true });
});
```

This distinction is important: **acquisition controls local ownership of a connection, not whether the connection can receive remote messages.**

## Example

```ts
import { Pool } from "@shinka-rpc/core";

// `scheduler` is an IScheduler implementation from @shinka-rpc/schedulers.
const pool = new Pool({ outscope, transport, scheduler });

pool.size.target = 5;

using bus = await pool.acquire();

const result = await bus.request("get-data", { id: 42 });

console.log(result);
```

When the `using` block ends, the connection is returned to the pool and can be acquired by another consumer.

## Configuration

```ts
type PoolProps<SO, TO, TC> = ClientProps<SO, TO, TC> & {
  scheduler: AbstractScheduler<any>;
};
```

The pool accepts the connection configuration used to create its underlying buses, along with a required scheduler.

### `outscope`

Defines the lifetime of the execution scope in which the pool operates.

See [`@shinka-rpc/outscope`](../outscope.md).

### `transport`

The transport used to create each connection in the pool.

See [Transport documentation](../transports/).

### `serializer`

The serializer used by connections created by the pool.

See [Serializer documentation](../serializers/).

### `scheduler`

Controls how available connections are selected and how pending `acquire()` calls are queued.

This option is required.

See [Scheduler](#scheduler) for the scheduler contract and [Scheduler implementations](../schedulers/) for available implementations.

### `limon`

Configures the optional Liveness Monitor for connections created by the pool.

See [LiMon documentation](../limons/).

### `lock`

Configures the exclusive-lock implementation used by connections created by the pool.

See [Exclusive Lock documentation](../exclusive-lock.md).

### `responseTimeout`

Specifies the default request timeout for connections created by the pool.

If omitted, the package default is used.

### `onTransportContext`

Optional callback forwarded to the `Bus` instances created by the pool.

It is invoked synchronously after the transport and serializer readiness hooks have been called.

See [Transport Context](./transport-context.md) for the callback signature, invocation timing, and context lifetime.

### `onEstablish`

Optional asynchronous callback forwarded to the `Bus` instances created by the pool.

It is invoked as the final startup stage, immediately before the `Bus` is registered in the `OutScope`. At this point, the connection can already exchange requests and data events, even though its lifecycle state is still `STARTING` and `bus.alive` is `false`.

This callback can be used to perform an application-level handshake, such as authentication or authorization, before the connection becomes fully established.

The pool's shared request and data-event handlers are available during this callback, including handlers registered before the first `Bus` is created. Therefore, a handshake can use the regular `Bus` communication API and the pool's shared handlers.

If the callback throws or its returned promise rejects, startup fails and the normal `Bus` startup cleanup is performed. The connection is not made available for acquisition.

The callback is invoked for every transport initialization, including when a connection is restarted.

See [Bus](./bus.md) for the startup lifecycle and callback details.

## API

### `acquire()`

Acquires an available connection from the pool.

```ts
pool.acquire(): Promise<DisposableIBus<SO, TO>>
```

The promise remains pending until a connection becomes available.

The returned proxy must be disposed after use.

### `size`

Gets the pool size information and allows changing the target size.

```ts
pool.size: PoolSize
```

The `PoolSize` interface is:

```ts
type PoolSize = {
  target: number;
  ready: number;
  actual: number;
  acquired: number;
};
```

Assigning a new value to `target` requests a resize:

```ts
pool.size.target = 5;
```

The target must be a non-negative safe integer. Otherwise, the setter throws an error.

Resizing is asynchronous. The setter does not return a promise, and the actual size may temporarily differ from the target.

### `onRequest()`

Registers a request handler shared by all connections.

```ts
pool.onRequest(key, callback, metadata?)
```

### `onDataEvent()`

Registers a data-event handler shared by all connections.

```ts
pool.onDataEvent(key, callback);
```

### `addEventListener()`

Registers a connection lifecycle event listener.

```ts
pool.addEventListener(type, listener);
```

### `removeEventListener()`

Removes a connection lifecycle event listener.

```ts
pool.removeEventListener(type, listener);
```

### `extra`

An application-defined object shared with the underlying hub.

```ts
pool.extra.someValue = value;
```

`extra` is not interpreted by `@shinka-rpc/core`.

This property is independent of any metadata a scheduler may maintain internally for individual connections.

## Pool vs. Hub

Both `Pool` and `Hub` manage multiple connections, but they solve different problems.

| | `Hub` | `Pool` |
| --- | --- | --- |
| Primary purpose | Manage connections | Reuse connections |
| Connection access | Directly through `Bus` | Through `acquire()` |
| Connection ownership | Application-managed | Pool-managed |
| Scheduling | Not required | Required |
| Reuse | Manual | Built in |
| Release | `Bus.stop()` / lifecycle | `dispose()` |
| Typical use | Connection management | Concurrent workloads |

A `Hub` is appropriate when the application needs to manage individual connections directly.

A `Pool` is appropriate when the application needs a bounded set of reusable connections and multiple consumers need access to them.

## Advanced usage

`Pool` is intentionally a low-level abstraction. It exposes scheduling and connection-management primitives rather than prescribing a particular pooling strategy.

Most applications should use [`Client`](./client.md) for one-to-one communication or [`Server`](./server.md) for higher-level server-side connection management.

Use `Pool` directly when the application needs explicit control over:

- pool size;
- connection acquisition;
- connection reuse;
- scheduling policy;
- scheduler implementation;
- connection-level ownership;
- shared request and event handlers.
