import { query, getConnection } from './db';

export class Model {
  static tableName = '';
  static columns = {};

  static async sync() {
    const cols = Object.entries(this.columns)
      .map(([name, def]) => `${name} ${def}`)
      .join(',\n  ');

    const sql = `CREATE TABLE IF NOT EXISTS ${this.tableName} (\n  ${cols}\n)`;
    await query(sql);
  }

  static async findAll({ where = {}, orderBy = 'created_at DESC', limit, offset, conditions = [] } = {}) {
    let sql = `SELECT * FROM ${this.tableName}`;
    const params = [];
    const clauses = [...conditions];

    for (const [key, value] of Object.entries(where)) {
      clauses.push(`${key} = ?`);
      params.push(value);
    }

    if (clauses.length > 0) {
      sql += ' WHERE ' + clauses.join(' AND ');
    }
    if (orderBy) sql += ` ORDER BY ${orderBy}`;
    if (limit) {
      sql += ` LIMIT ?`;
      params.push(String(limit));
    }
    if (offset) {
      sql += ` OFFSET ?`;
      params.push(String(offset));
    }

    return query(sql, params);
  }

  static async findOne(where = {}) {
    const results = await this.findAll({ where, limit: 1 });
    return results[0] || null;
  }

  static async findById(id) {
    return this.findOne({ id });
  }

  static async count({ where = {}, conditions = [] } = {}) {
    let sql = `SELECT COUNT(*) as total FROM ${this.tableName}`;
    const params = [];
    const clauses = [...conditions];

    for (const [key, value] of Object.entries(where)) {
      clauses.push(`${key} = ?`);
      params.push(value);
    }

    if (clauses.length > 0) {
      sql += ' WHERE ' + clauses.join(' AND ');
    }

    const rows = await query(sql, params);
    return rows[0].total;
  }

  static async create(data) {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map(() => '?').join(', ');

    const sql = `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
    const result = await query(sql, values);
    return { id: result.insertId, ...data };
  }

  static async update(id, data) {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const setClause = keys.map((k) => `${k} = ?`).join(', ');

    const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE id = ?`;
    await query(sql, [...values, id]);
    return this.findById(id);
  }

  static async delete(id) {
    const sql = `DELETE FROM ${this.tableName} WHERE id = ?`;
    await query(sql, [id]);
    return true;
  }
}
