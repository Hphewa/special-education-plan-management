import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingBlock,
  Notice,
  PageIntro,
  Select,
} from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";
import {
  ACTIVITY_TYPES,
  fetchActivities,
  getActivityTypeChipClass,
  getUploadNeedChipClass,
  titleize,
} from "./activityShared.js";

const defaultFilters = {
  search: "",
  type: "ALL",
  teacherId: "ALL",
  page: 1,
  limit: 9,
};

export default function ActivitiesPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "TEACHER";
  const isAdmin = user?.role === "ADMIN";
  const [filters, setFilters] = useState(defaultFilters);
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchActivities({
        search: filters.search || undefined,
        type: filters.type === "ALL" ? undefined : filters.type,
        teacherId: isAdmin && filters.teacherId !== "ALL" ? filters.teacherId : undefined,
        page: filters.page,
        limit: filters.limit,
        includeInactive: isAdmin ? "true" : undefined,
      });
      setData(response);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters.limit, filters.page, filters.search, filters.teacherId, filters.type, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isAdmin) return;

    async function loadTeachers() {
      try {
        const response = await fetchActivities({
          page: 1,
          limit: 100,
          includeInactive: "true",
        });
        const teacherMap = new Map();

        (response.items || []).forEach((activity) => {
          const teacher = activity?.createdByTeacherId;
          const teacherId = teacher?._id || teacher?.id;
          const teacherName = String(teacher?.fullName || "").trim();
          if (!teacherId || !teacherName) return;
          if (!teacherMap.has(String(teacherId))) {
            teacherMap.set(String(teacherId), {
              _id: String(teacherId),
              fullName: teacherName,
            });
          }
        });

        setTeachers(
          Array.from(teacherMap.values()).sort((left, right) => left.fullName.localeCompare(right.fullName))
        );
      } catch {
        setTeachers([]);
      }
    }

    loadTeachers();
  }, [isAdmin]);

  const stats = useMemo(() => {
    const items = data.items || [];
    return {
      total: data.total || 0,
      quiz: items.filter((item) => item.type === "QUIZ").length,
      uploads: items.filter((item) => item.requirements?.some((requirement) => requirement.needsUpload)).length,
    };
  }, [data]);

  const visibleItems = useMemo(() => {
    if (!isAdmin || filters.teacherId === "ALL") return data.items || [];
    return (data.items || []).filter((activity) => {
      const teacherId = activity?.createdByTeacherId?._id || activity?.createdByTeacherId?.id;
      return String(teacherId || "") === String(filters.teacherId);
    });
  }, [data.items, filters.teacherId, isAdmin]);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isTeacher ? "Teacher" : "Admin"}
        title="Activity library"
        subtitle="Browse reusable interventions, keep their requirements clear, and open each activity for detailed resource management."
        actions={
          isTeacher ? (
            <Link to="/activities/new">
              <Button>Create activity</Button>
            </Link>
          ) : null
        }
      />

      <Card
        className="border-[color:var(--line-strong)] bg-[linear-gradient(180deg,rgba(247,244,255,0.97),rgba(255,255,255,0.95))] p-5 md:p-6 lg:p-7"
        style={{ boxShadow: "0 24px 60px rgba(108, 138, 228, 0.12)" }}
      >
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="bg-gradient-to-br from-accent/90 to-white">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Library items</p>
            <p className="mt-4 text-4xl font-extrabold text-text">{stats.total}</p>
            <p className="mt-2 text-sm text-slate-600">Reusable activities available in the shared library.</p>
          </Card>
          <Card className="bg-gradient-to-br from-secondary/88 to-white">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Quiz activities</p>
            <p className="mt-4 text-4xl font-extrabold text-text">{stats.quiz}</p>
            <p className="mt-2 text-sm text-slate-600">Activities that use the quiz submission flow.</p>
          </Card>
          <Card className="bg-gradient-to-br from-primary/30 to-white">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Upload required</p>
            <p className="mt-4 text-4xl font-extrabold text-text">{stats.uploads}</p>
            <p className="mt-2 text-sm text-slate-600">Activities that expect one or more student submissions.</p>
          </Card>
        </div>

        <Card className="mt-6 border-[color:var(--line-strong)] bg-white/97">
          <div className={`grid gap-4 ${isAdmin ? "xl:grid-cols-[1fr_220px_260px]" : "md:grid-cols-[1fr_220px]"}`}>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">Search title</p>
              <Input
                value={filters.search}
                onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value, page: 1 }))}
                placeholder="Search by activity title"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">Type</p>
              <Select
                value={filters.type}
                onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value, page: 1 }))}
              >
                <option value="ALL">All activity types</option>
                {ACTIVITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {titleize(type)}
                  </option>
                ))}
              </Select>
            </div>
            {isAdmin ? (
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-800">Teacher</p>
                <Select
                  value={filters.teacherId}
                  onChange={(event) => setFilters((current) => ({ ...current, teacherId: event.target.value, page: 1 }))}
                >
                  <option value="ALL">All teachers</option>
                  {teachers.map((teacher) => (
                    <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                      {teacher.fullName}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </div>
        </Card>

        {error ? <div className="mt-6"><Notice tone="error">{error}</Notice></div> : null}

        <div className="mt-6">
          {loading ? (
            <LoadingBlock text="Loading activity library..." />
          ) : visibleItems.length === 0 ? (
            <EmptyState
              title="No activities found"
              text="Create the first reusable activity, or adjust your filters to broaden the list."
              showIcon={false}
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {visibleItems.map((activity) => {
                const teacherInfo = activity.createdByTeacherId;
                const teacherName =
                  typeof teacherInfo === "object" && teacherInfo !== null
                    ? teacherInfo.fullName || "Unknown teacher"
                    : "Unknown teacher";

                return (
                  <Card
                    key={activity._id}
                    className="flex h-full min-h-[260px] flex-col overflow-hidden border-[color:var(--line-strong)] bg-white/99 shadow-[0_18px_42px_rgba(108,138,228,0.08)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-lg font-bold text-slate-900"
                          style={{
                            display: "-webkit-box",
                            WebkitBoxOrient: "vertical",
                            WebkitLineClamp: 2,
                            overflow: "hidden",
                          }}
                        >
                          {activity.title}
                        </p>
                        <p
                          className="mt-2 text-sm leading-7 text-slate-600"
                          style={{
                            display: "-webkit-box",
                            WebkitBoxOrient: "vertical",
                            WebkitLineClamp: 3,
                            overflow: "hidden",
                          }}
                        >
                          {activity.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap justify-end gap-2">
                        <Badge
                          tone="custom"
                          className={`shrink-0 self-start shadow-sm ${getActivityTypeChipClass(activity.type)}`}
                        >
                          {titleize(activity.type)} Activity
                        </Badge>
                        <Badge
                          tone="custom"
                          className={`shrink-0 self-start shadow-sm ${getUploadNeedChipClass(
                            activity.requirements?.some((requirement) => requirement.needsUpload)
                          )}`}
                        >
                          {activity.requirements?.some((requirement) => requirement.needsUpload)
                            ? "Upload needed"
                            : "No upload"}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--line)] pt-4">
                      <p className="text-sm text-slate-500">
                        Created {formatDate(activity.createdAt)} by {teacherName}
                      </p>
                      <Link to={`/activities/${activity._id}`}>
                        <Button variant="secondary">View</Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {data.pages > 1 ? (
          <Card className="mt-6 border-[color:var(--line-strong)] bg-white/97">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Page {data.page} of {data.pages}
              </p>
              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
                  disabled={filters.page <= 1}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
                  disabled={filters.page >= data.pages}
                >
                  Next
                </Button>
              </div>
            </div>
          </Card>
        ) : null}
      </Card>
    </div>
  );
}
