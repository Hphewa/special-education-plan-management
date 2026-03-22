import EmptyState from '../../components/common/EmptyState';
import SectionHeader from '../../components/common/SectionHeader';
import usePageTitle from '../../hooks/usePageTitle';

function StudentDetailsPage() {
  usePageTitle('Student Details');

  return (
    <>
      <SectionHeader
        title="Student profile"
        subtitle="A dedicated page for demographics, guardians, services, and plan summaries."
      />
      <EmptyState
        title="Student detail page starter"
        description="Route this page with a student id when you add detail-level navigation."
      />
    </>
  );
}

export default StudentDetailsPage;
