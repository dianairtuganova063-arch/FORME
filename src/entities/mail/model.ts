import { z } from 'zod';

/** Имитация письма покупателю. Реальная отправка не выполняется: письмо хранится в личном кабинете. */
export const MailSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  orderId: z.string().min(1).nullable(),
  subject: z.string().min(1),
  body: z.string().min(1),
  createdAt: z.string(),
  read: z.boolean(),
});
export type Mail = z.infer<typeof MailSchema>;
