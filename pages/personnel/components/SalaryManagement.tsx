/**
 * Salary Management Component
 * 
 * Provides UI for salary calculation, approval, and payment
 */

import React, { useState, useEffect } from 'react';
import { Staff } from '../../../types';

interface SalaryCalculation {
  id: string;
  staffId: number;
  month: string;
  baseSalary: number;
  productSalary: number;
  bonuses: number;
  deductions: number;
  totalSalary: number;
  status: 'Pending' | 'Approved' | 'Paid';
  calculatedAt: string;
  approvedBy?: number;
  approvedAt?: string;
  paidAt?: string;
}

interface SalaryManagementProps {
  staffList: Staff[];
  currentUser: any;
}

const SalaryManagement: React.FC<SalaryManagementProps> = ({ staffList, currentUser }) => {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [calculations, setCalculations] = useState<SalaryCalculation[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculate' | 'approve' | 'payment'>('calculate');

  // Load salary calculations for selected month
  useEffect(() => {
    loadCalculations();
  }, [selectedMonth]);

  const loadCalculations = async () => {
    setLoading(true);
    try {
      // TODO: Call API to load calculations
      // const data = await salaryApi.getCalculations(selectedMonth);
      // setCalculations(data);
      
      // Mock data for now
      setCalculations([]);
    } catch (error) {
      console.error('Failed to load salary calculations:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateSalaries = async () => {
    setLoading(true);
    try {
      // TODO: Call API to calculate salaries
      // const results = await salaryApi.calculateMonth(selectedMonth);
      // setCalculations(results);
      
      alert('Salary calculation will be implemented with backend API');
    } catch (error) {
      console.error('Failed to calculate salaries:', error);
      alert('Failed to calculate salaries');
    } finally {
      setLoading(false);
    }
  };

  const approveSalary = async (calculationId: string) => {
    try {
      // TODO: Call API to approve salary
      // await salaryApi.approve(calculationId, currentUser.id);
      
      setCalculations(prev =>
        prev.map(calc =>
          calc.id === calculationId
            ? { ...calc, status: 'Approved', approvedBy: currentUser.id, approvedAt: new Date().toISOString() }
            : calc
        )
      );
    } catch (error) {
      console.error('Failed to approve salary:', error);
      alert('Failed to approve salary');
    }
  };

  const paySalary = async (calculationId: string) => {
    try {
      // TODO: Call API to mark as paid
      // await salaryApi.markAsPaid(calculationId);
      
      setCalculations(prev =>
        prev.map(calc =>
          calc.id === calculationId
            ? { ...calc, status: 'Paid', paidAt: new Date().toISOString() }
            : calc
        )
      );
    } catch (error) {
      console.error('Failed to mark salary as paid:', error);
      alert('Failed to mark salary as paid');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      case 'Approved': return 'bg-blue-100 text-blue-800';
      case 'Paid': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredCalculations = calculations.filter(calc => {
    if (activeTab === 'calculate') return true;
    if (activeTab === 'approve') return calc.status === 'Pending';
    if (activeTab === 'payment') return calc.status === 'Approved';
    return true;
  });

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Lương</h2>
        
        <div className="flex items-center gap-4">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          
          {activeTab === 'calculate' && (
            <button
              onClick={calculateSalaries}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang tính...' : 'Tính Lương Tháng'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b">
        <button
          onClick={() => setActiveTab('calculate')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'calculate'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Tính Lương
        </button>
        <button
          onClick={() => setActiveTab('approve')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'approve'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Phê Duyệt ({calculations.filter(c => c.status === 'Pending').length})
        </button>
        <button
          onClick={() => setActiveTab('payment')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'payment'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Thanh Toán ({calculations.filter(c => c.status === 'Approved').length})
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Đang tải...</p>
        </div>
      ) : filteredCalculations.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="mt-4 text-gray-600">
            {activeTab === 'calculate' && 'Chưa có dữ liệu lương. Nhấn "Tính Lương Tháng" để bắt đầu.'}
            {activeTab === 'approve' && 'Không có lương cần phê duyệt.'}
            {activeTab === 'payment' && 'Không có lương cần thanh toán.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nhân viên
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Lương Cơ Bản
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Lương Sản Phẩm
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thưởng
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Khấu Trừ
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tổng Lương
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trạng Thái
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao Tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCalculations.map((calc) => {
                const staff = staffList.find(s => s.id === calc.staffId);
                return (
                  <tr key={calc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{staff?.name || 'Unknown'}</div>
                      <div className="text-sm text-gray-500">{staff?.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatCurrency(calc.baseSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatCurrency(calc.productSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600">
                      +{formatCurrency(calc.bonuses)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-red-600">
                      -{formatCurrency(calc.deductions)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-gray-900">
                      {formatCurrency(calc.totalSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(calc.status)}`}>
                        {calc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                      {activeTab === 'approve' && calc.status === 'Pending' && (
                        <button
                          onClick={() => approveSalary(calc.id)}
                          className="text-blue-600 hover:text-blue-900 font-medium"
                        >
                          Phê Duyệt
                        </button>
                      )}
                      {activeTab === 'payment' && calc.status === 'Approved' && (
                        <button
                          onClick={() => paySalary(calc.id)}
                          className="text-green-600 hover:text-green-900 font-medium"
                        >
                          Đã Thanh Toán
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary */}
      {filteredCalculations.length > 0 && (
        <div className="mt-6 bg-gray-50 rounded-lg p-4">
          <div className="grid grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-600">Tổng Nhân Viên</p>
              <p className="text-2xl font-bold text-gray-900">{filteredCalculations.length}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Tổng Lương Cơ Bản</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(filteredCalculations.reduce((sum, calc) => sum + calc.baseSalary, 0))}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Tổng Lương Sản Phẩm</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(filteredCalculations.reduce((sum, calc) => sum + calc.productSalary, 0))}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Tổng Chi Trả</p>
              <p className="text-2xl font-bold text-blue-600">
                {formatCurrency(filteredCalculations.reduce((sum, calc) => sum + calc.totalSalary, 0))}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <div className="flex-1">
            <h4 className="text-sm font-medium text-blue-900 mb-1">Quy trình tính lương</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>1. Tính lương tháng: Hệ thống tự động tính toán dựa trên dữ liệu hợp đồng và chấm công</li>
              <li>2. Phê duyệt: Quản lý kiểm tra và phê duyệt bảng lương</li>
              <li>3. Thanh toán: Đánh dấu đã thanh toán sau khi chuyển khoản</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalaryManagement;
