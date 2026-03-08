import { Model } from '@/lib/model';

export class Message extends Model {
  static tableName = 'messages';
  static columns = {
    id: 'INT AUTO_INCREMENT PRIMARY KEY',
    conversationId: 'INT NOT NULL',
    senderId: 'INT NOT NULL',
    message: 'TEXT NOT NULL',
    isRead: 'TINYINT DEFAULT 0',
    created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  };
}
