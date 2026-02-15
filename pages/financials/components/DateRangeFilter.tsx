import React, { useState, useEffect } from 'react';
import { getVietnamToday, toLocalDateString } from '../../../utils/dateUtils';

export type FilterType = 'month' | 'quarter' | 'year' | 'custom';

export interface FilterState {
    type: FilterType;
    year: number;
    month?: number; // 0-11
    quarter?: number; // 1-4
    startDate?: Date;
    endDate?: Date;
}

interface DateRangeFilterProps {
    currentFilter: FilterState;
    onChange: (filter: FilterState) => void;
}

const DateRangeFilter: React.FC<DateRangeFilterProps> = ({ currentFilter, onChange }) => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const years = Array.from({ length: 6 }, (_, i) => currentYear - 4 + i); // Past 4 years + next year

    const handleTypeChange = (type: FilterType) => {
        let newFilter: FilterState = { ...currentFilter, type };

        // Reset Logic when switching types
        if (type === 'month') {
            newFilter.year = currentYear;
            newFilter.month = today.getMonth();
        } else if (type === 'quarter') {
            newFilter.year = currentYear;
            newFilter.quarter = Math.floor(today.getMonth() / 3) + 1;
        } else if (type === 'year') {
            newFilter.year = currentYear;
        } else if (type === 'custom') {
            // Default to last 30 days
            const end = new Date();
            const start = new Date();
            start.setDate(end.getDate() - 30);
            newFilter.startDate = start;
            newFilter.endDate = end;
        }
        onChange(newFilter);
    };

    const updateFilter = (updates: Partial<FilterState>) => {
        onChange({ ...currentFilter, ...updates });
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 space-y-3">
            <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 pb-2 overflow-x-auto">
                <button
                    onClick={() => handleTypeChange('month')}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap ${currentFilter.type === 'month' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                >
                    Tháng
                </button>
                <button
                    onClick={() => handleTypeChange('quarter')}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap ${currentFilter.type === 'quarter' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                >
                    Quý
                </button>
                <button
                    onClick={() => handleTypeChange('year')}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap ${currentFilter.type === 'year' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                >
                    Năm
                </button>
                <button
                    onClick={() => handleTypeChange('custom')}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap ${currentFilter.type === 'custom' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}
                >
                    Tùy chọn
                </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
                {currentFilter.type === 'month' && (
                    <>
                        <select
                            value={currentFilter.month}
                            onChange={(e) => updateFilter({ month: parseInt(e.target.value) })}
                            className="form-select text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                        >
                            {Array.from({ length: 12 }, (_, i) => (
                                <option key={i} value={i}>Tháng {i + 1}</option>
                            ))}
                        </select>
                        <select
                            value={currentFilter.year}
                            onChange={(e) => updateFilter({ year: parseInt(e.target.value) })}
                            className="form-select text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                        >
                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </>
                )}

                {currentFilter.type === 'quarter' && (
                    <>
                        <select
                            value={currentFilter.quarter}
                            onChange={(e) => updateFilter({ quarter: parseInt(e.target.value) })}
                            className="form-select text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                        >
                            <option value={1}>Quý 1</option>
                            <option value={2}>Quý 2</option>
                            <option value={3}>Quý 3</option>
                            <option value={4}>Quý 4</option>
                        </select>
                        <select
                            value={currentFilter.year}
                            onChange={(e) => updateFilter({ year: parseInt(e.target.value) })}
                            className="form-select text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                        >
                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </>
                )}

                {currentFilter.type === 'year' && (
                    <select
                        value={currentFilter.year}
                        onChange={(e) => updateFilter({ year: parseInt(e.target.value) })}
                        className="form-select text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                    >
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                )}

                {currentFilter.type === 'custom' && (
                    <div className="flex items-center gap-2">
                        <input
                            type="date"
                            value={currentFilter.startDate ? toLocalDateString(currentFilter.startDate) : ''}
                            onChange={(e) => updateFilter({ startDate: e.target.value ? new Date(e.target.value) : undefined })}
                            className="form-input text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                        />
                        <span>-</span>
                        <input
                            type="date"
                            value={currentFilter.endDate ? toLocalDateString(currentFilter.endDate) : ''}
                            onChange={(e) => updateFilter({ endDate: e.target.value ? new Date(e.target.value) : undefined })}
                            className="form-input text-sm rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700"
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default DateRangeFilter;
