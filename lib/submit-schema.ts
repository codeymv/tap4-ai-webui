import { z } from 'zod';

const submissionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  url: z
    .string()
    .url()
    .max(2048)
    .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol)),
  // Accepted for backwards compatibility with older clients, but the verified Google email is authoritative.
  email: z.string().email().max(254).optional(),
});

export default submissionSchema;
