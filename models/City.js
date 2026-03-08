import { Model } from '@/lib/model';

export class City extends Model {
  static tableName = 'cities_delivery';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    name: 'VARCHAR(100) UNIQUE NOT NULL',
    deliveryCharge: 'DECIMAL(10,2) DEFAULT 0',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  };
}
