import { Model } from '@/lib/model';

export class User extends Model {
  static tableName = 'users';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    name: 'VARCHAR(255) NOT NULL',
    email: 'VARCHAR(255) UNIQUE NOT NULL',
    password: 'VARCHAR(255)',
    role: "ENUM('user','admin') DEFAULT 'user'",
    phone: 'VARCHAR(20)',
    address: 'TEXT',
    city: 'VARCHAR(100)',
    state: 'VARCHAR(100)',
    zip: 'VARCHAR(20)',
    resetToken: 'VARCHAR(255)',
    resetTokenExpiry: 'DATETIME',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
    updated_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  };
}
