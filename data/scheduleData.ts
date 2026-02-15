
interface ScheduleEvent {
    id: number;
    title: string;
    time: string;
    type: 'meeting' | 'photoshoot' | 'editing';
}

export const mockEvents: { [day: number]: ScheduleEvent[] } = {};
