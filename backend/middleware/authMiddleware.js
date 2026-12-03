import { store } from '../storage/store.js';
import { AppError } from '../utils/ExpressError.js';
import { verifyToken } from '../utils/jwt.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required.', 401);
    }

    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) {
      throw new AppError('Invalid or expired token.', 401);
    }

    const user = await store.findUserById(decoded.id);
    if (!user) {
      throw new AppError('User account no longer exists.', 401);
    }

    req.user = {
      id: user.id,
      name: user.name,
      businessName: user.businessName,
      number: user.number,
    };

    next();
  } catch (err) {
    next(err);
  }
}
