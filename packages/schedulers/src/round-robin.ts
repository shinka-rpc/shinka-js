import { FIFO } from "@shinka-rpc/collections";
import { Asynq } from "@shinka-rpc/concurrency";
import { queueBase } from "./queue-base";
import type { PoolEntry } from "@shinka-rpc/core";

export const roundRobin = <SO, TO>() =>
  queueBase(new Asynq<PoolEntry<SO, TO>>({ items: FIFO, waiters: FIFO }));
