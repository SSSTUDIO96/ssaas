/**
 * CẤU HÌNH KÍCH THƯỚC ẢNH
 * 
 * QUAN TRỌNG: Khi triển khai Production, thay đổi các giá trị sau:
 * - MAX_FILE_SIZE: 1024 * 1024 (1MB) → 2 * 1024 * 1024 (2MB)
 * - MAX_DIMENSION: 2048 (giữ nguyên hoặc tăng lên 3072 nếu cần)
 */

export const IMAGE_CONFIG = {
    /**
     * Kích thước file tối đa (bytes)
     * Hiện tại: 1MB cho Development
     * Production: Đổi thành 2 * 1024 * 1024 (2MB)
     */
    MAX_FILE_SIZE: 1 * 1024 * 1024, // 1MB = 1048576 bytes

    /**
     * Kích thước chiều dài lớn nhất (pixels)
     * Giữ nguyên cho cả Dev và Production
     */
    MAX_DIMENSION: 2048,

    /**
     * Chất lượng nén ban đầu (0.0 - 1.0)
     * 0.7 = 70% chất lượng (cân bằng giữa chất lượng và kích thước)
     */
    INITIAL_QUALITY: 0.7,

    /**
     * Chất lượng nén khi file quá lớn
     */
    FALLBACK_QUALITY: 0.5,

    /**
     * Chất lượng nén tối thiểu (khi cần rescale)
     */
    MINIMUM_QUALITY: 0.4,

    /**
     * Tỷ lệ scale xuống khi file vẫn quá lớn (0.0 - 1.0)
     * 0.8 = giảm 20% kích thước
     */
    RESCALE_RATIO: 0.8
} as const;

// Export riêng các giá trị thường dùng để dễ import
export const { MAX_FILE_SIZE, MAX_DIMENSION } = IMAGE_CONFIG;
