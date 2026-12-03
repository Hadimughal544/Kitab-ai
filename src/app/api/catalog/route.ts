import { route } from "@/lib/api/handler";
import { getReadyBooks } from "@/lib/catalog";

export const GET = route(async () => Response.json(await getReadyBooks()));
