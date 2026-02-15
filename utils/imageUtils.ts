
/**
 * Image compression configuration
 * Optimized for Supabase Storage upload (not localStorage)
 */
export const IMAGE_COMPRESSION_CONFIG = {
    MAX_DIMENSION: 4000,      // Max width or height in pixels
    MAX_FILE_SIZE_MB: 3,      // Max file size after compression
    INITIAL_QUALITY: 0.92,
    MIN_QUALITY: 0.4,
    QUALITY_STEP: 0.05,
};

/**
 * Compresses an image file and returns a Blob ready for upload.
 * - Resizes if any dimension exceeds maxDimension (default 4000px)
 * - Progressively reduces JPEG quality until file ≤ maxFileSizeMB (default 3MB)
 */
export const compressImageToBlob = async (
    file: File,
    maxDimension = IMAGE_COMPRESSION_CONFIG.MAX_DIMENSION,
    maxFileSizeMB = IMAGE_COMPRESSION_CONFIG.MAX_FILE_SIZE_MB
): Promise<{ blob: Blob; width: number; height: number }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                // Scale down if either dimension exceeds maxDimension
                if (width > maxDimension || height > maxDimension) {
                    if (width > height) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    } else {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Canvas context not available'));
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);

                // Progressive compression to meet file size limit
                let quality = IMAGE_COMPRESSION_CONFIG.INITIAL_QUALITY;
                const maxSizeBytes = maxFileSizeMB * 1024 * 1024;

                const tryCompress = () => {
                    canvas.toBlob(
                        (blob) => {
                            if (!blob) {
                                reject(new Error('Failed to create blob'));
                                return;
                            }

                            if (blob.size > maxSizeBytes && quality > IMAGE_COMPRESSION_CONFIG.MIN_QUALITY) {
                                quality -= IMAGE_COMPRESSION_CONFIG.QUALITY_STEP;
                                tryCompress();
                            } else {
                                console.log(
                                    `[ImageUtils] Compressed: ${img.width}x${img.height} → ${width}x${height}, ` +
                                    `quality: ${(quality * 100).toFixed(0)}%, size: ${(blob.size / 1024 / 1024).toFixed(2)}MB`
                                );
                                resolve({ blob, width, height });
                            }
                        },
                        'image/jpeg',
                        quality
                    );
                };

                tryCompress();
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
};

/**
 * Legacy: Compresses an image file to a base64 data URL string.
 * Kept for backward compatibility with components not yet migrated.
 */
export const compressImage = async (
    file: File,
    maxDimension = IMAGE_COMPRESSION_CONFIG.MAX_DIMENSION,
    maxFileSizeMB = IMAGE_COMPRESSION_CONFIG.MAX_FILE_SIZE_MB
): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxDimension || height > maxDimension) {
                    if (width > height) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    } else {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Canvas context not available'));
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);

                let quality = IMAGE_COMPRESSION_CONFIG.INITIAL_QUALITY;
                let dataUrl = canvas.toDataURL('image/jpeg', quality);
                const maxSizeBytes = maxFileSizeMB * 1024 * 1024;

                while (dataUrl.length > maxSizeBytes * 1.37 && quality > IMAGE_COMPRESSION_CONFIG.MIN_QUALITY) {
                    quality -= IMAGE_COMPRESSION_CONFIG.QUALITY_STEP;
                    dataUrl = canvas.toDataURL('image/jpeg', quality);
                }

                console.log(`[ImageUtils] Compressed: ${img.width}x${img.height} → ${width}x${height}, quality: ${(quality * 100).toFixed(0)}%, size: ${(dataUrl.length / 1024 / 1024).toFixed(2)}MB`);
                resolve(dataUrl);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
};

/**
 * Compress multiple images in parallel
 */
export const compressImages = async (
    files: File[],
    maxDimension = IMAGE_COMPRESSION_CONFIG.MAX_DIMENSION,
    maxFileSizeMB = IMAGE_COMPRESSION_CONFIG.MAX_FILE_SIZE_MB
): Promise<string[]> => {
    return Promise.all(files.map(f => compressImage(f, maxDimension, maxFileSizeMB)));
};

/**
 * Check if a file needs compression
 */
export const needsCompression = (file: File): boolean => {
    if (file.size > IMAGE_COMPRESSION_CONFIG.MAX_FILE_SIZE_MB * 1024 * 1024) {
        return true;
    }
    return file.type.startsWith('image/');
};
