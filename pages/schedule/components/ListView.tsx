import React, { useMemo } from 'react';
import { FormattedEvent } from '../useScheduleData';
import ScheduleEventCard from './ScheduleEventCard';

interface ListViewProps {
    events: FormattedEvent[];
    onEventClick: (event: FormattedEvent) => void;
    currentDate: Date;
}

const ListView: React.FC<ListViewProps> = ({ events, onEventClick, currentDate }) => {
    const monthlyEvents = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        return events.filter(event => {
            const eventDate = new Date(event.date + "T00:00:00");
            return eventDate.getFullYear() === year && eventDate.getMonth() === month;
        });
    }, [events, currentDate]);

    const groupedEvents = monthlyEvents.reduce((acc, event) => {
        const date = event.date;
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(event);
        return acc;
    }, {} as Record<string, FormattedEvent[]>);

    const sortedDates = Object.keys(groupedEvents).sort();

    if (monthlyEvents.length === 0) {
        return <p className="text-center text-app-secondary p-8">Không có lịch làm việc nào trong tháng này.</p>;
    }

    return (
        <div className="space-y-6">
            {sortedDates.map(date => (
                <div key={date}>
                    <h3 className="text-lg font-bold text-app-primary border-b-2 border-[var(--color-accent-500)] pb-2 mb-4">
                        {new Date(date + 'T00:00:00').toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {groupedEvents[date].map(event => (
                            <ScheduleEventCard key={event.id} event={event} onEventClick={onEventClick} />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default ListView;