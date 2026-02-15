import React from 'react';
import { Staff, Team } from '../../../types';
import OrgChartTeamMemberCard from './OrgChartTeamMemberCard';

interface OrgChartTeamColumnProps {
    team: Team;
    members: Staff[];
    onImageClick: (staff: Staff) => void;
}

const OrgChartTeamColumn: React.FC<OrgChartTeamColumnProps> = ({ team, members, onImageClick }) => (
    <div className="flex flex-col items-center">
        <h4 className="text-lg font-bold text-gray-700 dark:text-gray-300 mb-4 capitalize">{team}</h4>
        <div className="space-y-4 w-full max-w-xs">
            {members && members.map(staff => (
                <OrgChartTeamMemberCard key={staff.id} staff={staff} onImageClick={() => onImageClick(staff)} />
            ))}
        </div>
    </div>
);

export default OrgChartTeamColumn;
