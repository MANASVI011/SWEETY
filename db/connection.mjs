// Only local development and the dedicated test database use discrete settings.
export function connection(database, env = process.env) {
  if (database === "sweety" && env.DATABASE_URL) {
    return hostedConnection(env.DATABASE_URL);
  }
  if (database === "sweety" && env.VERCEL === "1") {
    throw new Error("Connect a dedicated Sweety database in Vercel.");
  }
  return {
    host: env.DB_HOST || "127.0.0.1",
    port: Number(env.DB_PORT || 5434),
    user: "sweety",
    database,
    password: env.POSTGRES_PASSWORD,
  };
}

export function hostedConnection(value) {
  // Never include the connection string in an error or an application log.
  if (!URL.canParse(value)) throw new Error("Invalid PostgreSQL URL");
  const url = new URL(value);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !url.username ||
    !url.password ||
    url.pathname.length < 2
  ) {
    throw new Error(
      "Expected a PostgreSQL URL with a host, role, password and database",
    );
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // pg can replace ssl settings when the provider supplies sslmode in the URL.
  const channelBinding = url.searchParams.get("channel_binding") === "require";
  url.search = "";
  return {
    connectionString: url.toString(),
    ssl: local ? false : { rejectUnauthorized: true },
    enableChannelBinding: channelBinding,
    connectionTimeoutMillis: 15000,
  };
}
