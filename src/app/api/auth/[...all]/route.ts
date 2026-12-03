import { route } from "@/lib/api/handler";
import { getAuth } from "@/lib/auth/auth";

// Better Auth serves sign-in, sign-up, sessions and OAuth callbacks from this one catch-all.
const handler = route((req) => getAuth().handler(req));
export { handler as GET, handler as POST };
