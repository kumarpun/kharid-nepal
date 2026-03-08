import { Model } from '@/lib/model';

export class Category extends Model {
  static tableName = 'categories';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    name: 'VARCHAR(100) UNIQUE NOT NULL',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  };
}
