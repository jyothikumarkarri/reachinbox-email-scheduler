
import Login from "./Login";
import { useEffect, useState } from "react";
import axios from "axios";

import {
  CalendarDays,
  Mail,
  PenLine,
  LogOut,

} from "lucide-react";

import "./App.css";



function App() {



  const [activePage, setActivePage] = useState("scheduled");

  const [user, setUser] = useState(null);

  const [scheduledEmails, setScheduledEmails] = useState([]);
  const [sentEmails, setSentEmails] = useState([]);

  const [loading, setLoading] = useState(false);

  const [recipients, setRecipients] = useState([]);
  const [recipientInput, setRecipientInput] = useState("");

  const [from, setFrom] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [startTime, setStartTime] = useState("");
  const [delay, setDelay] = useState("");
  const [hourlyLimit, setHourlyLimit] = useState("");

  const [toast, setToast] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);


  const handleCancel = () => {
    setRecipients([]);
    setRecipientInput("");
    setFrom(user?.email || "");
    setSubject("");
    setMessage("");
    setStartTime("");
    setDelay("");
    setHourlyLimit("");
  };

  const handleLogout = async () => {
    try {
      await axios.get(
        "http://localhost:5000/auth/logout",
        {
          withCredentials: true,
        }
      );

      setUser(null);

    } catch (error) {
      console.error("Logout failed:", error);
    }
  };


  const handleSchedule = async () => {
    try {
      setLoading(true);
      if (recipients.length === 0) {
        alert("Please add at least one recipient");
        return;
      }

      if (!subject.trim()) {
        alert("Please enter a subject");
        return;
      }

      if (!message.trim()) {
        alert("Please enter a message");
        return;
      }

      if (!startTime) {
        alert("Please select a start time");
        return;
      }

      const selectedTime = new Date(startTime);

      if (selectedTime <= new Date()) {
        alert("Start time must be in the future");
        return;
      }

      if (Number(delay) < 0 || delay === "") {
        alert("Please enter a valid delay");
        return;
      }

      if (Number(hourlyLimit) <= 0 || hourlyLimit === "") {
        alert("Please enter a valid hourly limit");
        return;
      }
      console.log("Schedule button clicked");

      const response = await axios.post(
        "http://localhost:5000/schedule",
        {
          recipients,
          subject,
          body: message,
          scheduledAt: startTime,
          delayBetweenEmails: Number(delay),
          hourlyLimit: Number(hourlyLimit),
        },
        {
          withCredentials: true,
        }
      );

      console.log("Backend response:", response.data);

      setToast("Emails scheduled successfully!");

      setTimeout(() => {
        setToast("");
      }, 3000);

      handleCancel();

      setActivePage("scheduled");

    } catch (error) {
      console.error("Schedule error:", error);

      alert(
        error.response?.data?.message ||
        error.message ||
        "Failed to schedule emails"
      );
    } finally {
      setLoading(false);
    }
  };



  const handleSearch = async (value) => {
    setSearchQuery(value);

    if (!value.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await axios.get(
        "http://localhost:5000/search-emails",
        {
          params: { query: value },
          withCredentials: true,
        }
      );

      setSearchResults(
        response.data.map((hit) => ({
          ...hit._source,
          status: hit._source.status?.toLowerCase(),
        }))
      );
    } catch (error) {
      console.error("Email search failed:", error);
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/auth/me",
          {
            withCredentials: true,
          }
        );

        setUser(response.data.user);
        setFrom(response.data.user.email);
      } catch {
        console.error("User not logged in");
      }
    };

    loadUser();
  }, []);



  useEffect(() => {
    const loadEmails = async () => {
      try {
        if (activePage === "scheduled") {
          const response = await axios.get(
            "http://localhost:5000/emails/scheduled",
            { withCredentials: true }
          );
          setScheduledEmails(response.data);
        }

        if (activePage === "sent") {
          const response = await axios.get(
            "http://localhost:5000/emails/sent",
            { withCredentials: true }
          );
          setSentEmails(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch emails:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEmails();

    const intervalId = setInterval(loadEmails, 5000);

    return () => clearInterval(intervalId);
  }, [activePage]);


  if (!user) {
    return <Login />;
  }

  return (
    <div className="dashboard">
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      {/* Sidebar */}
      <aside className="sidebar">

        {/* Brand */}
        <div className="brand">
          <div className="brand-icon">R</div>
          <span>ReachInbox</span>
        </div>

        {/* Navigation */}
        <nav className="nav-menu">

          <button
            className={`nav-item ${activePage === "scheduled" ? "active" : ""
              }`}
            onClick={() => setActivePage("scheduled")}
          >
            <CalendarDays size={18} />
            Scheduled Emails
          </button>

          <button
            className={`nav-item ${activePage === "sent" ? "active" : ""
              }`}
            onClick={() => setActivePage("sent")}
          >
            <Mail size={18} />
            Sent Emails
          </button>

          <button
            className={`nav-item ${activePage === "compose" ? "active" : ""
              }`}
            onClick={() => setActivePage("compose")}
          >
            <PenLine size={18} />
            Compose New Email
          </button>

        </nav>

        {/* Logout */}
        <div className="sidebar-bottom">
          <button
            className="connect-slack-btn"
            onClick={() => {
              window.location.href = "http://localhost:5000/auth/slack";
            }}
          >
            Connect Slack
          </button>
          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Topbar */}
        <header className="topbar">

          <div>
            <h1>
              {activePage === "scheduled" && "Scheduled Emails"}
              {activePage === "sent" && "Sent Emails"}
              {activePage === "compose" && "Compose New Email"}
            </h1>

            <p>
              {activePage === "scheduled" &&
                "Manage your upcoming email campaigns"}

              {activePage === "sent" &&
                "View your sent email campaigns"}

              {activePage === "compose" &&
                "Create and schedule a new email campaign"}
            </p>
          </div>

          {/* User Profile */}
          <div className="user-profile">

            <div className="avatar">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="Profile" />
              ) : (
                user?.name?.charAt(0) || "U"
              )}
            </div>

            <div className="user-info">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.email || "Loading..."}</span>
            </div>

          </div>

        </header>

        {/* Scheduled Emails */}
        {activePage === "scheduled" && (

          <section className="email-section">

            <div className="section-header">

              <div>
                <h2>Scheduled Emails</h2>
                <p>Emails waiting to be sent</p>
              </div>

              <button
                className="compose-button"
                onClick={() => setActivePage("compose")}
              >
                + Compose Email
              </button>

            </div>


            <div className="email-search">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search emails by recipient, subject, or body..."
              />
            </div>

            <div className="table-container">

              <table>

                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Subject</th>
                    <th>Scheduled Time</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4">Loading emails...</td>
                    </tr>
                  ) : (searchQuery.trim() ? searchResults : scheduledEmails).length === 0 ? (
                    <tr>
                      <td colSpan="4">No scheduled emails yet.</td>
                    </tr>
                  ) : (
                    (searchQuery.trim() ? searchResults : scheduledEmails).map((email) => (
                      <tr key={email.id || email.emailId}>
                        <td>{email.recipient_email || email.recipient}</td>

                        <td>{email.subject}</td>

                        <td>
                          {(email.scheduled_at || email.scheduledAt)
                            ? new Date(email.scheduled_at || email.scheduledAt).toLocaleString()
                            : "-"}
                        </td>

                        <td>
                          <span className={`status ${email.status}`}>
                            {email.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

              </table>

            </div>

          </section>
        )}

        {/* Sent Emails */}
        {activePage === "sent" && (
          <section className="email-section">

            <div className="section-header">

              <div>
                <h2>Sent Emails</h2>
                <p>Emails that have already been processed</p>
              </div>

            </div>

            <div className="table-container">

              <table>

                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Subject</th>
                    <th>Scheduled Time</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4">Loading emails...</td>
                    </tr>
                  ) : (searchQuery.trim()
                    ? searchResults.filter((email) => email.status === "sent" || email.status === "failed")
                    : sentEmails
                  ).length === 0 ? (
                    <tr>
                      <td colSpan="4">No sent emails yet.</td>
                    </tr>
                  ) : (
                    (searchQuery.trim()
                      ? searchResults.filter(
                        (email) => email.status === "sent" || email.status === "failed"
                      )
                      : sentEmails
                    ).map((email) => (
                      <tr key={email.id || email.emailId}>
                        <td>{email.recipient_email || email.recipient}</td>

                        <td>{email.subject}</td>

                        <td>
                          {(email.scheduled_at || email.scheduledAt)
                            ? new Date(
                              email.scheduled_at || email.scheduledAt
                            ).toLocaleString()
                            : "-"}
                        </td>
                        <td>
                          <span className={`status ${email.status}`}>
                            {email.status === "sent" ? "Sent" : "Failed"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

              </table>

            </div>

          </section>
        )}

        {/* Compose Email */}
        {/* Compose Email */}
        {activePage === "compose" && (
          <section className="compose-section">

            <div className="compose-header">
              <div>
                <h2>Compose Email</h2>
                <p>Create and schedule your email campaign</p>
              </div>
            </div>

            <div className="compose-form">

              {/* From */}
              <div className="compose-row">
                <label>From</label>

                <input
                  type="email"
                  value={from}
                  placeholder="your-email@example.com"
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>


              {/* To */}
              <div className="compose-row">
                <label>To</label>

                <div className="recipient-area">

                  <div className="recipient-box">

                    {recipients.map((email, index) => (
                      <span className="email-chip" key={index}>
                        {email}

                        <button
                          type="button"
                          onClick={() => {
                            setRecipients(
                              recipients.filter((_, i) => i !== index)
                            );
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}

                    <input
                      type="email"
                      value={recipientInput}
                      placeholder={
                        recipients.length === 0
                          ? "Enter email address"
                          : "Add another email"
                      }
                      onChange={(e) => setRecipientInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();

                          const email = recipientInput.trim();

                          if (
                            email &&
                            email.includes("@") &&
                            !recipients.includes(email)
                          ) {
                            setRecipients([...recipients, email]);
                            setRecipientInput("");
                          }
                        }
                      }}
                    />

                  </div>

                  <span className="or-text">or</span>

                  <label className="upload-list">
                    Upload List
                    <input
                      type="file"
                      accept=".csv,.txt"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files[0];

                        if (!file) return;

                        const reader = new FileReader();

                        reader.onload = (event) => {
                          const text = event.target.result;

                          const emails = text
                            .split(/[\s,;\n]+/)
                            .map((email) => email.trim())
                            .filter((email) => email.includes("@"));

                          setRecipients((prev) => {
                            return [...new Set([...prev, ...emails])];
                          });
                        };

                        reader.readAsText(file);
                      }}
                    />
                  </label>

                </div>
              </div>
              {/* Subject */}
              <div className="compose-row">
                <label>Subject</label>

                <input
                  type="text"
                  value={subject}
                  placeholder="Enter email subject"
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              {/* Message */}
              <div className="message-group">
                <label>Message</label>

                <textarea
                  rows="5"
                  value={message}
                  placeholder="Write your email message..."
                  onChange={(e) => setMessage(e.target.value)}
                ></textarea>
              </div>

              {/* Schedule Settings */}
              <div className="schedule-box">

                <h3>Schedule Settings</h3>

                <div className="form-row">

                  <div className="form-group">
                    <label>Start Time</label>

                    <input
                      type="datetime-local"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Delay Between Emails</label>

                    <input
                      type="number"
                      min="0"
                      value={delay}
                      onChange={(e) => setDelay(e.target.value)}
                      placeholder="e.g. 10"
                    />
                  </div>

                </div>

                <div className="form-group">
                  <label>Hourly Email Limit</label>

                  <input
                    type="number"
                    min="1"
                    value={hourlyLimit}
                    onChange={(e) => setHourlyLimit(e.target.value)}
                    placeholder="e.g. 100"
                  />
                </div>

              </div>

              {/* Actions */}
              <div className="form-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleCancel}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="schedule-btn"
                  onClick={handleSchedule}
                  disabled={loading}
                >
                  {loading ? "Scheduling..." : "Schedule Emails"}
                </button>

              </div>

            </div>

          </section>
        )}

      </main>

    </div>
  );
}

export default App;

