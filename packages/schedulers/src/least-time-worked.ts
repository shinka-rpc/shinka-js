import { FIFO } from "@shinka-rpc/collections";
import { adaptive, comparatorDesc } from "./adaptive";
import apiBusiness from "./adaptive-api/time-worked";

export const leastTimeWorked = () =>
  adaptive(comparatorDesc, FIFO, apiBusiness);
