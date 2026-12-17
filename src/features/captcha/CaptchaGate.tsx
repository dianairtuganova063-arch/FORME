import { TextCaptcha } from './TextCaptcha';

/** Точка входа CAPTCHA для форм. Логика остаётся в TextCaptcha и captcha.ts. */
export function TextTitleCaptchaGate({ resetKey, onVerified }: { resetKey: number; onVerified: (v: boolean) => void }) {
  return <TextCaptcha resetKey={resetKey} onVerifiedChange={onVerified} />;
}
