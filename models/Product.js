import { Model } from '@/lib/model';

export class Product extends Model {
  static tableName = 'products';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    name: 'VARCHAR(255) NOT NULL',
    description: 'TEXT',
    price: 'DECIMAL(10,2) NOT NULL',
    images: 'JSON',
    category: 'VARCHAR(100)',
    condition_status: "ENUM('new','like_new','good','fair','poor') DEFAULT 'good'",
    sellerId: 'INT',
    sellerName: 'VARCHAR(255)',
    stock: 'INT DEFAULT 1',
    location: 'VARCHAR(255)',
    isActive: 'TINYINT(1) DEFAULT 1',
    isApproved: 'TINYINT(1) DEFAULT 0',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
    updated_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  };
}
