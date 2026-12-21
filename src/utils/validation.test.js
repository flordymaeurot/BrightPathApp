// @ts-nocheck
import { isValidEmail, isStrongPassword, isValidPhone } from './validation';

test('valid email passes', () => expect(isValidEmail('a@b.com')).toBe(true));
test('invalid email fails', () => expect(isValidEmail('abc')).toBe(false));
test('weak password fails', () => expect(isStrongPassword('abc')).toBe(false));
test('strong password passes', () => expect(isStrongPassword('abc12345')).toBe(true));
test('short phone fails', () => expect(isValidPhone('123')).toBe(false));