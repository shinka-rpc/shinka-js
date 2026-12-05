import { FIFO } from "@shinka-rpc/collections";
import { adaptive, comparatorDesc } from "./adaptive";
import apiUsage from "./adaptive-api/usage";

export const leastUsed = () => adaptive(comparatorDesc, FIFO, apiUsage);
