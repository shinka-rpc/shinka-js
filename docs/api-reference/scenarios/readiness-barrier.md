# `readinessBarrier`

`readinessBarrier` creates a reusable asynchronous barrier that represents the readiness of an `IBus`.

A bus being connected does not necessarily mean it is ready for use. The application may need to authenticate, refresh credentials, or perform other connection-specific initialization before the bus becomes available.

Such initialization should be performed through the bus's `onEstablish` callback. `readinessBarrier` provides a way to coordinate application operations with the resulting readiness state without coupling them directly to the bus lifecycle events.

## Usage

```ts
import { readinessBarrier } from "@shinka-rpc/scenarios";

const ready = readinessBarrier(client);

{
  await ready;
  const data = await client.request("get-data");
}
```

The returned promise resolves when the bus has successfully completed its establishment and entered the connected state.

## API

```ts
function readinessBarrier<SO, TO>(bus: IBus<SO, TO>): ReusablePromise<void>;
```

| Parameter | Description |
| --- | --- |
| `bus` | The bus whose readiness is being tracked. |

Returns a `ReusablePromise<void>` that can be awaited across multiple connection cycles.

## Lifecycle

The barrier follows the bus lifecycle:

- **`connecting`** — resets the barrier.
- **`connected`** — resolves the barrier.
- **`disconnecting`** — resets the barrier.
- **`disconnected`** — resets the barrier.

The barrier is reusable. Whenever the bus starts a new connection cycle, its previously established readiness is invalidated. It becomes ready again only after the new connection has been successfully established.

Connection-specific initialization, including authentication, is performed by `onEstablish` as part of the bus startup lifecycle. The `connected` event is emitted only after this initialization succeeds.

```mermaid
stateDiagram-v2
    state "Not ready" as NotReady
    state "Ready" as Ready

    [*] --> NotReady
    NotReady --> Ready: connected
    Ready --> NotReady: connecting / disconnecting / disconnected
    NotReady --> Ready: connected
```

## Failure handling

If `onEstablish` throws an exception or returns a rejected promise, the bus startup fails and the bus is stopped.

Since the `connected` event is not emitted for a failed establishment, the barrier does not resolve. It remains closed until a subsequent successful connection.

A failed establishment does not automatically reject the returned promise. Applications waiting on the barrier should manage cancellation separately if they need to stop waiting.

If `onEstablish` never settles, the bus cannot complete its startup, and the barrier remains closed. The callback is responsible for its own timeout and cancellation policies.

## Important

`readinessBarrier` coordinates application code; it does not prevent the bus from sending requests before the barrier resolves. Operations that require a ready connection must explicitly await the returned promise.

The barrier only tracks the bus lifecycle. It does not perform authentication, initialization, or other connection-specific operations itself.
