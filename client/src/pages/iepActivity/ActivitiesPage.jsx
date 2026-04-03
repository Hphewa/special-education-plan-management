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
  deactivateActivity,
  deleteActivityPermanent,
  fetchActivities,
  getActivityTypeTone,
  titleize,
} from "./activityShared.js";

const defaultFilters = {
  search: "",
  type: "ALL",
  page: 1,
  limit: 9,
};

export default function ActivitiesPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "TEACHER";
  const isAdmin = user?.role === "ADMIN";
  const [filters, setFilters] = useState(defaultFilters);
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchActivities({
        search: filters.search || undefined,
        type: filters.type === "ALL" ? undefined : filters.type,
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
  }, [filters.limit, filters.page, filters.search, filters.type, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const items = data.items || [];
    return {
      total: data.total || 0,
      quiz: items.filter((item) => item.type === "QUIZ").length,
      uploads: items.filter((item) => item.requirements?.some((requirement) => requirement.needsUpload)).length,
    };
  }, [data]);

  async function handleDeactivate(id) {
    if (!window.confirm("Deactivate this activity?")) return;
    setWorkingId(id);
    setNotice("");
    try {
      await deactivateActivity(id);
      setNotice("Activity deactivated.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingId("");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Permanently delete this activity and its file resources?")) return;
    setWorkingId(id);
    setNotice("");
    try {
      await deleteActivityPermanent(id);
      setNotice("Activity permanently deleted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingId("");
    }
  }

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

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="bg-gradient-to-br from-accent/70 to-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Library items</p>
          <p className="mt-4 text-4xl font-extrabold text-text">{stats.total}</p>
          <p className="mt-2 text-sm text-slate-600">Reusable activities available in the shared library.</p>
        </Card>
        <Card className="bg-gradient-to-br from-secondary/60 to-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Quiz activities</p>
          <p className="mt-4 text-4xl font-extrabold text-text">{stats.quiz}</p>
          <p className="mt-2 text-sm text-slate-600">Activities that use the quiz submission flow.</p>
        </Card>
        <Card className="bg-gradient-to-br from-primary/15 to-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Upload required</p>
          <p className="mt-4 text-4xl font-extrabold text-text">{stats.uploads}</p>
          <p className="mt-2 text-sm text-slate-600">Activities that expect one or more student submissions.</p>
        </Card>
      </div>

      <Card>
        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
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
        </div>
      </Card>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      {loading ? (
        <LoadingBlock text="Loading activity library..." />
      ) : data.items?.length === 0 ? (
        <EmptyState
          title="No activities found"
          text="Create the first reusable activity, or adjust your filters to broaden the list."
          showIcon={false}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2 2xl:grid-cols-3">
          {data.items.map((activity) => {
            const isOwner = String(activity.createdByTeacherId) === String(user?._id);
            const uploadCount = activity.requirements?.filter((requirement) => requirement.needsUpload).length || 0;

            return (
              <Card key={activity._id} className="flex h-full flex-col">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{activity.title}</p>
                    <p className="mt-2 text-sm text-slate-600">{activity.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={getActivityTypeTone(activity.type)}>{titleize(activity.type)}</Badge>
                    <Badge tone={activity.isActive ? "green" : "slate"}>
                      {activity.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="slate">{activity.requirements?.length || 0} requirements</Badge>
                  <Badge tone="blue">{activity.resources?.length || 0} resources</Badge>
                  <Badge tone={uploadCount > 0 ? "orange" : "green"}>
                    {uploadCount > 0 ? `${uploadCount} upload steps` : "No uploads"}
                  </Badge>
                </div>

                <p className="mt-4 text-sm text-slate-500">
                  Created {formatDate(activity.createdAt)}
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <Link to={`/activities/${activity._id}`}>
                    <Button variant="secondary">View</Button>
                  </Link>
                  {isTeacher && isOwner ? (
                    <>
                      <Link to={`/activities/${activity._id}/edit`}>
                        <Button>Edit</Button>
                      </Link>
                      {activity.isActive ? (
                        <Button
                          variant="ghost"
                          onClick={() => handleDeactivate(activity._id)}
                          disabled={workingId === activity._id}
                        >
                          {workingId === activity._id ? "Working..." : "Deactivate"}
                        </Button>
                      ) : null}
                      <Button
                        variant="danger"
                        onClick={() => handleDelete(activity._id)}
                        disabled={workingId === activity._id}
                      >
                        {workingId === activity._id ? "Deleting..." : "Delete"}
                      </Button>
                    </>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {data.pages > 1 ? (
        <Card>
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
    </div>
  );
}
