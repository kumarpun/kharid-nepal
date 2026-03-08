import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { User } from '@/models/User';
import { Product } from '@/models/Product';
import { Category } from '@/models/Category';
import { Order } from '@/models/Order';
import { OrderItem } from '@/models/OrderItem';
import { City } from '@/models/City';
import { Setting } from '@/models/Setting';
import { Conversation } from '@/models/Conversation';
import { Message } from '@/models/Message';
import { Subscription } from '@/models/Subscription';
import bcrypt from 'bcryptjs';

export async function GET() {
  try {
    // Create all tables
    await User.sync();
    await Product.sync();
    await Category.sync();
    await Order.sync();
    await OrderItem.sync();
    await City.sync();
    await Setting.sync();
    await Conversation.sync();
    await Message.sync();
    await Subscription.sync();

    // Add sellerId and status columns to order_items if missing
    try {
      await query('ALTER TABLE order_items ADD COLUMN sellerId INT DEFAULT NULL');
    } catch (e) {
      // Column already exists
    }
    try {
      await query("ALTER TABLE order_items ADD COLUMN status ENUM('pending','shipped','delivered','received') DEFAULT 'pending'");
    } catch (e) {
      // Column already exists - update enum to include 'received'
      try {
        await query("ALTER TABLE order_items MODIFY COLUMN status ENUM('pending','shipped','delivered','received') DEFAULT 'pending'");
      } catch (e2) {
        // ignore
      }
    }

    // Create default admin user if not exists
    const admin = await User.findOne({ email: 'admin@kharidnepal.com' });
    if (!admin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'Admin',
        email: 'admin@kharidnepal.com',
        password: hashedPassword,
        role: 'admin',
      });
    }

    // Create default categories if none exist
    const catCount = await Category.count();
    if (catCount === 0) {
      const defaultCategories = [
        'Electronics', 'Furniture', 'Vehicles', 'Clothing',
        'Books', 'Sports', 'Home Appliances', 'Mobile Phones',
        'Computers', 'Musical Instruments', 'Toys', 'Others'
      ];
      for (const name of defaultCategories) {
        await Category.create({ name });
      }
    }

    // Create default settings if none exist
    const settingsCount = await Setting.count();
    if (settingsCount === 0) {
      await Setting.create({ settingKey: 'deliveryCharge', value: '100' });
      await Setting.create({ settingKey: 'codEnabled', value: 'true' });
    }

    // Create default cities if none exist
    const cityCount = await City.count();
    if (cityCount === 0) {
      const defaultCities = [
        { name: 'Kathmandu', deliveryCharge: 100 },
        { name: 'Pokhara', deliveryCharge: 150 },
        { name: 'Lalitpur', deliveryCharge: 100 },
        { name: 'Bhaktapur', deliveryCharge: 120 },
        { name: 'Biratnagar', deliveryCharge: 200 },
        { name: 'Birgunj', deliveryCharge: 200 },
        { name: 'Dharan', deliveryCharge: 180 },
        { name: 'Butwal', deliveryCharge: 180 },
        { name: 'Chitwan', deliveryCharge: 150 },
        { name: 'Hetauda', deliveryCharge: 160 },
      ];
      for (const city of defaultCities) {
        await City.create(city);
      }
    }

    return NextResponse.json({
      message: 'Database initialized successfully',
      tables: ['users', 'products', 'categories', 'orders', 'order_items', 'cities_delivery', 'settings', 'conversations', 'messages', 'subscriptions'],
      defaultAdmin: 'admin@kharidnepal.com / admin123',
    });
  } catch (error) {
    console.error('DB init error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
