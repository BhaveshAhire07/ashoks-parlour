export const getLocalTodayISO = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Parses both 24-hour ("14:30") and 12-hour ("02:30 PM") strings
export const parseTimeToHoursMinutes = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') return null;
    const trimmed = timeStr.trim();
    const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (!match) return null;

    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const modifier = match[3]?.toUpperCase();

    if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
        return null;
    }

    if (modifier) {
        if (hours < 1 || hours > 12) return null;
        if (hours === 12) hours = 0;
        if (modifier === 'PM') hours += 12;
    } else if (hours < 0 || hours > 23) {
        return null;
    }

    return { hours, minutes };
};

export const formatDisplayTime = (timeStr) => {
    const parsed = parseTimeToHoursMinutes(timeStr);
    if (!parsed) return timeStr || '—';
    const period = parsed.hours >= 12 ? 'PM' : 'AM';
    const displayHour = parsed.hours % 12 || 12;
    return `${String(displayHour).padStart(2, '0')}:${String(parsed.minutes).padStart(2, '0')} ${period}`;
};

export const formatShortDate = (dateStr) => {
    if (!dateStr) return '—';
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
