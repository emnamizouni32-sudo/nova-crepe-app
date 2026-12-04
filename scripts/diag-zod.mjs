import { z } from "zod";
const legerete = z.number().int("a").min(1, "b").max(5, "c");
const r = z.object({ legerete: legerete.optional() }).safeParse({ legerete: 9 });
console.log("succès :", r.success);
console.log("message :", r.error?.issues[0]?.message);