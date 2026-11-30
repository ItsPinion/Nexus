import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
  timestamp: z.string().datetime(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiSuccessEnvelopeSchema = z.object({
  data: z.unknown(),
  meta: z.object({ requestId: z.string().uuid() }).catchall(z.unknown()),
});

export const apiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.unknown()),
    requestId: z.string().uuid(),
  }),
});

export type ApiSuccessEnvelope = z.infer<typeof apiSuccessEnvelopeSchema>;
export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;
