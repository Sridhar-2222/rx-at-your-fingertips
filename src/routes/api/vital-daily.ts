import { createFileRoute } from '@tanstack/react-router';
import { deliverVitalReports } from '@/lib/vital-delivery.server';
export const Route=createFileRoute('/api/vital-daily')({server:{handlers:{POST:({request})=>deliverVitalReports(request)}}});
