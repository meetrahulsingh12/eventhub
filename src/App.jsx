import { useState, useEffect } from "react";
import "./App.css";
import OrgAuthModal from "./components/OrgAuthModal";
import AdminPanel from "./components/AdminPanel";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [currentSlide, setCurrentSlide] = useState(0);

  //on refresh page does not change
  const [activeTab, setActiveTab] = useState(() => {
  return sessionStorage.getItem("activeTab") || "all";
});

const [bookingEventId, setBookingEventId] = useState(() => {
  return sessionStorage.getItem("bookingEventId") || null;
});

useEffect(() => {
  sessionStorage.setItem("activeTab", activeTab);
  if (bookingEventId) {
    sessionStorage.setItem("bookingEventId", bookingEventId);
  } else {
    sessionStorage.removeItem("bookingEventId");
  }
}, [activeTab, bookingEventId]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    ticketCategory: "General",
  });
  const [confirmation, setConfirmation] = useState(null);

 
const [showAdmin, setShowAdmin] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [orgUser, setOrgUser] = useState(() => {
    const saved = localStorage.getItem("orgUser");
    return saved ? JSON.parse(saved) : null;
  });

   const [attendees, setAttendees] = useState([]);
const [loadingAttendees, setLoadingAttendees] = useState(false);

useEffect(() => {
  if (!bookingEventId || !orgUser) {
    setAttendees([]);
    return;
  }

  setLoadingAttendees(true);
  fetch(`${API_URL}/bookings/${bookingEventId}`)
    .then((res) => res.json())
    .then((data) => {
      setAttendees(Array.isArray(data) ? data : []);
      setLoadingAttendees(false);
    })
    .catch(() => {
      setAttendees([]);
      setLoadingAttendees(false);
    });
}, [bookingEventId, orgUser, confirmation]);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState({
    title: "",
    category: "Technology",
    date: "",
    time: "10:00 AM - 05:00 PM",
    mode: "Offline",
    venue: "",
    seatsLeft: 50,
    banner: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
    description: "",
  });

  //Open Create Modal 
  const openCreateEventModal = () => {
    setEditingEventId(null);
    setEventForm({
      title: "",
      category: "Technology",
      date: "",
      time: "10:00 AM - 05:00 PM",
      mode: "Offline",
      venue: "",
      seatsLeft: 50,
      banner: "",
      description: "",
    });
    setShowEventModal(true);
  };
  //  banner image upload
  const handleBannerUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onloadend = () => {
    setEventForm((prev) => ({ ...prev, banner: reader.result }));
  };
  reader.readAsDataURL(file);
};

  // Open Edit Modal ( pre-filled with existing data)
  const openEditEventModal = (event) => {
    setEditingEventId(event._id);
    setEventForm({
      title: event.title,
      category: event.category,
      date: event.date,
      time: event.time,
      mode: event.mode,
      venue: event.venue,
      seatsLeft: event.seatsLeft,
      banner: event.banner,
      description: event.description,
    });
    setShowEventModal(true);
  };

  // Event Save (Create or Edit )
  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!orgUser) return;

    const payload = {
      ...eventForm,
      seatsLeft: Number(eventForm.seatsLeft),
      organizer: orgUser.name,
      organizationId: orgUser._id || orgUser.id,
    };

    try {
      const url = editingEventId
        ? `${API_URL}/events/${editingEventId}`
        : `${API_URL}/events`;
      const method = editingEventId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const savedData = await res.json();
      if (!res.ok) {
        alert(savedData.message || "Failed to save event");
        return;
      }

      if (editingEventId) {
        setEvents((prev) =>
          prev.map((ev) => (ev._id === editingEventId ? savedData : ev))
        );
      } else {
        setEvents((prev) => [savedData, ...prev]);
      }

      setShowEventModal(false);
      setEditingEventId(null);
    } catch (err) {
      alert("Could no connect to the server");
    }
  };

  // Event Delete 
  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm("Are you sure you want to delete this event?")) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/events/${eventId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setEvents((prev) => prev.filter((ev) => ev._id !== eventId));
      } else {
        alert("Failed to delete event");
      }
    } catch (err) {
      alert("Server error");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("orgToken");
    localStorage.removeItem("orgUser");
    setOrgUser(null);
    setBookingEventId(null);
    setActiveTab("all");
  };

  // 1. fetch events from backend (MongoDB)  
  useEffect(() => {
    fetch(`${API_URL}/events`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setEvents(data);
        } else {
          console.error("Backend error:", data);
          setEvents([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching events:", err);
        setLoading(false);
      });
  }, []);

  // Auto-slide every 2.5 seconds
  useEffect(() => {
    if (events.length === 0) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % events.length);
    }, 2500);
    return () => clearInterval(timer);
  }, [events.length]);

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? events.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % events.length);
  };

  const today = new Date().toISOString().split("T")[0];

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(search.toLowerCase()) ||
      event.venue.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" || event.category === selectedCategory;

    let matchesTab = true;
    if (activeTab === "my") {
      if (!orgUser) return false;
      matchesTab =
        event.organizationId === orgUser._id ||
        event.organizationId === orgUser.id ||
        event.organizer?.toLowerCase() === orgUser.name?.toLowerCase();
    } else if (activeTab === "upcoming") {
      matchesTab = Boolean(event.date && event.date >= today);
    } else if (activeTab === "past") {
      matchesTab = Boolean(event.date && event.date < today);
    }

    return matchesSearch && matchesCategory && matchesTab;
  });

  // 2. Save Ticket Booking in MongoDB 
  const handleBookTicket = async (e, event) => {
    e.preventDefault();
    if (event.seatsLeft <= 0) return;

    try {
      const res = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event._id,
          ...formData,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Booking failed");
        return;
      }

      setEvents((prevEvents) =>
        prevEvents.map((ev) =>
          ev._id === event._id
            ? { ...ev, seatsLeft: data.updatedSeatsLeft }
            : ev
        )
      );

      setConfirmation({
        regId: data.booking.regId,
        eventName: event.title,
        ...formData,
      });

      setFormData({
        name: "",
        email: "",
        phone: "",
        ticketCategory: "General",
      });
    } catch (err) {
      alert("Server error while booking ticket");
    }
  };

  const openBookingPage = (id) => {
    setBookingEventId(id);
    setConfirmation(null);
    window.scrollTo(0, 0);
  };

  if (loading) {
    return <p style={{ textAlign: "center", padding: "3rem" }}>Loading events...</p>;
  }

  const featuredEvent = events[currentSlide];
  const selectedEvent = events.find((ev) => ev._id === bookingEventId);
