import React, { useEffect, useState } from 'react';

const AuthChecker: React.FC = () => {
    const [status, setStatus] = useState<string>('Initializing...');

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            // In production, verify event.origin
            if (!event.data || event.data.type !== 'CHECK_STATUS') return;

            const { subdomain } = event.data;
            const saved = localStorage.getItem('saas_master_db_tenants_v1');
            let tenantStatus = 'NotFound';
            let tenantName = '';

            if (saved) {
                const tenants = JSON.parse(saved);
                const tenant = tenants.find((t: any) => t.subdomain === subdomain);
                if (tenant) {
                    tenantStatus = tenant.status;
                    tenantName = tenant.name;
                }
            }

            // Respond to source
            if (event.source) {
                (event.source as Window).postMessage({
                    type: 'STATUS_RESPONSE',
                    status: tenantStatus,
                    name: tenantName
                }, event.origin);
            }
            setStatus(`Checked for: ${subdomain} -> ${tenantStatus}`);
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    return (
        <div style={{ fontFamily: 'monospace', padding: 20 }}>
            <h1>SaaS Auth Authority</h1>
            <p>Listening for cross-domain checks...</p>
            <p>Last Activity: {status}</p>
        </div>
    );
};

export default AuthChecker;
