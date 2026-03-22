import { useEffect, useState } from 'react';
import SectionHeader from '../../components/common/SectionHeader';
import useAuth from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/apiClient';
import studentsService from '../../services/studentsService';
import { formatDate } from '../../utils/formatters';
import usePageTitle from '../../hooks/usePageTitle';

function StudentsPage() {
  usePageTitle('Students');
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadStudents() {
      setIsLoading(true);
      setError('');

      try {
        const data =
          user?.role === 'ADMIN'
            ? await studentsService.getAll()
            : user?.role === 'TEACHER'
              ? await studentsService.getMineAsTeacher()
              : await studentsService.getMineAsParent();

        if (isMounted) {
          setStudents(data ?? []);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(getApiErrorMessage(loadError, 'Failed to load students.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadStudents();

    return () => {
      isMounted = false;
    };
  }, [user?.role]);

  return (
    <>
      <SectionHeader
        title="Students"
        subtitle="Student records loaded from the existing role-based backend endpoints."
      />
      {error ? (
        <p className="theme-alert-error mb-4">
          {error}
        </p>
      ) : null}
      {isLoading ? (
        <div className="theme-state-card">
          Loading students...
        </div>
      ) : null}
      {!isLoading && !students.length ? (
        <div className="theme-state-card">
          No students were returned for your role.
        </div>
      ) : null}
      {!isLoading && !!students.length ? (
        <section className="theme-grid">
          {students.map((student) => (
            <article key={student._id} className="theme-card">
              <h3 className="text-lg font-semibold text-theme-text">{student.fullName}</h3>
              <p className="mt-1 text-sm font-medium text-theme-primary">{student.studentCode}</p>
              <div className="theme-meta-list">
                <p>Class: {student.studentClass}</p>
                <p>Category: {student.category}</p>
                <p>DOB: {formatDate(student.dob)}</p>
                <p>Payment: {student.paymentStatus}</p>
                <p>Enrollment: {student.enrolmentStatus}</p>
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </>
  );
}

export default StudentsPage;
