import bcrypt from 'bcryptjs';

import { store } from '../storage/store.js';
import { AppError } from '../utils/ExpressError.js';
import { signToken } from '../utils/jwt.js';
import { successResponse } from '../utils/responseHandler.js';

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    businessName: user.businessName,
    number: user.number,
  };
}

function normalizePhone(number) {
  return String(number ?? '').replace(/\D/g, '');
}

export const registerController = async (req, res) => {
  const { name, businessName, number, password } = req.body ?? {};
  const cleanedNumber = normalizePhone(number);

  if (!name?.trim() || !businessName?.trim()) {
    throw new AppError('Name and business name are required.', 400);
  }
  if (cleanedNumber.length < 10) {
    throw new AppError('Please enter a valid 10-digit mobile number.', 400);
  }
  if (!password || String(password).trim().length < 4) {
    throw new AppError('Password must be at least 4 characters.', 400);
  }

  const existing = await store.findUserByNumber(cleanedNumber);
  if (existing) {
    throw new AppError('An account with this mobile number already exists.', 409);
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const created = await store.createUser({
    name: name.trim(),
    businessName: businessName.trim(),
    number: cleanedNumber,
    password: hashedPassword,
  });

  const token = signToken({ id: created.id, number: created.number });
  return successResponse(res, 201, 'Account created successfully', {
    token,
    user: sanitizeUser(created),
  });
};

export const loginController = async (req, res) => {
  const { number, password } = req.body ?? {};
  const cleanedNumber = normalizePhone(number);

  if (cleanedNumber.length < 10 || !password) {
    throw new AppError('Mobile number and password are required.', 400);
  }

  const user = await store.findUserByNumber(cleanedNumber);
  if (!user) {
    throw new AppError('Invalid mobile number or password.', 401);
  }

  const isMatch = await bcrypt.compare(String(password), user.password);
  if (!isMatch) {
    throw new AppError('Invalid mobile number or password.', 401);
  }

  const token = signToken({ id: user.id, number: user.number });
  return successResponse(res, 200, 'Login successful', {
    token,
    user: sanitizeUser(user),
  });
};

export const getMeController = async (req, res) => {
  return successResponse(res, 200, 'Profile fetched', {
    user: req.user,
  });
};

export const updateMeController = async (req, res) => {
  const { name, businessName } = req.body ?? {};
  const updates = {};
  if (typeof name === 'string' && name.trim()) {
    updates.name = name.trim();
  }
  if (typeof businessName === 'string' && businessName.trim()) {
    updates.businessName = businessName.trim();
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid profile fields provided.', 400);
  }

  const updated = await store.updateUser(req.user.id, updates);
  if (!updated) {
    throw new AppError('User not found.', 404);
  }

  return successResponse(res, 200, 'Profile updated', {
    user: sanitizeUser(updated),
  });
};
