export interface EnvConfig {
  NODE_ENV: string;
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CORS_ORIGIN: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_SECURE?: string;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  SMTP_FROM?: string;
  WHATSAPP_API_URL?: string;
  WHATSAPP_TOKEN?: string;
}

const REQUIRED_VARIABLES = ['DATABASE_URL', 'JWT_SECRET'] as const;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const missing = REQUIRED_VARIABLES.filter((key) => {
    const value = config[key];
    return value === undefined || value === null || String(value).trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(`Variables de entorno obligatorias ausentes: ${missing.join(', ')}`);
  }

  const port = Number(config.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('PORT debe ser un entero entre 1 y 65535');
  }

  return {
    NODE_ENV: String(config.NODE_ENV ?? 'development'),
    PORT: port,
    DATABASE_URL: String(config.DATABASE_URL),
    JWT_SECRET: String(config.JWT_SECRET),
    JWT_EXPIRES_IN: String(config.JWT_EXPIRES_IN ?? '1h'),
    CORS_ORIGIN: String(config.CORS_ORIGIN ?? 'http://localhost:5173'),
    SMTP_HOST: optionalString(config.SMTP_HOST),
    SMTP_PORT: optionalString(config.SMTP_PORT),
    SMTP_SECURE: optionalString(config.SMTP_SECURE),
    SMTP_USER: optionalString(config.SMTP_USER),
    SMTP_PASS: optionalString(config.SMTP_PASS),
    SMTP_FROM: optionalString(config.SMTP_FROM),
    WHATSAPP_API_URL: optionalString(config.WHATSAPP_API_URL),
    WHATSAPP_TOKEN: optionalString(config.WHATSAPP_TOKEN),
  };
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const normalized = String(value).trim();
  return normalized ? normalized : undefined;
}
