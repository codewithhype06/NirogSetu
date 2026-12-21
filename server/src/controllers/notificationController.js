import { AppError } from '../middleware/errorHandler.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertObjectId, parsePagination } from '../utils/validation.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 30 });
  const filter = { recipient: req.authUser._id };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.authUser._id, read: false }),
  ]);

  res.status(200).json({
    success: true,
    items,
    unreadCount,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const id = assertObjectId(req.params.id, 'notificationId');
  const notif = await Notification.findOneAndUpdate(
    { _id: id, recipient: req.authUser._id },
    { read: true, readAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!notif) throw new AppError('Notification not found', 404);
  res.status(200).json({ success: true, notification: notif });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.authUser._id, read: false },
    { read: true, readAt: new Date() }
  );
  res.status(200).json({ success: true, updatedCount: result.modifiedCount });
});
