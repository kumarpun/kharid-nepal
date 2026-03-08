import { Model } from '@/lib/model';

export class OrderItem extends Model {
  static tableName = 'order_items';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    orderId: 'INT NOT NULL',
    productId: 'INT NOT NULL',
    sellerId: 'INT DEFAULT NULL',
    quantity: 'INT NOT NULL DEFAULT 1',
    price: 'DECIMAL(10,2) NOT NULL',
    status: "ENUM('pending','shipped','delivered','received') DEFAULT 'pending'",
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  };
}
