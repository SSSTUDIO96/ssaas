
import React, { useState } from 'react';
import { CustomerFeedback } from '../../../types';

interface FeedbackModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (feedback: Omit<CustomerFeedback, 'date'>) => void;
}

const StarIcon: React.FC<{ filled: boolean; onMouseEnter: () => void; onClick: () => void }> = ({ filled, onMouseEnter, onClick }) => (
    <svg 
        onMouseEnter={onMouseEnter}
        onClick={onClick}
        className={`h-8 w-8 cursor-pointer ${filled ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'}`} 
        fill="currentColor" 
        viewBox="0 0 20 20"
    >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, onSubmit }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');

    if (!isOpen) return null;

    const handleSubmit = () => {
        if (rating === 0) {
            alert('Vui lòng chọn số sao đánh giá.');
            return;
        }
        if (!comment.trim()) {
            alert('Vui lòng nhập ý kiến phản hồi của khách hàng.');
            return;
        }
        onSubmit({ rating, comment });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[70] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">Hoàn thành Hợp đồng & Lấy Phản hồi</h3>
                    <p className="text-sm text-app-secondary">Vui lòng nhập đánh giá của khách hàng để kết thúc hợp đồng.</p>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-app-secondary mb-2">Đánh giá của khách hàng</label>
                        <div className="flex items-center" onMouseLeave={() => setHoverRating(0)}>
                            {[1, 2, 3, 4, 5].map(star => (
                                <StarIcon 
                                    key={star}
                                    filled={(hoverRating || rating) >= star}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onClick={() => setRating(star)}
                                />
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-app-secondary mb-1">Ý kiến phản hồi</label>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            rows={5}
                            className="block w-full text-sm p-2 border rounded-md bg-app-bg border-app"
                            placeholder="Nhập ý kiến của khách hàng về dịch vụ..."
                        />
                    </div>
                </div>
                <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                    <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500">
                        Hủy
                    </button>
                    <button type="button" onClick={handleSubmit} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700">
                        Lưu & Hoàn thành
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FeedbackModal;
