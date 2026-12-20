import { login } from './auth/login';
import { logout } from './auth/logout';
import { upload } from './books/upload';

export const server = {
  auth: { login, logout },
  books: { upload },
};
