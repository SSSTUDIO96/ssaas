
import React, { useState, useEffect, useMemo } from 'react';
import { Contract, Staff, CustomerFeedback } from '../../../types';
import { PencilIcon, CheckBadgeIcon, StarIcon, HeartIcon } from '../../contracts/components/shared/Icons';

interface FeedbackSectionProps {
    contract: Contract;
    staffList: Staff[];
    onSubmit: (fb: CustomerFeedback) => void;
}

const FeedbackSection: React.FC<FeedbackSectionProps> = ({ contract, staffList, onSubmit }) => {
    const [isEditing, setIsEditing] = useState(!contract.feedback);
    
    const [generalRating, setGeneralRating] = useState(5);
    const [comment, setComment] = useState('');
    const [staffRatings, setStaffRatings] = useState<Record<number, number>>({});
    const [staffComments, setStaffComments] = useState<Record<number, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (contract.feedback && isEditing) {
            setGeneralRating(contract.feedback.rating);
            setComment(contract.feedback.comment);
            setStaffRatings(contract.feedback.staffRatings || {});
            setStaffComments(contract.feedback.staffComments || {});
        } else if (!contract.feedback && isEditing) {
            setGeneralRating(5);
            setComment('');
            setStaffRatings({});
            setStaffComments({});
        }
    }, [isEditing, contract.feedback]);

    const involvedStaff = useMemo(() => {
        const ids = new Set<number>();
        const firstPayment = contract.paymentHistory[0];
        
        // Sale (from first payment or contract creator)
        if (firstPayment?.recipientId) ids.add(firstPayment.recipientId);
        
        contract.items.forEach(item => {
            if (item.type === 'Gói Combo') {
                // Shoot Day Personnel
                if (item.shootDayInfo?.personnel.Photo) ids.add(item.shootDayInfo.personnel.Photo);
                if (item.shootDayInfo?.personnel.Makeup) ids.add(item.shootDayInfo.personnel.Makeup);
                if (item.shootDayInfo?.personnel['Lễ Tân']) ids.add(item.shootDayInfo.personnel['Lễ Tân']); // Add Reception from Shoot Day

                // Event Days Personnel
                if (item.studioWeddingDetails) {
                    // Engagement
                    if (item.studioWeddingDetails.engagementDay.makeup.staffId) ids.add(item.studioWeddingDetails.engagementDay.makeup.staffId);
                    if (item.studioWeddingDetails.engagementDay.photography.staffId) ids.add(item.studioWeddingDetails.engagementDay.photography.staffId);
                    if (item.studioWeddingDetails.engagementDay.receptionStaffId) ids.add(item.studioWeddingDetails.engagementDay.receptionStaffId); // Add Reception from Engagement

                    // Wedding
                    if (item.studioWeddingDetails.weddingDay.makeup.staffId) ids.add(item.studioWeddingDetails.weddingDay.makeup.staffId);
                    if (item.studioWeddingDetails.weddingDay.photography.staffId) ids.add(item.studioWeddingDetails.weddingDay.photography.staffId);
                    if (item.studioWeddingDetails.weddingDay.receptionStaffId) ids.add(item.studioWeddingDetails.weddingDay.receptionStaffId); // Add Reception from Wedding
                }
                
                // Post Production
                if (item.productHandoverInfo?.assignedStaffId) ids.add(item.productHandoverInfo.assignedStaffId);
            }
        });
        
        // Filter out valid staff and remove duplicates
        return Array.from(ids).map(id => staffList.find(s => s.id === id)).filter(Boolean) as Staff[];
    }, [contract, staffList]);

    const handleSubmit = () => {
        if (!comment.trim()) {
            alert("Bạn vui lòng để lại một vài lời nhận xét chung nhé!");
            return;
        }
        
        // Validation: All staff must be rated if listed
        if (involvedStaff.length > 0) {
            const missingRating = involvedStaff.some(s => !staffRatings[s.id]);
            if (missingRating) {
                alert("Vui lòng chấm điểm sao cho tất cả các thành viên trong Ekip đã phục vụ bạn.");
                return;
            }
        }

        setIsSubmitting(true);
        
        const feedback: CustomerFeedback = {
            rating: generalRating,
            comment: comment,
            date: new Date().toISOString(),
            staffRatings: staffRatings,
            staffComments: staffComments
        };
        
        setTimeout(() => {
            onSubmit(feedback);
            setIsSubmitting(false);
            setIsEditing(false);
        }, 800);
    };
    
    const getPostFeedbackMessage = (rating: number) => {
        if (rating >= 4) {
            return (
                <div className="mt-6 p-5 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl text-center animate-fade-in shadow-sm">
                    <p className="text-3xl mb-2">🎉🥰</p>
                    <h5 className="font-bold text-green-800 text-lg mb-2">Cảm ơn bạn đã tin tưởng và hài lòng!</h5>
                    <p className="text-sm text-green-700 leading-relaxed mb-3">
                        Sự hài lòng của bạn là động lực lớn nhất của cả Team. <br/>
                        Nếu bạn thấy ưng ý, đừng quên giới thiệu Studio cho hội bạn thân hay anh chị em sắp cưới nhé! <br/>
                        <span className="font-bold italic">"Giới thiệu 1 người, cả 2 cùng vui (mà Studio lại càng vui hơn! 😜)"</span>
                    </p>
                    <p className="text-xs text-green-600 font-medium">Hẹn gặp lại bạn ở những dịp đặc biệt tiếp theo (Chụp gia đình, em bé, kỷ niệm...) ❤️</p>
                </div>
            );
        } else if (rating === 3) {
             return (
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center animate-fade-in">
                    <p className="text-2xl mb-2">🙏😊</p>
                    <h5 className="font-bold text-yellow-800 mb-1">Cảm ơn những góp ý chân thành của bạn!</h5>
                    <p className="text-sm text-yellow-700">Studio xin ghi nhận mọi ý kiến đóng góp để cải thiện chất lượng dịch vụ tốt hơn nữa. <br/>Hy vọng sẽ có cơ hội phục vụ bạn tốt hơn trong tương lai!</p>
                </div>
            );
        } else {
            return (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-center animate-fade-in">
                     <p className="text-2xl mb-2">😔🙏</p>
                    <h5 className="font-bold text-red-800 mb-1">Thành thật xin lỗi bạn!</h5>
                    <p className="text-sm text-red-700">Studio rất tiếc vì trải nghiệm chưa trọn vẹn lần này. Chúng mình xin nhận lỗi và hứa sẽ rút kinh nghiệm sâu sắc, khắc phục ngay các vấn đề bạn đã nêu. <br/>Quản lý sẽ liên hệ trực tiếp để lắng nghe và xử lý thỏa đáng ạ.</p>
                </div>
            );
        }
    };

    if (!isEditing && contract.feedback) {
        return (
            <div className="mb-8 p-6 bg-white border border-gray-200 rounded-xl text-center shadow-sm relative animate-fade-in">
                <button 
                    onClick={() => setIsEditing(true)} 
                    className="absolute top-4 right-4 text-gray-400 hover:text-blue-600 transition-colors"
                    title="Chỉnh sửa đánh giá"
                >
                    <PencilIcon className="h-5 w-5" />
                </button>
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckBadgeIcon className="h-8 w-8" />
                </div>
                <h4 className="text-xl font-bold text-green-800">Đã gửi đánh giá</h4>
                <div className="flex justify-center items-center gap-1 my-2">
                    {[...Array(5)].map((_, i) => (
                        <StarIcon key={i} className={`h-5 w-5 ${i < contract.feedback!.rating ? 'text-yellow-400' : 'text-gray-300'}`} />
                    ))}
                </div>
                <p className="text-gray-600 italic mb-4">"{contract.feedback.comment}"</p>
                {getPostFeedbackMessage(contract.feedback.rating)}
            </div>
        );
    }

    return (
        <div className="mb-8 bg-gradient-to-b from-purple-50 to-white rounded-xl shadow-lg border border-purple-100 p-8" id="feedback-section">
            <div className="flex justify-between items-center mb-8">
                 <div className="text-center w-full">
                    <div className="inline-flex items-center justify-center p-3 bg-white rounded-full shadow-sm mb-3">
                        <HeartIcon className="h-8 w-8 text-rose-500 animate-pulse" />
                    </div>
                    <h4 className="text-2xl font-bold text-gray-800 font-serif">Hành trình & Cảm ơn</h4>
                     <p className="text-sm text-gray-600 mt-3 max-w-2xl mx-auto leading-relaxed">
                        Cảm ơn bạn đã lựa chọn Studio để lưu giữ những khoảnh khắc quý giá này.<br/>
                        Trên hành trình phục vụ, dù Ekip đã rất cố gắng nhưng khó tránh khỏi những lúc sơ suất. 
                        Nếu có điều gì khiến bạn chưa hài lòng, hãy nói nhỏ với chúng mình để Studio kịp thời khắc phục nhé. 
                        Sự hài lòng của bạn là món quà lớn nhất với chúng mình!
                    </p>
                 </div>
                {contract.feedback && (
                     <button onClick={() => setIsEditing(false)} className="text-sm text-gray-500 hover:underline absolute top-6 right-6">Hủy</button>
                )}
            </div>
            
            <div className="space-y-10">
                {/* 1. STAFF EVALUATION (MOVED TO TOP) */}
                {involvedStaff.length > 0 && (
                    <div className="space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="h-px bg-gray-200 flex-grow"></div>
                            <span className="text-base font-bold text-gray-700 uppercase tracking-wider">Đánh giá chi tiết từng thành viên</span>
                            <div className="h-px bg-gray-200 flex-grow"></div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {involvedStaff.map(staff => (
                                <div key={staff.id} className="p-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex items-center gap-3 mb-3">
                                        <img src={staff.avatarUrl} alt={staff.name} className="w-12 h-12 rounded-full object-cover border-2 border-gray-100 shadow-sm" />
                                        <div>
                                            <p className="font-bold text-gray-800 text-sm">{staff.name}</p>
                                            <p className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full w-fit">{staff.team}</p>
                                        </div>
                                        <div className="flex gap-1 ml-auto">
                                            {[1, 2, 3, 4, 5].map(star => (
                                                <button key={star} onClick={() => setStaffRatings(prev => ({...prev, [staff.id]: star}))} className="focus:outline-none transition-transform hover:scale-110">
                                                    <StarIcon className={`h-6 w-6 ${star <= (staffRatings[staff.id] || 0) ? 'text-yellow-400' : 'text-gray-200'}`} />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <textarea
                                        value={staffComments[staff.id] || ''}
                                        onChange={e => setStaffComments(prev => ({...prev, [staff.id]: e.target.value}))}
                                        rows={2}
                                        className="w-full p-2 border border-gray-200 rounded-md text-xs focus:ring-1 focus:ring-blue-500 outline-none bg-gray-50 focus:bg-white transition-colors"
                                        placeholder={`Bạn có muốn nhắn gửi riêng gì cho ${staff.name} không?...`}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                 {/* 2. GENERAL STUDIO EVALUATION (MOVED TO BOTTOM) */}
                 <div className="flex flex-col items-center pt-6">
                    <div className="flex items-center gap-4 w-full mb-6">
                        <div className="h-px bg-gray-200 flex-grow"></div>
                        <span className="text-base font-bold text-gray-700 uppercase tracking-wider">Đánh giá chung về Studio</span>
                        <div className="h-px bg-gray-200 flex-grow"></div>
                    </div>
                    
                    <div className="flex gap-4 mb-6">
                        {[1, 2, 3, 4, 5].map(star => (
                            <button key={star} onClick={() => setGeneralRating(star)} className="transition-transform hover:scale-125 focus:outline-none group">
                                <StarIcon className={`h-12 w-12 transition-colors ${star <= generalRating ? 'text-yellow-400' : 'text-gray-200 group-hover:text-yellow-200'}`} />
                            </button>
                        ))}
                    </div>
                    <textarea
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        rows={4}
                        className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-sm shadow-inner"
                        placeholder="Bạn hài lòng điều gì nhất? Hay có điều gì cần góp ý chung cho cả Studio không?..."
                    />
                </div>

                <button 
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-70 mt-4 text-lg transform hover:-translate-y-0.5"
                >
                    {isSubmitting ? 'Đang gửi đánh giá...' : (contract.feedback ? 'Cập nhật đánh giá' : 'Gửi đánh giá & Hoàn tất')}
                </button>
            </div>
        </div>
    );
};

export default FeedbackSection;
