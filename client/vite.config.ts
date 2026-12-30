import { Agent } from "node:https";
import { defineConfig, loadEnv, type ProxyOptions } from "vite";

// Share the deployed API without putting a Neon credential on the developer's Mac.
const liveApi: ProxyOptions = {
  target: "https://sweety-zeta.vercel.app",
  changeOrigin: true,
  secure: true,
  agent: new Agent({ proxyEnv: process.env }),
  // Localhost ports share cookies. Forward only this mode's session.
  bypass(request) {
    const token = request.headers.cookie?.match(
      /(?:^|;\s*)sweety_live=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    delete request.headers.authorization;
    delete request.headers.cookie;
    if (token) request.headers.cookie = "sid=" + token;
    return undefined;
  },
  configure(proxy) {
    proxy.on("proxyRes", (response) => {
      const cookies = response.headers["set-cookie"];
      if (cookies)
        response.headers["set-cookie"] = cookies
          .filter((cookie) => cookie.startsWith("sid="))
          .map((cookie) => cookie.replace(/^sid=/, "sweety_live="));
    });
  },
};

export default defineConfig(({ command, mode }) => {
  const shared =
    command === "serve" &&
    (mode === "shared" ||
      loadEnv(mode, process.cwd(), "SWEETY_").SWEETY_USE_LIVE_API === "true");
  return {
    define: { "import.meta.env.SHARED_API": JSON.stringify(shared) },
    server: {
      ...(shared && {
        host: "localhost",
        port: 5174,
        strictPort: true,
        cors: false,
      }),
      proxy: { "/api/": shared ? liveApi : "http://127.0.0.1:3000" },
    },
  };
});
