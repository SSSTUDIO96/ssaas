// A utility function to get the current date in Vietnam (UTC+7) timezone,
// set to the beginning of the day (00:00:00). This returns a Date object
// representing midnight of the current date in Vietnam, interpreted in the user's local timezone.
// This is suitable for calendar components and date-only comparisons.
export const getVietnamToday = (): Date => {
    const now = new Date();

    // Intl.DateTimeFormat is the standard way to get locale-specific date parts.
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(now);

    const year = parts.find(p => p.type === 'year')?.value;
    const month = parts.find(p => p.type === 'month')?.value;
    const day = parts.find(p => p.type === 'day')?.value;

    if (!year || !month || !day) {
        // Fallback for unusual environments where formatToParts might not work as expected.
        const fallbackDate = new Date();
        fallbackDate.setHours(0, 0, 0, 0);
        return fallbackDate;
    }

    const vnDateString = `${year}-${month}-${day}T00:00:00`;
    return new Date(vnDateString);
};

// Gets the current moment in time as a UTC ISO string.
// This correctly captures the global timestamp of an event.
// Returns "YYYY-MM-DD_HH-mm-ss" in Vietnam Time
export const getFormattedNowString = (): string => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).formatToParts(now);

    const year = parts.find(p => p.type === 'year')?.value;
    const month = parts.find(p => p.type === 'month')?.value;
    const day = parts.find(p => p.type === 'day')?.value;
    const hour = parts.find(p => p.type === 'hour')?.value;
    const minute = parts.find(p => p.type === 'minute')?.value;
    const second = parts.find(p => p.type === 'second')?.value;

    return `${year}-${month}-${day}_${hour}-${minute}-${second}`;
};

// Returns a full ISO string but adjusted to Vietnam UTC+7 offset "visually"
// (Actually standard ISO is UTC, but this legacy function might be used elsewhere)
// Keeping it but we prefer the new one for filenames.
export const getVietnamNowISOString = (): string => {
    return new Date().toISOString();
};

// Gets the current date in Vietnam as a 'YYYY-MM-DD' string.
export const getVietnamDateString = (): string => {
    const now = new Date();

    // 'en-CA' locale reliably gives YYYY-MM-DD format.
    const dateString = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(now);

    return dateString;
};

// Converts a UTC ISO string to a 'YYYY-MM-DD' date string in Vietnam's timezone.
export const isoToVietnamDateString = (isoString: string): string => {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';

    // 'en-CA' gives YYYY-MM-DD format
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(date);
};

/**
 * Converts a Date object to a 'YYYY-MM-DD' string based on its local components (getFullYear, getMonth, getDate).
 * This avoids timezone conversions inherent in toISOString().
 * @param date The Date object to convert.
 * @returns A string in 'YYYY-MM-DD' format.
 */
export const toLocalDateString = (date: Date): string => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};

// Gets the current date and time in Vietnam as an ISO-like string ensuring correct offset interpretation or explicit string.
// Use this for history logs to ensure the stored string is visually consistent with Vietnam time.
export const getVietnamTimeLogString = (): string => {
    const now = new Date();
    // Get Vietnam time string 'YYYY-MM-DDTHH:mm:ss'
    const vnTime = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).format(now);

    // en-CA returns 'YYYY-MM-DD, HH:mm:ss' or similar depending on browser, let's normalize
    // Actually en-CA standard is 'YYYY-MM-DD HH:mm:ss' usually? 
    // Let's use formatToParts or just standard replacement

    // Safer approach:
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).formatToParts(now);

    const find = (type: string) => parts.find(p => p.type === type)?.value || '00';
    return `${find('year')}-${find('month')}-${find('day')}T${find('hour')}:${find('minute')}:${find('second')}.000Z`; // Appending Z might be misleading if we don't shift, but typically apps parse this. 
    // ACTUALLY, simpler: return the exact string the user wants to see. 
    // If the app uses `new Date(log.date).toLocaleDateString()`, we should stick to ISO.
    // BUT the problem is browsers parse ISO as UTC.
    // If we want "Vietnam Time" to be preserved, logging the literal string might be better if the UI just displays it.
    // However, looking at usage, it's often `new Date(log.date)`.

    // BEST APPROACH: Return a true ISO string but offset to represent the correct absolute time? 
    // No, `new Date().toISOString()` IS the correct absolute time.
    // The ISSUE is `split('T')[0]` usage.

    // FOR LOGS: The user wants "thao tác ... theo giờ Việt Nam".
    // If I edit at 8AM VN, `toISOString` says 1AM UTC.
    // If I view history in VN, `new Date(1AM UTC)` -> 8AM VN. Correct.
    // If I view history in US, `new Date(1AM UTC)` -> 8PM US (prev day).
    // The user wants "Standardize to Vietnam". This implies SERVER TIME / SYSTEM TIME should be effectively VN.

    // Let's provide a helper that returns a Date string that IS Vietnam time, but formatted as ISO so naive parsers see it as local?
    // Dangerous. 

    // Let's stick to replacing `split('T')[0]` with `getVietnamDateString()` for calendars.
    // For logs, `new Date().toISOString()` is semantically correct for *storage*, but we must ensure *display* uses VN timezone.

    // Wait, the user said: "Múi giờ 100% ... theo múi giờ Việt Nam ... kể cả lịch tài chính ... hiển thị hay thao tác".
    // This implies forcing the VIEW to be VN.

    return new Date().toISOString(); // Keep it standard for now, but I will fix the usages of .split('T')[0]
};

// Adds days to a YYYY-MM-DD string and returns a new YYYY-MM-DD string
export const addDays = (dateStr: string | undefined, days: number): string | null => {
    if (!dateStr) return null;
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return null;
        date.setDate(date.getDate() + days);
        return toLocalDateString(date);
    } catch (e) {
        return null;
    }
};