if (showAdmin) {
  return <AdminPanel onBack={() => setShowAdmin(false)} />;
}
  return (
    <div className="page">
      {/* Top Navbar */}
      <header className="topbar">
        <h2
          className="brand"
          style={{ cursor: "pointer" }}
          onClick={() => {
            setBookingEventId(null);
            setActiveTab("all");
          }}
        >
          Event<span>Hub</span>
        </h2>

        <nav className="nav-links">
          <span
            className={activeTab === "all" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setBookingEventId(null);
              setActiveTab("all");
            }}
          >
            ALL EVENTS
          </span>

          {orgUser && (
            <span
              className={activeTab === "my" ? "nav-item active" : "nav-item"}
              onClick={() => {
                setBookingEventId(null);
                setActiveTab("my");
              }}
            >
              MY EVENTS
            </span>
          )}

          <span
            className={activeTab === "upcoming" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setBookingEventId(null);
              setActiveTab("upcoming");
            }}
          >
            UPCOMING EVENTS
          </span>

          <span
            className={activeTab === "past" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setBookingEventId(null);
              setActiveTab("past");
            }}
          >
            PAST EVENTS
          </span>
        </nav>

        <input
                type="text"
                placeholder="Search event or venue..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", width: "210px" }}
              />

        {orgUser ? (
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontWeight: "600", fontSize: "14px" }}>{orgUser.name}</span>
            <button
              onClick={handleLogout}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: "1px solid #dc2626",
                color: "#dc2626",
                background: "#fff",
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          
        ) : (
          <button
            onClick={() => setShowAuthModal(true)}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              background: "#2563eb",
              color: "#fff",
              border: "none",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
             Login
          </button>
        )}

<button
  onClick={() => setShowAdmin(true)}
  style={{
    padding: "8px 12px",
    borderRadius: "8px",
    background: "#0f172a",
    color: "#fff",
    border: "none",
    fontWeight: "600",
    cursor: "pointer",
    fontSize: "0.85rem",
  }}
