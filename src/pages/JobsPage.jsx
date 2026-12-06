import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getJobs } from "../api/jobs";
import PageHeader from "../components/PageHeader";
import { PageError, PageLoading } from "../components/PageStatus";
import { EMPLOYMENT_TYPE_LABELS, LEVEL_LABELS, WORKPLACE_LABELS, labelFor, optionsFrom } from "../utils/labels";
import { formatClock, getNextCrawl, joinParts } from "../utils/format";

const PAGE_SIZE = 20;
const NO_FILTERS = { title: "", location: "", employmentType: "", workplaceType: "" };

// Home: every open job Jora has found, for everyone. Matches for the search profile live in Suggested.
export default function JobsPage() {
  // 1. State
  const [jobs, setJobs] = useState([]);
  const [cursor, setCursor] = useState(null); // { lastCreated, lastId } for the next page, or null
  const [filters, setFilters] = useState(NO_FILTERS);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // 2. Load the first page once
  useEffect(function () {
    loadFirstPage(NO_FILTERS);
  }, []);

  // 3. Handlers
  // Takes the filters as an argument, because state set just before this call isn't updated yet.
  async function loadFirstPage(filtersToUse) {
    setStatus("loading");
    try {
      const page = await getJobs(filtersToUse, null, PAGE_SIZE);
      setJobs(page.jobs);
      setCursor(cursorOf(page));
      setStatus("ready");
    } catch (error) {
      setErrorMessage(error.message);
      setStatus("error");
    }
  }

  async function loadMore() {
    setIsLoadingMore(true);
    try {
      const page = await getJobs(filters, cursor, PAGE_SIZE);
      setJobs([...jobs, ...page.jobs]);
      setCursor(cursorOf(page));
    } catch (error) {
      setErrorMessage(error.message);
    }
    setIsLoadingMore(false);
  }

  // Typing only changes the form. The list reloads when the user presses Search.
  function updateText(field, value) {
    setFilters({ ...filters, [field]: value });
  }

  // A pill reloads the list straight away.
  function pickFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    loadFirstPage(next);
  }

  function handleSearch(event) {
    event.preventDefault();
    loadFirstPage(filters);
  }

  function clearFilters() {
    setFilters(NO_FILTERS);
    loadFirstPage(NO_FILTERS);
  }

  // 4. Decide what to show
  if (status === "loading") {
    return <PageLoading title="Jobs" />;
  }
  if (status === "error") {
    return <PageError title="Jobs" message={errorMessage} onRetry={function () { loadFirstPage(filters); }} />;
  }

  let list;
  if (jobs.length === 0 && hasAnyFilter(filters)) {
    list = (
      <div className="empty-state">
        <h2>No jobs match these filters</h2>
        <p>Try a shorter title or another city.</p>
        <button className="btn line" type="button" onClick={clearFilters}>Clear filters</button>
      </div>
    );
  } else if (jobs.length === 0) {
    const nextCrawl = formatClock(getNextCrawl(new Date()));
    list = (
      <div className="empty-state">
        <h2>No open jobs yet</h2>
        <p>Jora looks for new jobs twice a day. The next check runs at {nextCrawl}.</p>
      </div>
    );
  } else {
    // Column names, so the user knows what each part of a row means. Hidden on phones.
    list = (
      <>
        <div className="joblist-head plain" aria-hidden="true">
          <span>Job</span>
          <span>Level</span>
        </div>
        <div className="joblist">
          {jobs.map(function (job) {
            return <JobRow key={job.id} job={job} />;
          })}
        </div>
      </>
    );
  }

  let moreButton = null;
  if (cursor !== null) {
    let moreLabel = "Show more";
    if (isLoadingMore) {
      moreLabel = "Loading…";
    }
    moreButton = (
      <div className="more">
        <button className="btn line" type="button" onClick={loadMore} disabled={isLoadingMore} aria-busy={isLoadingMore}>{moreLabel}</button>
      </div>
    );
  }

  const suggestedLink = <Link className="btn line" to="/suggested">See my matches</Link>;

  // 5. Render
  return (
    <div className="page">
      <PageHeader title="Jobs" sub="Every open job Jora has found. Matches for your search profile are in Suggested." action={suggestedLink} />
      <form className="job-search" onSubmit={handleSearch} role="search">
        <div className="field">
          <label htmlFor="job-title">Job title</label>
          <input id="job-title" className="input" value={filters.title} placeholder="For example backend" onChange={function (event) { updateText("title", event.target.value); }} />
        </div>
        <div className="field">
          <label htmlFor="job-location">Location</label>
          <input id="job-location" className="input" value={filters.location} placeholder="For example Singapore" onChange={function (event) { updateText("location", event.target.value); }} />
        </div>
        <button className="btn dark" type="submit">Search</button>
      </form>
      <FilterPills label="Workplace" labels={WORKPLACE_LABELS} value={filters.workplaceType} onPick={function (value) { pickFilter("workplaceType", value); }} />
      <FilterPills label="Job type" labels={EMPLOYMENT_TYPE_LABELS} value={filters.employmentType} onPick={function (value) { pickFilter("employmentType", value); }} />
      {list}
      {moreButton}
    </div>
  );
}

// One row of pills: "Any" plus one pill per enum value. value "" means "Any".
function FilterPills({ label, labels, value, onPick }) {
  const options = [{ value: "", label: "Any" }, ...optionsFrom(labels)];
  return (
    <div className="filters" role="group" aria-label={label}>
      {options.map(function (option) {
        return (
          <button key={option.value} type="button" aria-pressed={value === option.value} onClick={function () { onPick(option.value); }}>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function JobRow({ job }) {
  const place = joinParts([
    job.location,
    labelFor(WORKPLACE_LABELS, job.workplaceType),
    labelFor(EMPLOYMENT_TYPE_LABELS, job.employmentType),
  ]);
  return (
    <Link className="jobrow plain" to={"/jobs/" + job.id}>
      <div>
        <h2>{job.title}</h2>
        <p className="meta"><b>{job.companyName}</b> · {place}</p>
      </div>
      <span className="meta">{labelFor(LEVEL_LABELS, job.level)}</span>
    </Link>
  );
}

// ---------- small helpers ----------

function cursorOf(page) {
  if (!page.hasNext) {
    return null;
  }
  return { lastCreated: page.lastCreated, lastId: page.lastId };
}

function hasAnyFilter(filters) {
  if (filters.title.trim() !== "" || filters.location.trim() !== "") {
    return true;
  }
  if (filters.employmentType !== "" || filters.workplaceType !== "") {
    return true;
  }
  return false;
}
