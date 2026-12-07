// Lance la simulation d'équilibrage dans Node : Vite charge le TypeScript (et les imports JSON) de src/, sans navigateur.
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
});
let code = 0;
try {
  const cli = await server.ssrLoadModule("/src/sim/cli.ts");
  console.log(cli.main(process.argv.slice(2)));
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  code = 1;
} finally {
  await server.close();
}
process.exit(code);
