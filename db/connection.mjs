export function connection(database) {
  return {
    host: "127.0.0.1",
    port: Number(process.env.DB_PORT || 5434),
    user: "sweety",
    database,
    password: process.env.POSTGRES_PASSWORD,
  };
}
