declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    ADMIN_EMAILS?: string;
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
  }
}
