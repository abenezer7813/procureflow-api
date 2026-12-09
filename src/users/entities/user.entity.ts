import { Role } from '../../common/enums/role.enum.js';

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export type SafeUser = Omit<User, 'passwordHash'>;