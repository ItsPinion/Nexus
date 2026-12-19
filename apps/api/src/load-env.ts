import dotenv from "dotenv";

// Local overrides are ignored by Git and take precedence over shared .env values.
// In Vercel, deploy-time environment variables continue to provide the configuration.
dotenv.config({ path: [".env.local", ".env"] });
