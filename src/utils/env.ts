import z from "zod";
import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
  TOKEN: z.string(),
  CLIENT_ID: z.string(),
  MONGO_URI: z.string(),
  ANALYTICS_API_URL: z.string()
});

export const ENV = envSchema.parse(process.env);
export type EnvSchemaType = z.infer<typeof envSchema>;
