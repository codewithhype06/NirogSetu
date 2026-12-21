import { AppError } from '../middleware/errorHandler.js';
import { Appointment } from '../models/Appointment.js';
import { isValidIsoDate } from '../utils/validation.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toMinutes(hhmm = '09:00') {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

export function toTime24(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toTimeLabel(mins) {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export async function generateDoctorSlotsForDate(doctorProfile, dateIso) {
  if (!isValidIsoDate(dateIso)) {
    throw new AppError('date must be in YYYY-MM-DD format', 400);
  }
  const availability = doctorProfile.availability || {};
  const unavailableDates = availability.unavailableDates || [];
  if (unavailableDates.includes(dateIso)) {
    return { date: dateIso, slots: [], reason: 'Doctor unavailable on this date', bookedCount: 0, capacity: availability.dailyCapacity || 30 };
  }

  const dayCode = DAY_NAMES[new Date(`${dateIso}T00:00:00Z`).getUTCDay()];
  const workingDays = availability.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  if (!workingDays.includes(dayCode)) {
    return { date: dateIso, slots: [], reason: `Doctor does not work on ${dayCode}`, bookedCount: 0, capacity: availability.dailyCapacity || 30 };
  }

  const start = toMinutes(availability.startTime || '09:30');
  const end = toMinutes(availability.endTime || '17:00');
  const step = Number(availability.slotDuration || 15);
  const breakStart = availability.breakStart ? toMinutes(availability.breakStart) : null;
  const breakEnd = availability.breakEnd ? toMinutes(availability.breakEnd) : null;
  const capacity = Number(availability.dailyCapacity || 30);

  const existing = await Appointment.find({
    doctor: doctorProfile.user,
    date: dateIso,
    status: { $in: ['pending', 'confirmed', 'completed'] },
  }).select('slotKey status');

  const activeBookings = existing.filter((a) => a.status === 'pending' || a.status === 'confirmed');
  const bookedKeys = new Set(activeBookings.map((a) => a.slotKey));
  const blockedKeys = new Set(availability.blockedSlots || []);
  const capacityReached = existing.length >= capacity;

  const slots = [];
  for (let t = start; t + step <= end; t += step) {
    if (breakStart !== null && breakEnd !== null && t >= breakStart && t < breakEnd) {
      continue;
    }
    const time24 = toTime24(t);
    const slotKey = `${dateIso}|${time24}`;
    const isBooked = bookedKeys.has(slotKey);
    const isBlocked = blockedKeys.has(slotKey);
    const available = !isBooked && !isBlocked && !capacityReached;
    slots.push({
      key: slotKey,
      time24,
      label: toTimeLabel(t),
      available,
      reason: isBooked ? 'Booked' : isBlocked ? 'Blocked' : capacityReached ? 'Capacity Full' : 'Available',
    });
  }

  return {
    date: dateIso,
    slots,
    bookedCount: existing.length,
    capacity,
  };
}
