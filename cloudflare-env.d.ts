declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    ADMIN_EMAILS?: string;
    ADMIN_USER_IDS?: string;
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
    TRANSLATION_MODEL?: string;
    MAIL_BRIDGE_URL?: string;
    MAIL_BRIDGE_SECRET?: string;
    MAIL_SENDER_EMAIL?: string;
  }
}
