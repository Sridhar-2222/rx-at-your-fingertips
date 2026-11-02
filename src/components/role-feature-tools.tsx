import { Link } from '@tanstack/react-router';
import { MedicineSearch } from '@/components/medicine-search';
import { PatientSearch } from '@/components/patient-search';
import { LocalVideoPlayer } from '@/components/local-video-player';
import { useLang } from '@/lib/i18n';
import { medicineSearchUi } from '@/lib/medicine-search';

/** Usable public controls, kept separate from the synthetic dashboard records. */
export function RoleFeatureTools({ role }: { role: string }) {
  const { t } = useLang();
  return <div className="my-5 space-y-4">
    {role === 'chemist' && <MedicineSearch />}
    {role === 'patient' && <PatientSearch />}
    <LocalVideoPlayer />
    <Link to="/learn" className="inline-flex min-h-12 items-center rounded-lg border-2 border-primary px-4 font-semibold text-primary">{t(medicineSearchUi.videos)} →</Link>
  </div>;
}

