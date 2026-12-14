import { login } from './auth/login';
import { logout } from './auth/logout';

export const server = {
  auth: { login, logout },
};
