import { Model } from '@/lib/model';

export class Setting extends Model {
  static tableName = 'settings';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    settingKey: 'VARCHAR(100) UNIQUE NOT NULL',
    value: 'TEXT',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
    updated_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  };
}
