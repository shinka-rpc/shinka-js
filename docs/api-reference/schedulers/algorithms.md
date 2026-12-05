# Scheduling Algorithms

The package provides three ready-to-use scheduling policies. Each implements the `IScheduler` interface and can be passed directly to `Pool`.

## Round Robin

`roundRobin()` selects available connections in FIFO order. Each returned connection is placed back into the queue when it becomes available again, allowing acquisitions to be distributed sequentially across the pool.

## Least Used

`leastUsed()` prioritizes connections with the lowest number of previous acquisitions. Each acquisition increments the connection's usage counter, making less frequently selected connections more likely to be chosen next.

## Least Time Worked

`leastTimeWorked()` prioritizes connections with the lowest accumulated usage time. The duration of each usage period is measured between acquisition and release, allowing the scheduler to prefer connections that have spent less time serving consumers.

## Statistics lifecycle

The `leastUsed` and `leastTimeWorked` policies maintain statistics for individual runtime connections.

Statistics are reset when a connection transitions through its lifecycle. Once a runtime connection is terminated, its accumulated statistics are no longer relevant and are discarded.