>
  Admin
</button>
</div>

      </header>

      {/* SCREEN 2: EVENT DETAIL & TICKET BOOKING PAGE */}
      {selectedEvent ? (
        <main className="container">
          <button className="back-btn" onClick={() => setBookingEventId(null)}>
            ← Back to Events
          </button>

          <div className="booking-layout">
            <div className="event-details-col">
              <img
                src={selectedEvent.banner}
                alt={selectedEvent.title}
                className="detail-banner"
              />
              <div className="card-top-row" style={{ marginBottom: "0.5rem" }}>
                <span className="badge">{selectedEvent.category}</span>
                <span className="mode-tag">{selectedEvent.mode}</span>
              </div>
              <h1>{selectedEvent.title}</h1>
              <p className="organizer" style={{ margin: "0.4rem 0 1rem" }}>
                Organized by <strong>{selectedEvent.organizer}</strong>
              </p>

              <div className="meta-box">
                <p>📅 <strong>Date:</strong> {selectedEvent.date}</p>
                <p>⏰ <strong>Time:</strong> {selectedEvent.time}</p>
                <p>📍 <strong>Venue:</strong> {selectedEvent.venue}</p>
                <p>🎟️ <strong>Available Seats:</strong> {selectedEvent.seatsLeft}</p>
              </div>

              <h3>About This Event</h3>
              <p className="full-desc">{selectedEvent.description}</p>
              {orgUser &&
  (selectedEvent.organizationId === orgUser._id ||
    selectedEvent.organizationId === orgUser.id ||
    selectedEvent.organizer?.toLowerCase() ===
      orgUser.name?.toLowerCase()) && (
    <div
      style={{
        marginTop: "24px",
        padding: "18px",
        background: "#f8fafc",
        borderRadius: "10px",
        border: "1px solid #e2e8f0",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <h3 style={{ margin: 0 }}>Registered Attendees</h3>
        <span
          style={{
            background: "#2563eb",
            color: "#fff",
            padding: "4px 12px",
            borderRadius: "20px",
            fontSize: "0.85rem",
            fontWeight: "600",
          }}
        >
          Total: {attendees.length}
        </span>
      </div>

      {loadingAttendees ? (
        <p style={{ color: "#64748b", fontSize: "0.9rem" }}>
          Loading registrations...
        </p>
      ) : attendees.length === 0 ? (
        <p style={{ color: "#64748b", fontSize: "0.9rem", margin: 0 }}>
          No registrations yet for this event.
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.88rem",
              background: "#fff",
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <thead>
              <tr style={{ background: "#e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "8px 10px" }}>Reg ID</th>
                <th style={{ padding: "8px 10px" }}>Name</th>
                <th style={{ padding: "8px 10px" }}>Email</th>
                <th style={{ padding: "8px 10px" }}>Phone</th>
                <th style={{ padding: "8px 10px" }}>Pass</th>
              </tr>
            </thead>
            <tbody>
              {attendees.map((person) => (
                <tr
                  key={person._id}
                  style={{ borderBottom: "1px solid #f1f5f9" }}
                >
                  <td style={{ padding: "8px 10px", fontWeight: "600" }}>
                    {person.regId}
                  </td>
                  <td style={{ padding: "8px 10px" }}>{person.name}</td>
                  <td style={{ padding: "8px 10px" }}>{person.email}</td>
                  <td style={{ padding: "8px 10px" }}>{person.phone}</td>
                  <td style={{ padding: "8px 10px" }}>
                    {person.ticketCategory}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )}
            </div>

            <div className="booking-form-card">
              <h3>Book Your Ticket</h3>
              <p className="seats-indicator">
                {selectedEvent.seatsLeft > 0
                  ? `${selectedEvent.seatsLeft} seats remaining`
                  : "Sold Out"}
              </p>

              {confirmation ? (
                <div className="ticket-confirmed">
                  <h4>🎉 Ticket Confirmed!</h4>
                  <p className="reg-id">ID: {confirmation.regId}</p>
                  <p><strong>Name:</strong> {confirmation.name}</p>
                  <p><strong>Email:</strong> {confirmation.email}</p>
                  <p><strong>Category:</strong> {confirmation.ticketCategory}</p>
                  <p><strong>Event:</strong> {confirmation.eventName}</p>
                  <button
                    className="book-btn"
                    style={{ marginTop: "1rem" }}
                    onClick={() => setConfirmation(null)}
                  >
                    Book Another Ticket
                  </button>
                </div>
              ) : selectedEvent.seatsLeft === 0 ? (
                <p className="sold-out-msg">
                  Registrations are closed for this event.
                </p>
              ) : (
                <form
                  onSubmit={(e) => handleBookTicket(e, selectedEvent)}
                  className="booking-form"
                >
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />

                  <label>Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />

                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />

                  <label>Ticket Category *</label>
                  <select
                    value={formData.ticketCategory}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        ticketCategory: e.target.value,
                      })
                    }
                  >
                    <option value="General">General Pass — Free</option>
                    <option value="Student Pass">Student Pass — Free</option>
                    <option value="VIP">VIP Access — Free</option>
                  </select>

                  <button type="submit" className="book-btn">
                    Confirm Registration (Free)
                  </button>
                </form>
              )}
            </div>
          </div>
        </main>
      ) : (
        /* SCREEN 1: HOME PAGE */
        <main className="container">
          {featuredEvent && activeTab === "all" && (
            <section className="carousel-section">
              <div className="carousel-box">
                <button className="arrow-btn left" onClick={prevSlide}>
                  ‹
                </button>

                <img
                  src={featuredEvent.banner}
                  alt={featuredEvent.title}
                  className="carousel-img"
                  onClick={() => openBookingPage(featuredEvent._id)}
                  style={{ cursor: "pointer" }}
                />

                <button className="arrow-btn right" onClick={nextSlide}>
                  ›
                </button>
              </div>

              <div className="carousel-caption">
                <div
                  onClick={() => openBookingPage(featuredEvent._id)}
                  style={{ cursor: "pointer" }}
                >
                  <h3>{featuredEvent.title}</h3>
                  <p>
                    {featuredEvent.venue} &gt; {featuredEvent.time} on{" "}
                    {featuredEvent.date}
                  </p>
                </div>

                <div className="dots">
                  {events.map((ev, index) => (
                    <span
                      key={ev._id}
                      className={index === currentSlide ? "dot active" : "dot"}
                      onClick={() => setCurrentSlide(index)}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          <div className="section-header">
            <h2>
              {activeTab === "my"
                ? "My Events"
                : activeTab === "upcoming"
                ? "Upcoming Events"
                : activeTab === "past"
                ? "Past Events"
                : "All Events"}
            </h2>

            
          </div>

          {orgUser && activeTab === "my" && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                padding: "16px 20px",
                background: "#f8fafc",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div>
                <h3 style={{ margin: 0 }}>Manage Your Events</h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "#64748b" }}>
                </p>
              </div>
              <button
                onClick={openCreateEventModal}
                style={{
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  padding: "10px 18px",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                + Create Event
              </button>
            </div>
          )}

          {filteredEvents.length === 0 ? (
            <p className="empty-msg">No events found matching your search.</p>
          ) : (
            <div className="events-grid">
              {filteredEvents.map((event) => (
                <div
                  className="event-card"
                  key={event._id}
                  onClick={() => openBookingPage(event._id)}
                  style={{ cursor: "pointer" }}
                >
                  <img
                    src={event.banner}
                    alt={event.title}
                    className="event-img"
                  />

                  <div className="event-body">
                    <div className="card-top-row">
                      <span className="badge">{event.category}</span>
                      <span className="mode-tag">{event.mode}</span>
                    </div>

                    <h3>{event.title}</h3>
                    <p className="desc">{event.description}</p>

                    <div className="details">
                      <p>📅 {event.date}</p>
                      <p>⏰ {event.time}</p>
                      <p>📍 {event.venue}</p>
                    </div>

                    <div className="card-footer">
                      <span className="organizer">By {event.organizer}</span>
                      <div className="seats">
                        {event.seatsLeft > 0
                          ? `${event.seatsLeft} seats left`
                          : "Sold Out"}
                      </div>
                    </div>

                    {orgUser &&
                      (event.organizationId === orgUser._id ||
                        event.organizationId === orgUser.id ||
                        event.organizer?.toLowerCase() ===
                          orgUser.name?.toLowerCase()) && (
                        <div
                          style={{ display: "flex", gap: "8px", marginTop: "10px" }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => openEditEventModal(event)}
                            style={{
                              flex: 1,
                              padding: "7px 10px",
                              background: "#f59e0b",
                              color: "#fff",
                              border: "none",
                              borderRadius: "6px",
                              fontSize: "0.82rem",
                              fontWeight: "600",
                              cursor: "pointer",
                            }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(event._id)}
                            style={{
                              flex: 1,
                              padding: "7px 10px",
                              background: "#dc2626",
                              color: "#fff",
                              border: "none",
                              borderRadius: "6px",
                              fontSize: "0.82rem",
                              fontWeight: "600",
                              cursor: "pointer",
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {showAuthModal && (
        <OrgAuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(org) => {
            setOrgUser(org);
            setBookingEventId(null);
            setActiveTab("my");
          }}
        />
      )}

      {showEventModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              padding: "24px",
              width: "100%",
              maxWidth: "500px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <h3 style={{ margin: 0 }}>
                {editingEventId ? "Edit Event" : "Create New Event"}
              </h3>
              <button
                onClick={() => setShowEventModal(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "20px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSaveEvent}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <input
                type="text"
                placeholder="Event Title *"
                required
                value={eventForm.title}
                onChange={(e) =>
                  setEventForm({ ...eventForm, title: e.target.value })
                }
                style={{
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                }}
              />

              <div style={{ display: "flex", gap: "10px" }}>
                <select
                  value={eventForm.category}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, category: e.target.value })
                  }
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <option value="Technology">Technology</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Business">Business</option>
                  <option value="Music">Music</option>
                  <option value="Cultural">Cultural</option>
                </select>

                <select
                  value={eventForm.mode}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, mode: e.target.value })
                  }
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <option value="Offline">Offline</option>
                  <option value="Online">Online</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  type="date"
                  required
                  value={eventForm.date}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, date: e.target.value })
                  }
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                  }}
                />
                <input
                  type="text"
                  placeholder="Time (e.g. 10:00 AM - 04:00 PM)"
                  required
                  value={eventForm.time}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, time: e.target.value })
                  }
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  type="text"
                  placeholder="Venue / Meeting Link *"
                  required
                  value={eventForm.venue}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, venue: e.target.value })
                  }
                  style={{
                    flex: 2,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                  }}
                />
                <input
                  type="number"
                  placeholder="Total Seats *"
                  min="1"
                  required
                  value={eventForm.seatsLeft}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, seatsLeft: e.target.value })
                  }
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                  }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
    <input
      type="text"
      placeholder="Paste Image URL or Upload →"
      required
      value={eventForm.banner}
      onChange={(e) =>
        setEventForm({ ...eventForm, banner: e.target.value })
      }
      style={{
        flex: 1,
        padding: "10px",
        borderRadius: "6px",
        border: "1px solid #cbd5e1",
      }}
    />
    <label
      style={{
        padding: "5px 14px",
        background: "#f1f5f9",
        border: "1px solid #cbd5e1",
        borderRadius: "6px",
        fontSize: "0.85rem",
        fontWeight: "600",
        cursor: "pointer",
        whiteSpace: "nowrap",
        
      }}
    >
      Upload Image
      <input
        type="file"
        accept="image/*"
        onChange={handleBannerUpload}
        style={{ display: "none" }}
      />
    </label>
  </div>

  {eventForm.banner && (
    <img
      src={eventForm.banner}
      alt="Banner Preview"
      style={{
        width: "100%",
        height: "110px",
        objectFit: "cover",
        borderRadius: "6px",
        border: "1px solid #e2e8f0",
      }}
    />
  )}
</div>

              <textarea
                rows="3"
                placeholder="Event Description *"
                required
                value={eventForm.description}
                onChange={(e) =>
                  setEventForm({ ...eventForm, description: e.target.value })
                }
                style={{
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                }}
              />

              <button
                type="submit"
                style={{
                  padding: "12px",
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: "pointer",
                  marginTop: "4px",
                }}
              >
                {editingEventId ? "Update Event" : "Publish Event"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;