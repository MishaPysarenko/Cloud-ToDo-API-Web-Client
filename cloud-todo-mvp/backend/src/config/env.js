function loadEnv() {
  return {
    port: Number(process.env.PORT || 8080),
    databaseUrl: process.env.DATABASE_URL || '',
    apiKey: process.env.API_KEY || 'dev-api-key',
    allowedOrigins: process.env.ALLOWED_ORIGINS || '*',
    logLevel: process.env.LOG_LEVEL || 'info'
  };
}

module.exports = { loadEnv };
