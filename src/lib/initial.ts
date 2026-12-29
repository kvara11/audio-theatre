import "server-only";
import { getShow } from "./server";
import type { Initial } from "./clock";
export const initial = (play: string): Initial => ({ play, serverNow: Date.now(), show: getShow(play) });
