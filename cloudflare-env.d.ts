declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    STUDIO_ADMIN_EMAIL?: string;
    TELEGRAM_BOT_TOKEN?: string;
    TELEGRAM_BOT_USERNAME?: string;
    TELEGRAM_ADMIN_CHAT_ID?: string;
    TELEGRAM_WEBHOOK_SECRET?: string;
    TELEGRAM_LOGIN_CLIENT_ID?: string;
    TELEGRAM_LOGIN_CLIENT_SECRET?: string;
  }
}
