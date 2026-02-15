
import React from 'react';
import { FormattedEvent } from '../useScheduleData';
import ScheduleEventCard from './ScheduleEventCard';

interface DailyDetailPopoverProps {
  data: {
    events: FormattedEvent[];
    date: Date;
    title?: string; // Optional title for group name
  };
  onClose: () => void;
  onEventClick: (event: FormattedEvent) => void;
}

const DailyDetailPopover: React.FC<DailyDetailPopoverProps> = ({ data, onClose, onEventClick }) => {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black bg-opacity-60" onClick={onClose}>
      <div
        className="bg-app-card w-full max-w-md rounded-lg shadow-xl border border-app overflow-hidden animate-fade-in flex flex-col max-h-[80vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-app flex justify-between items-center bg-app-bg/50 shrink-0">
          <div>
              <h3 className="text-lg font-bold text-app-primary">
                {data.date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' })}
              </h3>
              {data.title && <p className="text-sm font-semibold text-[var(--color-accent-600)]">{data.title}</p>}
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-app-secondary hover:text-app-primary">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4 overflow-y-auto space-y-3 flex-grow">
          {data.events.length > 0 ? (
            data.events.map(event => (
              <ScheduleEventCard key={event.id} event={event} onEventClick={onEventClick} />
            ))
          ) : (
            <div className="text-center py-8 text-app-secondary italic">
                Không có lịch làm việc nào trong ngày này.
            </div>
          )}
        </div>
         <div className="p-3 border-t border-app bg-app-bg/50 text-right shrink-0">
             <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-md text-sm font-medium text-app-primary transition-colors">
                 Đóng
             </button>
         </div>
      </div>
    </div>
  );
};

export default DailyDetailPopover;
