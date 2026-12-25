// Local development. Vercel uses index.js directly.
import { env } from "./config/env.js";
import app from "./index.js";

app.listen(env.port, () => console.log(`API on ${env.port}`));
