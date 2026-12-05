# `@shinka-rpc/concurrency`

![minzip](https://badgen.net/bundlejs/minzip/@shinka-rpc%2Fconcurrency)

A collection of reusable asynchronous primitives and synchronization tools for JavaScript and TypeScript.

## Primitives

### [ReusablePromise](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/concurrency/reusable-promise.html)

A reusable Promise primitive that allows asynchronous operations to be coordinated through a promise whose underlying state can be reset and reused.

### [Semaphore](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/concurrency/semaphore.html)

A synchronization primitive that controls concurrent access to a shared resource by limiting the number of simultaneous holders. A **Mutex** is a special case of a semaphore with a capacity of one.

### [Asynq](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/concurrency/asynq.html)

An asynchronous FIFO queue that allows producers and consumers to exchange values without requiring them to operate at the same time.

### [CoalescingTransition](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/concurrency/coalescing-transition.html)

An asynchronous state transition primitive that coalesces concurrent requests targeting the same pending state, ensuring that equivalent transitions share a single execution.

### [TransitionQueue](https://shinka-rpc-js.readthedocs.io/0.1.x/api-reference/concurrency/transition-queue.html)

An asynchronous FIFO task queue that executes different asynchronous functions sequentially, preserving their submission order and independently handling their results.
