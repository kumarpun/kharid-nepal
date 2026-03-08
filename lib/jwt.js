import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'kharid-nepal-jwt-secret';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'kharid-nepal-refresh-secret';

export function generateAccessToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '3d' }
  );
}

export function generateRefreshToken(user) {
  return jwt.sign(
    { id: user.id },
    REFRESH_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}
