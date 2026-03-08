import { Model } from '@/lib/model';

export class Order extends Model {
  static tableName = 'orders';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    userId: 'INT NOT NULL',
    status: "ENUM('pending','confirmed','shipped','delivered','received','cancelled','returned') DEFAULT 'pending'",
    total: 'DECIMAL(10,2) NOT NULL',
    shippingName: 'VARCHAR(255)',
    shippingPhone: 'VARCHAR(20)',
    shippingAddress: 'TEXT',
    shippingCity: 'VARCHAR(100)',
    shippingState: 'VARCHAR(100)',
    shippingZip: 'VARCHAR(20)',
    paymentMethod: "ENUM('cod','online') DEFAULT 'cod'",
    paymentScreenshot: 'TEXT',
    paidAmount: 'DECIMAL(10,2) DEFAULT 0',
    paymentStatus: "ENUM('unpaid','review','confirmed') DEFAULT 'unpaid'",
    deliveryCharge: 'DECIMAL(10,2) DEFAULT 0',
    cancelReason: 'TEXT',
    returnReason: 'TEXT',
    returnImage: 'TEXT',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
    updated_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
  };
}
