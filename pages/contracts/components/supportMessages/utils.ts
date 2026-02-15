
export const formatDate = (dateString?: string): string => {
    if (!dateString) return '...';
    try {
        const d = new Date(dateString);
        // Adjust for timezone offset to ensure correct date display
        const timezoneOffset = d.getTimezoneOffset() * 60000;
        const localDate = new Date(d.getTime() + timezoneOffset);
        return localDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
        return dateString;
    }
};

// No changes needed here actually, applyTemplate is local in CustomerSupportMessages.tsx for now 
// but could be moved here. Let's keep it local to avoid prop drilling issues in refactor.
