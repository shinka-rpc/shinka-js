import { FIFO } from "@shinka-rpc/collections";
import { Asynq } from "@shinka-rpc/concurrency";
import { queueBased } from "./queue-based";
import type { PoolEntry } from "@shinka-rpc/core";

export const roundRobin = <SO, TO>() =>
  queueBased(new Asynq<PoolEntry<SO, TO>>({ items: FIFO, waiters: FIFO }));
