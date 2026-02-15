
import React from 'react';

const handleTimeComponentChange = (
    currentTime: string | undefined, 
    part: 'hour' | 'minute', 
    value: string
): string => {
    const [currentHour = '00', currentMinute = '00'] = (currentTime || '00:00').split(':');
    if (part === 'hour') {
        return `${value || '00'}:${currentMinute}`;
    } else {
        return `${currentHour}:${value || '00'}`;
    }
};

const getTimeParts = (time: string | undefined) => {
    if (!time || !time.includes(':')) return { hour: '', minute: '' };
    const [hour, minute] = time.split(':');
    return { hour, minute };
};

export const TimeInput: React.FC<{
    value: string | undefined;
    onChange: (value: string) => void;
    focusId?: string;
}> = ({ value, onChange, focusId }) => {
    const { hour, minute } = getTimeParts(value);
    // Normalize hour (e.g. "9" -> "09") to match option values
    const normalizedHour = hour.length === 1 ? `0${hour}` : hour;

    // Improved styling for better visibility: increased min-width to 3.5rem
    const selectClass = "block w-full border rounded-md bg-app-card border-app text-app-primary py-2 pl-2 pr-6 text-sm min-w-[3.5rem]";
    
    return (
        <div className="flex items-center gap-2 w-full" data-focus-id={focusId}>
            <div className="relative flex-1 min-w-[3.5rem]">
                <select
                    value={normalizedHour || ''}
                    onChange={(e) => onChange(handleTimeComponentChange(value, 'hour', e.target.value))}
                    className={selectClass}
                >
                    <option value="">Giờ</option>
                    {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map(h => (
                        <option key={h} value={h}>{h}</option>
                    ))}
                </select>
            </div>
            <span className="font-bold text-app-secondary flex-shrink-0">:</span>
            <div className="relative flex-1 min-w-[3.5rem]">
                <select
                    value={minute || ''}
                    onChange={(e) => onChange(handleTimeComponentChange(value, 'minute', e.target.value))}
                    className={selectClass}
                >
                    <option value="">Phút</option>
                    {['00', '15', '30', '45'].map(m => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </select>
            </div>
        </div>
    );
};
