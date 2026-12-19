import { ADMIN_CREDENTIAL } from './adminCredentials.generated';

/**
 * Стартовые данные входа администратора. Значения создаёт команда npm run admin:init.
 * Пароль здесь не хранится, только соль и хеш.
 */
export const ADMIN_PASSWORD_SHA256 = ADMIN_CREDENTIAL.hash;
export { ADMIN_CREDENTIAL };
