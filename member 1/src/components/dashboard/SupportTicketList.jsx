import { useMemo, useState } from "react";

function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export default function SupportTicketList({
  tickets,
  type,
  statusOptions,
  emptyMessage,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const visibleTickets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const searchableText = [
        ticket.id,
        ticket.course,
        ticket.facultyName,
        ticket.queryType,
        ticket.description,
        ticket.supportCategory,
        ticket.mentorName,
        ticket.preferredContact,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        searchableText.includes(query) &&
        (statusFilter === "all" || ticket.status === statusFilter)
      );
    });
  }, [search, statusFilter, tickets]);

  return (
    <div className="support-ticket-list">
      <div className="support-ticket-list__heading">
        <div>
          <span className="dashboard-eyebrow">Ticket history</span>
          <h3>{type === "faculty" ? "Faculty Queries Dashboard" : "Mentor Support Tickets"}</h3>
        </div>
        <span>{visibleTickets.length} of {tickets.length}</span>
      </div>

      <div className="support-ticket-list__filters">
        <label>
          <span>Search tickets</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search ID, course, faculty, or description"
          />
        </label>
        <label>
          <span>Filter by status</span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>

      {visibleTickets.length === 0 ? (
        <div className="support-ticket-list__empty">
          <span aria-hidden="true">#</span>
          <h4>{tickets.length === 0 ? emptyMessage : "No matching tickets"}</h4>
          <p>
            {tickets.length === 0
              ? "New requests will appear here automatically."
              : "Try changing your search or status filter."}
          </p>
        </div>
      ) : (
        <div className="support-ticket-list__items">
          {visibleTickets.map((ticket) => {
            const title =
              type === "faculty" ? ticket.course : ticket.supportCategory;
            const recipient =
              type === "faculty" ? ticket.facultyName : ticket.mentorName;
            const category =
              type === "faculty" ? ticket.queryType : ticket.preferredContact;

            return (
              <article className="support-ticket" key={ticket.id}>
                <div className="support-ticket__top">
                  <div>
                    <span className="support-ticket__id">{ticket.id}</span>
                    <h4>{title}</h4>
                    <p>{recipient} • {category}</p>
                  </div>
                  <span
                    className={`support-ticket__status support-ticket__status--${ticket.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {ticket.status}
                  </span>
                </div>
                <p className="support-ticket__description">{ticket.description}</p>
                <div className="support-ticket__meta">
                  <span>{ticket.priority} priority</span>
                  {ticket.attachmentName &&
                    (ticket.attachmentData ? (
                      <a
                        href={ticket.attachmentData}
                        download={ticket.attachmentName}
                      >
                        Download attachment
                      </a>
                    ) : (
                      <span>Attachment: {ticket.attachmentName}</span>
                    ))}
                  <time dateTime={ticket.submittedAt}>
                    {formatDate(ticket.submittedAt)}
                  </time>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
