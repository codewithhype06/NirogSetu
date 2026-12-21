import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

/**
 * Generates slot strings (e.g. "09:30 AM") from doctor availability config.
 */
export function generateDoctorSlots(doctor, dateIso, existingAppointments = []) {
  if (!doctor || !dateIso) return [];
  const availability = doctor.availability;
  if (!availability) return [];

  if (availability.unavailableDates?.includes(dateIso)) {
    return [];
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayCode = dayNames[new Date(`${dateIso}T00:00:00`).getDay()];
  if (availability.workingDays && !availability.workingDays.includes(dayCode)) {
    return [];
  }

  const toMinutes = (hhmm) => {
    const [h, m] = (hhmm || '09:00').split(':').map(Number);
    return h * 60 + m;
  };

  const toLabel = (mins) => {
    const h24 = Math.floor(mins / 60);
    const m = mins % 60;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  const to24 = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const start = toMinutes(availability.startTime || '09:30');
  const end = toMinutes(availability.endTime || '17:00');
  const step = Number(availability.slotDuration || 15);
  const breakStart = availability.breakStart ? toMinutes(availability.breakStart) : null;
  const breakEnd = availability.breakEnd ? toMinutes(availability.breakEnd) : null;

  const bookedKeys = new Set(
    existingAppointments
      .filter((a) => a.doctorId === doctor.id && a.date === dateIso && a.status !== 'Cancelled')
      .map((a) => a.slotKey)
  );
  const blockedKeys = new Set(availability.blockedSlots || []);

  const slots = [];
  for (let t = start; t + step <= end; t += step) {
    if (breakStart !== null && breakEnd !== null && t >= breakStart && t < breakEnd) {
      continue;
    }
    const slotKey = `${dateIso}|${to24(t)}`;
    const isBlocked = blockedKeys.has(slotKey);
    const isBooked = bookedKeys.has(slotKey);
    slots.push({
      key: slotKey,
      time24: to24(t),
      label: toLabel(t),
      available: !isBlocked && !isBooked,
      reason: isBooked ? 'Booked' : isBlocked ? 'Blocked' : 'Available',
    });
  }
  return slots;
}

export const doctorService = {
  async getDoctors(localDoctors) {
    if (!USE_MOCK_API) return axiosClient.get('/doctors');
    return localDoctors;
  },

  async updateAvailability(doctorId, availability) {
    if (!USE_MOCK_API) return axiosClient.put(`/doctors/${doctorId}/availability`, availability);
    return { doctorId, availability };
  },
};
