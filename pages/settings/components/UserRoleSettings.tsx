import React from 'react';

const RoleItem: React.FC<{ roleName: string, permissions: string[] }> = ({ roleName, permissions }) => (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="flex justify-between items-center">
            <h4 className="font-semibold text-gray-800 dark:text-gray-100">{roleName}</h4>
            <div>
                <button className="text-sm text-blue-500 hover:underline mr-4">Sửa</button>
                <button className="text-sm text-red-500 hover:underline">Xóa</button>
            </div>
        </div>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {permissions.map(perm => (
                 <div key={perm} className="flex items-center">
                    <svg className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm text-gray-600 dark:text-gray-300 ml-2">{perm}</span>
                </div>
            ))}
        </div>
    </div>
);


const UserRoleSettings: React.FC = () => {
    return (
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-8">
            <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Cài đặt Vai trò người dùng</h3>
                <button className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-sm transition-colors">
                    Thêm vai trò mới
                </button>
            </div>
            <div className="space-y-4">
                <RoleItem roleName="Quản trị viên" permissions={['Tất cả quyền', 'Quản lý nhân sự', 'Xem báo cáo']} />
                <RoleItem roleName="Photographer" permissions={['Xem lịch làm việc', 'Tải lên thư viện', 'Xem hợp đồng']} />
                <RoleItem roleName="Tư vấn viên" permissions={['Tạo hợp đồng', 'Quản lý khách hàng', 'Xem bảng giá']} />
            </div>
        </div>
    );
};

export default UserRoleSettings;
