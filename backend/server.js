import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import Event from "./models/Event.js";
import Registration from "./models/Registration.js";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Organization from "./models/Organization.js";
import { protectOrg } from "./middleware/auth.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected");

    // Agar DB khali hai toh 3 sample events daal dein
    const count = await Event.countDocuments();
    if (count === 0) {
      await Event.insertMany([
        {
          title: "TechFest 2027: Full-Stack & AI Summit",
          category: "Technology",
          date: "2027-01-15",
          time: "10:00 AM - 05:00 PM",
          mode: "Offline",
          venue: "India Habitat Centre, New Delhi",
          organizer: "Addon Tech Community",
          seatsLeft: 45,
          banner:
            "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
          description:
            "Full day of hands-on coding workshops, product demos, and networking.",
        },
        {
          title: "Startup Founders Pitch Night",
          category: "Business",
          date: "2027-02-05",
          time: "06:00 PM - 09:00 PM",
          mode: "Online",
          venue: "Google Meet Live",
          organizer: "Delhi Startup Network",
          seatsLeft: 20,
          banner:
            "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=900&q=80",
          description:
            "Early-stage founders pitch their MVP to investors for live feedback.",
        },
        {
          title: "React & Modern UI Design Workshop",
          category: "Workshop",
          date: "2027-02-18",
          time: "11:00 AM - 03:00 PM",
          mode: "Offline",
          venue: "Connaught Place, New Delhi",
          organizer: "Frontend Guild",
          seatsLeft: 12,
          banner:
            "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80",
          description:
            "Learn component architecture, responsive layouts, and state management.",
        },
      ]);
      console.log("Sample events seeded!");
    }
  })
  .catch((err) => console.error("MongoDB Error:", err));

// 1. GET all events

app.get("/api/all-bookings", async (req, res) => {
  const all = await Registration.find();
  res.json(all);
});

