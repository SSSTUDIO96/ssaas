
import React, { useState } from 'react';
import { PasswordResetRequest } from '../../types';
import { useContracts } from '../../contexts/AppContext'; 
import { useAuth } from '../../contexts/AuthContext';

const PasswordApprovalList: React.FC = () => {
    const { passwordRequests, approvePasswordRequest, rejectPasswordRequest } = useContracts();
    const { user } = useAuth();
    const [processingId, setProcessingId] = useState<string | null>(null);

    const sortedRequests = [...(passwordRequests || [])].sort((a, b) => {
        if (a.status === 'Chờ duyệt' && b.status !== 'Chờ duyệt') return -1;
        if (a.status !== 'Chờ duyệt' && b.status === 'Chờ duyệt') return 1;
        return new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime();
    });

    const handleApprove = (requestId: string) => {
        if (!user) return;
        const newPassword = prompt("Nhập mật khẩu mới cho nhân viên (hoặc để trống để dùng mặc định '123456'):", "123456");
        if (newPassword !== null) {
            setProcessingId(requestId);
            setTimeout(() => {
                 approvePasswordRequest(requestId, user.id, newPassword || '123456');
                 setProcessingId(null);
            }, 500);
        }
    };

    const handleReject = (requestId: string) => {
        if (!user) return;
        if (window.confirm("Bạn có chắc chắn muốn từ chối yêu cầu này?")) {
             setProcessingId(requestId);
             setTimeout(() => {
                rejectPasswordRequest(requestId, user.id);
                setProcessingId(null);
             }, 500);
        }
    };

    if (!passwordRequests || passwordRequests.length === 0) {
        return <p className="text-center text-app-secondary p-8 italic">Không có yêu cầu cấp lại mật khẩu nào.</p>;
    }

    return (
        <div className="overflow-x-auto border border-app rounded-lg bg-app-card">
            <table className="w-full text-sm text-left text-app-secondary">
                <thead className="text-xs uppercase bg-app-bg/50">
                    <tr>
                        <th className="px-4 py-3 font-bold">Thời gian</th>
                        <th className="px-4 py-3 font-bold">Nhân viên</th>
                        <th className="px-4 py-3 font-bold">Tên đăng nhập</th>
                        <th className="px-4 py-3 text-center font-bold">Trạng thái</th>
                        <th className="px-4 py-3 text-center font-bold">Mật khẩu mới</th>
                        <th className="px-4 py-3 text-center font-bold">Thao tác</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-app">
                    {sortedRequests.map(req => (
                        <tr key={req.id} className="hover:bg-app-hover">
                            <td className="px-4 py-3">{new Date(req.requestDate).toLocaleString('vi-VN')}</td>
                            <td className="px-4 py-3 font-medium text-app-primary">{req.staffName}</td>
                            <td className="px-4 py-3 font-mono">{req.username}</td>
                            <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                                    req.status === 'Chờ duyệt' ? 'bg-yellow-100 text-yellow-800' :
                                    req.status === 'Đã cấp lại' ? 'bg-green-100 text-green-800' :
                                    'bg-red-100 text-red-800'
                                }`}>
                                    {req.status}
                                </span>
                            </td>
                            <td className="px-4 py-3 text-center font-mono font-bold text-blue-600">
                                {req.newPassword || '--'}
                            </td>
                            <td className="px-4 py-3 text-center">
                                {req.status === 'Chờ duyệt' && (
                                    <div className="flex justify-center gap-2">
                                        <button 
                                            onClick={() => handleApprove(req.id)} 
                                            disabled={processingId === req.id}
                                            className="px-3 py-1 bg-blue-600 text-white rounded text-[10px] font-bold hover:bg-blue-700 disabled:opacity-50 uppercase tracking-wider shadow-sm"
                                        >
                                            Cấp lại
                                        </button>
                                        <button 
                                            onClick={() => handleReject(req.id)}
                                            disabled={processingId === req.id}
                                            className="px-3 py-1 bg-red-100 text-red-700 rounded text-[10px] font-bold hover:bg-red-200 disabled:opacity-50 uppercase tracking-wider"
                                        >
                                            Hủy
                                        </button>
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default PasswordApprovalList;
