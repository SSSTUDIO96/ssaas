
export const validatePhoneNumber = (phone: string): boolean => {
    if (!phone) return false;
    const cleanPhone = phone.trim();
    
    // Case 1: Standard 10 digits (starts with 0)
    // Example: 0967536746
    if (/^0\d{9}$/.test(cleanPhone)) return true;

    // Case 2: 11 digits (starts with 84)
    // Example: 84967536746
    if (/^84\d{9}$/.test(cleanPhone)) return true;

    // Case 3: 12 digits (starts with +84)
    // Example: +84967536746
    if (/^\+84\d{9}$/.test(cleanPhone)) return true;

    return false;
};

export const getPhoneValidationError = (phone: string): string | null => {
    if (!phone) return "Vui lòng nhập số điện thoại.";
    if (validatePhoneNumber(phone)) return null;
    return "SĐT không hợp lệ. Yêu cầu: 10 số (0...), 11 số (84...) hoặc 12 số (+84...).";
};
