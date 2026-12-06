import { json } from "../_lib/http.js";

export const onRequestGet = () => json({ ok: true, time: new Date().toISOString() });
