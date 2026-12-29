import "server-only";
import { getShow } from "./server";
import type { Initial } from "./clock";
export const initial = (): Initial => ({ serverNow: Date.now(), show: getShow() });
