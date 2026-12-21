import {
  getCurrentUser,
  invalidateUserSessions,
  login,
  registerPatient,
} from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const result = await registerPatient(req.body);
  res.status(201).json({ success: true, ...result });
});

export const createSession = asyncHandler(async (req, res) => {
  const result = await login(req.body);
  res.status(200).json({ success: true, ...result });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.authUser._id);
  res.status(200).json({ success: true, user });
});

export const logout = asyncHandler(async (req, res) => {
  await invalidateUserSessions(req.authUser._id);
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});