app.get("/api/events", async (req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 1. Naya Event Create karke MongoDB mein save karna
app.post("/api/events", async (req, res) => {
  try {
    const newEvent = new Event(req.body);
    const savedEvent = await newEvent.save();
    res.status(201).json(savedEvent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 2. Existing Event ko Edit/Update karna
app.put("/api/events/:id", async (req, res) => {
  try {
    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!updatedEvent) {
      return res.status(404).json({ message: "Event nahi mila" });
    }
    res.json(updatedEvent);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 3. Event ko Database se Delete karna
app.delete("/api/events/:id", async (req, res) => {
  try {
    const deleted = await Event.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Event nahi mila" });
    }
    res.json({ message: "Event deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. POST book a ticket (save in MongoDB + decrement seats)
app.post("/api/bookings", async (req, res) => {
  try {
    const { eventId, name, email, phone, ticketCategory } = req.body;

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.seatsLeft <= 0)
      return res.status(400).json({ message: "No seats remaining" });

    const regId = "REG-" + Math.floor(1000 + Math.random() * 9000);

    const booking = await Registration.create({
      regId,
      eventId,
      name,
      email,
      phone,
      ticketCategory,
    });

    event.seatsLeft -= 1;
    await event.save();

    res.status(201).json({
      booking,
      updatedSeatsLeft: event.seatsLeft,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all bookings for a specific event
app.get("/api/bookings/:eventId", async (req, res) => {
  try {
    const id = req.params.eventId;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ eventId: id }, { eventId: new mongoose.Types.ObjectId(id) }] }
      : { eventId: id };

    const bookings = await Registration.find(query).sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    console.error("Fetch attendees error:", err);
    res.status(500).json({ message: "Failed to fetch attendees" });
  }
});

// Temporary route to add sample events into MongoDB
app.get("/api/seed", async (req, res) => {
  try {
    const count = await Event.countDocuments();
    if (count > 0) {
      return res.json({ message: "Events already exist!", count });
    }

    const sampleEvents = [
      {
        title: "React & AI Developers Summit 2026",
        category: "Technology",
        mode: "In-Person",
        date: "20 Dec 2026",
        time: "10:00 AM",
        venue: "Pragati Maidan, New Delhi",
        organizer: "Delhi Tech Community",
        seatsLeft: 50,
        banner: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
        description: "Full-day hands-on summit covering React 19, Node.js, and modern AI web workflows."
      },
      {
        title: "Startup Founders & Pitch Meetup",
        category: "Business",
        mode: "In-Person",
        date: "24 Dec 2026",
        time: "04:00 PM",
        venue: "Connaught Place, New Delhi",
        organizer: "Startup India Hub",
        seatsLeft: 35,
        banner: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800",
        description: "Network with early-stage founders, mentors, and investors."
      },
      {
        title: "Full-Stack MERN Bootcamp Workshop",
        category: "Workshop",
        mode: "Online",
        date: "28 Dec 2026",
        time: "11:00 AM",
        venue: "Zoom Live",
        organizer: "CodeCraft Academy",
        seatsLeft: 100,
        banner: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800",
        description: "Build and deploy a complete full-stack web application from scratch."
      }
    ];

    await Event.insertMany(sampleEvents);
    res.json({ message: "3 Sample events added successfully!" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 1. Organization Sign Up
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, phone, password, logo, description } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "Name, email, phone and password are required" });
    }

    const existing = await Organization.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const org = await Organization.create({
      name,
      email,
      phone,
      password: hashedPassword,
      logo: logo || undefined,
      description
    });

    const token = jwt.sign(
      { orgId: org._id },
      process.env.JWT_SECRET || "eventhub_super_secret_key_2026",
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logo: org.logo,
        description: org.description
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. Organization Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const org = await Organization.findOne({ email });
    if (!org) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, org.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (org.isActive === false) {
  return res.status(403).json({ message: "Your organization account has been deactivated by Platform Admin." });
}

    const token = jwt.sign(
      { orgId: org._id },
      process.env.JWT_SECRET || "eventhub_super_secret_key_2026",
      { expiresIn: "7d" }
    );

    res.json({
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logo: org.logo,
        description: org.description
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. Get Logged-in Organization's Own Events & Registrations (Server-Side Protected)
app.get("/api/org/dashboard", protectOrg, async (req, res) => {
  try {
    const myEvents = await Event.find({ organizationId: req.orgId }).sort({ createdAt: -1 });
    const myEventIds = myEvents.map((e) => e._id);
    const myRegistrations = await Registration.find({ eventId: { $in: myEventIds } }).sort({ createdAt: -1 });

    res.json({
      events: myEvents,
      registrations: myRegistrations
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= ADMIN PANEL ROUTES =================
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@eventhub.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

// Middleware to protect Admin routes
const protectAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Admin unauthorized" });
  }
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "eventhub_super_secret_key_2026"
    );
    if (decoded.role !== "admin") {
      return res.status(403).json({ message: "Admin access only" });
    }
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid admin token" });
  }
};

// 1. Admin Login
app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body;
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    const token = jwt.sign(
      { role: "admin", email },
      process.env.JWT_SECRET || "eventhub_super_secret_key_2026",
      { expiresIn: "7d" }
    );
    return res.json({ token, admin: { email, name: "Platform Admin" } });
  }
  return res.status(400).json({ message: "Invalid Admin credentials" });
});

// 2. Get Platform-Wide Stats, All Organizations & All Events
app.get("/api/admin/overview", protectAdmin, async (req, res) => {
  try {
    const organizations = await Organization.find().select("-password").sort({ createdAt: -1 });
    const events = await Event.find().sort({ createdAt: -1 });
    const totalRegistrations = await Registration.countDocuments();

    res.json({
      stats: {
        totalOrganizations: organizations.length,
        totalEvents: events.length,
        totalRegistrations,
      },
      organizations,
      events,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. Activate or Deactivate an Organization
app.patch("/api/admin/organizations/:id/toggle", protectAdmin, async (req, res) => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org) return res.status(404).json({ message: "Organization not found" });

    org.isActive = org.isActive === false ? true : false;
    await org.save();

    res.json({ message: "Status updated", organization: org });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. Take Down (Delete) Reported / Inappropriate Event
app.delete("/api/admin/events/:id", protectAdmin, async (req, res) => {
  try {
    const deleted = await Event.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Event not found" });

    await Registration.deleteMany({ eventId: req.params.id });
    res.json({ message: "Event taken down successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));