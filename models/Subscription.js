import { Model } from '@/lib/model';

export class Subscription extends Model {
  static tableName = 'subscriptions';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    userId: 'INT NOT NULL',
    plan: "ENUM('basic','premium') DEFAULT 'basic'",
    status: "ENUM('pending','active','expired') DEFAULT 'pending'",
    startDate: 'TIMESTAMP NULL',
    endDate: 'TIMESTAMP NULL',
    paymentScreenshot: 'TEXT',
    paidAmount: 'DECIMAL(10,2) DEFAULT 0',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  };
}
