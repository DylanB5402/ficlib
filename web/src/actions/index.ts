import { login } from './auth/login';
import { logout } from './auth/logout';
import { upload } from './books/upload';
import { enqueue } from './books/enqueue';
import { remove } from './books/delete';

export const server = {
  auth: { login, logout },
  books: { upload, enqueue, delete: remove },
};
