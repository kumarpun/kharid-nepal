import { Model } from '@/lib/model';

export class Conversation extends Model {
  static tableName = 'conversations';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    user1Id: 'INT NOT NULL',
    user2Id: 'INT NOT NULL',
    productId: 'INT DEFAULT NULL',
    lastMessage: 'TEXT',
    lastMessageAt: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  };
}
